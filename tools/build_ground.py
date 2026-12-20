# ground.js - real PBR material array (albedo 512 + normal 256) and the four sky photos.
# Sources: Poly Haven (CC0), ambientCG (CC0), Megascans, all supplied by the app owner.
import base64, os, sys, json

OUT = '/home/claude/chartmitra/app/src/main/assets/3d/models/ground.js'
T = '/tmp/tex/out/'
S = '/tmp/tex/sky/'
LAYERS = ['0grass', '1dirt', '2rock', '3sand', '4snow', '5pave', '6facA', '7facB', '8wood', '9fab']
SKIES = ['day', 'eve', 'night', 'indoor']


def u(p):
    with open(p, 'rb') as f:
        return 'data:image/jpeg;base64,' + base64.b64encode(f.read()).decode()


col = [u(T + k + '_c.jpg') for k in LAYERS]
nrm = [u(T + k + '_n.jpg') for k in LAYERS]
sky = {k: u(S + k + '.jpg') for k in SKIES}
obj = {'n': len(LAYERS), 'w': 512, 'nw': 256, 'names': [k[1:] for k in LAYERS], 'col': col, 'nrm': nrm, 'sky': sky}
js = 'window.KM_ASSETS = window.KM_ASSETS || {}; window.KM_ASSETS.ground = ' + json.dumps(obj, separators=(',', ':')) + ';\n'
open(OUT, 'w').write(js)
print('ground.js', len(js) // 1024, 'KB', obj['names'], file=sys.stderr)
