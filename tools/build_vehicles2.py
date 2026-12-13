# Owner-supplied sports car (FBX) -> drivable kit "vortex" (KM_ASSETS.vehicles, separate spinning wheels).
# Badges removed, plates blanked, window openings turned into tinted glass, body paint repaintable.
import sys, os, json, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import common2 as C, fbx_read as F
SRC, OUT = sys.argv[1], sys.argv[2]
top = F.parse(SRC); T = {t['name']: t for t in top}; obj = T['Objects']; byid = {k['props'][0]: k for k in obj['kids']}
par, geo_of, mat_of = {}, {}, {}
for c in T['Connections']['kids']:
    if c['props'][0] != 'OO': continue
    a, b = c['props'][1], c['props'][2]
    if a in byid and byid[a]['name'] == 'Geometry': geo_of[b] = a
    elif a in byid and byid[a]['name'] == 'Model': par[a] = b
    elif a in byid and byid[a]['name'] == 'Material': mat_of.setdefault(b, []).append(a)
def p70(n): return {p['props'][0]: p['props'][4:] for p in (F.find(n, 'Properties70')[0]['kids'] if F.find(n, 'Properties70') else [])}
def Rm3(e):
    x, y, z = np.radians(e); cx, sx, cy, sy, cz, sz = np.cos(x), np.sin(x), np.cos(y), np.sin(y), np.cos(z), np.sin(z)
    return np.array([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]]) @ np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]]) @ np.array([[1, 0, 0], [0, cx, -sx], [0, sx, cx]])
def H(R=None, t=None, s=None):
    m = np.eye(4)
    if R is not None: m[:3, :3] = R
    if s is not None: m[:3, :3] = m[:3, :3] @ np.diag(s)
    if t is not None: m[:3, 3] = t
    return m
def world(mid):
    d = p70(byid[mid]); g = lambda k, dv: np.array(d.get(k, dv), float)
    rp, sp = g('RotationPivot', [0, 0, 0]), g('ScalingPivot', [0, 0, 0])
    m = H(t=g('Lcl Translation', [0, 0, 0])) @ H(t=g('RotationOffset', [0, 0, 0])) @ H(t=rp) @ H(Rm3(g('PreRotation', [0, 0, 0]))) @ H(Rm3(g('Lcl Rotation', [0, 0, 0]))) @ np.linalg.inv(H(Rm3(g('PostRotation', [0, 0, 0])))) @ H(t=-rp) @ H(t=g('ScalingOffset', [0, 0, 0])) @ H(t=sp) @ H(s=g('Lcl Scaling', [1, 1, 1])) @ H(t=-sp)
    p = par.get(mid); return world(p) @ m if p in byid and byid[p]['name'] == 'Model' else m
srgb = lambda c: [float(min(1, max(0, x)) ** (1 / 2.2)) for x in c[:3]]
MARK = [0.123, 0.456, 0.789]
parts = []
for mid, gid in geo_of.items():
    gm = byid[gid]; V = F.find(gm, 'Vertices'); I = F.find(gm, 'PolygonVertexIndex')
    if not V or not I: continue
    d = p70(byid[mid]); v = V[0]['props'][0].reshape(-1, 3) * np.array(d.get('GeometricScaling', [1, 1, 1])); v = v @ Rm3(d.get('GeometricRotation', [0, 0, 0])).T + np.array(d.get('GeometricTranslation', [0, 0, 0]))
    W = world(mid); v = v @ W[:3, :3].T + W[:3, 3]; flip = np.linalg.det(W[:3, :3]) < 0
    tri, poly = [], []
    for k in I[0]['props'][0]:
        if k < 0:
            poly.append(~k); tri += [[poly[0], poly[j], poly[j + 1]] for j in range(1, len(poly) - 1)]; poly = []
        else: poly.append(k)
    tri = np.array(tri, np.int64)
    if flip: tri = tri[:, ::-1]
    mm = byid[mat_of[mid][0]] if mid in mat_of else None; mn = mm['props'][1].split('\x00')[0] if mm else ''; base = list(p70(mm).get('DiffuseColor', [0.6, 0.6, 0.6]))[:3] if mm else [0.6, 0.6, 0.6]
    parts.append((v, tri, mn, base))
# classify (units are inches, +z = front, y up)
def colour(mn, base, lo, hi):
    if mn == 'Cobalt': return None                                   # brand badges: removed
    if mn == 'Color_I01': return [0.92, 0.92, 0.9], 0                # number plates: blank
    if mn == 'Material3': return MARK, C.PAINT                        # body paint
    if mn == 'Color_009' and hi[1] - lo[1] > 20: return [0.06, 0.08, 0.11], C.GLASS   # window openings -> glass
    if mn == 'Material9': return [0.85, 0.86, 0.9], C.CHROME          # rims
    if mn == 'Color_003' or mn == 'Color_002' or mn == 'silver1': return [0.62, 0.63, 0.66], C.CHROME
    if mn == 'body1': return [1, 0.97, 0.9], 0.8                       # head/tail lamp lenses
    return srgb(base), 0
WH = [(1, 52.0), (0, -63.0)]                                          # (front?, axle z)
def wheel_of(lo, hi):
    cz = (lo[2] + hi[2]) / 2
    if hi[1] > 30 or max(abs(lo[0]), abs(hi[0])) < 28: return None
    for fr, az in WH:
        if abs(cz - az) < 16: return (fr, (lo[0] + hi[0]) / 2 < 0)
    return None
S = 0.0254
def mesh(group, cell):
    Ps, Ns, Cs = [], [], []
    for v, tri, col in group:
        P = v * S
        if cell and len(P) > 200:
            P2, N2, rep, t = C.decimate(P, np.zeros_like(P), np.zeros((len(P), 2)), None, cell, tri)
        else: P2, t = P, tri
        if not len(t): continue
        fn = np.cross(P2[t[:, 1]] - P2[t[:, 0]], P2[t[:, 2]] - P2[t[:, 0]]); vn = np.zeros_like(P2); [np.add.at(vn, t[:, k], fn) for k in range(3)]
        vn /= np.maximum(np.linalg.norm(vn, axis=1, keepdims=True), 1e-9); fl = fn / np.maximum(np.linalg.norm(fn, axis=1, keepdims=True), 1e-9)
        tn = vn[t.reshape(-1)].reshape(-1, 3, 3); tn = np.where((tn * fl[:, None, :]).sum(2, keepdims=True) < 0.6, fl[:, None, :], tn)   # keep hard edges sharp
        Ps.append(P2[t.reshape(-1)]); Ns.append(tn.reshape(-1, 3)); Cs.append(np.tile(list(col[0]) + [col[1]], (len(t) * 3, 1)))
    return np.vstack(Ps), np.vstack(Ns), np.vstack(Cs)
body, wheels = [], {}
for v, tri, mn, base in parts:
    lo, hi = v.min(0), v.max(0); col = colour(mn, base, lo, hi)
    if col is None: continue
    w = wheel_of(lo, hi)
    if w: wheels.setdefault(w, []).append((v, tri, col))
    else: body.append((v, tri, col))
Pb, Nb, Cb = mesh(body, 0.022)
allP = np.vstack([Pb] + [mesh(g, 0.02)[0] for g in wheels.values()]); lo, hi = allP.min(0), allP.max(0); cen = (lo + hi) / 2; cen[1] = lo[1]
out = {'body': C.pack(Pb - cen, Nb, Cb), 'wheels': [], 'size': (hi - lo).round(3).tolist()}
out['body']['paint'] = [i for i, c in enumerate(out['body']['pal']) if abs(c[0] - 0.123) < 0.01 and abs(c[2] - 0.789) < 0.01]
for (fr, left), g in sorted(wheels.items()):
    P, N, Cc = mesh(g, 0.02); c0 = (P.min(0) + P.max(0)) / 2; r = (P.max(0)[1] - P.min(0)[1]) / 2
    out['wheels'].append({'c': (c0 - cen).round(3).tolist(), 'f': bool(fr), 'l': bool(left), 'r': round(float(r), 3), 'm': C.pack(P - c0, N, Cc)})
out['def'] = [0.04, 0.42, 0.36]; out['src'] = 'provided by the owner (badges removed)'
print('vortex size', out['size'], 'wheels', len(out['wheels']), [w['r'] for w in out['wheels']], 'body tris', len(Pb) // 3, 'paint', len(out['body']['paint']), file=sys.stderr)
s = 'window.KM_ASSETS = window.KM_ASSETS || {}; window.KM_ASSETS.vehicles = Object.assign(window.KM_ASSETS.vehicles || {}, ' + json.dumps({'vortex': out}, separators=(',', ':')) + ');\n'
open(OUT + '/vehicles2.js', 'w').write(s); print('vehicles2.js', len(s) // 1024, 'KB', file=sys.stderr)
