# Builds models/kit.js: buildings for the new districts, assembled from Quaternius Downtown City MegaKit and
# Medieval Village MegaKit (both CC0). Each prefab = one merged mesh (LOD0 + simplified LOD1), textures go in one array.
# usage: python3 build_kit.py <out_dir>
import sys, os, json, base64, io, glob, math, numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import common2 as C
OUT = sys.argv[1]
CITY = '/tmp/mk/city/Exports/glTF (Godot)/'; CTEX = '/tmp/mk/city/Textures/'
MED = '/tmp/mk/med/Medieval Village MegaKit[Standard]/glTF/'; MTEX = '/tmp/mk/med/Medieval Village MegaKit[Standard]/Textures/'
B64 = lambda a: base64.b64encode(np.ascontiguousarray(a).tobytes()).decode()
# texture layers
LAYERS = [('brick', CTEX + 'T_RedBrick_BaseColor.png'), ('trim', CTEX + 'T_Trim_BaseColor.png'), ('metal', CTEX + 'T_MetalConcrete_BaseColor.png'),
          ('concrete', CTEX + 'T_Concrete_BaseColor.png'), ('asphalt', CTEX + 'T_Concrete_Asphalt_BaseColor.png'), ('slate', CTEX + 'T_RoofSlate_BaseColor.png'),
          ('orn', CTEX + 'T_Ornaments_BaseColor.png'), ('int1', CTEX + 'T_lit_interior_1.png'), ('int2', CTEX + 'T_lit_interior_2.png'), ('intd', CTEX + 'T_dark_interior.png'),
          ('dirt', CTEX + 'T_Dirt_BaseColor.png'), ('plaster', MTEX + 'T_Plaster_BaseColor.png'), ('wood', MTEX + 'T_WoodTrim_BaseColor.png'), ('tiles', MTEX + 'T_RoundTiles_BaseColor.png'),
          ('uneven', MTEX + 'T_UnevenBrick_BaseColor.png'), ('rock', MTEX + 'T_RockTrim_BaseColor.png'), ('mbrick', MTEX + 'T_Brick_BaseColor.png'), ('mred', MTEX + 'T_RedBrick_BaseColor.png')]
LI = {k: i for i, (k, _) in enumerate(LAYERS)}
WIN = 32  # flag: window glass over a fake room
SOLID = 255
# material -> (layer, tint rgb 0..2, flags)
MAT = {'MI_RedBrick': ('brick', (1, 1, 1)), 'MI_RedBrick_Pale': ('brick', (1.35, 1.22, 1.08)), 'MI_Trim': ('trim', (1, 1, 1)), 'MI_Trim_Dark': ('trim', (0.36, 0.37, 0.4)),
       'MI_Trim_Green': ('trim', (0.55, 0.82, 0.62)), 'MI_Trim_MetalConcrete': ('metal', (1, 1, 1)), 'MI_Concrete': ('concrete', (1, 1, 1)), 'MI_Asphalt': ('asphalt', (1, 1, 1)),
       'MI_Roof_Slate': ('slate', (1, 1, 1)), 'MI_Ornaments': ('orn', (1, 1, 1)), 'MI_Dirt': ('dirt', (1, 1, 1)),
       'MI_FakeInterior': ('int1', (1, 1, 1), WIN), 'MI_FakeInterior_1': ('int1', (1, 1, 1), WIN), 'MI_FakeInterior_2': ('int2', (1, 1, 1), WIN), 'MI_FakeInterior_3': ('int1', (0.9, 0.95, 1.1), WIN), 'MI_FakeInterior_4': ('intd', (1, 1, 1), WIN),
       'MI_Plaster': ('plaster', (1, 1, 1)), 'MI_WoodTrim': ('wood', (1, 1, 1)), 'MI_WoodTrim_Wear': ('wood', (0.9, 0.9, 0.9)), 'MI_RoundTiles': ('tiles', (1, 1, 1)), 'MI_UnevenBrick': ('uneven', (1, 1, 1)),
       'MI_RockTrim': ('rock', (1, 1, 1)), 'MI_Brick': ('mbrick', (1, 1, 1)), 'MI_MetalOrnaments': ('metal', (0.45, 0.45, 0.5))}
SKIP = {'MI_Glass', 'MI_InteriorWall', 'MI_InteriorFloor', 'MI_InteriorRoof', 'MI_StreetDecals', 'MI_Vine', 'MI_WindowGlass'}
_cache = {}
def part(path):
    if path in _cache: return _cache[path]
    r = part_raw(path)
    if r is not None and len(r[4]) > 60:  # trim bevels on the busy modules; flat walls stay exact
        pf = Prefab.__new__(Prefab); pf.P, pf.N, pf.U, pf.C, pf.I, pf.n, pf.pl = [r[0]], [r[1]], [r[2]], [r[3]], [r[4]], len(r[0]), []
        m = pf.mesh(cell=0.07 if len(r[4]) < 5000 else 0.05, raw=True)
        if m is not None and len(m[4]) < len(r[4]): r = m
    _cache[path] = r; return r
def part_raw(path):
    """triangles of one glTF part: P(n,3) N UV col(rgba8) per vertex, I(m,3)"""
    j = json.load(open(path)); g = (j, open(os.path.join(os.path.dirname(path), j['buffers'][0]['uri']), 'rb').read()); world = C.nodes_world(j)
    Ps, Ns, Us, Cs, Is, base = [], [], [], [], [], 0
    for ni, n in enumerate(j['nodes']):
        if 'mesh' not in n: continue
        M = world(ni); R3 = M[:3, :3]; flip = np.linalg.det(R3) < 0
        for pr in j['meshes'][n['mesh']]['primitives']:
            mn = j['materials'][pr['material']]['name'] if 'material' in pr else ''
            if mn in SKIP or mn not in MAT: continue
            at = pr['attributes']; P = C.acc(g, at['POSITION']).astype(np.float64) @ R3.T + M[:3, 3]
            N = C.acc(g, at['NORMAL']).astype(np.float64) @ np.linalg.inv(R3) if 'NORMAL' in at else np.tile([0, 1, 0.], (len(P), 1))
            N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9)
            U = C.acc(g, at['TEXCOORD_0']).astype(np.float64) if 'TEXCOORD_0' in at else np.zeros((len(P), 2))
            I = C.acc(g, pr['indices']).reshape(-1, 3).astype(np.int64) if 'indices' in pr else np.arange(len(P)).reshape(-1, 3)
            if flip: I = I[:, ::-1]
            m = MAT[mn]; lay = LI[m[0]] | (m[2] if len(m) > 2 else 0); t = [int(min(255, round(v * 127.5))) for v in m[1]]
            Ps.append(P); Ns.append(N); Us.append(U); Cs.append(np.tile(t + [lay], (len(P), 1))); Is.append(I + base); base += len(P)
    return (np.vstack(Ps), np.vstack(Ns), np.vstack(Us), np.vstack(Cs), np.vstack(Is)) if Ps else None
PARTS = []  # part paths used, in order
class Prefab:
    def __init__(s): s.P, s.N, s.U, s.C, s.I, s.n, s.pl = [], [], [], [], [], 0, []
    def put(s, path, x, y, z, yaw=0.0, sx=1.0):
        p = part(path)
        if p is not None:
            if path not in PARTS: PARTS.append(path)
            s.pl.append([PARTS.index(path), round(x, 3), round(y, 3), round(z, 3), round(yaw, 4)])
        if p is None: return
        P, N, U, Cc, I = p; c, si = math.cos(yaw), math.sin(yaw); R = np.array([[c, 0, si], [0, 1, 0], [-si, 0, c]])
        Q = (P * [sx, 1, 1]) @ R.T + [x, y, z]; NN = (N * [1 / sx if sx else 1, 1, 1]) @ R.T
        s.P.append(Q); s.N.append(NN); s.U.append(U); s.C.append(Cc); s.I.append((I[:, ::-1] if sx < 0 else I) + s.n); s.n += len(P)
    def mesh(s, cell=None, raw=False):
        P = np.vstack(s.P); N = np.vstack(s.N); U = np.vstack(s.U); Cc = np.vstack(s.C); I = np.vstack(s.I)
        if cell:  # vertex clustering per material layer keeps colours apart
            out = Prefab()
            for lay in np.unique(Cc[:, 3]):
                sel = np.where(Cc[I[:, 0], 3] == lay)[0]
                if not len(sel): continue
                T = I[sel]; used = np.unique(T); rm = -np.ones(len(P), np.int64); rm[used] = np.arange(len(used))
                p2, n2, rep, t2 = C.decimate(P[used], N[used], U[used], None, cell, rm[T].reshape(-1))
                if not len(t2): continue
                out.P.append(p2); out.N.append(n2); out.U.append(U[used][rep]); out.C.append(np.tile(Cc[used][0], (len(p2), 1))); out.I.append(np.asarray(t2).reshape(-1, 3) + out.n); out.n += len(p2)
            if raw: return (np.vstack(out.P), np.vstack(out.N), np.vstack(out.U), np.vstack(out.C), np.vstack(out.I)) if out.P else None
            return out.mesh()
        lo = P.min(0); hi = P.max(0); q = np.round((P - lo) / np.maximum(hi - lo, 1e-6) * 65535).astype(np.uint16)
        big = len(P) >= 65535
        return {'lo': lo.round(3).tolist(), 'hi': hi.round(3).tolist(), 'p': B64(q), 'n': B64(np.round(N * 127).astype(np.int8)), 'uv': B64(np.clip(U, -60000, 60000).astype(np.float16)),
                'c': B64(Cc.astype(np.uint8)), 'i': B64(I.astype(np.uint32 if big else np.uint16)), 'i32': big, 'tris': int(len(I))}
# ---------- recipes ----------
def city_box(nx, nz, floors, style, door=True, seed=1):
    """rectangular building nx x nz modules (2 m), floors x 3 m. style: 'glass' | 'office' | 'brick' | 'police'"""
    rng = np.random.RandomState(seed); pf = Prefab(); W, D = nx * 2, nz * 2; H = floors * 3
    sides = [(0, D / 2, 0, nx), (math.pi, -D / 2, 0, nx), (math.pi / 2, W / 2, 1, nz), (-math.pi / 2, -W / 2, 1, nz)]  # yaw, offset, axis, count
    for yaw, off, ax, cnt in sides:
        for k in range(cnt):
            t = -cnt + 1 + k * 2  # module centre along the side
            x, z = (t, off) if ax == 0 else (off, -t if yaw > 0 else t)
            front = yaw == 0 and door and k == cnt // 2
            for f in range(floors):
                y = f * 3
                if style in ('glass', 'office'):
                    if f == 0: name = 'DoorFrame_Metal_Single' if front else 'Metal_FirstFloor_Window'
                    elif style == 'glass': name = 'Metal_FullWindow' if k % 3 != 2 else 'Metal_Plain_3'
                    else: name = 'Metal_FullWindow' if k % 2 == 0 else 'Metal_Plain_3'
                else:
                    if f == 0: name = 'DoorFrame_Trim' if front else ('Trim_FirstFloor_Window_001' if k % 2 == 0 or style == 'police' else 'Trim_FirstFloor_Wall')
                    else: name = 'Brick_Window_Square_Single' if (k + f) % 3 != 2 or style == 'police' else 'Brick_Plain_3'
                pf.put(CITY + name + '.gltf', x, y, z, yaw)
            if front and style in ('glass', 'office'): pf.put(CITY + 'Door_2.gltf', x + 0.5, 0, z, yaw)
            cor = 'Cornice_Metal_Center' if style in ('glass', 'office') else 'Cornice_Brick_Center'
            pf.put(CITY + cor + '.gltf', x, H, z, yaw)
    for cx, cz, yaw in [(W / 2, D / 2, 0), (-W / 2, D / 2, -math.pi / 2), (-W / 2, -D / 2, math.pi), (W / 2, -D / 2, math.pi / 2)]:
        for f in range(floors):
            if style in ('glass', 'office'): pf.put(CITY + ('Metal_Column_Bottom' if f == 0 else 'Metal_Column_Top' if f == floors - 1 else 'Metal_Column_Center') + '.gltf', cx, f * 3, cz, yaw)
            else: pf.put(CITY + ('Brick_CornerColumn_Bottom' if f == 0 else 'Brick_CornerColumn_Top' if f == floors - 1 else 'Brick_CornerColumn_Center') + '.gltf', cx, f * 3, cz, yaw)
    for ix in range(int(math.ceil(W / 4))):
        for iz in range(int(math.ceil(D / 4))):
            pf.put(CITY + 'Roof_4x4.gltf', -W / 2 + 2 + ix * 4 - max(0, (ix + 1) * 4 - W), H, -D / 2 + 2 + iz * 4 - max(0, (iz + 1) * 4 - D))
    for k in range(int(rng.randint(1, 4))):
        pf.put(CITY + 'Prop_ACUnit.gltf', (rng.rand() - 0.5) * (W - 3), H - 0.2, (rng.rand() - 0.5) * (D - 3), rng.randint(4) * math.pi / 2)
    return pf
def med_house(nx, nz, floors, wall='plaster', seed=1):
    """village house: nx x nz modules (2 m), 1-2 floors (3.12 m), round-tile gable roof"""
    rng = np.random.RandomState(seed); pf = Prefab(); W, D = nx * 2, nz * 2; FH = 3.12
    for yaw, off, ax, cnt in [(0, D / 2, 0, nx), (math.pi, -D / 2, 0, nx), (math.pi / 2, W / 2, 1, nz), (-math.pi / 2, -W / 2, 1, nz)]:
        for k in range(cnt):
            t = -cnt + 1 + k * 2; x, z = (t, off) if ax == 0 else (off, -t if yaw > 0 else t)
            for f in range(floors):
                front = yaw == 0 and f == 0 and k == cnt // 2
                if front: pf.put(MED + ('Wall_UnevenBrick_Door_Round' if wall == 'brick' else 'Wall_Plaster_Door_Round') + '.gltf', x, f * FH, z, yaw); pf.put(MED + 'Door_1_Round.gltf', x - 0.53 * math.cos(yaw), f * FH, z + 0.53 * math.sin(yaw), yaw); continue
                win = rng.rand() < 0.55
                if wall == 'brick' and f == 0: nm = 'Wall_UnevenBrick_Window_Wide_Round' if win else 'Wall_UnevenBrick_Straight'
                elif f == 0: nm = 'Wall_Plaster_Window_Wide_Round' if win else 'Wall_Plaster_Straight_Base'
                else: nm = 'Wall_Plaster_Window_Wide_Round' if win else 'Wall_Plaster_WoodGrid'
                pf.put(MED + nm + '.gltf', x, f * FH, z, yaw)
                if win: pf.put(MED + 'Window_Wide_Round1.gltf', x, f * FH, z, yaw)
    for cx, cz in [(W / 2, D / 2), (-W / 2, D / 2), (-W / 2, -D / 2), (W / 2, -D / 2)]:
        for f in range(floors): pf.put(MED + 'Corner_Exterior_Wood.gltf', cx, f * FH, cz)
    H = floors * FH
    pf.put(MED + 'Roof_RoundTiles_%dx%d.gltf' % (W, D), 0, H, 0)
    pf.put(MED + 'Roof_Front_Brick%d.gltf' % W, 0, H, D / 2, 0); pf.put(MED + 'Roof_Front_Brick%d.gltf' % W, 0, H, -D / 2, math.pi)
    if rng.rand() < 0.7: pf.put(MED + 'Prop_Chimney.gltf', W / 2 - 1, H, -D / 4)
    return pf
def prebuilt(name):
    pf = Prefab(); p = part(CITY + name + '.gltf'); lo = p[0].min(0); hi = p[0].max(0)
    pf.put(CITY + name + '.gltf', -(lo[0] + hi[0]) / 2, -lo[1], -(lo[2] + hi[2]) / 2); return pf
PREFABS = {
    'tower_glass': city_box(7, 5, 11, 'glass', seed=1), 'tower_office': city_box(6, 6, 10, 'office', seed=2), 'tower_slim': city_box(5, 4, 13, 'glass', seed=3),
    'office_low': city_box(8, 5, 5, 'office', seed=4), 'brick_mid': city_box(6, 5, 5, 'brick', seed=5), 'brick_wide': city_box(8, 5, 4, 'brick', seed=6), 'brick_small': city_box(5, 5, 3, 'brick', seed=7),
    'police_hq': city_box(10, 6, 4, 'police', seed=8),
    'bld_large': prebuilt('Building_Large_2'), 'bld_medium': prebuilt('Building_Medium_2_001'), 'bld_small': prebuilt('Building_Small_1'),
    'house_a': med_house(3, 4, 2, 'plaster', 11), 'house_b': med_house(3, 4, 1, 'brick', 12), 'house_c': med_house(4, 4, 2, 'plaster', 13), 'house_d': med_house(3, 3, 1, 'plaster', 14),
}
OUTD = {'layers': [k for k, _ in LAYERS], 'tex': {}, 'prefabs': {}, 'parts': []}
for k, path in LAYERS:
    im = Image.open(path).convert('RGB').resize((512, 512), Image.LANCZOS); b = io.BytesIO(); im.save(b, 'WEBP', quality=80, method=4)
    OUTD['tex'][k] = 'data:image/webp;base64,' + base64.b64encode(b.getvalue()).decode()
for name, pf in PREFABS.items():
    P = np.vstack(pf.P); lo = P.min(0); hi = P.max(0); l1 = pf.mesh(cell=1.1)
    OUTD['prefabs'][name] = {'pl': pf.pl, 'lod1': l1, 'lo': lo.round(2).tolist(), 'hi': hi.round(2).tolist(), 'size': (hi - lo).round(2).tolist(), 'tris': int(sum(len(i) for i in pf.I))}
    print(name, 'size', OUTD['prefabs'][name]['size'], 'tris', OUTD['prefabs'][name]['tris'], '->', l1['tris'], file=sys.stderr)
for path in PARTS:
    pf = Prefab(); pf.put(path, 0, 0, 0); m = pf.mesh(); m['name'] = os.path.basename(path)[:-5]; OUTD['parts'].append(m)
s = 'window.KM_ASSETS = window.KM_ASSETS || {}; window.KM_ASSETS.kit = ' + json.dumps(OUTD, separators=(',', ':')) + ';\n'
open(OUT + '/kit.js', 'w').write(s); print('kit.js', len(s) // 1024, 'KB', file=sys.stderr)
