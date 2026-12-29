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
   g.save();g.translate(-30,0);g.scale(1.08333333333,1.04);board();g.restore()
   g.save();g.translate(-36,0);g.scale(1.1,1.1);title();g.restore()
   g.save();g.translate(360,1014)
   rect(-254,-43,508,92,46,ink);rect(-254,-51,508,92,46,green,5)
   label('一颗一颗，拼出甜甜笑脸',0,-5,37,paper);g.restore()
   for(let i=0;i<8;i++){
    const x=15+i*98
    bead(x,-130+56*Math.sin(i*7),['r','g','p','l'][i%4],1.55)
    bead(x,1198+36*Math.sin(i*5),['p','g','l','r'][i%4],1.3)
   }
   for(let [x,y] of [[84,330],[598,796],[136,745],[600,415]])star(x,y,31,'#ffb422')
  }""")
  page.screenshot(path=f'cover-{w}x{h}.jpg',type='jpeg',quality=94)
  page.close()
 browser.close()
