import asyncio,sys
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(args=["--allow-file-access-from-files"]);pg=await b.new_page(viewport={"width":1200,"height":630})
        for l,out in (("th","og-hub.jpg"),("en","og-hub-en.jpg")):
            await pg.goto(f"file:///home/claude/arcade/assets/og/oghub2.html?l={l}");await pg.wait_for_timeout(600)
            await pg.screenshot(path=f"/home/claude/arcade/assets/{out}",type="jpeg",quality=88)
        await b.close()
asyncio.run(main())
