# KinemIQ animations (CC0, Quaternius Universal skeleton = same bones as our Quaternius heroes) copied straight onto male.js / female.js
import json, struct, numpy as np, base64, sys
KQ = '/tmp/a3/46d1a8bd-KinemIQ_Free_Animations_CC0_GLB/GLB/'
def gl(p):
    d = open(p, 'rb').read(); l = struct.unpack('<I', d[12:16])[0]; j = json.loads(d[20:20 + l]); o = 20 + l; return j, d[o + 8:o + 8 + struct.unpack('<I', d[o:o + 4])[0]]
CT = {5126: np.float32}
def acc(g, i):
    j, b = g; a = j['accessors'][i]; bv = j['bufferViews'][a['bufferView']]; n = {'SCALAR': 1, 'VEC3': 3, 'VEC4': 4}[a['type']]
    return np.frombuffer(b, np.float32, a['count'] * n, bv.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(a['count'], n)
def slerp(a, b, f):
    if np.dot(a, b) < 0: b = -b
    r = a * (1 - f) + b * f; return r / np.linalg.norm(r)
CLIPS = {'idle': ('Idle_relaxed', True), 'walk': ('Walk_forwards', True), 'run': ('Run_jog_forwards', True), 'sprint': ('Run_sprint', True), 'jump': ('Jump_in_the_air', True), 'land': ('Jump_landing', False),
         'crouch': ('Idle_crouching', True), 'crouchwalk': ('Walk_crouched_forwards', True), 'punch': ('Punch_cross_right_2', False), 'death': ('Death_fall_backwards', False), 'hit': ('Hit_to_the_chest', False),
         'roll': ('Dodge_roll', False), 'dance': ('Action_dance', True), 'talk': ('Idle_talking', True), 'sit': ('Idle_sitting', True)}
FPS = 24
for sex in ('male', 'female'):
    path = '/home/claude/chartmitra/app/src/main/assets/3d/models/%s.js' % sex; s = open(path).read(); mk = '.%s = ' % sex; ix = s.index(mk) + len(mk); pre = s[:ix]; A = json.loads(s[ix:].rstrip().rstrip(';'))
    B = A['bones']; names = B['names']; rest_t = np.array(B['t']).reshape(-1, 3); pk = names.index('pelvis')
    for key, (f, loop) in CLIPS.items():
        g = gl(KQ + f + '.glb'); j = g[0]; nodes = j['nodes']; idx = {n.get('name'): i for i, n in enumerate(nodes)}; an = j['animations'][0]; ch = {}
        for c in an['channels']: smp = an['samplers'][c['sampler']]; ch[(c['target']['node'], c['target']['path'])] = (acc(g, smp['input']).reshape(-1), acc(g, smp['output']))
        dur = max(v[0][-1] for v in ch.values()); nf = max(2, int(round(dur * FPS)) + 1); rot = np.zeros((nf, len(names), 4), np.float32); hip = np.zeros((nf, 3), np.float32)
        kp = nodes[idx['pelvis']].get('translation', [0, 0, 0]); sc = rest_t[pk][2] / kp[2] if kp[2] else 1
        for fi in range(nf):
            tt = min(dur, fi / FPS)
            def smp(ni, path, d):
                if (ni, path) not in ch: return np.array(d, float)
                ti, vo = ch[(ni, path)]; q = min(max(np.searchsorted(ti, tt), 1), len(ti) - 1); u = 0 if ti[q] == ti[q - 1] else np.clip((tt - ti[q - 1]) / (ti[q] - ti[q - 1]), 0, 1)
                return slerp(vo[q - 1].astype(float), vo[q].astype(float), u) if path == 'rotation' else vo[q - 1] * (1 - u) + vo[q] * u
            for k, nm in enumerate(names):
                ni = idx[nm]; rot[fi, k] = smp(ni, 'rotation', nodes[ni].get('rotation', [0, 0, 0, 1]))
            hp = smp(idx['pelvis'], 'translation', kp); d = (hp - np.array(kp)) * sc
            hip[fi] = rest_t[pk] + d
        if loop: tr = hip[-1, :2] - hip[0, :2]; hip[:, :2] -= np.outer(np.arange(nf) / max(1, nf - 1), tr) + (hip[0, :2] - rest_t[pk][:2])  # remove forward drift, keep the hip sway
        A['clips'][key] = {'fps': FPS, 'n': nf, 'loop': loop, 'rot': base64.b64encode(rot.tobytes()).decode(), 'hip': base64.b64encode(hip.tobytes()).decode()}
    out = pre + json.dumps(A, separators=(',', ':')) + ';\n'; open(path, 'w').write(out); print(sex, len(out), list(A['clips']), file=sys.stderr)
