# Builds models/animals.js (skinned, animated) and models/props.js (static, vertex-coloured) from the user's GLBs + Kenney Road Block Kit.
import json, struct, base64, io, sys, numpy as np
from PIL import Image
UP = '/mnt/user-data/uploads/'; RK = '/tmp/a2/roadkit/Models/GLB format/'; OUT = sys.argv[1]
CT = {5120: np.int8, 5121: np.uint8, 5122: np.int16, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}
NC = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}
def load(p):
    d = open(p, 'rb').read(); l = struct.unpack('<I', d[12:16])[0]; j = json.loads(d[20:20 + l]); o = 20 + l
    bin_ = d[o + 8:o + 8 + struct.unpack('<I', d[o:o + 4])[0]] if o < len(d) else b''; return j, bin_
def acc(g, i):
    j, b = g; a = j['accessors'][i]; bv = j['bufferViews'][a['bufferView']]; t = CT[a['componentType']]; n = NC[a['type']]
    st = bv.get('byteStride', 0); off = bv.get('byteOffset', 0) + a.get('byteOffset', 0); isz = np.dtype(t).itemsize * n
    if st and st != isz:
        raw = np.frombuffer(b, np.uint8, a['count'] * st, off).reshape(-1, st)[:, :isz].copy(); x = raw.view(t).reshape(a['count'], n)
    else: x = np.frombuffer(b, t, a['count'] * n, off).reshape(a['count'], n).copy()
    if a.get('normalized'): x = x.astype(np.float32) / np.iinfo(t).max
    return x
def img(g, ti):
    j, b = g; im = j['images'][j['textures'][ti]['source']]
    if 'uri' in im: return Image.open(RK + im['uri']).convert('RGBA')
    bv = j['bufferViews'][im['bufferView']]; return Image.open(io.BytesIO(b[bv.get('byteOffset', 0):bv.get('byteOffset', 0) + bv['byteLength']])).convert('RGBA')
B64 = lambda a: base64.b64encode(np.ascontiguousarray(a).tobytes()).decode()
def jpg(im, s, q=82): im = im.convert('RGB'); im.thumbnail((s, s), Image.LANCZOS); f = io.BytesIO(); im.save(f, 'JPEG', quality=q); return 'data:image/jpeg;base64,' + base64.b64encode(f.getvalue()).decode()
def decimate(P, N, UV, keep, cell, idx):
    # vertex clustering; UV bucket in the key keeps texture seams apart
    key = np.c_[np.floor(P / cell).astype(np.int64), np.floor(UV * 3).astype(np.int64)]
    _, cl, cnt = np.unique(key, axis=0, return_inverse=True, return_counts=True); cl = cl.reshape(-1); K = cnt.size
    cen = np.zeros((K, 3)); np.add.at(cen, cl, P); cen /= cnt[:, None]
    nn = np.zeros((K, 3)); np.add.at(nn, cl, N); nn /= np.maximum(np.linalg.norm(nn, axis=1, keepdims=True), 1e-9)
    d = np.linalg.norm(P - cen[cl], axis=1); order = np.lexsort((d, cl)); first = np.r_[True, cl[order][1:] != cl[order][:-1]]; rep = np.zeros(K, np.int64); rep[cl[order][first]] = order[first]
    t = cl[idx.reshape(-1, 3)]; t = t[(t[:, 0] != t[:, 1]) & (t[:, 1] != t[:, 2]) & (t[:, 0] != t[:, 2])]
    t = np.unique(np.sort(t, 1) * 0 + t, axis=0) if len(t) else t
    return cen, nn, rep, t
def prim_list(g, mesh):
    return [(p, g[0]['materials'][p['material']] if 'material' in p else {}) for p in g[0]['meshes'][mesh]['primitives']]
# ---------------- animals ----------------
def q2m(q):
    x, y, z, w = q; return np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]])
def slerp(a, b, f):
    if np.dot(a, b) < 0: b = -b
    r = a * (1 - f) + b * f; return r / np.linalg.norm(r)
def animal(file, target, fps=15):
    g = load(UP + file); j = g[0]; sk = j['skins'][0]; joints = sk['joints']; names = [j['nodes'][i]['name'] for i in joints]
    par = {}
    for i, n in enumerate(j['nodes']):
        for c in n.get('children', []): par[c] = i
    parents = [joints.index(par[i]) if par.get(i) in joints else -1 for i in joints]
    T = [j['nodes'][i].get('translation', [0, 0, 0]) for i in joints]; Rr = [j['nodes'][i].get('rotation', [0, 0, 0, 1]) for i in joints]; S = [j['nodes'][i].get('scale', [1, 1, 1]) for i in joints]
    ibm = acc(g, sk['inverseBindMatrices']).reshape(-1, 16)
    meshNode = [n for n in j['nodes'] if 'mesh' in n and 'skin' in n][0]
    V, Jn, Wt, I, groups, tex, CL = [], [], [], [], [], {}, []
    allP = np.vstack([acc(g, p['attributes']['POSITION']) for p, m in prim_list(g, meshNode['mesh'])]); ht = allP[:, 1].max()
    cell = ht / {'cow': 34, 'kid': 26}.get(target, 30)
    for p, m in prim_list(g, meshNode['mesh']):
        at = p['attributes']; P = acc(g, at['POSITION']).astype(np.float64); N = acc(g, at['NORMAL']).astype(np.float64); UV = acc(g, at['TEXCOORD_0']).astype(np.float64) if 'TEXCOORD_0' in at else np.zeros((len(P), 2))
        CO = acc(g, at['COLOR_0'])[:, :3].astype(np.float64) if 'COLOR_0' in at else np.ones((len(P), 3)); Jo = acc(g, at['JOINTS_0']); We = acc(g, at['WEIGHTS_0']).astype(np.float64); idx = acc(g, p['indices']).reshape(-1)
        small = len(P) < 1500
        if small: cen, nn, rep, t = P, N, np.arange(len(P)), idx.reshape(-1, 3)
        else: cen, nn, rep, t = decimate(P, N, UV, None, cell, idx)
        used = np.unique(t); remap = -np.ones(len(cen), np.int64); remap[used] = np.arange(len(used)); base = sum(len(v) for v in V)
        w = We[rep[used]]; w = w / np.maximum(w.sum(1, keepdims=True), 1e-9); w8 = np.round(w * 255).astype(np.int32); w8[np.arange(len(w8)), w8.argmax(1)] += 255 - w8.sum(1)
        V.append(np.hstack([cen[used], nn[used], UV[rep[used]]]).astype(np.float32)); Jn.append(Jo[rep[used]].astype(np.uint8)); CL.append(np.c_[np.round(np.clip(CO[rep[used]], 0, 1) ** (1 / 2.2) * 255), np.full(len(used), 255)].astype(np.uint8)); Wt.append(w8.astype(np.uint8))
        key = m.get('name', 'm%d' % len(groups)); pb = m.get('pbrMetallicRoughness', {}); bc = pb.get('baseColorFactor', [1, 1, 1, 1])
        if key not in tex:
            if 'baseColorTexture' in pb:
                im = img(g, pb['baseColorTexture']['index']); arr = np.asarray(im.convert('RGB')).astype(np.float32) * np.array(bc[:3]); tex[key] = jpg(Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8)), 256 if key in ('Coat', 'Hair') else 128)
            else: tex[key] = jpg(Image.new('RGB', (4, 4), tuple(int(min(1, c) ** (1 / 2.2) * 255) for c in bc[:3])), 4)
            if 'normalTexture' in m and key == 'Coat': tex[key + 'N'] = jpg(img(g, m['normalTexture']['index']), 256, 88)
        groups.append([int(sum(len(x) for x in I)), int(t.size), key]); I.append((remap[t] + base).reshape(-1))
    # clips
    clips = {}
    for a in j['animations']:
        if a['name'].lower() in ('trot', 'rear'): continue
        ch = {}
        for c in a['channels']:
            s = a['samplers'][c['sampler']]; ch[(c['target']['node'], c['target']['path'])] = (acc(g, s['input']).reshape(-1), acc(g, s['output']))
        dur = max(v[0][-1] for v in ch.values()); nf = max(2, int(round(dur * fps)) + 1); rot = np.zeros((nf, len(joints), 4), np.float32); hip = np.zeros((nf, 3), np.float32)
        hk = names.index('Hips')
        for fi in range(nf):
            tt = min(dur, fi / fps)
            for k, ni in enumerate(joints):
                for path in ('rotation', 'translation'):
                    if (ni, path) in ch:
                        ti, vo = ch[(ni, path)]; q = min(max(np.searchsorted(ti, tt), 1), len(ti) - 1); u = 0 if ti[q] == ti[q - 1] else np.clip((tt - ti[q - 1]) / (ti[q] - ti[q - 1]), 0, 1)
                        val = slerp(vo[q - 1].astype(float), vo[q].astype(float), u) if path == 'rotation' else vo[q - 1] * (1 - u) + vo[q] * u
                    else: val = Rr[k] if path == 'rotation' else T[k]
                    if path == 'rotation': rot[fi, k] = val
                    elif k == hk: hip[fi] = val
        nm = a['name'].lower()
        if nm in ('trot', 'rear'): continue
        clips[nm] = {'fps': fps, 'n': nf, 'loop': nm != 'rear', 'rot': B64(rot), 'hip': B64(hip)}
    names = ['pelvis' if n == 'Hips' else n for n in names]
    Vall = np.vstack(V); big = len(Vall) > 65535
    asset = {'name': file.split('-', 1)[1], 'verts': B64(Vall), 'joints': B64(np.vstack(Jn)), 'weights': B64(np.vstack(Wt)), 'w8': True, 'cols': B64(np.vstack(CL)), 'idx': B64(np.concatenate(I).astype(np.uint32 if big else np.uint16)), 'idx32': big,
             'groups': groups, 'tex': tex, 'kind': 'anim', 'height': float(ht),
             'bones': {'names': names, 'parent': parents, 't': np.ravel(T).tolist(), 'r': np.ravel(Rr).tolist(), 's': np.ravel(S).tolist(), 'ibm': np.round(ibm, 6).ravel().tolist()}, 'clips': clips}
    print(target, len(Vall), 'verts', sum(len(x) for x in I) // 3, 'tris', list(clips), file=sys.stderr); return asset
A = {}
for f, k in [('e8f089af-sheep.glb', 'sheep'), ('ccbe7094-ram.glb', 'ram'), ('c60a8184-goat.glb', 'goat'), ('0bd756cb-kid-goat.glb', 'kid'), ('0c08a2e7-dairy-cow.glb', 'cow')]: A[k] = animal(f, k)
s = 'window.KM_ASSETS = window.KM_ASSETS || {}; window.KM_ASSETS.animals = ' + json.dumps(A, separators=(',', ':')) + ';\n'; open(OUT + '/animals.js', 'w').write(s); print('animals.js', len(s), file=sys.stderr)
# ---------------- static props (vertex colours + material codes) ----------------
def nodes_world(j):
    par = {}
    for i, n in enumerate(j['nodes']):
        for c in n.get('children', []): par[c] = i
    def local(n):
        M = np.eye(4)
        if 'matrix' in n: return np.array(n['matrix']).reshape(4, 4).T
        s = n.get('scale', [1, 1, 1]); M[:3, :3] = q2m(n.get('rotation', [0, 0, 0, 1])) * np.array(s); M[:3, 3] = n.get('translation', [0, 0, 0]); return M
    def world(i): return local(j['nodes'][i]) if i not in par else world(par[i]) @ local(j['nodes'][i])
    return world
def static(path, colfn, cell=None, bake=False, maxv=None):
    g = load(path); j = g[0]; world = nodes_world(j); out_p, out_n, out_c = [], [], []
    for ni, n in enumerate(j['nodes']):
        if 'mesh' not in n: continue
        M = world(ni)
        for p, m in prim_list(g, n['mesh']):
            at = p['attributes']; P = acc(g, at['POSITION']).astype(np.float64); N = acc(g, at['NORMAL']).astype(np.float64) if 'NORMAL' in at else np.zeros_like(P)
            idx = acc(g, p['indices']).reshape(-1) if 'indices' in p else np.arange(len(P)); UV = acc(g, at['TEXCOORD_0']).astype(np.float64) if 'TEXCOORD_0' in at else np.zeros((len(P), 2))
            if cell: P, N, rep, t = decimate(P, N, UV, None, cell, idx); UV = UV[rep]
            else: t = idx.reshape(-1, 3)
            P = P @ M[:3, :3].T + M[:3, 3]; N = N @ M[:3, :3].T; N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9)
            pb = m.get('pbrMetallicRoughness', {}); base = np.array(pb.get('baseColorFactor', [1, 1, 1, 1])[:3])
            if bake and 'baseColorTexture' in pb:
                im = np.asarray(img(g, pb['baseColorTexture']['index']).convert('RGB').resize((256, 256))).astype(np.float32) / 255
                uv = UV[t.reshape(-1)].reshape(-1, 3, 2).mean(1); px = np.clip((uv % 1) * 255, 0, 255).astype(int); C = im[px[:, 1], px[:, 0]] * base ** (1 / 2.2)
                C = np.repeat(C, 3, 0)
            else: C = None
            col, code = colfn(m.get('name', ''), base)
            tp = P[t.reshape(-1)]; tn = N[t.reshape(-1)]
            if np.allclose(tn, 0):
                fn = np.cross(tp[1::3] - tp[0::3], tp[2::3] - tp[0::3]); fn /= np.maximum(np.linalg.norm(fn, axis=1, keepdims=True), 1e-9); tn = np.repeat(fn, 3, 0)
            cc = C if C is not None else np.tile(col, (len(tp), 1))
            out_p.append(tp); out_n.append(tn); out_c.append(np.c_[cc, np.full(len(tp), code)])
    P = np.vstack(out_p); y0 = P[:, 1].min(); P[:, 1] -= y0
    return P, np.vstack(out_n), np.vstack(out_c)
def pack(P, N, C, scale=1.0, rot=0):
    P = P * scale
    if rot: c, s = np.cos(rot), np.sin(rot); R = np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]]); P = P @ R.T; N = N @ R.T
    lo = P.min(0); hi = P.max(0); q = np.round((P - lo) / np.maximum(hi - lo, 1e-6) * 65535).astype(np.uint16)
    # palette of (r,g,b,code)
    key = np.round(C * 255).astype(np.int32); pal, inv = np.unique(key, axis=0, return_inverse=True)
    return {'lo': lo.round(4).tolist(), 'hi': hi.round(4).tolist(), 'p': B64(q), 'n': B64(np.round(N * 127).astype(np.int8)), 'pal': (pal / 255).round(3).tolist(), 'c': B64(inv.reshape(-1).astype(np.uint16 if len(pal) > 255 else np.uint8)), 'c16': bool(len(pal) > 255), 'size': (hi - lo).round(3).tolist()}
GLASS, PAINT, CHROME = 10, 8, 17
def carcol(paint):
    def f(name, base):
        n = name.lower()
        if 'glass' in n: return [0.05, 0.07, 0.09], GLASS
        if 'headl' in n or 'headlamp' in n: return [1, 0.97, 0.88], 0.9
        if 'tail' in n: return [0.9, 0.05, 0.04], 0.7
        if 'indicator' in n: return [1, 0.5, 0.05], 0.5
        if 'paint' in n: return paint, PAINT
        if 'chrome' in n or 'alloy' in n or 'rim' in n: return [0.62, 0.63, 0.66], CHROME
        if 'caliper' in n or 'yellow' in n: return [0.95, 0.75, 0.05], PAINT
        if 'plate' in n: return [0.85, 0.85, 0.82], 0
        if 'tire' in n or 'tyre' in n or 'rubber' in n: return [0.05, 0.05, 0.05], 0
        return [max(0.03, base[0]), max(0.03, base[1]), max(0.03, base[2])], 0
    return f
def front_is_pos_z(path, hint):
    g = load(path); j = g[0]; world = nodes_world(j); zs = []
    for ni, n in enumerate(j['nodes']):
        if 'mesh' not in n: continue
        for p, m in prim_list(g, n['mesh']):
            if hint in m.get('name', '').lower(): zs.append((acc(g, p['attributes']['POSITION']) @ world(ni)[:3, :3].T + world(ni)[:3, 3])[:, 2].mean())
    return np.mean(zs) > 0
def _old(path, hint):
    g = load(path); j = g[0]; world = nodes_world(j)
    zs = [world(i)[2, 3] for i, n in enumerate(j['nodes']) if hint in n.get('name', '').lower()]
    return np.mean(zs) > 0 if zs else True
PR = {}
red = UP + 'd4873d98-red-sports-car-v2.glb'; lav = UP + '884ca875-make-a-new-3d-v1.glb'
rr = 0 if front_is_pos_z(red, 'headl') else np.pi
MARK = [0.123, 0.456, 0.789]
def mk(path, rot):
    d = pack(*static(path, carcol(MARK)), rot=rot); d['paint'] = [i for i, c in enumerate(d['pal']) if abs(c[0] - 0.122) < 0.01 and abs(c[2] - 0.788) < 0.01]; return d
PR['redcar'] = mk(red, rr)
g = load(lav)[0]; mats = [m['name'] for m in g['materials']]
lr = 0 if front_is_pos_z(lav, 'headl') else np.pi
print('front', rr, lr, file=sys.stderr)
PR['lavcar'] = mk(lav, lr)
plain = lambda name, base: (base, 0)
PR['pot'] = pack(*static(UP + '3c49f85f-monstera-concrete-pot_3.glb', plain, cell=0.03, bake=True), scale=2.2)
LEAFC = {'tree': 14}
def kencol(name, base): return base, 0
for t in ['tree', 'tree-pine', 'tree-tall', 'tree-forest', 'tree-forest-pine', 'rocks', 'rocks-large', 'rocks-grey', 'rocks-grey-large']:
    P, N, C = static(RK + t + '.glb', kencol, bake=True)
    if t.startswith('tree'):
        green = C[:, 1] > C[:, 0] * 1.05; C[green, 3] = 14; C[~green, 3] = 13
    PR[t.replace('-', '_')] = pack(P, N, C, scale=9.0 if t.startswith('tree') else 3.5)
s = 'window.KM_ASSETS = window.KM_ASSETS || {}; window.KM_ASSETS.props = ' + json.dumps(PR, separators=(',', ':')) + ';\n'; open(OUT + '/props.js', 'w').write(s)
print('props.js', len(s), {k: (v['size'], len(base64.b64decode(v['p'])) // 6) for k, v in PR.items()}, 'front red +z', rr == 0, file=sys.stderr)
