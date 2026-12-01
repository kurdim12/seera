"""v2 captures: DPR 3 element shots + sub-boxes (CSS px, relative to the element) for punch-in zooms."""
import asyncio, json, os, struct
from playwright.async_api import async_playwright

BASE = "http://127.0.0.1:8765/index.html"
OUT = "C:/Users/User/Desktop/laws-hackthon/video/film/public/cap2"
CSS = "::-webkit-scrollbar{display:none} html{scrollbar-width:none} *{caret-color:transparent!important}"
DPR = 3
man = {}

def png_size(p):
    with open(p, "rb") as f:
        h = f.read(24)
    return struct.unpack(">II", h[16:24])

async def go(page, hash_):
    await page.goto(BASE + hash_)
    await page.wait_for_load_state("networkidle")
    await page.add_style_tag(content=CSS)
    await page.evaluate("document.fonts.ready")
    await page.wait_for_timeout(700)
    await page.evaluate("window.scrollTo(0,0)")
    await page.wait_for_timeout(150)

async def view(page, name):
    p = f"{OUT}/{name}.png"
    await page.screenshot(path=p)
    w, h = png_size(p)
    man[name] = {"w": w, "h": h, "css": {"w": w / DPR, "h": h / DPR}}

SUB_JS = """([sel, subs]) => {
  const el = document.querySelector(sel); if (!el) return null;
  const R = el.getBoundingClientRect(); const out = {};
  for (const [key, q, text] of subs) {
    let c = [...el.querySelectorAll(q)];
    if (text) c = c.filter(n => n.textContent.includes(text));
    if (!c.length) continue;
    const r = c[0].getBoundingClientRect();
    out[key] = {x: r.left - R.left, y: r.top - R.top, w: r.width, h: r.height};
  }
  return {w: R.width, h: R.height, subs: out};
}"""

async def el(page, name, sel, subs=()):
    loc = page.locator(sel).first
    await loc.scroll_into_view_if_needed()
    await page.wait_for_timeout(250)
    info = await page.evaluate(SUB_JS, [sel, list(subs)])
    p = f"{OUT}/{name}.png"
    await loc.screenshot(path=p)
    w, h = png_size(p)
    man[name] = {"w": w, "h": h, "css": {"w": info["w"], "h": info["h"]}, "subs": info["subs"]}

async def main():
    os.makedirs(OUT, exist_ok=True)
    async with async_playwright() as pw:
        try:
            browser = await pw.chromium.launch()
        except Exception:
            browser = await pw.chromium.launch(channel="msedge")
        ctx = await browser.new_context(viewport={"width": 1440, "height": 900}, device_scale_factor=DPR, locale="ar")
        page = await ctx.new_page()
        await page.goto(BASE); await page.evaluate("localStorage.clear()")

        await go(page, "#home"); await view(page, "home")

        # check: pasted old text, then verdict
        await go(page, "#check")
        await page.evaluate("""()=>{const t=document.querySelector('#copyIn');t.value=window.LAW_DATA.articles.find(a=>a.no==='53').versions['2010'].text;t.dispatchEvent(new Event('input',{bubbles:true}))}""")
        await page.wait_for_timeout(400)
        await view(page, "check-typed")
        await page.evaluate("()=>{const t=document.querySelector('#copyIn');let p=t.parentElement;while(p&&!/card|panel/.test(p.className))p=p.parentElement;(p||t.parentElement).setAttribute('data-cap','in')}")
        await el(page, "el-input", "[data-cap=in]")
        await page.click("#demoBtn"); await page.wait_for_timeout(900)
        await el(page, "el-verdict", "#checkOut .verdict", [
            ("head", ".v-head", None), ("ins500", "ins", "خمسمائة"), ("del50", "del", "خمسين")])

        await go(page, "#diff/53"); await view(page, "diff-53")
        await el(page, "el-dcols", ".dcols", [
            ("ins500", "ins", "خمسمائة"), ("del50", "del", "خمسين"), ("insEq", "ins", "تمييز")])

        await go(page, "#article/53")
        await el(page, "el-timeline", ".tl-card")
        await page.click('[data-asof="2015-06-01"]'); await page.wait_for_timeout(500)
        await el(page, "el-asof", ".asof", [("head", ".v-head", None)])

        await go(page, "#dashboard"); await view(page, "dashboard")
        await el(page, "el-kpis", ".kpis")
        await page.evaluate("()=>{const c=[...document.querySelectorAll('.dcard')];const f=(q)=>c.find(x=>x.querySelector(q));const set=(e,k)=>e&&e.setAttribute('data-cap',k);set(f('.tline'),'tline');set(f('.chap'),'chap');set(c[0],'split')}")
        await el(page, "el-tline", "[data-cap=tline]")
        await el(page, "el-chap", "[data-cap=chap]")
        await el(page, "el-split", "[data-cap=split]")

        await go(page, "#overview"); await view(page, "overview")
        await go(page, "#sources"); await view(page, "sources")

        await page.evaluate("localStorage.clear()")
        await browser.close()
    json.dump({"dpr": DPR, "files": man}, open(f"{OUT}/manifest.json", "w", encoding="utf-8"), indent=1, ensure_ascii=False)
    for k, v in man.items():
        print(k, v["w"], v["h"], list(v.get("subs", {}).keys()))

asyncio.run(main())
