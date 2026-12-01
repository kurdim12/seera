import asyncio, json, os, struct
from playwright.async_api import async_playwright

BASE = "http://127.0.0.1:8765/index.html"
OUT = "C:/Users/User/Desktop/laws-hackthon/video/film/public/capture"
CSS = "::-webkit-scrollbar{display:none} html{scrollbar-width:none}"
manifest = {}
state = {"first": True}

def png_size(p):
    with open(p, "rb") as f:
        h = f.read(24)
    return struct.unpack(">II", h[16:24])

async def go(page, hash_):
    url = BASE + hash_
    if state["first"]:
        await page.goto(url)
        await page.evaluate("localStorage.clear()")
        await page.goto(url)
        await page.reload()
        state["first"] = False
    else:
        cur = page.url.split("#")[0]
        await page.goto(url)
        if cur == BASE:
            await page.wait_for_timeout(400)
            await page.reload()
    await page.wait_for_load_state("networkidle")
    await page.add_style_tag(content=CSS)
    await page.evaluate("document.fonts.ready")
    await page.wait_for_timeout(600)
    await page.evaluate("window.scrollTo(0,0)")
    await page.wait_for_timeout(100)

async def box(page, sel, nth_filter=None):
    return await page.evaluate("""(sel)=>{const e=document.querySelector(sel);if(!e)return null;const r=e.getBoundingClientRect();
      return {x:r.x,y:r.y,width:r.width,height:r.height,vw:innerWidth,vh:innerHeight}}""", sel)

def inside(b):
    return b and b["x"] >= 0 and b["y"] >= 0 and b["x"] + b["width"] <= b["vw"] + 0.5 and b["y"] + b["height"] <= b["vh"] + 0.5

async def shot(page, name):
    p = f"{OUT}/{name}"
    await page.screenshot(path=p)
    w, h = png_size(p)
    manifest[name] = {"width": w, "height": h}

async def eshot(page, name, loc, viewfile=None):
    p = f"{OUT}/{name}"
    await loc.first.screenshot(path=p)
    w, h = png_size(p)
    manifest[name] = {"width": w, "height": h}
    if viewfile:
        r = await loc.first.evaluate("e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height,vw:innerWidth,vh:innerHeight}}")
        if inside(r):
            manifest[name]["box"] = {"x": r["x"], "y": r["y"], "width": r["width"], "height": r["height"], "in": viewfile}

async def scroll_to(page, sel, off=90):
    await page.evaluate("""([s,o])=>{const e=document.querySelector(s);window.scrollTo(0,e.getBoundingClientRect().top+scrollY-o)}""", [sel, off])
    await page.wait_for_timeout(400)

async def main():
    os.makedirs(OUT, exist_ok=True)
    async with async_playwright() as pw:
        try:
            browser = await pw.chromium.launch(); used = "chromium (bundled)"
        except Exception as e:
            browser = await pw.chromium.launch(channel="msedge"); used = "channel=msedge"
        ctx = await browser.new_context(viewport={"width": 1600, "height": 1000}, device_scale_factor=2, locale="ar")
        page = await ctx.new_page()
        await page.goto(BASE); await page.evaluate("localStorage.clear()")

        await go(page, "#home"); await shot(page, "home.png")
        await go(page, "#check"); await shot(page, "check-empty.png")
        await page.evaluate("""()=>{const t=document.querySelector('#copyIn');t.value=window.LAW_DATA.articles.find(a=>a.no==='53').versions['2010'].text;t.dispatchEvent(new Event('input',{bubbles:true}))}""")
        await page.wait_for_timeout(500)
        await shot(page, "check-typed.png")

        await go(page, "#check")
        await page.click("#demoBtn"); await page.wait_for_timeout(800)
        await scroll_to(page, "#checkOut .verdict")
        await shot(page, "check-verdict.png")
        await eshot(page, "el-verdict.png", page.locator("#checkOut .verdict"), "check-verdict.png")

        await go(page, "#diff/53"); await shot(page, "diff-53.png")
        await eshot(page, "el-dcols.png", page.locator(".dcols"), "diff-53.png")
        await eshot(page, "el-dbanner.png", page.locator(".dbanner"), "diff-53.png")

        await go(page, "#article/53"); await shot(page, "article-53.png")
        await eshot(page, "el-timeline.png", page.locator(".tl-card"), "article-53.png")
        await eshot(page, "el-latest.png", page.locator("#latestText"), "article-53.png")

        await page.click('[data-asof="2015-06-01"]'); await page.wait_for_timeout(400)
        await scroll_to(page, ".asof")
        await shot(page, "asof-2015.png")
        await eshot(page, "el-asof.png", page.locator(".asof"), "asof-2015.png")

        await go(page, "#dashboard"); await shot(page, "dashboard.png")
        await eshot(page, "el-kpis.png", page.locator(".kpis"), "dashboard.png")
        split = page.locator(".dgrid .dcard").first
        chap = page.locator(".dcard:has(.chap)")
        rank = page.locator(".dcard:has(.rank)")
        tline = page.locator(".dcard:has(.tline)")
        await scroll_to(page, ".dgrid")
        await shot(page, "dashboard-charts.png")
        await eshot(page, "el-split.png", split, "dashboard-charts.png")
        await eshot(page, "el-chapters.png", chap, "dashboard-charts.png")
        await eshot(page, "el-rank.png", rank, "dashboard-charts.png")
        await eshot(page, "el-tline.png", tline, "dashboard-charts.png")

        await go(page, "#overview"); await shot(page, "overview.png")
        await eshot(page, "el-map.png", page.locator(".map-card"), "overview.png")
        await go(page, "#laws"); await shot(page, "laws.png")
        await go(page, "#sources"); await shot(page, "sources.png")

        await page.evaluate("localStorage.clear()")
        await browser.close()
        manifest_out = {"browser": used, "viewport": {"width": 1600, "height": 1000, "scale": 2}, "files": manifest}
        json.dump(manifest_out, open(f"{OUT}/manifest.json", "w"), indent=2)
        print(used)
        for k, v in manifest.items(): print(k, v)

asyncio.run(main())
