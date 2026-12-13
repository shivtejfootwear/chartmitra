# Builds models/guns2.js: textured RetroFleshed guns (indexed mesh + albedo/normal WebP) for the hero's hand.
# usage: python3 build_guns2.py <out_dir> <inventory.json>
import sys, os, json, base64, io, glob, numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import common2 as C
OUT, INV = sys.argv[1], json.load(open(sys.argv[2]))
ROOT = glob.glob('/tmp/a3/arsenal*/RetroFleshed*')[0]
UP = '/mnt/user-data/uploads/'
MAN = {w['id']: w for w in json.load(open(glob.glob(UP + '*ARSENAL_128_MANIFEST.json')[0]))['weapons']}
B64 = lambda a: base64.b64encode(np.ascontiguousarray(a).tobytes()).decode()
# game class for each pack class
CLS = {'firearms_pistols_iconic_modern': 'pistol', 'firearms_revolvers_magnums': 'pistol', 'firearms_machine_pistols_compact': 'smg',
       'firearms_smgs_tactical_pdw': 'smg', 'firearms_shotguns_exotic': 'shotgun', 'firearms_rifles_assault_iconic': 'rifle',
       'firearms_snipers_modern_heavy': 'sniper'}
def cls_of(gid, pc):
    if gid.startswith('gun_sg_'): return 'shotgun'
    if gid in ('gun_ww2_browning_bar', 'gun_ww2_bren_mk1'): return 'rifle'
    if gid.startswith('gun_ww2_'): return 'smg'
    return CLS.get(pc, 'rifle')
def webp(im, q, alpha=False):
    b = io.BytesIO(); im.save(b, 'WEBP', quality=q, method=4, exact=alpha, alpha_quality=60); return 'data:image/webp;base64,' + base64.b64encode(b.getvalue()).decode()
def tex(gid, pc, maps):
    src = lambda k: (UP + maps[k]) if k in maps else (ROOT + '/textures/%s/%s/%s.png' % (pc, gid, k) if os.path.exists(ROOT + '/textures/%s/%s/%s.png' % (pc, gid, k)) else None)
    S = 512
    a = Image.open(src('albedo')).convert('RGB').resize((S, S), Image.LANCZOS)
    e = src('emissive')
    if e:  # tritium dots: paint them into the albedo so they still read as green
        em = np.asarray(Image.open(e).convert('RGB').resize((S, S), Image.BILINEAR)).astype(np.float32)
        al = np.asarray(a).astype(np.float32); m = (em.max(2, keepdims=True) > 60); al = np.where(m, np.maximum(al, em), al); a = Image.fromarray(al.clip(0, 255).astype(np.uint8))
    n = src('normal'); o = src('orm')
    nm = np.asarray(Image.open(n).convert('RGB').resize((S, S), Image.LANCZOS)) if n else np.full((S, S, 3), (128, 128, 255), np.uint8)
    if o:
        orm = np.asarray(Image.open(o).convert('RGB').resize((S, S), Image.BILINEAR)).astype(np.float32) / 255
        gloss = (1 - orm[..., 1]) * 0.75 + orm[..., 2] * 0.25  # shine from roughness, a little extra on metal
    else: gloss = np.full((S, S), 0.45, np.float32)
    nrm = Image.fromarray(np.dstack([nm, (gloss * 255).clip(0, 255).astype(np.uint8)]), 'RGBA')
    return webp(a, 80), webp(nrm.resize((256, 256), Image.LANCZOS), 80, True)
def build(gid, pc, maps):
    p = ROOT + '/models/lod1/%s/%s_LOD1.gltf' % (pc, gid); j = json.load(open(p)); g = (j, open(os.path.join(os.path.dirname(p), j['buffers'][0]['uri']), 'rb').read())
    C.RK = os.path.dirname(p) + '/'; world = C.nodes_world(j)
    sock = {n['name']: world(i)[:3, 3] for i, n in enumerate(j['nodes']) if n.get('name', '').startswith('Socket_')}
    grip = sock.get('Socket_Grip', np.zeros(3))
    Ps, Ns, Ts, Us, Cs, Is = [], [], [], [], [], []; base = 0
    for ni, n in enumerate(j['nodes']):
        if 'mesh' not in n or 'Ammo_Visible' in n.get('name', ''): continue
        M = world(ni); R3 = M[:3, :3]; NI = np.linalg.inv(R3).T; flip = np.linalg.det(R3) < 0
        for pr in j['meshes'][n['mesh']]['primitives']:
            at = pr['attributes']; P = C.acc(g, at['POSITION']).astype(np.float64)
            N = C.acc(g, at['NORMAL']).astype(np.float64) if 'NORMAL' in at else np.tile([0, 1, 0.], (len(P), 1))
            T = C.acc(g, at['TANGENT']).astype(np.float64) if 'TANGENT' in at else np.tile([1, 0, 0, 1.], (len(P), 1))
            U = C.acc(g, at['TEXCOORD_0']).astype(np.float64) if 'TEXCOORD_0' in at else np.zeros((len(P), 2))
            I = C.acc(g, pr['indices']).reshape(-1, 3).astype(np.int64) if 'indices' in pr else np.arange(len(P)).reshape(-1, 3)
            if flip: I = I[:, ::-1]
            mat = j['materials'][pr['material']] if 'material' in pr else {}; pb = mat.get('pbrMetallicRoughness', {})
            bc = np.array(pb.get('baseColorFactor', [1, 1, 1, 1])[:3])
            if 'baseColorTexture' in pb: col = [255, 255, 255, 255]
            else:
                c = np.where(bc <= 0.0031308, bc * 12.92, 1.055 * bc ** (1 / 2.4) - 0.055)  # linear -> display
                if 'glass' in mat.get('name', '').lower(): c = np.array([0.08, 0.11, 0.14])
                col = list((c * 255).round().astype(int)) + [0]
            P = P @ R3.T + M[:3, 3] - grip; N = N @ NI.T; N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9)
            Tx = T[:, :3] @ R3.T; Tx /= np.maximum(np.linalg.norm(Tx, axis=1, keepdims=True), 1e-9); Tw = T[:, 3] * (-1 if flip else 1)
            for A in (P, N, Tx): A[:, 0] *= -1; A[:, 2] *= -1  # turn so the barrel points +z
            Ps.append(P); Ns.append(N); Ts.append(np.c_[Tx, Tw]); Us.append(U); Cs.append(np.tile(col, (len(P), 1))); Is.append(I + base); base += len(P)
    P = np.vstack(Ps); N = np.vstack(Ns); T = np.vstack(Ts); U = np.vstack(Us); Cc = np.vstack(Cs); I = np.vstack(Is)
    used = np.unique(I); remap = -np.ones(len(P), np.int64); remap[used] = np.arange(len(used)); I = remap[I]; P, N, T, U, Cc = P[used], N[used], T[used], U[used], Cc[used]
    pal, inv = np.unique(np.array(Cc, np.int64), axis=0, return_inverse=True); inv = inv.reshape(-1)
    lo = P.min(0); hi = P.max(0); q = np.round((P - lo) / np.maximum(hi - lo, 1e-6) * 65535).astype(np.uint16)
    mz = sock.get('Socket_Muzzle', np.array([0, 0, hi[2]])) - grip
    w = MAN.get(gid, {}); alb, nrm = tex(gid, pc, maps)
    d = {'name': w.get('name', gid), 'cls': cls_of(gid, pc), 'cal': w.get('caliber_name', ''), 'lo': lo.round(4).tolist(), 'hi': hi.round(4).tolist(),
         'p': B64(q), 'n': B64(np.round(N * 127).astype(np.int8)), 'uv': B64(U.astype(np.float16)),
         'pal': pal.tolist(), 'c': B64(inv.astype(np.uint8)), 'i': B64(I.astype(np.uint16 if len(P) < 65535 else np.uint32)), 'i32': bool(len(P) >= 65535),
         'muzzle': [round(-mz[0], 3), round(mz[1], 3), round(-mz[2], 3)], 'alb': alb, 'nrm': nrm, 'tex': '2048' if 'albedo' in maps else '256'}
    print(gid, d['cls'], len(P), 'v', len(I), 't', 'size', (hi - lo).round(2).tolist(), 'tex', len(alb) // 1024, len(nrm) // 1024, 'KB', file=sys.stderr)
    return d
PC = {os.path.basename(d): os.path.basename(os.path.dirname(d)) for d in glob.glob(ROOT + '/textures/*/*')}
LIST = dict(INV); LIST.update({'gun_pistol_glock_17': {}, 'gun_rifle_ak47_akm': {}, 'gun_sniper_ai_awm': {}})
OUTD = {gid: build(gid, PC[gid], LIST[gid]) for gid in sorted(LIST)}
s = 'window.KM_ASSETS = window.KM_ASSETS || {}; window.KM_ASSETS.guns2 = ' + json.dumps(OUTD, separators=(',', ':')) + ';\n'
open(OUT + '/guns2.js', 'w').write(s); print('guns2.js', len(s) // 1024, 'KB', file=sys.stderr)
