"""Screen-record the Seera scenes for film v3.

Real browser session (Chromium) on the app served from this project, browser zoom 110 %
(device scale 1.1 on a 1745x982 CSS viewport = 1920x1080 frames), no browser toolbars.
Frames come from the DevTools screencast with their real timestamps and are rebuilt to a
constant 30 fps MP4. A cursor overlay follows the real (dispatched) mouse events.

Usage: python scripts/rec3.py [scene ...]   -> public/rec3/<scene>.mp4 + <scene>.json (event times)
"""
import asyncio, base64, json, math, os, shutil, subprocess, sys, time
from playwright.async_api import async_playwright

BASE = "http://127.0.0.1:8765/index.html"
OUT = "public/rec3"
import os as _os
VW, VH = 1745, 982
DPR = float(_os.environ.get("REC_DPR", "1.1"))
OUT_W, OUT_H = int(round(1920 * DPR / 1.1)), int(round(1080 * DPR / 1.1))
FX = 1920 / VW          # CSS px -> 1920-wide frame px

CURSOR_JS = r"""
(() => {
  const mk = () => {
    if (document.getElementById('__cur')) return;
    const c = document.createElement('div'); c.id = '__cur';
    c.innerHTML = '<svg width="26" height="30" viewBox="0 0 26 30"><path d="M2 1.5 L2 23 L7.6 17.6 L11.4 27 L15.2 25.4 L11.4 16.2 L19.2 16.2 Z" fill="#141414" stroke="#ffffff" stroke-width="1.7" stroke-linejoin="round"/></svg>';
    Object.assign(c.style, {position:'fixed', left:'0', top:'0', zIndex:'2147483647', pointerEvents:'none',
      transform: 'translate(' + (window.__cx ?? -80) + 'px,' + (window.__cy ?? -80) + 'px)', filter:'drop-shadow(0 2px 3px rgba(0,0,0,.35))'});
    document.documentElement.appendChild(c);
  };
  const place = (x, y) => { window.__cx = x; window.__cy = y; const c = document.getElementById('__cur'); if (c) c.style.transform = 'translate(' + (x - 2) + 'px,' + (y - 1) + 'px)'; };
  document.addEventListener('mousemove', e => { mk(); place(e.clientX, e.clientY); }, true);
  document.addEventListener('mousedown', e => {
    const r = document.createElement('div');
    Object.assign(r.style, {position:'fixed', left:(e.clientX-16)+'px', top:(e.clientY-16)+'px', width:'32px', height:'32px', borderRadius:'50%',
      border:'2px solid rgba(90,32,34,.7)', zIndex:'2147483646', pointerEvents:'none', transition:'transform .45s ease-out, opacity .45s ease-out'});
    document.documentElement.appendChild(r);
    requestAnimationFrame(() => { r.style.transform = 'scale(1.8)'; r.style.opacity = '0'; });
    setTimeout(() => r.remove(), 600);
  }, true);
  if (document.readyState !== 'loading') mk(); else document.addEventListener('DOMContentLoaded', mk);
})();
"""
CSS = "::-webkit-scrollbar{display:none} html{scrollbar-width:none} *{caret-color:#5A2022}"

class Rec:
    def __init__(self, page, cdp, name):
        self.page, self.cdp, self.name = page, cdp, name
        self.frames, self.events, self.t0 = [], [], None
        self.mx, self.my = -80, -80
        self.arrivals, self.ack_err = [], []
        self.rects = {}
    async def _ack(self, sid):
        try:
            await self.cdp.send("Page.screencastFrameAck", {"sessionId": sid})
        except Exception as e:
            self.ack_err.append(str(e)[:120])
    async def start(self):
        def on_frame(p):
            ts = p["metadata"]["timestamp"]
            if self.t0 is None: self.t0 = ts
            self.frames.append((ts, p["data"]))
            self.arrivals.append(round(self.now(), 2) if hasattr(self, "wall0") else 0)
            asyncio.ensure_future(self._ack(p["sessionId"]))
        self.cdp.on("Page.screencastFrame", on_frame)
        await self.cdp.send("Page.startScreencast", {"format": "jpeg", "quality": 95, "maxWidth": OUT_W, "maxHeight": OUT_H, "everyNthFrame": 1})
        self.wall0 = time.time()
        await asyncio.sleep(0.25)
    def now(self): return time.time() - self.wall0
    def mark(self, label): self.events.append({"t": round(self.now(), 3), "e": label})
    async def rect(self, label, loc):
        try:
            b = await loc.first.bounding_box()
        except Exception:
            b = None
        if b:
            self.rects[label] = {"t": round(self.now(), 3), "x": round(b["x"] * FX, 1), "y": round(b["y"] * FX, 1), "w": round(b["width"] * FX, 1), "h": round(b["height"] * FX, 1)}
    async def hold(self, s): await asyncio.sleep(s)
    async def glide(self, x, y, dur=1.0):
        """clock-based: always takes `dur` seconds, whatever the capture load"""
        x0, y0 = self.mx, self.my
        if x0 < 0: x0, y0 = x + 260, y + 160
        t0 = time.time()
        while True:
            t = min(1.0, (time.time() - t0) / dur); e = t * t * (3 - 2 * t)
            await self.page.mouse.move(x0 + (x - x0) * e, y0 + (y - y0) * e)
            if t >= 1.0: break
            await asyncio.sleep(1 / 90)
        self.mx, self.my = x, y
    async def click(self, label=None):
        await self.page.mouse.down(); await asyncio.sleep(0.09); await self.page.mouse.up()
        if label: self.mark(label)
    async def center(self, sel, dx=0, dy=0):
        b = await self.page.locator(sel).first.bounding_box()
        return b["x"] + b["width"] / 2 + dx, b["y"] + b["height"] / 2 + dy
    async def scroll_by(self, dy, dur=2.0):
        y0 = await self.page.evaluate("scrollY"); t0 = time.time()
        while True:
            t = min(1.0, (time.time() - t0) / dur); e = t * t * (3 - 2 * t)
            await self.page.evaluate(f"window.scrollTo(0,{y0 + dy * e})")
            if t >= 1.0: break
            await asyncio.sleep(1 / 90)
    async def scroll_to_el(self, sel, offset=110, dur=2.0):
        top = await self.page.evaluate("([s,o])=>{const e=document.querySelector(s);return e.getBoundingClientRect().top-o}", [sel, offset])
        await self.scroll_by(top, dur)
    async def stop(self):
        await asyncio.sleep(0.3)
        self.wall_end = time.time()
        await self.cdp.send("Page.stopScreencast")
        end_ts = self.t0 + self.now() + 0.0 if self.t0 else None
        return end_ts

async def write_video(rec, name):
    d = f"{OUT}/_{name}"
    shutil.rmtree(d, ignore_errors=True); os.makedirs(d)
    fr = rec.frames
    end = max(fr[-1][0] + 0.04, rec.wall_end)
    shift = rec.wall0 - fr[0][0]          # event times (rel. to wall0) -> video time
    events = [{"t": round(e["t"] + shift, 3), "e": e["e"]} for e in rec.events]
    lines = []
    for i, (ts, data) in enumerate(fr):
        p = f"{d}/{i:05d}.jpg"
        open(p, "wb").write(base64.b64decode(data))
        nxt = fr[i + 1][0] if i + 1 < len(fr) else end
        lines.append(f"file '{os.path.abspath(p)}'\nduration {max(0.001, nxt - ts):.4f}")
    lines.append(f"file '{os.path.abspath(f'{d}/{len(fr) - 1:05d}.jpg')}'")
    open(f"{d}/list.txt", "w").write("\n".join(lines))
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", f"{d}/list.txt",
                    "-vf", f"scale={OUT_W}:{OUT_H}:flags=lanczos,fps=30", "-c:v", "libx264", "-crf", "14", "-preset", "medium", "-pix_fmt", "yuv420p",
                    f"{OUT}/{name}.mp4"], check=True)
    span = end - fr[0][0]
    json.dump({"duration": round(span, 3), "frames": len(fr), "fps_in": round(len(fr) / span, 1), "events": events, "rects": rec.rects},
              open(f"{OUT}/{name}.json", "w"), indent=1)
    shutil.rmtree(d, ignore_errors=True)
    import collections
    hist = collections.Counter(int(a) for a in rec.arrivals)
    print("arrivals/s:", dict(sorted(hist.items())), "ack errors:", rec.ack_err[:3])
    print(f"{name}: {span:.1f}s, {len(fr)} frames ({len(fr) / span:.1f} fps in), events {events}")

async def goto(page, hash_, scroll_sel=None, offset=110):
    await page.goto(BASE + hash_)
    await page.wait_for_load_state("networkidle")
    await page.add_style_tag(content=CSS)
    await page.evaluate("document.fonts.ready")
    await page.wait_for_timeout(700)
    if scroll_sel:
        await page.evaluate("([s,o])=>{const e=document.querySelector(s);window.scrollTo(0,e.getBoundingClientRect().top+scrollY-o)}", [scroll_sel, offset])
    else:
        await page.evaluate("window.scrollTo(0,0)")
    await page.wait_for_timeout(300)

TEXT_2010_JS = "window.LAW_DATA.articles.find(a=>a.no==='53').versions['2010'].text"

# ------------------------------------------------------------------ scenes (timed to the voice-over)
EDIT = json.load(open("src/edit3.json", encoding="utf-8"))
CUE = EDIT["cues"]
SC = {s["id"]: s for s in EDIT["scenes"]}
PRE = 1.0     # recording starts this long before the scene's first frame

def rel(scene, cue_name, off=0.0):
    """recording-time of a cue for a scene recording"""
    return CUE[cue_name] - SC[scene]["from"] + PRE + off
def slen(scene): return SC[scene]["to"] - SC[scene]["from"]

async def until(r, t):
    d = t - r.now()
    if d > 0: await asyncio.sleep(d)

async def s2_timeline(page, cdp):
    await goto(page, "#dashboard", ".dcard:has(.tline)", 150)
    await page.add_style_tag(content=DOTS_CSS)
    await page.evaluate("()=>{const t=document.querySelector('.dcard .tline');[...t.querySelectorAll('.tl-m')].forEach((m,i)=>m.style.setProperty('--ri',i));t.classList.add('rec-wait')}")
    await page.wait_for_timeout(200)
    r = Rec(page, cdp, "s2"); await r.start()
    await r.rect("card", page.locator(".dcard:has(.tline)")); await r.rect("tline", page.locator(".dcard:has(.tline) .tline"))
    await r.rect("head", page.locator(".dcard:has(.tline) .panel-h"))
    b = await page.locator(".dcard:has(.tline) .tline").first.bounding_box()
    y = b["y"] + b["height"] * 0.42
    await until(r, rel("s2", "n12", -0.5))
    await page.evaluate("()=>{const t=document.querySelector('.dcard .tline');t.classList.remove('rec-wait');t.classList.add('rec-go')}"); r.mark("dots_start")
    await until(r, rel("s2", "n12", -0.4))
    await r.glide(b["x"] + b["width"] - 30, y, 1.0); r.mark("cursor_1996")
    t_end = rel("s2", "y1996", 0.6)
    await r.glide(b["x"] + 40, y, max(2.0, t_end - r.now())); r.mark("cursor_2019")
    await r.glide(b["x"] + b["width"] * 0.45, b["y"] - 40, 1.2)
    await until(r, slen("s2") + PRE + 0.6)
    await r.stop(); return r

async def s3_landing(page, cdp):
    await goto(page, "#home")
    r = Rec(page, cdp, "s3"); await r.start()
    await r.rect("h1", page.locator("h1").first); await r.rect("cta", page.locator("header >> text=افحص نسختك"))
    await until(r, slen("s3") + PRE + 0.6)
    await r.stop(); return r

async def s4_check(page, cdp):
    await goto(page, "#home")
    r = Rec(page, cdp, "s4"); await r.start()
    await r.rect("cta", page.locator("header >> text=افحص نسختك")); await r.rect("h1", page.locator("h1").first)
    x, y = await r.center("header >> text=افحص نسختك")
    await until(r, rel("s4", "paste", -3.9))
    await r.glide(x, y, 1.2); await r.hold(0.25); await r.click("click_check_nav")
    await page.wait_for_selector("#copyIn"); await page.add_style_tag(content=CSS)
    await page.wait_for_timeout(250)
    await r.rect("input", page.locator("#copyIn")); await r.rect("go", page.locator("#copyGo"))
    await r.rect("title", page.locator("#view-check h1, #view-check .h1, main h1").first)
    x, y = await r.center("#copyIn", 0, -20)
    await until(r, rel("s4", "paste", -1.4))
    await r.glide(x, y, 1.0); await r.hold(0.15); await r.click("focus_textarea")
    await until(r, rel("s4", "paste", 0.35))
    txt = await page.evaluate(TEXT_2010_JS)
    await page.keyboard.down("Control"); await page.keyboard.press("KeyV"); await page.keyboard.up("Control")
    await page.keyboard.insert_text(txt); r.mark("paste")
    x, y = await r.center("#copyGo")
    await until(r, rel("s4", "paste_end", 0.5))
    t_arrive = rel("s4", "oldv", -0.55)
    await r.glide(x, y, max(1.0, t_arrive - r.now()))
    await until(r, rel("s4", "oldv", -0.15)); await r.click("click_check")
    await page.wait_for_selector("#checkOut .verdict"); r.mark("verdict_visible")
    await r.hold(1.2)
    await r.rect("vhead", page.locator("#checkOut .v-head")); await r.rect("verdict", page.locator("#checkOut .verdict"))
    await r.rect("vdiff", page.locator("#checkOut .v-section")); await r.rect("plain", page.locator("#checkOut .plain-card"))
    await r.glide(r.mx - 300, r.my + 90, 1.2)
    await until(r, slen("s4") + PRE + 0.6)
    await r.stop(); return r

async def s5_diff(page, cdp):
    await goto(page, "#diff/53", ".dcols", 120)
    r = Rec(page, cdp, "s5"); await r.start()
    await r.rect("dcols", page.locator(".dcols")); await r.rect("ins500", page.locator(".dcols ins >> text=خمسمائة"))
    await r.rect("ins1000", page.locator(".dcols ins >> text=الف")); await r.rect("insEq", page.locator(".dcols ins >> text=تمييز"))
    await r.rect("del50", page.locator(".dcols del >> text=خمسين"))
    x, y = await r.center(".dcols ins >> text=خمسمائة")
    await until(r, rel("s5", "n500", -1.3)); await r.glide(x, y + 4, 1.3); r.mark("on_500")
    x, y = await r.center(".dcols ins >> text=الف")
    await until(r, rel("s5", "n1000", -0.7)); await r.glide(x, y + 4, 0.7); r.mark("on_1000")
    x, y = await r.center(".dcols ins >> text=تمييز")
    await until(r, rel("s5", "equal", -1.0)); await r.glide(x, y + 4, 1.0); r.mark("on_equal")
    await until(r, rel("s5", "plain", 0.6))
    await r.stop(); return r

async def s5_plain(page, cdp):
    await goto(page, "#check")
    await page.evaluate("()=>{const t=document.querySelector('#copyIn');t.value=" + TEXT_2010_JS + ";t.dispatchEvent(new Event('input',{bubbles:true}))}")
    await page.click("#copyGo"); await page.wait_for_timeout(1500)
    await page.evaluate("()=>{const c=document.querySelector('#checkOut .plain-card');window.scrollTo(0,c.getBoundingClientRect().top+scrollY-420)}")
    await page.wait_for_timeout(400)
    r = Rec(page, cdp, "s5p"); await r.start()
    await r.rect("plain", page.locator("#checkOut .plain-card")); await r.rect("tag", page.locator("#checkOut .plain-card .tag"))
    tag = page.locator("#checkOut .plain-card .tag").first
    b = await tag.bounding_box()
    t_tag = CUE["review"] - CUE["plain"] + PRE
    await until(r, t_tag - 1.2); await r.glide(b["x"] + b["width"] * 0.5, b["y"] + b["height"] * 0.6, 1.2); r.mark("on_review_tag")
    await until(r, SC["s5"]["to"] - CUE["plain"] + PRE + 0.6)
    await r.stop(); return r

async def s6_article(page, cdp):
    await goto(page, "#article/53", ".tl-card", 120)
    r = Rec(page, cdp, "s6"); await r.start()
    await r.rect("tl", page.locator(".tl-card"))
    b = await page.locator(".tl-card").first.bounding_box()
    # «ولكل مادة صفحة تروي سيرتها» -> «اختر أي تاريخ» is only ~2.3 s: short glance, scroll, click
    await until(r, rel("s6", "page", -0.5))
    await r.glide(b["x"] + b["width"] * 0.8, b["y"] + b["height"] * 0.45, 0.4)
    await r.glide(b["x"] + b["width"] * 0.3, b["y"] + b["height"] * 0.45, 0.7); r.mark("timeline_done")
    await until(r, rel("s6", "pick", -1.6))
    await r.scroll_to_el(".asof", 110, 1.1); r.mark("at_asof")
    await r.rect("asof", page.locator(".asof"))
    x, y = await r.center('[data-asof="2015-06-01"]')
    await r.glide(x, y, 0.45); await until(r, rel("s6", "pick", 0.25)); await r.click("pick_2015")
    x, y = await r.center('[data-asof="2000-01-01"]')
    await until(r, rel("s6", "ifnot", -0.9)); await r.glide(x, y, 0.8)
    await r.rect("out2015", page.locator("#asOfOut"))
    await until(r, rel("s6", "ifnot", 0.1)); await r.click("pick_2000")
    await r.hold(0.5); await r.rect("out2000", page.locator("#asOfOut")); await r.rect("v2000", page.locator("#asOfOut .v-head"))
    await until(r, slen("s6") + PRE + 0.6)
    await r.stop(); return r

DOTS_CSS = """
@keyframes recpop { from { opacity: 0; transform: translate(50%, -50%) scale(.3); } }
.tline.rec-wait .tl-m { opacity: 0 !important; }
.tline.rec-go .tl-m { animation: recpop .38s cubic-bezier(.2,.9,.3,1.3) both; animation-delay: calc(var(--ri) * 210ms); }
"""
PAINT_CSS = """
@keyframes recpaint { from { background: var(--surface); border-color: var(--line); color: var(--ink); } }
#grid.rec-wait .cell.c-modified, #grid.rec-wait .cell.c-editorial { background: var(--surface) !important; border-color: var(--line) !important; color: var(--ink) !important; }
#grid.rec-go .cell.c-modified, #grid.rec-go .cell.c-editorial { animation: recpaint .45s ease-out both; animation-delay: calc(var(--ri) * 22ms); }
"""
async def s7_map(page, cdp):
    await goto(page, "#overview", ".map-card", 110)
    await page.add_style_tag(content=PAINT_CSS)
    await page.evaluate("()=>{const g=document.getElementById('grid');[...g.querySelectorAll('.cell')].forEach((c,i)=>c.style.setProperty('--ri',i));g.classList.add('rec-wait')}")
    await page.wait_for_timeout(200)
    r = Rec(page, cdp, "s7"); await r.start()
    await r.rect("map", page.locator(".map-card")); await r.rect("grid", page.locator("#grid"))
    await until(r, rel("s7", "compared", -0.6))
    await page.evaluate("()=>{const g=document.getElementById('grid');g.classList.remove('rec-wait');g.classList.add('rec-go')}"); r.mark("paint_start")
    await until(r, rel("s7", "n33", 0.6))
    await r.stop(); return r

async def s7_kpis(page, cdp):
    await goto(page, "#dashboard", ".kpis", 150)
    r = Rec(page, cdp, "s7k"); await r.start()
    ks = page.locator(".kpis .kpi")
    await r.rect("kpis", page.locator(".kpis"))
    for i, k in enumerate(["k33", "k19", "k90"]): await r.rect(k, ks.nth(i))
    for i, cname in [(0, "n33"), (1, "n19"), (2, "differ")]:
        b = await ks.nth(i).bounding_box()
        await until(r, CUE[cname] - CUE["n33"] + PRE - 0.6)
        await r.glide(b["x"] + b["width"] * 0.72, b["y"] + b["height"] * 0.55, 0.6); r.mark("on_" + cname)
    await until(r, SC["s7"]["to"] - CUE["n33"] + PRE + 0.6)
    await r.stop(); return r

async def s8_about(page, cdp):
    await goto(page, "#sources")
    await page.evaluate("()=>{const h=[...document.querySelectorAll('h2')].find(x=>x.textContent.includes('كيف تعمل المقارنة'));window.scrollTo(0,h.getBoundingClientRect().top+scrollY-140)}")
    await page.wait_for_timeout(300)
    r = Rec(page, cdp, "s8b"); await r.start()
    await r.rect("how", page.locator("h2 >> text=كيف تعمل المقارنة"))
    await until(r, PRE + 0.8)
    await r.scroll_by(120, 2.4)
    await until(r, CUE["source"] - SC["s8"]["from"] + PRE + 0.6)
    await r.stop(); return r

async def s8_source(page, cdp):
    await goto(page, "#diff/53", ".dcols", 120)
    await page.evaluate("()=>{const s=[...document.querySelectorAll('.dcols .src')][0];if(s)window.scrollBy(0,s.getBoundingClientRect().top-560)}")
    await page.wait_for_timeout(300)
    r = Rec(page, cdp, "s8"); await r.start()
    await r.rect("src", page.locator(".dcols .src")); await r.rect("dcols", page.locator(".dcols"))
    b = await page.locator(".dcols .src").first.bounding_box()
    await until(r, PRE - 0.2)
    await r.glide(b["x"] + b["width"] * 0.6, b["y"] + b["height"] * 0.35, 1.0); r.mark("on_src")
    await until(r, CUE["pagen"] - CUE["source"] + PRE - 0.5)
    await r.glide(b["x"] + b["width"] * 0.25, b["y"] + b["height"] * 0.8, 0.9); r.mark("on_page")
    await until(r, SC["s8"]["to"] - CUE["source"] + PRE + 0.6)
    await r.stop(); return r

async def s9_laws(page, cdp):
    await goto(page, "#laws")
    r = Rec(page, cdp, "s9"); await r.start()
    await r.rect("labor", page.locator("text=قانون العمل الأردني رقم (8) لسنة 1996")); await r.rect("soon", page.locator("text=تشريعات أخرى"))
    await r.rect("list", page.locator("text=جميع التشريعات"))
    x, y = await r.center("text=قانون العمل الأردني رقم (8) لسنة 1996")
    await until(r, rel("s9", "began", -0.9)); await r.glide(x, y, 1.1); r.mark("on_labor")
    x, y = await r.center("text=تشريعات أخرى")
    await until(r, rel("s9", "road", -0.6)); await r.glide(x, y, 1.0); r.mark("on_soon")
    await until(r, rel("s9", "final", 0.6))
    await r.stop(); return r

SCENES = {"s2": s2_timeline, "s3": s3_landing, "s4": s4_check, "s5": s5_diff, "s5p": s5_plain, "s6": s6_article,
          "s7": s7_map, "s7k": s7_kpis, "s8b": s8_about, "s8": s8_source, "s9": s9_laws}

async def main(names):
    os.makedirs(OUT, exist_ok=True)
    async with async_playwright() as pw:
        try: browser = await pw.chromium.launch(args=["--lang=en-GB"])
        except Exception: browser = await pw.chromium.launch(channel="msedge")
        for n in names:
            ctx = await browser.new_context(viewport={"width": VW, "height": VH}, device_scale_factor=DPR, locale="en-GB")
            await ctx.add_init_script(CURSOR_JS)
            page = await ctx.new_page()
            await page.goto(BASE); await page.evaluate("localStorage.clear()")
            cdp = await ctx.new_cdp_session(page)
            rec = await SCENES[n](page, cdp)
            await write_video(rec, n)
            await ctx.close()
        await browser.close()

asyncio.run(main(sys.argv[1:] or list(SCENES)))
