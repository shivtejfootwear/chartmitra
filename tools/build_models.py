# Builds 3d/models/male.js and female.js for Neon City from the supplied CC0 packs:
#  Quaternius Universal Base Characters (bodies, skins, normal maps, hair styles) +
#  Kenney Animated Characters Protagonists (animations, retargeted onto the Quaternius skeleton).
# Clothes are clothing masks (top / bottom / shoes + fabric shading) so the game can dress every person in plain colours.
import json, struct, base64, io, os, sys, math
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
exec(open(os.path.join(os.path.dirname(__file__), 'gltf_common.py')).read().split('# ---------- body + hair geometry ----------')[0])  # loaders + quaternion helpers + skeleton()

UBC = '/tmp/assets/ubc/Universal Base Characters[Standard]'; BC = UBC + '/Base Characters/'; HD = UBC + '/Hairstyles/Rigged to Head Bone/glTF (Godot -Unreal)/'
KEN = '/tmp/assets/kenney/Animations/GLB format/'
OUTDIR = sys.argv[1]
MAP = {'Hips': 'pelvis', 'Spine': 'spine_01', 'Chest': 'spine_02', 'UpperChest': 'spine_03', 'Neck': 'neck_01', 'Head': 'Head', 'LeftShoulder': 'clavicle_l', 'LeftArm': 'upperarm_l', 'LeftForeArm': 'lowerarm_l', 'LeftHand': 'hand_l', 'RightShoulder': 'clavicle_r', 'RightArm': 'upperarm_r', 'RightForeArm': 'lowerarm_r', 'RightHand': 'hand_r', 'LeftUpLeg': 'thigh_l', 'LeftLeg': 'calf_l', 'LeftFoot': 'foot_l', 'LeftToes': 'ball_l', 'RightUpLeg': 'thigh_r', 'RightLeg': 'calf_r', 'RightFoot': 'foot_r', 'RightToes': 'ball_r'}
DIR = {'upperarm_l': 'lowerarm_l', 'lowerarm_l': 'hand_l', 'upperarm_r': 'lowerarm_r', 'lowerarm_r': 'hand_r', 'thigh_l': 'calf_l', 'calf_l': 'foot_l', 'thigh_r': 'calf_r', 'calf_r': 'foot_r', 'clavicle_l': 'upperarm_l', 'clavicle_r': 'upperarm_r', 'foot_l': 'ball_l', 'foot_r': 'ball_r'}
SDIR = {'LeftArm': 'LeftForeArm', 'LeftForeArm': 'LeftHand', 'RightArm': 'RightForeArm', 'RightForeArm': 'RightHand', 'LeftUpLeg': 'LeftLeg', 'LeftLeg': 'LeftFoot', 'RightUpLeg': 'RightLeg', 'RightLeg': 'RightFoot', 'LeftShoulder': 'LeftArm', 'RightShoulder': 'RightArm', 'LeftFoot': 'LeftToes', 'RightFoot': 'RightToes'}
inv_map = {v: k for k, v in MAP.items()}
b64 = lambda a: base64.b64encode(np.ascontiguousarray(a).tobytes()).decode()
def jpg(img, size, q=86):
    img = img.convert('RGB').resize((size, size), Image.LANCZOS); b = io.BytesIO(); img.save(b, 'JPEG', quality=q); return 'data:image/jpeg;base64,' + base64.b64encode(b.getvalue()).decode()
def png(img, size):
    img = img.resize((size, size), Image.LANCZOS); b = io.BytesIO(); img.save(b, 'PNG'); return 'data:image/png;base64,' + base64.b64encode(b.getvalue()).decode()

def build(sex):
    F = sex == 'female'; Big = 'Female' if F else 'Male'
    gb = load(BC + 'Godot - UE/Superhero_%s_FullBody.gltf' % Big)
    nodesB, parB, jointsB, trsB, worldB = skeleton(gb)
    names = [nodesB[i]['name'] for i in jointsB]; nidx = {n: k for k, n in enumerate(names)}
    ibm = acc(gb, gb[0]['skins'][0]['inverseBindMatrices']).reshape(-1, 4, 4)  # column-major per matrix -> transpose to use
    ibmM = np.array([m.T for m in ibm])
    parents = [names.index(nodesB[parB[i]]['name']) if parB.get(i) in jointsB else -1 for i in jointsB]
    restT, restR, restS = [], [], []
    for i in jointsB: t, r, s = trsB(i); restT.append(t); restR.append(r); restS.append(s)
    groups, V, J, Wt, I = [], [], [], [], []
    def add(g, mesh_i, key, jmap, ibm_src=None):
        j = g[0]
        for p in j['meshes'][mesh_i]['primitives']:
            at = p['attributes']; pos = acc(g, at['POSITION']).astype(np.float64); nrm = acc(g, at['NORMAL']).astype(np.float64); uv = acc(g, at['TEXCOORD_0']); jo = np.vectorize(lambda x: jmap[x])(acc(g, at['JOINTS_0']).astype(int)); we = acc(g, at['WEIGHTS_0'])
            if ibm_src is not None:  # move the hair from its own bind space into this body's bind space (hair is rigged to the head)
                dom = jo[np.arange(len(jo)), we.argmax(1)]
                for k in np.unique(dom):
                    M = np.linalg.inv(ibmM[k]) @ ibm_src[k]; sel = dom == k
                    pos[sel] = (np.c_[pos[sel], np.ones(sel.sum())] @ M.T)[:, :3]; nrm[sel] = nrm[sel] @ M[:3, :3].T
            idx = acc(g, p['indices']).reshape(-1).astype(np.int64); base = sum(len(v) for v in V)
            V.append(np.hstack([pos, nrm, uv]).astype(np.float32)); J.append(jo); Wt.append(we / we.sum(1, keepdims=True)); groups.append([int(sum(len(x) for x in I)), int(len(idx)), key]); I.append(idx + base)
    meshOf = {nodesB[i]['name']: nodesB[i]['mesh'] for i in range(len(nodesB)) if 'mesh' in nodesB[i]}
    ident = list(range(len(names)))
    add(gb, meshOf['Superhero_Female' if F else 'SuperHero_Male'], 'body', ident); add(gb, meshOf['Eyes'], 'eyes', ident); add(gb, meshOf['Eyebrows'], 'brows', ident)
    hairs = ['Hair_Long', 'Hair_Buns', 'Hair_BuzzedFemale'] if F else ['Hair_Buzzed', 'Hair_SimpleParted', 'Hair_Long', 'Hair_Beard']
    hairTex = {}
    for h in hairs:
        gh = load(HD + h + '.gltf'); hj = gh[0]['skins'][0]['joints']; jm = [nidx[gh[0]['nodes'][i]['name']] for i in hj]
        hibm = acc(gh, gh[0]['skins'][0]['inverseBindMatrices']).reshape(-1, 4, 4); src = np.zeros((len(names), 4, 4))
        for a, k in enumerate(jm): src[k] = hibm[a].T
        mat = gh[0]['materials'][0]['name']; hairTex[h] = 'hair2' if mat.endswith('2') else 'hair1'
        add(gh, 0, h, jm, src)
    # ---------- clothing masks: R top, G bottom, B shoes, A fabric shading ----------
    SZ = 512; base = Image.open(BC + 'Textures/T_Superhero_%s_%s.png' % (Big, 'Dark_BaseColor' if F else 'Dark')).convert('RGB').resize((SZ, SZ), Image.LANCZOS)
    arr = np.asarray(base).astype(np.float32); lum = arr.mean(2); skinAvg = np.median(lum[lum > 60]); dark = lum < skinAvg * 0.35
    shade = np.clip(lum / skinAvg, 0.62, 1.25); shade[dark] = 0.92; shade = np.asarray(Image.fromarray((shade / 1.3 * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.2)))
    v0, j0, w0, i0 = V[0], J[0], Wt[0], I[0] - 0
    tri_bone = []
    for t in range(0, len(i0), 3):
        tri = i0[t:t + 3]; sc = {}
        for vi in tri:
            for c in range(4): n = names[j0[vi, c]]; sc[n] = sc.get(n, 0) + w0[vi, c]
        d = max(sc, key=sc.get); tri_bone.append((tri, d, sc[d], np.mean(v0[tri, 1])))
    def region(pred):
        m = Image.new('L', (SZ, SZ), 0); dr = ImageDraw.Draw(m)
        for tri, d, s, y in tri_bone:
            if pred(d, s, y): dr.polygon([(v0[vi, 6] * SZ, v0[vi, 7] * SZ) for vi in tri], fill=255)
        return np.asarray(m.filter(ImageFilter.MaxFilter(3))) > 0
    SP = {'spine_01', 'spine_02', 'spine_03', 'clavicle_l', 'clavicle_r'}; UA = {'upperarm_l', 'upperarm_r'}; LA = {'lowerarm_l', 'lowerarm_r'}
    LEG = {'pelvis', 'thigh_l', 'thigh_r', 'calf_l', 'calf_r'}; FT = {'foot_l', 'foot_r', 'ball_l', 'ball_r', 'ball_leaf_l', 'ball_leaf_r'}
    zs = sorted(y for _, d, _, y in tri_bone if d in ('thigh_l', 'calf_l')); knee = np.percentile(zs, 50) if zs else 0
    tee = region(lambda d, s, y: d in SP or (d in UA and s > 1.6)); longs = region(lambda d, s, y: d in SP | UA | LA); tank = region(lambda d, s, y: d in SP and d not in ('clavicle_l', 'clavicle_r') or (d in ('clavicle_l', 'clavicle_r') and s > 2.2))
    crop = region(lambda d, s, y: d in ('spine_02', 'spine_03', 'clavicle_l', 'clavicle_r') or (d in UA and s > 2.2))
    pants = region(lambda d, s, y: d in LEG); shorts = region(lambda d, s, y: d == 'pelvis' or (d in ('thigh_l', 'thigh_r') and s > 1.4)); skirt = region(lambda d, s, y: d == 'pelvis' or d in ('thigh_l', 'thigh_r'))
    shoes = region(lambda d, s, y: d in FT); upper = region(lambda d, s, y: d in SP); pelv = region(lambda d, s, y: d == 'pelvis' or d in ('thigh_l', 'thigh_r'))
    none = np.zeros((SZ, SZ), bool)
    styles = {'tee': (tee, pants), 'long': (longs, pants), 'tank': (tank, shorts), 'shorts': (none, shorts), 'teeshorts': (tee, shorts)}
    if F: styles = {'tee': (tee, pants), 'long': (longs, pants), 'crop': (crop, shorts), 'dress': (tee | pants & skirt, skirt), 'swim': (dark & upper, dark & pelv)}
    masks = {}
    for k, (top, bot) in styles.items():
        m = np.zeros((SZ, SZ, 4), np.uint8); m[..., 0] = top * 255; m[..., 1] = (bot & ~top) * 255 if k != 'dress' else bot * 255
        m[..., 2] = (shoes if k not in ('swim', 'shorts') else none) * 255; m[..., 3] = shade
        if k == 'dress': m[..., 0] = (tee) * 255
        masks[k] = png(Image.fromarray(m, 'RGBA'), 512)
    tex = {'skinL': jpg(Image.open(BC + 'Textures/T_Superhero_%s_%s.png' % (Big, 'Light_BaseColor' if F else 'Ligh')), 1024), 'skinD': jpg(Image.open(BC + 'Textures/T_Superhero_%s_%s.png' % (Big, 'Dark_BaseColor' if F else 'Dark')), 1024),
           'bodyN': jpg(Image.open(BC + 'Textures/Normals Unity - Godot/T_Superhero_%s_Normal.png' % Big), 1024, 90), 'eyes': jpg(Image.open(BC + 'Textures/T_Eye_Brown.png'), 256),
           'hair1': png(Image.open(BC + 'Textures/T_Hair_1_BaseColor.png').convert('RGB'), 512), 'hair2': png(Image.open(BC + 'Textures/T_Hair_2_BaseColor.png').convert('RGB'), 512)}
    for k, v in masks.items(): tex['mask_' + k] = v
    # ---------- animations ----------
    restW = {names[k]: worldB(i) for k, i in enumerate(jointsB)}
    tH = restW['Head'][0][1] - min(restW['foot_l'][0][1], restW['ball_l'][0][1])
    def clip(file, want, loop):
        g = load(KEN + file); j = g[0]; nodes, par, joints, trs, world = skeleton(g); sname = {nodes[i]['name']: i for i in joints}
        an = [a for a in j['animations'] if a['name'].lower().startswith(want.lower())] or [a for a in j['animations'] if 'target' not in a['name'].lower()]; an = an[0]; ch = {}
        for c in an['channels']: s = an['samplers'][c['sampler']]; ch[(c['target']['node'], c['target']['path'])] = (acc(g, s['input']).reshape(-1), acc(g, s['output']))
        dur = max(v[0][-1] for v in ch.values()); nf = max(2, int(round(dur * 30)) + 1); srest = {n: world(i) for n, i in sname.items()}
        sH = srest['Head'][0][1] - min(srest['LeftFoot'][0][1], srest['LeftToes'][0][1]); scale = tH / sH
        G = np.array([0, 1, 0, 0.0]) if np.sign(srest['LeftArm'][0][0]) != np.sign(restW['upperarm_l'][0][0]) else np.array([0, 0, 0, 1.0])
        def sm(node, path, t, d):
            if (node, path) not in ch: return d
            ti, vo = ch[(node, path)]; k = min(max(np.searchsorted(ti, t), 1), len(ti) - 1); a, b = ti[k - 1], ti[k]; f = 0 if b == a else min(1, max(0, (t - a) / (b - a)))
            return slerp(vo[k - 1].astype(float), vo[k].astype(float), f) if path == 'rotation' else vo[k - 1] * (1 - f) + vo[k] * f
        rots = np.zeros((nf, len(names), 4), np.float32); hip = np.zeros((nf, 3), np.float32)
        for fi in range(nf):
            t = min(dur, fi / 30); over = {i: tuple(sm(i, p, t, v) for p, v in zip(('translation', 'rotation', 'scale'), trs(i))) for i in range(len(nodes))}
            sw = {n: world(i, over) for n, i in sname.items()}; neww = {}
            for k, tn in enumerate(names):
                pk = parents[k]
                if pk < 0: neww[tn] = restW[tn][1]; rots[fi, k] = restR[k]; continue
                pw = neww[names[pk]]; cur = qnorm(qmul(pw, restR[k])); sn = inv_map.get(tn)
                if sn is not None and tn in DIR and SDIR.get(sn) in sw:
                    vt = restW[DIR[tn]][0] - restW[tn][0]; vcur = qrot(qmul(pw, qinv(restW[names[pk]][1])), vt); vs = qrot(G, sw[SDIR[sn]][0] - sw[sn][0]); new = qnorm(qmul(fromto(vcur, vs), cur))
                elif sn is not None:
                    d = qnorm(qmul(sw[sn][1], qinv(srest[sn][1]))); d = qnorm(qmul(qmul(G, d), qinv(G))); new = qnorm(qmul(d, restW[tn][1]))
                else: new = cur
                neww[tn] = new; rots[fi, k] = qnorm(qmul(qinv(pw), new))
            dp = qrot(G, sw['Hips'][0] - srest['Hips'][0]) * scale
            if loop: dp[0] = 0; dp[2] = 0
            rw = restW[names[parents[nidx['pelvis']]]]; hip[fi] = restT[nidx['pelvis']] + qrot(qinv(rw[1]), dp) / rw[2]
        return {'fps': 30, 'n': nf, 'loop': loop, 'rot': b64(rots), 'hip': b64(hip)}
    clips = {}
    for f, w, lp in [('idle.glb', 'idle', True), ('walk.glb', 'walk', True), ('run.glb', 'run', True), ('jump.glb', 'jump', False), ('shoot.glb', 'shoot', True), ('punch.glb', 'punch', False), ('death.glb', 'death', False), ('crouch.glb', 'crouch', True), ('kick.glb', 'kick', False)]:
        clips[w] = clip(f, w, lp)
    Vall = np.vstack(V).astype(np.float32); Jall = np.vstack(J).astype(np.uint8); Wall = np.vstack(Wt).astype(np.float32); big = len(Vall) > 65535; Iall = np.concatenate(I).astype(np.uint32 if big else np.uint16)
    asset = {'name': 'Quaternius Superhero %s (CC0) + Kenney animations (CC0)' % Big, 'verts': b64(Vall), 'joints': b64(Jall), 'weights': b64(Wall), 'idx': b64(Iall), 'idx32': bool(big), 'groups': groups, 'tex': tex, 'hairTex': hairTex,
             'bones': {'names': names, 'parent': parents, 't': np.array(restT).ravel().tolist(), 'r': np.array(restR).ravel().tolist(), 's': np.array(restS).ravel().tolist(), 'ibm': np.round(ibm.reshape(-1, 16), 6).ravel().tolist()}, 'height': float(tH), 'clips': clips}
    out = os.path.join(OUTDIR, sex + '.js'); open(out, 'w').write('window.KM_ASSETS = window.KM_ASSETS || {}; window.KM_ASSETS.%s = ' % sex + json.dumps(asset, separators=(',', ':')) + ';\n')
    print(sex, 'verts', len(Vall), 'groups', [g[2] for g in groups], 'KB', os.path.getsize(out) // 1024)
build('male'); build('female')
