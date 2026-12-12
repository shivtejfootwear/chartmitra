# Vehicles (wheels separate), jet, Kenney City Kit buildings, road textures and sound samples.
import sys, os, json, base64, io, subprocess, numpy as np
sys.path.insert(0, os.path.dirname(__file__)); import common2 as C
from PIL import Image
UP = '/mnt/user-data/uploads/'; OUT = sys.argv[1]
def srgb(c): return [float(min(1, max(0, x)) ** (1 / 2.2)) for x in c[:3]]
def subtree(j, roots):
    out, st = [], list(roots)
    while st:
        i = st.pop(); out.append(i); st += j['nodes'][i].get('children', [])
    return out
def gather(g, nodes, colfn, cell=None, bake=False):
    j = g[0]; world = C.nodes_world(j); P_, N_, C_ = [], [], []
    for ni in nodes:
        n = j['nodes'][ni]
        if 'mesh' not in n: continue
        M = world(ni)
        for p, m in C.prim_list(g, n['mesh']):
            at = p['attributes']; P = C.acc(g, at['POSITION']).astype(np.float64); N = C.acc(g, at['NORMAL']).astype(np.float64) if 'NORMAL' in at else np.zeros_like(P)
            idx = C.acc(g, p['indices']).reshape(-1) if 'indices' in p else np.arange(len(P)); UV = C.acc(g, at['TEXCOORD_0']).astype(np.float64) if 'TEXCOORD_0' in at else np.zeros((len(P), 2))
            if cell and len(P) > 300: P, N, rep, t = C.decimate(P, N, UV, None, cell, idx); UV = UV[rep]
            else: t = idx.reshape(-1, 3)
            if not len(t): continue
            P = P @ M[:3, :3].T + M[:3, 3]; N = N @ np.linalg.inv(M[:3, :3]).T; N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9)
            pb = m.get('pbrMetallicRoughness', {}); base = np.array(pb.get('baseColorFactor', [1, 1, 1, 1])[:3])
            tp = P[t.reshape(-1)]; tn = N[t.reshape(-1)]
            if np.linalg.det(M[:3, :3]) < 0: tp = tp.reshape(-1, 3, 3)[:, ::-1].reshape(-1, 3); tn = tn.reshape(-1, 3, 3)[:, ::-1].reshape(-1, 3)
            if np.allclose(tn, 0):
                fn = np.cross(tp[1::3] - tp[0::3], tp[2::3] - tp[0::3]); fn /= np.maximum(np.linalg.norm(fn, axis=1, keepdims=True), 1e-9); tn = np.repeat(fn, 3, 0)
            col, code = colfn(m.get('name', ''), base)
            if bake and 'baseColorTexture' in pb:
                im = np.asarray(C.img(g, pb['baseColorTexture']['index']).convert('RGB').resize((256, 256))).astype(np.float32) / 255
                uv = UV[t.reshape(-1)].reshape(-1, 3, 2).mean(1); px = np.clip((uv % 1) * 255, 0, 255).astype(int); cc = np.repeat(im[px[:, 1], px[:, 0]] * np.array(srgb(base)), 3, 0)
                cc = np.c_[cc, np.full(len(cc), code)]
                if callable(getattr(colfn, 'post', None)): cc = colfn.post(cc)
            else: cc = np.tile(list(col) + [code], (len(tp), 1))
            P_.append(tp); N_.append(tn); C_.append(cc)
    return np.vstack(P_), np.vstack(N_), np.vstack(C_)
MARK = [0.123, 0.456, 0.789]
def vcol(paint_mat):
    def f(name, base):
        n = name.lower()
        if name == paint_mat: return MARK, C.PAINT
        if 'window' in n or 'glass' in n: return [0.06, 0.08, 0.11], C.GLASS
        if 'siren_red' in n: return [1, 0.1, 0.1], 1.0
        if 'siren_blue' in n: return [0.15, 0.35, 1], 1.0
        if 'headl' in n or 'headlamp' in n or 'drl' in n: return [1, 0.97, 0.9], 0.8
        if 'rear_light' in n or 'taill' in n: return [0.85, 0.05, 0.04], 0.35
        if 'indicator' in n: return [1, 0.5, 0.05], 0.4
        if 'tire' in n or 'tyre' in n or 'rubber' in n: return [0.05, 0.05, 0.05], 0
        if n in ('wheels',) or 'chrome' in n or 'alloy' in n or 'rim' in n or 'silver' in n: return srgb(base) if max(base) > 0.2 else [0.62, 0.63, 0.66], C.CHROME
        if n.startswith('body_') or 'paint' in n: return srgb(base), C.PAINT
        return srgb(base), 0
    return f
def build_vehicle(g, body_nodes, wheel_groups, length, colfn, cell=None, width=None):
    # wheel_groups: list of (node list, is_front, is_left)
    j = g[0]; Pb, Nb, Cb = gather(g, body_nodes, colfn, cell)
    W = [(gather(g, nl, colfn, cell), fr, lf) for nl, fr, lf in wheel_groups]
    allP = np.vstack([Pb] + [w[0][0] for w in W]); lo, hi = allP.min(0), allP.max(0); ext = hi - lo
    # horizontal axis along the car = the longer one; build a transform to: length on +Z, front on +Z, ground at y=0
    up = 1; ax = 0 if ext[0] > ext[2] else 2
    if ext[1] > ext[ax] and ext[1] > ext[2 - ax]: up = ax; ax = 1  # z-up exports
    others = [k for k in range(3) if k not in (ax, up)][0]
    def T(P): return np.c_[P[:, others], P[:, up], P[:, ax]]
    Pb2 = T(Pb); fz = np.mean([T(w[0][0])[:, 2].mean() for w in W if w[1]]); rz = np.mean([T(w[0][0])[:, 2].mean() for w in W if not w[1]])
    sgn = 1 if fz > rz else -1
    def F(P): Q = T(P).copy(); Q[:, 2] *= sgn; Q[:, 0] *= sgn; return Q
    allQ = np.vstack([F(Pb)] + [F(w[0][0]) for w in W]); qlo, qhi = allQ.min(0), allQ.max(0); cen = (qlo + qhi) / 2; cen[1] = qlo[1]
    s = length / (qhi[2] - qlo[2]); sv = np.array([s, s, s])
    if width: xs = width / ((qhi[0] - qlo[0]) * s); sv = np.array([s * xs, s * (1 + xs) / 2, s]) if xs < 1 else sv
    def G(P): return (F(P) - cen) * sv
    def GN(N): Q = T(N).copy(); Q[:, 2] *= sgn; Q[:, 0] *= sgn; return Q
    body = C.pack(G(Pb), GN(Nb), Cb); out = {'body': body, 'wheels': [], 'size': ((qhi - qlo) * sv).round(3).tolist()}
    body['paint'] = [i for i, c in enumerate(body['pal']) if abs(c[0] - 0.123) < 0.01 and abs(c[2] - 0.789) < 0.01]
    for (P, N, Cc), fr, lf in W:
        Fc = F(P); c0 = (Fc.min(0) + Fc.max(0)) / 2; ws = np.array([sv[0], sv[1], sv[1]]); Q = (Fc - c0) * ws; c = (c0 - cen) * sv; r = (Q.max(0)[1] - Q.min(0)[1]) / 2
        out['wheels'].append({'c': c.round(3).tolist(), 'f': bool(fr), 'l': bool(lf), 'r': round(float(r), 3), 'm': C.pack(Q, GN(N), Cc)})
    return out
V = {}
# ---- RgsDev Free Low Poly Vehicles Pack (CC-BY 4.0) ----
g = C.load(UP + '9e5b3900-free_low_poly_vehicles_pack.glb'); j = g[0]
rn = [i for i, n in enumerate(j['nodes']) if n.get('name') == 'RootNode'][0]; kids = j['nodes'][rn]['children']; byname = {j['nodes'][c]['name']: c for c in kids}
LEN = {'Monster Truck': 5.4, 'SUV': 4.85, 'Pickup': 5.4, 'Hatchback': 4.05, 'Sedan': 4.75, 'Muscle': 4.9, 'Muscle 2': 4.9, 'Van': 5.2, 'Ambulance': 6.0, 'Truck': 7.8, 'Truck with trailer': 14.5,
       'Bus': 11.5, 'Firetruck': 9.0, 'Limousine': 7.2, 'Police Sedan': 4.85, 'Police SUV': 4.95, 'Police Muscle': 4.95, 'Police Sports': 4.55, 'Roadster': 4.2, 'Sports': 4.5, 'Taxi': 4.75}
WT = {'Monster Truck': 3.0, 'SUV': 2.1, 'Pickup': 2.15, 'Hatchback': 1.85, 'Sedan': 1.98, 'Muscle': 2.05, 'Muscle 2': 2.05, 'Van': 2.1, 'Ambulance': 2.35, 'Truck': 2.55, 'Truck with trailer': 2.6,
      'Bus': 2.6, 'Firetruck': 2.6, 'Limousine': 2.0, 'Police Sedan': 2.0, 'Police SUV': 2.12, 'Police Muscle': 2.05, 'Police Sports': 2.0, 'Roadster': 1.9, 'Sports': 2.0, 'Taxi': 1.98}
for vn, L in LEN.items():
    wn = [c for nm, c in byname.items() if nm.startswith(vn + ' wheel')]
    mats = {}
    for i in subtree(j, [byname[vn]]):
        if 'mesh' in j['nodes'][i]:
            for p, m in C.prim_list(g, j['nodes'][i]['mesh']):
                nm = m.get('name', '')
                if nm.startswith('body_') and nm != 'body_black': mats[nm] = mats.get(nm, 0) + C.acc(g, p['attributes']['POSITION']).shape[0]
    pm = max(mats, key=mats.get) if mats and not vn.startswith(('Police', 'Taxi', 'Ambulance', 'Firetruck', 'Bus')) else None
    dflt = srgb(j['materials'][[m['name'] for m in j['materials']].index(pm)]['pbrMetallicRoughness']['baseColorFactor']) if pm else None
    groups = [(subtree(j, [c]), 'front' in j['nodes'][c]['name'], 'left' in j['nodes'][c]['name']) for c in wn]
    key = vn.lower().replace(' ', '_'); V[key] = build_vehicle(g, subtree(j, [byname[vn]]), groups, L, vcol(pm), width=WT[vn]); V[key]['def'] = dflt; V[key]['src'] = 'RgsDev Free Low Poly Vehicles Pack (CC-BY 4.0)'
# ---- user's own realistic cars ----
def named_wheels(g, tags=('FL', 'FR', 'RL', 'RR')):
    j = g[0]; out = []
    for t in tags:
        ns = [i for i, n in enumerate(j['nodes']) if n.get('name', '').upper().endswith('_' + t) and 'brake' not in n.get('name', '').lower() and 'caliper' not in n.get('name', '').lower()]
        out.append((sum([subtree(j, [i]) for i in ns], []), t[0] == 'F', t[1] == 'L'))
    return out
for f, key, L, pm in [('30ab2180-ghly-realistic-v1.glb', 'saloon', 4.9, 'paint_midnight_blue'), ('d4873d98-red-sports-car-v2.glb', 'coupe', 4.5, 'Paint_Red'), ('884ca875-make-a-new-3d-v1.glb', 'estate', 4.85, 'paint_lavender_metallic')]:
    g = C.load(UP + f); j = g[0]; wg = named_wheels(g); wset = set(sum([w[0] for w in wg], []))
    body = [i for i in range(len(j['nodes'])) if i not in wset]
    V[key] = build_vehicle(g, body, wg, L, vcol(pm)); V[key]['def'] = {'saloon': srgb([0.04, 0.05, 0.11]), 'coupe': [0.75, 0.04, 0.03], 'estate': [0.55, 0.56, 0.62]}[key]; V[key]['src'] = 'provided by the owner'
for k, v in V.items(): print(k, v['size'], 'wheels', len(v['wheels']), 'r', [w['r'] for w in v['wheels']][:2], 'paint', len(v['body']['paint']), 'verts', len(base64.b64decode(v['body']['p'])) // 6, file=sys.stderr)
s = 'window.KM_ASSETS = window.KM_ASSETS || {}; window.KM_ASSETS.vehicles = ' + json.dumps(V, separators=(',', ':')) + ';\n'; open(OUT + '/vehicles.js', 'w').write(s); print('vehicles.js', len(s), file=sys.stderr)
# ---- props2: F-16 jet (CC-BY) + Kenney City Kit Commercial buildings (CC0) ----
PR = {}
g = C.load(UP + 'f-16cm_pobit_with_gbu-39_sdb.glb'); j = g[0]
P, N, Cc = gather(g, list(range(len(j['nodes']))), lambda n, b: (srgb(b), C.PAINT), cell=0.13, bake=True)
ext = P.max(0) - P.min(0); print('jet raw ext', ext.round(2), len(P) // 3, file=sys.stderr)
ax = int(np.argmax([ext[0], -1, ext[2]])); up = int(np.argmin(ext)) if ext[1] > min(ext[0], ext[2]) * 0.9 else 1
PR['jet_raw'] = None
def orient(P, N, ax, up):
    o = [k for k in range(3) if k not in (ax, up)][0]; return np.c_[P[:, o], P[:, up], P[:, ax]], np.c_[N[:, o], N[:, up], N[:, ax]]
P2, N2 = orient(P, N, ax, up); P2 -= [(P2[:, 0].max() + P2[:, 0].min()) / 2, P2[:, 1].min(), (P2[:, 2].max() + P2[:, 2].min()) / 2]
sc = 15.0 / (P2[:, 2].max() - P2[:, 2].min()); P2 *= sc
# nose = the thinner end along z
zs = P2[:, 2]; front = abs(P2[zs > zs.max() * 0.8, 0]).max() < abs(P2[zs < zs.min() * 0.8, 0]).max()
if not front: P2[:, 2] *= -1; P2[:, 0] *= -1; N2[:, 2] *= -1; N2[:, 0] *= -1
del PR['jet_raw']; PR['jet'] = C.pack(P2, N2, Cc)
KB = '/tmp/a3/6737d0b4-kenney_city-kit-commercial_2.1_1/Models/GLB format/'; C.RK = KB
def kcol(n, b): return srgb(b), 0
def kpost(cc):
    blue = (cc[:, 2] > cc[:, 0] * 1.25) & (cc[:, 2] > 0.45); cc[blue, 3] = C.GLASS; return cc
kcol.post = kpost
for b in sorted(os.listdir(KB)):
    if not b.endswith('.glb') or b.startswith('low-detail') or b.startswith('detail'): continue
    g = C.load(KB + b); P, N, Cc = gather(g, list(range(len(g[0]['nodes']))), kcol, bake=True); P -= [(P[:, 0].max() + P[:, 0].min()) / 2, P[:, 1].min(), (P[:, 2].max() + P[:, 2].min()) / 2]
    PR['k_' + b[9:-4].replace('-', '_')] = C.pack(P, N, Cc)
print({k: v['size'] for k, v in PR.items()}, file=sys.stderr)
s = 'window.KM_ASSETS = window.KM_ASSETS || {}; window.KM_ASSETS.props2 = ' + json.dumps(PR, separators=(',', ':')) + ';\n'; open(OUT + '/props2.js', 'w').write(s); print('props2.js', len(s), file=sys.stderr)
# ---- road textures (ambientCG Road001, CC0) ----
RD = '/tmp/a3/0b92000f-Road001_2K-JPG/Road001_2K-JPG_'
T = {'col': C.jpg(Image.open(RD + 'Color.jpg'), 1024, 84), 'nrm': C.jpg(Image.open(RD + 'NormalGL.jpg'), 512, 86), 'rgh': C.jpg(Image.open(RD + 'Roughness.jpg'), 256, 80)}
s = 'window.KM_ASSETS = window.KM_ASSETS || {}; window.KM_ASSETS.road = ' + json.dumps(T) + ';\n'; open(OUT + '/roadtex.js', 'w').write(s); print('roadtex.js', len(s), file=sys.stderr)
# ---- sound samples ----
def enc(src, args, fmt='ogg'):
    r = subprocess.run(['ffmpeg', '-v', 'error', '-i', src] + args + ['-ac', '1', '-ar', '22050', '-c:a', 'libvorbis', '-q:a', '3', '-f', 'ogg', '-'], capture_output=True)
    return 'data:audio/ogg;base64,' + base64.b64encode(r.stdout).decode()
AU = '/tmp/a3/ad5b79b7-kenney_rpg-audio/Audio/'
SNDS = {'engine': enc(UP + '32b0863d-XiiiSamples_-_Car_engine.wav', ['-ss', '3', '-t', '2.2'])}
for k in range(10): SNDS['step%d' % k] = enc(AU + 'footstep0%d.ogg' % k, [])
for nm in ['doorOpen_1', 'doorOpen_2', 'doorClose_1', 'doorClose_2', 'handleCoins', 'cloth1', 'metalClick', 'metalLatch']: SNDS[nm] = enc(AU + nm + '.ogg', [])
s = 'window.KM_ASSETS = window.KM_ASSETS || {}; window.KM_ASSETS.sounds = ' + json.dumps(SNDS) + ';\n'; open(OUT + '/sounds.js', 'w').write(s); print('sounds.js', len(s), {k: len(v) // 1000 for k, v in SNDS.items()}, file=sys.stderr)
