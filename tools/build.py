"""Produce one portable HTML file. No network requests, even when launched via file://."""
from pathlib import Path
import json,base64
ss=Path('vendor/sprite-stacking')
lib=(ss/'skills/sprite-stacking/scripts/runtime.js').read_text('utf8').replace('export ','')
manifest=Path('assets/rig.json').read_text('utf8')
strips={part['slices'] for part in json.loads(manifest)['parts']}
images={f.stem: 'data:image/png;base64,'+base64.b64encode(f.read_bytes()).decode()
        for f in sorted(Path('assets').glob('*.png'))
        if not f.name.endswith('_slices.png') or f.name in strips}
js='const SS=(()=>{\n/*'+(ss/'LICENSE').read_text('utf8')+'*/\n'+lib+'\nreturn {decodeStripVolume,createStage,composeHierarchy,drawVolumeInverse,makeLight,packRgba,rotAxis,mul3,mulVec3,applyOutlines}})();\n'
js+='const maps='+json.dumps(images)+', rig='+manifest+';\n'
js+='\n'.join(f.read_text('utf8') for f in sorted(Path('src').glob('*.js')))
html=Path('src/template.html').read_text('utf8').replace('/*CSS*/',Path('src/ui.css').read_text('utf8')).replace('/*JS*/',js)
Path('index.html').write_text(html,'utf8')
