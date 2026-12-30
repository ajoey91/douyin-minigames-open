from pathlib import Path
from playwright.sync_api import sync_playwright
import os
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROME'))
 for w,h in [(900,1600),(1080,1920)]:
  p=b.new_page(viewport={'width':w,'height':h})
  p.goto(Path('crunch.html').resolve().as_uri())
  p.wait_for_function('sent',timeout=4000)
  p.evaluate("""()=>{poster=paused=true;crack(476,420);for(const f of parts){f.x+=f.u*.28;f.y+=f.v*.28+45}render()}""")
  p.screenshot(path=f'cover-{w}x{h}.jpg',type='jpeg',quality=94)
  p.close()
 b.close()
