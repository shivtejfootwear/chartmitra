# Vehicles (wheels separate), jet, Kenney City Kit buildings, road textures and sound samples.
import sys, os, json, base64, io, subprocess, numpy as np
sys.path.insert(0, os.path.dirname(__file__)); import common2 as C
from PIL import Image
UP = '/mnt/user-data/uploads/'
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
