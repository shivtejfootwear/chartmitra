import sys, os, json, base64, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import common2 as C
from build3funcs import gather, srgb
OUT = sys.argv[1]; BASE = [d for d in __import__('glob').glob('/tmp/a3/arsenal*/RetroFleshed*')][0] + '/models/lod1/'
def gl_load(p):
    j = json.load(open(p)); b = open(os.path.join(os.path.dirname(p), j['buffers'][0]['uri']), 'rb').read(); return j, b
G = {'gun_pistol': 'firearms_pistols_iconic_modern/gun_pistol_glock_17', 'gun_rifle': 'firearms_rifles_assault_iconic/gun_rifle_ak47_akm', 'gun_sniper': 'firearms_snipers_modern_heavy/gun_sniper_ai_awm'}
OUTD = {}
for key, path in G.items():
    p = BASE + path + '_LOD1.gltf'; g = gl_load(p); j = g[0]; C.RK = os.path.dirname(p) + '/'
    world = C.nodes_world(j); sock = {n['name']: world(i)[:3, 3] for i, n in enumerate(j['nodes']) if n.get('name', '').startswith('Socket_')}
    nodes = [i for i, n in enumerate(j['nodes']) if 'mesh' in n and 'Ammo_Visible' not in n.get('name', '')]
    P, N, Cc = gather(g, nodes, lambda n, b: (srgb(b), 0), bake=True)
    grip = sock.get('Socket_Grip', np.zeros(3)); P = P - grip; P[:, 0] *= -1; P[:, 2] *= -1; N[:, 0] *= -1; N[:, 2] *= -1
    P = P.reshape(-1, 3, 3)[:, ::-1].reshape(-1, 3); N = N.reshape(-1, 3, 3)[:, ::-1].reshape(-1, 3); Cc = Cc.reshape(-1, 3, 4)[:, ::-1].reshape(-1, 4)  # keep winding after the turn? (rotation keeps it; undo the reverse)
    P = P.reshape(-1, 3, 3)[:, ::-1].reshape(-1, 3); N = N.reshape(-1, 3, 3)[:, ::-1].reshape(-1, 3); Cc = Cc.reshape(-1, 3, 4)[:, ::-1].reshape(-1, 4)
    mz = sock.get('Socket_Muzzle', np.zeros(3)) - grip; d = C.pack(P, N, Cc); d['muzzle'] = [round(-mz[0], 3), round(mz[1], 3), round(-mz[2], 3)]; OUTD[key] = d
    print(key, d['size'], 'muzzle', d['muzzle'], len(P) // 3, 'tris', file=sys.stderr)
s = 'window.KM_ASSETS = window.KM_ASSETS || {}; window.KM_ASSETS.props3 = ' + json.dumps(OUTD, separators=(',', ':')) + ';\n'; open(OUT + '/guns.js', 'w').write(s); print('guns.js', len(s), file=sys.stderr)
