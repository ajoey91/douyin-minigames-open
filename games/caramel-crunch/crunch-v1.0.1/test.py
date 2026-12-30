"""Local-only touch regression. Host API is simulated, not an official SDK."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path.cwd()
probe="""window.readState=()=>({age,paused,detail,level,soft,n:broken.length,stretch,S,X,Y,mute,hit,won:won()})"""
mock="""window.calls=window.readyCalls=window.vibes=0
window.dy={onLifecycleChange:f=>{window.life=f;f({type:'init',scene:'feed',visible:true})},
watchSafeArea:f=>f({safeArea:{left:12,top:54,right:innerWidth-10,bottom:innerHeight-60},avoidAreas:[{left:innerWidth-55,right:innerWidth,top:270,bottom:550}]}),
deferFeedReady:()=>()=>readyCalls++,enterDetail:()=>{calls++;return Promise.resolve({ok:true})},vibrateShort:()=>vibes++}"""
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROME'))
 print('Chromium',b.version,flush=True)
 for w,h,dpr in [(360,640,1),(390,844,2)]:
  for host in (False,True):
   p=b.new_page(viewport=dict(width=w,height=h),has_touch=True,is_mobile=True,device_scale_factor=dpr)
   err=[]
   p.on('pageerror',lambda e:err.append(str(e)))
   p.add_init_script("""window.tracks=[];window.played=[];let A=Audio;window.Audio=function(url){let a=new A(url);const id=tracks.length;tracks.push(a);a.onplaying=()=>played.push(id);return a}""")
   p.add_init_script("CanvasRenderingContext2D.prototype.clip=undefined")
   p.add_init_script("""const req=window.requestAnimationFrame.bind(window),cancel=window.cancelAnimationFrame.bind(window);
window.jobs=new Set();window.peak=0;window.frames=0;
window.requestAnimationFrame=f=>{const id=req(t=>{jobs.delete(id);frames++;f(t)});jobs.add(id);peak=Math.max(peak,jobs.size);return id};
window.cancelAnimationFrame=id=>{jobs.delete(id);cancel(id)}""")
   if host:
    def serve(r):
     name=r.request.url.split('http://localhost/')[1]
     if name.endswith('bridge-sdk.js'):r.fulfill(body=mock,content_type='application/javascript')
     elif name=='main.js':r.fulfill(body=(root/'mobile'/name).read_text()+'\n'+probe,content_type='application/javascript')
     else:r.fulfill(path=root/'mobile'/name)
    p.route('**/*',serve)
    p.goto('http://localhost/index.html')
   else:
    p.context.set_offline(True)
    p.goto((root/'crunch.html').as_uri())
    p.evaluate('()=>{'+probe+'}')
   ev=p.evaluate
   wait=p.wait_for_timeout
   wait(320)
   print(w,h,'mock' if host else 'file',err,flush=True)
   assert not err
   def state():return ev('readState()')
   def shot(s):
    if os.environ.get('SHOTS'):p.screenshot(path=str(Path(os.environ['SHOTS'])/f'{w}-{int(host)}-{s}.png'),scale='css')
   session=p.context.new_cdp_session(p)
   def point(x,y):
    a=state()
    return a['X']+a['S']*x,a['Y']+a['S']*y
   def tap(x,y):
    p.touchscreen.tap(*point(x,y));wait(100)
   def swipe(points):
    a=state()
    for i,(x,y) in enumerate(points):
     session.send('Input.dispatchTouchEvent',dict(type='touchMove' if i else 'touchStart',touchPoints=[dict(x=a['X']+a['S']*x,y=a['Y']+a['S']*y)]))
    session.send('Input.dispatchTouchEvent',dict(type='touchEnd',touchPoints=[]));wait(120)
   shot('feed')
   assert abs(point(360,560)[0]-w/2)<0.51
   swipe([(360,1050),(360,750),(360,300)])
   swipe([(360,450),(360,720)])
   assert not state()['detail'] and not state()['hit'] and ev("game.style.touchAction!=='none'")
   tap(360,480);assert state()['hit'] and not state()['n'] and not ev('played.length')
   tap(360,1050)
   if host:
    tap(360,1050);assert ev('calls===1 && readyCalls===1') and not state()['detail']
    ev("life({type:'scene',scene:'detail',visible:true})");wait(350)
   assert state()['detail'] and ev("game.style.touchAction==='none'")
   def cycle(scene):
    ev("life({type:'hide',visible:false,scene:'"+scene+"'})")
    frozen=ev("[frames,readState().age,played.length]")
    tap(360,480);wait(130)
    assert ev("[frames,readState().age,played.length]")==frozen
    assert ev("jobs.size===0&&tracks.every(a=>a.paused)&&readState().paused")
    ev("for(let j=0;j<3;j++)life({type:'show',scene:'"+scene+"',visible:true})")
    wait(350)
    assert ev("frames")>frozen[0] and ev("jobs.size===1&&peak===1&&tracks.every(a=>a.paused)") and ev('played.length')==frozen[2]
    print(scene,'resume frames',ev("frames")-frozen[0],"peak",ev("peak"),flush=True)
   for lev in range(3):
    assert state()['level']==lev
    if not host and lev==0:tap(618,44);assert state()['mute']
    for i in range(4+lev*2):
     tap(480 if i%2 else 280,420 if i%3 else 590)
     assert state()['n']==i+1
     if i==0:
      shot('crack'+str(lev))
      if not host and lev==0:
       assert not ev('played.length')
       tap(618,44)
      if host and lev==0:
       ev("life({type:'scene',scene:'feed',visible:true})");wait(100)
       assert ev("tracks.every(a=>a.paused)") and not state()['detail']
       cycle("feed")
       swipe([(360,1050),(360,610)])
       assert ev('calls===1&&game.style.touchAction==="pan-y"')
       tap(360,1050);assert ev("calls===2") and not state()['detail']
       ev("life({type:'scene',scene:'detail',visible:true})");wait(180)
       assert state()['detail'] and state()['n']==1 and ev("game.style.touchAction==='none'")
       cycle("detail")
       assert state()['n']==1
    x,y=point(360,620)
    session.send('Input.dispatchTouchEvent',dict(type='touchStart',touchPoints=[dict(x=x,y=y)]))
    wait(610);assert state()['stretch']>.18;shot('hold')
    session.send('Input.dispatchTouchEvent',dict(type='touchEnd',touchPoints=[]));wait(160)
    assert state()['soft']==1
    if host and lev==0:
     session.send('Input.dispatchTouchEvent',dict(type='touchStart',touchPoints=[dict(x=x,y=y)]))
     wait(60);ev("life({type:'hide',visible:false})")
     session.send('Input.dispatchTouchEvent',dict(type='touchEnd',touchPoints=[]))
     assert ev("tracks.every(a=>a.paused)") and state()['soft']==1
     cycle("detail")
     assert state()['soft']==1
    tap(360,550);tap(360,550);assert state()['won']
    shot('win');tap(360,1050)
   assert state()['level']==0 and not state()['n'] and not state()['soft']
   assert ev('[0,1,2].every(i=>played.includes(i)&&tracks[i].duration>0)')
   if host:assert ev('readyCalls===1&&peak===1&&jobs.size===1')
   assert not err,err
   print('PASS',flush=True);p.close()
 b.close()
