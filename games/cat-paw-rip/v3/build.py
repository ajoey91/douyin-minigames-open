from pathlib import Path
import base64,re
p=Path('mobile')
h=(p/'index.html').read_text().replace('<script src="douyin-interact-bridge-sdk.js"></script>','')
js=(p/'main.js').read_text()
js=re.sub("import .*?from [^;\\n]+;?",'',js)
js=re.sub(r'offline\s*=\s*false','offline=true',js)
js=re.sub(r'import\(["\x27]./scenes/detail.js["\x27]\)', 'Promise.resolve({dragPaper:dragLocal})', js)
for file in ['feed','detail']:
 js=(p/'scenes'/(file+'.js')).read_text().replace('export ','').replace('dragPaper','dragLocal')+'\n'+js
for name in ['cats.jpg','paw.png','scratch.mp3','rip.mp3','pop.mp3']:
 a=p/'assets'/name
 if not a.is_file():
  raise SystemExit(f'Missing {a}. See README.md')
 typ={'.mp3':'audio/mpeg','.png':'image/png','.jpg':'image/jpeg'}[a.suffix]
 js=js.replace('assets/'+a.name,'data:'+typ+';base64,'+base64.b64encode(a.read_bytes()).decode())
assert 'import(' not in js and 'from "./scenes' not in js
Path('猫爪撕撕乐-手机试玩.html').write_text(h.replace('<script type="module" src="main.js"></script>','<script>\n'+js+'\n</script>'))
