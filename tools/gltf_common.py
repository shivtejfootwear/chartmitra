# Builds 3d/models/hero.js from the supplied CC0 packs:
#  - body + eyes + eyebrows: Quaternius Universal Base Characters (Superhero_Male_FullBody.gltf)
#  - hair: Quaternius Hair_SimpleParted.gltf (same skeleton)
#  - animations: Kenney Animated Characters Protagonists (GLB), retargeted onto the Quaternius skeleton
#  - clothes: painted into the body texture by body part (floral shirt, jeans, sneakers)
import json, struct, base64, io, os, sys, math
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

UBC = '/tmp/assets/ubc/Universal Base Characters[Standard]'
BODY = UBC + '/Base Characters/Godot - UE/Superhero_Male_FullBody.gltf'
HAIR = UBC + '/Hairstyles/Rigged to Head Bone/glTF (Godot -Unreal)/Hair_SimpleParted.gltf'
KEN = '/tmp/assets/kenney/Animations/GLB format/'
OUT = sys.argv[1] if len(sys.argv) > 1 else '/tmp/assets/hero.js'

def load(path):
    if path.endswith('.glb'):
        d = open(path, 'rb').read(); off = 12; j = None; b = None
        while off < len(d):
            ln, ty = struct.unpack('<II', d[off:off + 8]); ch = d[off + 8:off + 8 + ln]
            if ty == 0x4E4F534A: j = json.loads(ch)
            else: b = ch
            off += 8 + ln
        return j, [b]
    j = json.load(open(path)); base = os.path.dirname(path)
    return j, [open(os.path.join(base, bf['uri']), 'rb').read() for bf in j['buffers']]

CT = {5120: np.int8, 5121: np.uint8, 5122: np.int16, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}
NC = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}
def acc(g, i):
    j, bufs = g; a = j['accessors'][i]; bv = j['bufferViews'][a['bufferView']]; dt = np.dtype(CT[a['componentType']]); n = NC[a['type']]
    buf = bufs[bv.get('buffer', 0)]; start = bv.get('byteOffset', 0) + a.get('byteOffset', 0); stride = bv.get('byteStride', dt.itemsize * n)
    if stride == dt.itemsize * n: arr = np.frombuffer(buf, dt, a['count'] * n, start).reshape(a['count'], n)
    else: arr = np.stack([np.frombuffer(buf, dt, n, start + k * stride) for k in range(a['count'])])
    if a.get('normalized'): arr = arr.astype(np.float32) / np.iinfo(dt).max
    return arr.astype(np.float32) if dt == np.float32 or a.get('normalized') else arr

# ---------- quaternion helpers (x, y, z, w) ----------
def qmul(a, b):
    ax, ay, az, aw = a; bx, by, bz, bw = b
    return np.array([aw * bx + ax * bw + ay * bz - az * by, aw * by - ax * bz + ay * bw + az * bx, aw * bz + ax * by - ay * bx + az * bw, aw * bw - ax * bx - ay * by - az * bz])
def qinv(q): return np.array([-q[0], -q[1], -q[2], q[3]])
def qrot(q, v): return qmul(qmul(q, np.array([v[0], v[1], v[2], 0.0])), qinv(q))[:3]
def qnorm(q): return q / (np.linalg.norm(q) or 1)
def fromto(a, b):
    a = a / (np.linalg.norm(a) or 1); b = b / (np.linalg.norm(b) or 1); c = np.cross(a, b); d = np.dot(a, b)
    if d < -0.9999: ax = np.cross(a, [1, 0, 0]); ax = ax if np.linalg.norm(ax) > 1e-3 else np.cross(a, [0, 1, 0]); return qnorm(np.array([*ax, 0.0]))
    return qnorm(np.array([c[0], c[1], c[2], 1 + d]))
def slerp(a, b, t):
    if np.dot(a, b) < 0: b = -b
    return qnorm(a * (1 - t) + b * t)

def skeleton(g, skin=0):
    j = g[0]; nodes = j['nodes']; parent = {}
    for i, n in enumerate(nodes):
        for c in n.get('children', []): parent[c] = i
    def trs(i):
        n = nodes[i]; return np.array(n.get('translation', [0, 0, 0]), float), np.array(n.get('rotation', [0, 0, 0, 1]), float), np.array(n.get('scale', [1, 1, 1]), float)
    def world(i, over=None):  # returns (pos, rot, scale) ignoring non-uniform scale quirks
        chain = []; k = i
        while k is not None: chain.append(k); k = parent.get(k)
        P = np.zeros(3); Rq = np.array([0, 0, 0, 1.0]); S = np.ones(3)
        for k in reversed(chain):
            t, r, s = over[k] if over and k in over else trs(k)
            P = P + qrot(Rq, t * S); Rq = qnorm(qmul(Rq, r)); S = S * s
        return P, Rq, S
    joints = j['skins'][skin]['joints']
    return nodes, parent, joints, trs, world

# ---------- body + hair geometry ----------
gb = load(BODY); gh = load(HAIR)
nodesB, parB, jointsB, trsB, worldB = skeleton(gb)
names = [nodesB[i]['name'] for i in jointsB]; nidx = {n: k for k, n in enumerate(names)}
ibm = acc(gb, gb[0]['skins'][0]['inverseBindMatrices']).reshape(-1, 16)
parents = [names.index(nodesB[parB[i]]['name']) if parB.get(i) in jointsB else -1 for i in jointsB]
rootNode = jointsB[0]; pre = []  # transforms of non-joint ancestors (e.g. Armature)
k = parB.get(rootNode)
while k is not None: pre.append(k); k = parB.get(k)
assert all(not any(nodesB[k].get(f) for f in ('translation', 'rotation', 'scale')) for k in pre), 'armature has a transform'
restT = []; restR = []; restS = []
for i in jointsB: t, r, s = trsB(i); restT.append(t); restR.append(r); restS.append(s)

groups = []; V = []; J = []; Wt = []; I = []
def add_mesh(g, mesh_i, tex_key, jmap):
    j = g[0]
    for p in j['meshes'][mesh_i]['primitives']:
        at = p['attributes']; pos = acc(g, at['POSITION']); nrm = acc(g, at['NORMAL']); uv = acc(g, at['TEXCOORD_0']); jo = acc(g, at['JOINTS_0']).astype(int); we = acc(g, at['WEIGHTS_0'])
        jo = np.vectorize(lambda x: jmap[x])(jo); idx = acc(g, p['indices']).reshape(-1).astype(np.int64)
        base = sum(len(v) for v in V); V.append(np.hstack([pos, nrm, uv])); J.append(jo); Wt.append(we / we.sum(1, keepdims=True)); groups.append([sum(len(x) for x in I), len(idx), tex_key]); I.append(idx + base)
jmapB = list(range(len(jointsB)))
hj = gh[0]['skins'][0]['joints']; jmapH = [nidx[gh[0]['nodes'][i]['name']] for i in hj]
meshOf = {nodesB[i]['name']: nodesB[i]['mesh'] for i in range(len(nodesB)) if 'mesh' in nodesB[i]}
add_mesh(gb, meshOf['SuperHero_Male'], 'body', jmapB); add_mesh(gb, meshOf['Eyes'], 'eyes', jmapB); add_mesh(gb, meshOf['Eyebrows'], 'hair', jmapB)
add_mesh(gh, 0, 'hair', jmapH)

# ---------- paint clothes into the body texture by body part ----------
texdir = os.path.dirname(BODY)
body = Image.open(texdir + '/T_Superhero_Male_Dark.png').convert('RGB'); SZ = 1024; body = body.resize((SZ, SZ), Image.LANCZOS)
v0 = V[0]; j0 = J[0]; w0 = Wt[0]; idx0 = I[0]
REG = {'shirt': {'spine_01', 'spine_02', 'spine_03', 'clavicle_l', 'clavicle_r', 'upperarm_l', 'upperarm_r'}, 'pants': {'pelvis', 'thigh_l', 'thigh_r', 'calf_l', 'calf_r'}, 'shoes': {'foot_l', 'foot_r', 'ball_l', 'ball_r', 'ball_leaf_l', 'ball_leaf_r'}}
masks = {r: Image.new('L', (SZ, SZ), 0) for r in REG}; draws = {r: ImageDraw.Draw(m) for r, m in masks.items()}
for t in range(0, len(idx0), 3):
    tri = idx0[t:t + 3]; score = {}
    for vi in tri:
        for c in range(4): n = names[j0[vi, c]]; score[n] = score.get(n, 0) + w0[vi, c]
    dom = max(score, key=score.get)
    # upper arm only near the shoulder half so the sleeve stops mid arm
    for r, bones in REG.items():
        if dom in bones:
            if dom.startswith('upperarm') and score[dom] < 1.6: break
            draws[r].polygon([(v0[vi, 6] * SZ, v0[vi, 7] * SZ) for vi in tri], fill=255); break
rng = np.random.default_rng(7); arr = np.asarray(body).astype(np.float32); lum = arr.mean(2, keepdims=True) / 255.0
yy, xx = np.mgrid[0:SZ, 0:SZ]
def fill(mask, colfn, keep=0.55):
    m = np.asarray(masks[mask].filter(ImageFilter.MaxFilter(5))).astype(np.float32)[..., None] / 255.0
    c = colfn(); shade = 0.5 + keep * (lum / max(lum.mean(), 1e-3)) * 0.6
    return arr * (1 - m) + np.clip(c * shade, 0, 255) * m
# floral island shirt: teal with hibiscus flowers and leaves
def shirt():
    base = np.zeros((SZ, SZ, 3), np.float32); base[:] = (34, 166, 200)
    img = Image.fromarray(base.astype(np.uint8)); d = ImageDraw.Draw(img)
    for _ in range(900):
        x, y, r = rng.integers(0, SZ), rng.integers(0, SZ), rng.integers(6, 15)
        if rng.random() < 0.45: d.ellipse([x - r * 1.6, y - r * 0.6, x + r * 1.6, y + r * 0.6], fill=(20, 110, 70))
        else:
            c = [(255, 95, 162), (255, 230, 120), (255, 255, 255), (255, 140, 60)][rng.integers(0, 4)]
            for a in range(5): ang = a * 1.2566; d.ellipse([x + math.cos(ang) * r * 0.7 - r * 0.55, y + math.sin(ang) * r * 0.7 - r * 0.55, x + math.cos(ang) * r * 0.7 + r * 0.55, y + math.sin(ang) * r * 0.7 + r * 0.55], fill=c)
            d.ellipse([x - r * 0.3, y - r * 0.3, x + r * 0.3, y + r * 0.3], fill=(255, 210, 60))
    return np.asarray(img).astype(np.float32)
def jeans():
    n = rng.normal(0, 1, (SZ, SZ)); weave = (np.sin(xx * 1.9 + yy * 1.9) * 0.5 + 0.5) * 10 + n * 6
    c = np.zeros((SZ, SZ, 3), np.float32); c[..., 0] = 52 + weave; c[..., 1] = 78 + weave; c[..., 2] = 128 + weave * 1.2; return c
def shoes():
    c = np.zeros((SZ, SZ, 3), np.float32); c[:] = (235, 235, 238); c[(yy // 6) % 7 == 0] = (40, 40, 48); return c
arr = fill('pants', jeans, 0.7)
masks_sh = masks['shirt']
arr = fill('shirt', shirt, 0.5)
arr = fill('shoes', shoes, 0.4)
color = Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8))

def jpg(img, size, q=86):
    img = img.convert('RGB').resize((size, size), Image.LANCZOS); b = io.BytesIO(); img.save(b, 'JPEG', quality=q); return 'data:image/jpeg;base64,' + base64.b64encode(b.getvalue()).decode()
def pngA(img, size):
    img = img.convert('RGBA').resize((size, size), Image.LANCZOS); b = io.BytesIO(); img.save(b, 'PNG', optimize=False); return 'data:image/png;base64,' + base64.b64encode(b.getvalue()).decode()
tex = {'body': jpg(color, 1024), 'bodyN': jpg(Image.open(UBC + '/Base Characters/Textures/Normals Unity - Godot/T_Superhero_Male_Normal.png'), 1024, 90), 'eyes': jpg(Image.open(texdir + '/T_Eye_Brown.png'), 256), 'hair': pngA(Image.fromarray(np.clip(np.asarray(Image.open(texdir + '/T_Hair_1_BaseColor.png').convert('RGB')).astype(np.float32) * np.array([0.30, 0.2, 0.13]), 0, 255).astype(np.uint8)), 512)}

# ---------- retarget Kenney animations onto the Quaternius skeleton ----------
MAP = {'Hips': 'pelvis', 'Spine': 'spine_01', 'Chest': 'spine_02', 'UpperChest': 'spine_03', 'Neck': 'neck_01', 'Head': 'Head',
       'LeftShoulder': 'clavicle_l', 'LeftArm': 'upperarm_l', 'LeftForeArm': 'lowerarm_l', 'LeftHand': 'hand_l', 'RightShoulder': 'clavicle_r', 'RightArm': 'upperarm_r', 'RightForeArm': 'lowerarm_r', 'RightHand': 'hand_r',
       'LeftUpLeg': 'thigh_l', 'LeftLeg': 'calf_l', 'LeftFoot': 'foot_l', 'LeftToes': 'ball_l', 'RightUpLeg': 'thigh_r', 'RightLeg': 'calf_r', 'RightFoot': 'foot_r', 'RightToes': 'ball_r'}
DIR = {'upperarm_l': 'lowerarm_l', 'lowerarm_l': 'hand_l', 'upperarm_r': 'lowerarm_r', 'lowerarm_r': 'hand_r', 'thigh_l': 'calf_l', 'calf_l': 'foot_l', 'thigh_r': 'calf_r', 'calf_r': 'foot_r', 'clavicle_l': 'upperarm_l', 'clavicle_r': 'upperarm_r', 'foot_l': 'ball_l', 'foot_r': 'ball_r'}
SDIR = {'LeftArm': 'LeftForeArm', 'LeftForeArm': 'LeftHand', 'RightArm': 'RightForeArm', 'RightForeArm': 'RightHand', 'LeftUpLeg': 'LeftLeg', 'LeftLeg': 'LeftFoot', 'RightUpLeg': 'RightLeg', 'RightLeg': 'RightFoot', 'LeftShoulder': 'LeftArm', 'RightShoulder': 'RightArm', 'LeftFoot': 'LeftToes', 'RightFoot': 'RightToes'}
inv_map = {v: k for k, v in MAP.items()}
restW = {}
for k, i in enumerate(jointsB): restW[names[k]] = worldB(i)
tH = restW['Head'][0][1] - min(restW['foot_l'][0][1], restW['ball_l'][0][1])
FPS = 30
def clip(file, want, loop):
    g = load(KEN + file); j = g[0]; nodes, par, joints, trs, world = skeleton(g)
    sname = {nodes[i]['name']: i for i in joints}
    an = [a for a in j['animations'] if a['name'].lower().startswith(want.lower())] or [a for a in j['animations'] if 'target' not in a['name'].lower()]
    an = an[0]; ch = {}
    for c in an['channels']:
        s = an['samplers'][c['sampler']]; ch[(c['target']['node'], c['target']['path'])] = (acc(g, s['input']).reshape(-1), acc(g, s['output']))
    dur = max(v[0][-1] for v in ch.values()); nf = max(2, int(round(dur * FPS)) + 1)
    srest = {n: world(i) for n, i in sname.items()}
    sH = srest['Head'][0][1] - min(srest['LeftFoot'][0][1], srest['LeftToes'][0][1]); scale = tH / sH
    # facing: both should have the left arm on +x; flip the source by 180 degrees around y if not
    flip = np.sign(srest['LeftArm'][0][0]) != np.sign(restW['upperarm_l'][0][0])
    G = np.array([0, 1, 0, 0.0]) if flip else np.array([0, 0, 0, 1.0])
    def sample(node, path, t, default):
        if (node, path) not in ch: return default
        ti, vo = ch[(node, path)]; k = np.searchsorted(ti, t) ; k = min(max(k, 1), len(ti) - 1); a = ti[k - 1]; b = ti[k]; f = 0 if b == a else min(1, max(0, (t - a) / (b - a)))
        if path == 'rotation': return slerp(vo[k - 1].astype(float), vo[k].astype(float), f)
        return vo[k - 1] * (1 - f) + vo[k] * f
    rots = np.zeros((nf, len(names), 4), np.float32); hip = np.zeros((nf, 3), np.float32)
    for fi in range(nf):
        t = min(dur, fi / FPS); over = {}
        for i in range(len(nodes)):
            t0, r0, s0 = trs(i); over[i] = (sample(i, 'translation', t, t0), sample(i, 'rotation', t, r0), sample(i, 'scale', t, s0))
        sw = {n: world(i, over) for n, i in sname.items()}
        neww = {}
        for k, tn in enumerate(names):
            pk = parents[k]; rl = restR[k]
            pw_new = neww[names[pk]] if pk >= 0 else np.array([0, 0, 0, 1.0])
            if pk < 0: pw_new = restW[tn][1] if True else pw_new
            pw_rest = restW[names[pk]][1] if pk >= 0 else None
            cur = qnorm(qmul(pw_new, rl)) if pk >= 0 else restW[tn][1]
            sn = inv_map.get(tn)
            if sn is not None:
                if tn in DIR and SDIR.get(sn) in sw:
                    vt = restW[DIR[tn]][0] - restW[tn][0]; vcur = qrot(qmul(pw_new, qinv(pw_rest)), vt) if pk >= 0 else vt
                    vs = qrot(G, sw[SDIR[sn]][0] - sw[sn][0]); new = qnorm(qmul(fromto(vcur, vs), cur))
                    # keep the source twist for the hands-free bones by blending a little of the world delta
                else:
                    d = qnorm(qmul(sw[sn][1], qinv(srest[sn][1]))); d = qnorm(qmul(qmul(G, d), qinv(G))); new = qnorm(qmul(d, restW[tn][1]))
            else: new = cur
            neww[tn] = new
            loc = qnorm(qmul(qinv(pw_new), new)) if pk >= 0 else qnorm(qmul(qinv(restW[tn][1]), new)) if False else restR[k]
            if pk < 0: loc = restR[k]
            rots[fi, k] = loc
        # pelvis height/offset from the source hips, in the pelvis parent's (root) space
        dp = qrot(G, sw['Hips'][0] - srest['Hips'][0]) * scale
        if loop: dp[0] = 0; dp[2] = 0
        rootW = restW[names[parents[nidx['pelvis']]]]
        hip[fi] = restT[nidx['pelvis']] + qrot(qinv(rootW[1]), dp) / rootW[2]
    return {'fps': FPS, 'n': nf, 'loop': loop, 'rot': base64.b64encode(rots.tobytes()).decode(), 'hip': base64.b64encode(hip.tobytes()).decode()}

clips = {}
for f, w, lp in [('idle.glb', 'idle', True), ('walk.glb', 'walk', True), ('run.glb', 'run', True), ('jump.glb', 'jump', False), ('shoot.glb', 'shoot', True), ('punch.glb', 'punch', False), ('death.glb', 'death', False), ('crouch.glb', 'crouch', True), ('kick.glb', 'kick', False)]:
    try: clips[w] = clip(f, w, lp); print('clip', w, clips[w]['n'])
    except Exception as e: print('clip failed', w, e)

Vall = np.vstack(V).astype(np.float32); Jall = np.vstack(J).astype(np.uint8); Wall = np.vstack(Wt).astype(np.float32); Iall = np.concatenate(I).astype(np.uint32 if len(Vall) > 65535 else np.uint16)
b64 = lambda a: base64.b64encode(a.tobytes()).decode()
asset = {'name': 'RICO (Quaternius Superhero Male, CC0)', 'verts': b64(Vall), 'joints': b64(Jall), 'weights': b64(Wall), 'idx': b64(Iall), 'idx32': Iall.dtype == np.uint32, 'groups': groups, 'tex': tex,
         'bones': {'names': names, 'parent': parents, 't': np.array(restT).ravel().tolist(), 'r': np.array(restR).ravel().tolist(), 's': np.array(restS).ravel().tolist(), 'ibm': np.round(ibm, 6).ravel().tolist()}, 'height': float(tH), 'clips': clips}
os.makedirs(os.path.dirname(OUT), exist_ok=True)
open(OUT, 'w').write('window.KM_ASSETS = window.KM_ASSETS || {}; window.KM_ASSETS.hero = ' + json.dumps(asset, separators=(',', ':')) + ';\n')
print('verts', len(Vall), 'tris', len(Iall) // 3, 'bones', len(names), 'height', round(tH, 3), 'size KB', os.path.getsize(OUT) // 1024)
