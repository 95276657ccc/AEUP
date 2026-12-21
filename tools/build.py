"""Produce one portable HTML file. No network requests, even when launched via file://."""
from pathlib import Path
import json,base64
ss=Path('vendor/sprite-stacking')
lib=(ss/'skills/sprite-stacking/scripts/runtime.js').read_text('utf8').replace('export ','')
rigs=[]
images={}
def pack(path):
    key=path.relative_to('assets').with_suffix('').as_posix()
    images[key]='data:image/png;base64,'+base64.b64encode(path.read_bytes()).decode()
    return key
for path in sorted(Path('assets').glob('*.png')):
    if not path.name.endswith('_slices.png'):
        pack(path)
for spec in json.loads(Path('assets/fleet.json').read_text('utf8'))['models']:
    rig_path=Path('assets')/spec['rig']
    model=json.loads(rig_path.read_text('utf8'))
    for part in model['parts']:
        part['image']=pack(rig_path.parent/part['slices'])
    rigs.append(model)
js='const SS=(()=>{\n/*'+(ss/'LICENSE').read_text('utf8')+'*/\n'+lib+'\nreturn {decodeStripVolume,createStage,composeHierarchy,drawVolumeInverse,makeLight,packRgba,rotAxis,mul3,mulVec3,applyOutlines}})();\n'
js+='const maps='+json.dumps(images)+', rigs='+json.dumps(rigs)+';\n'
js+='const goWav="'+base64.b64encode(Path('assets/go.wav').read_bytes()).decode()+'";\n'
js+='\n'.join(f.read_text('utf8') for f in sorted(Path('src').glob('*.js')))
css='\n'.join(Path('src',name+'.css').read_text('utf8') for name in ['ui','club','results'])
html=Path('src/template.html').read_text('utf8').replace('/*CSS*/',css).replace('/*JS*/',js)
Path('index.html').write_text(html,'utf8')
