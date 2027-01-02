import asyncio
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);pg=await b.new_page();errs=[]
    pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto('http://localhost:8799/app.html');await pg.wait_for_timeout(2500)
    await pg.evaluate("window.__mark=1");await pg.evaluate("window.dispatchEvent(new Event('focus'))");await pg.wait_for_timeout(2500)
    print('Cùng phiên bản → không tải lại:',await pg.evaluate("window.__mark===1"))
    open('/tmp/ui/sw.js','w').write("const CACHE = 'terracotta-chamcong-v37';")
    await pg.evaluate("modal('<h3>Đang điền form</h3>')");await pg.wait_for_timeout(200)
    await pg.wait_for_timeout(16000);await pg.evaluate("window.__mark=2");await pg.evaluate("window.dispatchEvent(new Event('focus'))");await pg.wait_for_timeout(3000)
    print('Có bản mới nhưng đang mở hộp thoại → chưa tải lại:',await pg.evaluate("window.__mark===2"))
    await pg.evaluate("$('#modal-root').innerHTML=''");await pg.wait_for_timeout(23000)
    if await pg.evaluate("window.__mark===2"):print('DEBUG',await pg.evaluate("({hidden:document.hidden,modal:$('#modal-root').children.length,video:!!document.querySelector('video'),act:document.activeElement&&document.activeElement.tagName})"))
    print('Đóng hộp thoại → tự tải lại:',await pg.evaluate("window.__mark===undefined"))
    print('LỖI JS:',errs);await b.close()
asyncio.run(main())
