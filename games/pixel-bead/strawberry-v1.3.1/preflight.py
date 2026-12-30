"""Conservative source checks for this project's mobile template."""
import re, sys
from pathlib import Path

def audit(js, files):
    errors=[]
    ready='const ready = dy.deferFeedReady();'
    if js.count(ready)!=1 or js.count('deferFeedReady')!=1 or not js.startswith(ready,js.find(ready)) or js.find(ready)>js.find('function '):
        errors.append('Use the synchronous top-level ready declaration from TEMPLATE.md')
    frame=r'render\(\);\s*if\s*\(!sent\)\s*\{\s*sent\s*=\s*true;\s*ready\(\);\s*\}'
    if not re.search(frame,js) or js.count('ready();')!=1:
        errors.append('Notify once after interactive render')
    for file,source in files.items():
        if re.search(r"""(?:\.\s*|\[\s*['"])(?:clip|isPointInPath|isPointInStroke)\b""",source):
            errors.append(str(file)+' uses a filtered Canvas API')
    return errors

def verify():
    root=Path(sys.argv[1] if len(sys.argv)>1 else 'mobile')
    files={p:p.read_text(encoding='utf8') for p in root.rglob('*') if p.suffix in ('.js','.mjs','.html') and p.name!='douyin-interact-bridge-sdk.js'}
    js=files[root/'main.js']
    errors=audit(js,files)
    if errors:sys.exit('\n'.join(errors))
    for old,new in [('dy.deferFeedReady()', 'host?.deferFeedReady()'),('ready();','ready?.();'),('render();','')]:
        if not audit(js.replace(old,new),files):sys.exit('Regression missed: '+new)
    for bad in ['g.clip()', 'ctx["clip"]()', 'ctx?.isPointInPath(x,y)']:
        if not audit(js,{'scene.js':bad}):sys.exit('Regression missed: '+bad)
    print('PASS local mobile template checks and 6 negative cases')
if __name__=='__main__':verify()
