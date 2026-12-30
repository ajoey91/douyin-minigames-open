"""Draw the two cover compositions from the original canvas art."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import os
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=os.environ.get('CHROME'))
 for w,h in [(900,1600),(1080,1920)]:
  page=browser.new_page(viewport={'width':w,'height':h})
  page.goto(Path('strawberry.html').resolve().as_uri())
  page.wait_for_function('sent')
  page.evaluate("""()=>{
   paused=true;poster=true
   S=W/780;X=30*S;Y=H/2-528*S
   backdrop()
   for(const b of cells)b.preview=true
   g.save();g.translate(-30,-22);g.scale(1.08333333333,1.08333333333);board();g.restore()
   g.save();g.translate(-36,0);g.scale(1.1,1.1);title();g.restore()
   g.save();g.translate(360,1035)
   relief(-257,-45,514,94,47);rect(-257,-45,514,94,47,green,4,'#fffdf0')
   label('一颗一颗，拼出甜甜笑脸',0,0,37,paper);g.restore()
   for(let [x,y] of [[78,357],[624,801],[112,767],[663,348]])star(x,y,24,'#ffaf18')
  }""")
  page.screenshot(path=f'cover-{w}x{h}.jpg',type='jpeg',quality=94)
  page.close()
 browser.close()
