from pathlib import Path
import base64,re
import subprocess,sys
subprocess.run([sys.executable,"preflight.py"],check=True)
root=Path('mobile')
js=(root/'main.js').read_text(encoding='utf8')
js=re.sub(r'import .*?from [^;\n]+;?', '',js)
js=re.sub(r'import\(["\x27]./scenes/detail.js["\x27]\)', 'Promise.resolve({trace:sweep})',js)
js=re.sub(r'offline\s*=\s*false','offline=true',js)
assert js.count('const ready = dy.deferFeedReady();') == 1
js=js.replace('const ready = dy.deferFeedReady();','const ready = () => {};')
for file in ('feed','detail'):
 js=(root/'scenes'/(file+'.js')).read_text(encoding='utf8').replace('export ','').replace('function trace','function sweep')+'\n'+js
for name in ('snap','steam','film'):
 a='assets/'+name+'.mp3'
 js=js.replace(a,'data:audio/mpeg;base64,'+base64.b64encode((root/a).read_bytes()).decode())
h=(root/'index.html').read_text(encoding='utf8').replace('<script src="douyin-interact-bridge-sdk.js"></script>','').replace('<script type="module" src="main.js"></script>','<script>\n'+js+'\n</script>')
assert 'import(' not in h and '<script src=' not in h and h.count('data:audio/mpeg')==3
Path('strawberry.html').write_text(h,encoding='utf8')
