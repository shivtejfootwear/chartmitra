# models/kenney.js - Kenney Car Kit (20 vehicles + karts, street cones, crash debris) and
# Kenney Furniture Kit (140 items for building interiors). Both CC0 1.0, www.kenney.nl
import sys, os, json, struct, glob, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import common2 as C
from build3funcs import gather, srgb

OUT = '/home/claude/chartmitra/app/src/main/assets/3d/models/kenney.js'
CAR = glob.glob('/tmp/kk/car/**/GLB format/', recursive=True)[0]
FUR = os.path.dirname(sorted(glob.glob('/tmp/kk/furn/**/*.glb', recursive=True))[0]) + '/'


def load(p):
    b = open(p, 'rb').read(); l = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + l]); off = 20 + l
    bl = struct.unpack('<I', b[off:off + 4])[0]; C.RK = os.path.dirname(p) + '/'; return j, b[off + 8:off + 8 + bl]


def roots(j):
    sc = j['scenes'][j.get('scene', 0)]['nodes']
    if len(sc) == 1 and j['nodes'][sc[0]].get('children') and 'mesh' not in j['nodes'][sc[0]]: return j['nodes'][sc[0]]['children']
    return sc


def sub(j, i):
    out = [i]
    for c in j['nodes'][i].get('children', []): out += sub(j, c)
    return out


def colf(name, base):
    n = (name or '').lower()
    if 'glass' in n or 'window' in n: return [0.07, 0.11, 0.16], C.GLASS
    return srgb(base), 0


colf.post = None
GLASSY = {'window', 'glass', 'windscreen'}

# ---------- cars ----------
# key: (file, length in metres, is a wheel steerable at the front)
CARS = {
    'k_sedan': ('sedan', 4.4), 'k_sedan_sport': ('sedan-sports', 4.5), 'k_hatch_sport': ('hatchback-sports', 4.1),
    'k_suv': ('suv', 4.8), 'k_suv_lux': ('suv-luxury', 5.0), 'k_van': ('van', 5.1), 'k_taxi': ('taxi', 4.5),
    'k_police': ('police', 4.8), 'k_ambulance': ('ambulance', 5.6), 'k_firetruck': ('firetruck', 7.4),
    'k_garbage': ('garbage-truck', 7.0), 'k_delivery': ('delivery', 5.2), 'k_delivery_flat': ('delivery-flat', 5.2),
    'k_truck': ('truck', 7.8), 'k_truck_flat': ('truck-flat', 7.6), 'k_tractor': ('tractor', 4.2),
    'k_tractor_shovel': ('tractor-shovel', 4.6), 'k_tractor_police': ('tractor-police', 4.2),
    'k_race': ('race', 4.6), 'k_race_future': ('race-future', 4.7),
}
VEH, FURN, FMETA, STREET = {}, {}, {}, {}


def pk(P, N, Cc):
    return C.pack(P, N, Cc)


for key, (f, L) in CARS.items():
    g = load(CAR + f + '.glb'); j = g[0]; rs = roots(j)
    named = {j['nodes'][i].get('name', ''): i for i in rs}
    whl = [n for n in named if n.startswith('wheel')]
    body_nodes = sum([sub(j, named[n]) for n in named if not n.startswith('wheel')], [])
    Pb, Nb, Cb = gather(g, body_nodes, colf)
    allP, _, _ = gather(g, sum([sub(j, i) for i in rs], []), colf)
    lo, hi = allP.min(0), allP.max(0)
    s = L / (hi[2] - lo[2])                                   # metres per raw unit
    off = np.array([-(lo[0] + hi[0]) / 2, -lo[1], -(lo[2] + hi[2]) / 2])
    ent = {'body': pk((Pb + off) * s, Nb, Cb), 'wheels': [], 'size': ((hi - lo) * s).round(3).tolist(), 'def': None,
           'src': 'Kenney Car Kit (CC0)'}
    for n in whl:
        Pw, Nw, Cw = gather(g, sub(j, named[n]), colf)
        if not len(Pw): continue
        wl, wh = Pw.min(0), Pw.max(0); ctr = (wl + wh) / 2
        c = ((ctr + off) * s).round(3).tolist(); r = float((wh[1] - wl[1]) / 2 * s)
        ent['wheels'].append({'m': pk((Pw - ctr) * s, Nw, Cw), 'c': c, 'f': 1 if 'front' in n else 0, 'r': round(r, 3)})
    ent['wheels'].sort(key=lambda w: (-w['f'], w['c'][0]))
    VEH[key] = ent
    print(key, ent['size'], len(ent['wheels']), 'wheels', file=sys.stderr)

# ---------- street dressing from the same kit ----------
for nm, tgt in [('cone', 0.55), ('cone-flat', 0.5), ('box', 0.9), ('debris-tire', 0.65), ('debris-door', 1.1),
                ('debris-bumper', 1.6), ('debris-spoiler-a', 1.3), ('debris-plate-a', 0.9), ('debris-drivetrain', 1.4)]:
    g = load(CAR + nm + '.glb'); j = g[0]; nodes = sum([sub(j, i) for i in roots(j)], [])
    P, N, Cc = gather(g, nodes, colf)
    lo, hi = P.min(0), P.max(0); s = tgt / max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2])
    off = np.array([-(lo[0] + hi[0]) / 2, -lo[1], -(lo[2] + hi[2]) / 2])
    STREET['st_' + nm.replace('-', '_')] = pk((P + off) * s, N, Cc)

# ---------- furniture: every GLB, real-world scale from the kit's own units ----------
FS = 1.0   # Kenney furniture kit is already roughly 1 unit = 1 metre
for p in sorted(glob.glob(FUR + '*.glb')):
    nm = os.path.basename(p)[:-4]
    g = load(p); j = g[0]; nodes = sum([sub(j, i) for i in roots(j)], [])
    try:
        P, N, Cc = gather(g, nodes, colf)
    except Exception as e:
        print('skip', nm, e, file=sys.stderr); continue
    if not len(P): continue
    lo, hi = P.min(0), P.max(0)
    off = np.array([-(lo[0] + hi[0]) / 2, -lo[1], -(lo[2] + hi[2]) / 2])
    FURN['fn_' + nm] = pk((P + off) * FS, N, Cc)
    FMETA[nm] = ((hi - lo) * FS).round(3).tolist()

js = ('window.KM_ASSETS = window.KM_ASSETS || {};\n'
      'window.KM_ASSETS.vehicles = Object.assign(window.KM_ASSETS.vehicles || {}, ' + json.dumps(VEH, separators=(',', ':')) + ');\n'
      'window.KM_ASSETS.props5 = ' + json.dumps(dict(list(FURN.items()) + list(STREET.items())), separators=(',', ':')) + ';\n'
      'window.KM_ASSETS.furnmeta = ' + json.dumps(FMETA, separators=(',', ':')) + ';\n')
open(OUT, 'w').write(js)
print('kenney.js', len(js) // 1024, 'KB |', len(VEH), 'vehicles,', len(FURN), 'furniture,', len(STREET), 'street', file=sys.stderr)
