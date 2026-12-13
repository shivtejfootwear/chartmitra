# Builds models/props4.js: military base, police/army helicopters, tank, APCs, trucks, winter set, jungle plants,
# duck pond, submarine. Shuriken Studio free models (use in projects allowed) + the user's textured GLBs.
# Vertex-colour packs like the other props; vehicles keep spinning/turning parts with pivots.
import sys, os, json, struct, glob, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import common2 as C
from build3funcs import gather, srgb
OUT = sys.argv[1]; SH = '/tmp/sh/'
def load(p):
    b = open(p, 'rb').read(); l = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + l]); off = 20 + l; bl = struct.unpack('<I', b[off:off + 4])[0]
    C.RK = os.path.dirname(p) + '/'; return j, b[off + 8:off + 8 + bl]
def roots(j):
    sc = j['scenes'][j.get('scene', 0)]['nodes']
    if len(sc) == 1 and j['nodes'][sc[0]].get('children'): return j['nodes'][sc[0]]['children']
    return sc
def sub(j, i):
    out = [i]
    for c in j['nodes'][i].get('children', []): out += sub(j, c)
    return out
NAVY, WHITE, BLACK, DGREY = [0.06, 0.1, 0.24], [0.9, 0.91, 0.93], [0.07, 0.07, 0.08], [0.2, 0.21, 0.23]
def colfn(over):
    def f(name, base):
        if name in over: return over[name], 0
        if 'glass' in name.lower(): return [0.06, 0.1, 0.14], C.GLASS
        return srgb(base), 0
    return f
def grab(g, nodes, over, bake, cell):
    return gather(g, nodes, colfn(over), cell=cell, bake=bake)
OUTD, META = {}, {}
def norm_tf(P, scale, target):
    lo, hi = P.min(0), P.max(0)
    s = scale if scale else target / max(hi[0] - lo[0], hi[2] - lo[2])
    off = np.array([-(lo[0] + hi[0]) / 2, -lo[1], -(lo[2] + hi[2]) / 2]); return s, off
def add(key, P, N, Cc):
    OUTD[key] = C.pack(P, N, Cc); print(key, OUTD[key]['size'], len(P) // 3, 'tris', file=sys.stderr)
def rawsize(g, nodes):
    P, _, _ = grab(g, nodes, {}, False, None); return float(max(P.max(0) - P.min(0)))
def whole(key, f, scale=None, target=None, over={}, bake=False, cell=None, yaw=0, cellm=0.28):
    g = load(SH + f); j = g[0]; nodes = sum([sub(j, i) for i in roots(j)], [])
    rs = rawsize(g, nodes); k = scale if scale else target / rs  # metres per raw unit (approx)
    P, N, Cc = grab(g, nodes, over, bake, cellm / k)
    if yaw: c, s = np.cos(yaw), np.sin(yaw); R = np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]]); P = P @ R.T; N = N @ R.T
    s, off = norm_tf(P, scale, target); add(key, (P + off) * s, N, Cc); return s
def split(prefix, f, scale, names=None, over={}):
    g = load(SH + f); j = g[0]
    for i in roots(j):
        nm = j['nodes'][i].get('name', 'x')
        if names and nm not in names: continue
        P, N, Cc = grab(g, sub(j, i), over, False, 0.16 / scale)
        if not len(P): continue
        s, off = norm_tf(P, scale, None); add(prefix + '_' + nm.lower(), (P + off) * s, N, Cc)
def parts(key, f, scale, groups, over={}, pivots={}):
    """groups: {part: [root names]}; everything else -> body. pivot: 'centre' (rotors) or 'base' (turrets)"""
    g = load(SH + f); j = g[0]; allr = roots(j); taken = {}
    for p, names in groups.items():
        for i in allr:
            if j['nodes'][i].get('name') in names: taken[i] = p
    every = sum([sub(j, i) for i in allr], [])
    Pall, _, _ = grab(g, every, over, False, None); s, off = norm_tf(Pall, scale, None)
    body = sum([sub(j, i) for i in allr if i not in taken], [])
    P, N, Cc = grab(g, body, over, False, 0.1 / scale); add(key + '_body', (P + off) * s, N, Cc); META[key] = {'size': ((Pall.max(0) - Pall.min(0)) * s).round(2).tolist(), 'parts': {}}
    for p in groups:
        nodes = sum([sub(j, i) for i in allr if taken.get(i) == p], [])
        if not nodes: continue
        P, N, Cc = grab(g, nodes, over, False, None); P = (P + off) * s; lo, hi = P.min(0), P.max(0)
        piv = np.array([(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2 if pivots.get(p) == 'centre' else lo[1], (lo[2] + hi[2]) / 2])
        add(key + '_' + p, P - piv, N, Cc); META[key]['parts'][p] = piv.round(3).tolist()
MB, WW = 'military-base/', 'winter-wonderland/'
S = 0.3
POLICE = {'OliveDrab': NAVY, 'SandTan': WHITE, 'SafetyYellow': [0.95, 0.8, 0.15]}
SWAT = {'PaintOlive': BLACK, 'PaintSand': DGREY, 'Cream': WHITE, 'PaintYellow': [0.9, 0.9, 0.92], 'Stone': DGREY}
# --- aircraft and armour (moving parts)
parts('heli_army', MB + 'army-transport-helicopter.glb', S, {'rotor': ['MainRotor'], 'tail': ['TailRotor']}, {}, {'rotor': 'centre', 'tail': 'centre'})
parts('heli_police', MB + 'army-transport-helicopter.glb', S, {'rotor': ['MainRotor'], 'tail': ['TailRotor']}, POLICE, {'rotor': 'centre', 'tail': 'centre'})
parts('tank', MB + 'low-poly-battle-tank.glb', S, {'turret': ['Turret']}, {}, {})
parts('apc_army', MB + 'armoured-personnel-carrier.glb', S, {'turret': ['Turret']}, {}, {})
parts('apc_swat', MB + 'armoured-personnel-carrier.glb', S, {'turret': ['Turret']}, SWAT, {})
whole('truck_army', MB + 'army-cargo-truck.glb', S, cellm=0.12); whole('car_army', MB + 'army-utility-car.glb', S, cellm=0.1)
# --- the user's textured models (single mesh): baked to vertex colours, trimmed
whole('heli_attack', '8fd3090b-attack-helicopter.glb', target=16, bake=True, cellm=0.3)
whole('heli_ambulance', 'bfedfdd3-air-ambulance-helicopter.glb', target=13, bake=True, cellm=0.26)
whole('heli_transport2', 'e6204ec0-military-transport-helicopter.glb', target=18, bake=True, cellm=0.34)
whole('apc_tex', 'abb8d142-armored-personnel-carrier.glb', target=7.5, bake=True, cellm=0.2)
whole('submarine', '0054d071-black-military-submarine.glb', target=48, bake=True, cellm=0.9)
# --- military base
for nm in ['army-command-hq', 'army-barracks-block', 'army-mess-hall', 'base-armory', 'military-aircraft-hangar', 'sandbagged-lookout-tower', 'military-base-checkpoint', 'army-helipad',
           'field-hospital-tent', 'army-command-tent-camp', 'radar-station-outpost', 'military-shooting-range', 'army-obstacle-course', 'earth-mound-bunker', 'military-supply-crates', 'military-base-barriers']:
    whole('mb_' + nm.replace('-', '_'), MB + nm + '.glb', S)
split('mb_sand', MB + 'sandbag-defence-walls.glb', S); split('mb_fence', MB + 'military-perimeter-fence-set.glb', S)
# --- winter
for nm in ['frozen-winter-lake', 'ice-cave-entrance', 'winter-campsite', 'winter-ridge-viewpoint', 'frozen-stone-ruins', 'frozen-ice-tower', 'low-poly-ice-bridge', 'frozen-tree-arch', 'snowy-sledding-hill',
           'ice-sculpture-set', 'low-poly-polar-bear', 'low-poly-winter-wolf', 'low-poly-winter-moose', 'arctic-fox-and-snowy-owl', 'seal-and-walrus-floes', 'frozen-cliff-waterfall', 'winter-stream-crossing',
           'low-poly-ice-throne', 'ice-crystal-set', 'low-poly-icicle-set', 'snowy-cliff-kit']:
    whole('ww_' + nm.replace('-', '_'), WW + nm + '.glb', S)
whole('ww_peak', WW + 'snowy-mountain-peak.glb', S * 1.6)
split('ww_tree', WW + 'snowy-pine-tree-set.glb', S); split('ww_shrub', WW + 'frosted-shrub-set.glb', S); split('ww_snow', WW + 'low-poly-snow-drift-set.glb', S)
# --- jungle + park
split('jg', '931e4898-jungle-tree-set.glb', S); split('jp', '10640457-jungle-temple-plants.glb', S)
# weapons sampler (grenade, knife) and the CC-BY F-16 (Jeyhun1985, Sketchfab) - parked jets at the airport
whole('grenade', 'grenade.glb', target=0.065, bake=True, cellm=0.005)
whole('knife', 'knife.glb', target=0.3, bake=True, cellm=0.008)
whole('jet', 'f16.glb', target=15, bake=True, cellm=0.3)
whole('duck_pond', '3cc68a3e-low-poly-duck-pond.glb', 0.6)
s = 'window.KM_ASSETS = window.KM_ASSETS || {}; window.KM_ASSETS.props4 = ' + json.dumps(OUTD, separators=(',', ':')) + '; window.KM_ASSETS.props4meta = ' + json.dumps(META) + ';\n'
open(OUT + '/props4.js', 'w').write(s); print('props4.js', len(s) // 1024, 'KB', file=sys.stderr)
