"""Local-only touch regression. Host API is simulated, not an official SDK."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path.cwd()
probe="""window.readState=()=>({level,slide,detail,phase,done,total:cells.length,mute,waiting,flash,S,X,Y,selected,pendingCount,
 red:cells.filter(b=>b.at>=0&&'rd'.includes(b.t)).length,
 center:cells.some(b=>b.x===360&&b.y===560&&b.at>=0),
 reservedCell:cells.some(b=>b.x===440&&b.y===720&&b.at>=0),
 row520:cells.filter(b=>b.y===520&&b.at>=0).length,
 row560:cells.filter(b=>b.y===560&&b.at>=0).length})"""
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
    p.goto((root/'strawberry.html').as_uri())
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
   swipe([(380,1060),(380,830),(380,430)])
   swipe([(340,470),(340,560),(340,710)])
   assert not state()['detail'] and not state()['done'] and ev("getComputedStyle(game).touchAction==='pan-y'")
   tap(440,720)
   assert state()['flash']>0 and state()['done']==0 and not ev('played.length')
   reserved=state()['pendingCount'];assert reserved==1
   tap(370,1050)
   if host:
    tap(370,1050);swipe([(100,500),(520,500)])
    assert ev('calls===1&&readyCalls===1&&!played.length') and not state()['detail']
    ev("life({type:'scene',scene:'detail',visible:true})");wait(180)
   assert state()['detail'] and ev("game.style.touchAction==='none'")
   assert abs(point(360,560)[0]-w/2)<0.51
   inherited=state()['done'];assert inherited==reserved and state()['reservedCell']
   shot('start')
   tap(216,1060);assert state()['selected']=='r'
   shot('color')
   red=state()['red']
   tap(360,320);assert state()['done']==inherited
   # Yellow cell surrounded by red neighbors must not paint any of them.
   tap(400,560);assert state()['done']==inherited and state()['red']==red
   tap(200,560);assert state()['done']==inherited+1 and state()['red']==red+1
   tap(90,1060);assert state()['selected']=='auto'
   if not host:
    tap(606,61);assert state()['mute'];ev('played.length=0')
    tap(360,560);assert state()['done']==inherited+2 and not ev('played.length')
    tap(606,61);assert not state()['mute']
   assert not state()['slide']
   count=state()['done'];swipe([(80,520),(640,520)])
   assert state()['done']==count+1
   tap(335,60);assert state()['slide']
   before=state()['done']
   swipe([(80,520),(640,520)])
   n=state()['done'];assert n==before+14 and state()['row520']==15
   shot('progress')
   if host:
    assert ev('vibes>0')
    ev("life({type:'scene',scene:'feed',visible:true})");wait(130)
    assert ev("game.style.touchAction==='pan-y'&&tracks.every(a=>a.paused)")
    ev("life({type:'scene',scene:'detail',visible:true})");wait(140)
    assert state()['done']==n
   points=[]
   for j in range(15):
    points.extend([(x,280+40*j) for x in ([80,640] if j%2==0 else [640,80])])
   swipe(points)
   a=state();print('filled',a['done'],a['total'],flush=True)
   assert a['phase']=='iron' and a['done']==a['total']
   shot('iron');tap(360,1060)
   if os.environ.get('SHOTS'):
    wait(210);shot('heat')
   p.wait_for_function("readState().phase==='film'",timeout=8000)
   shot('film')
   tap(530,800);assert state()['phase']=='film'
   swipe([(530,800),(530,760)]);assert state()['phase']=='film'
   swipe([(530,800),(530,420),(530,800)]);assert state()['phase']=='film'
   if w==360:tap(360,1060)
   else:swipe([(530,800),(530,704),(530,585),(530,420)])
   shot('peel')
   p.wait_for_function("readState().phase==='won'",timeout=8000)
   shot('win');assert ev('[0,1,2].every(i=>played.includes(i)&&tracks[i].duration>0)')
   tap(155,1060);assert state()['done']==0 and state()['phase']=='fill'
   p.touchscreen.tap(w/2,point(360,560)[1]);wait(120)
   assert state()['done']==1 and state()['center']
   tap(360,560);assert state()['done']==1 and state()['center']
   swipe([(80,560),(710,560)])
   assert state()['row560']==15 and state()['done']==15
   tap(190,60);assert not state()['slide']
   tap(335,60);assert state()['slide']
   if state()["level"]==0:
    for lev in range(6):
     assert state()['level']==lev
     swipe(points)
     assert state()['phase']=='iron',state()
     shot('stage'+str(lev))
     tap(360,1060);p.wait_for_function("readState().phase==='film'")
     tap(360,1060);p.wait_for_function("readState().phase==='won'")
     tap(480,1060);assert state()['done']==0
    assert state()['level']==0
   if host:assert ev('readyCalls===1')
   assert not err,err
   print('PASS',flush=True);p.close()
 b.close()
