import struct, zlib, sys, numpy as np
def parse(path):
    b = open(path, 'rb').read(); ver = struct.unpack('<I', b[23:27])[0]; big = ver >= 7500
    def node(o):
        if big: end, n, pl = struct.unpack('<QQQ', b[o:o+24]); o += 24
        else: end, n, pl = struct.unpack('<III', b[o:o+12]); o += 12
        if end == 0: return None, o
        ln = b[o]; name = b[o+1:o+1+ln].decode('latin1'); o += 1 + ln; props = []
        for _ in range(n):
            t = chr(b[o]); o += 1
            if t in 'YCIFDL': fmt = {'Y':'<h','C':'<?','I':'<i','F':'<f','D':'<d','L':'<q'}[t]; sz = struct.calcsize(fmt); props.append(struct.unpack(fmt, b[o:o+sz])[0]); o += sz
            elif t in 'fdlib':
                al, enc, cl = struct.unpack('<III', b[o:o+12]); o += 12; raw = b[o:o+cl]; o += cl
                if enc: raw = zlib.decompress(raw)
                props.append(np.frombuffer(raw, {'f':'<f4','d':'<f8','l':'<i8','i':'<i4','b':'<u1'}[t]))
            elif t in 'SR': l = struct.unpack('<I', b[o:o+4])[0]; o += 4; v = b[o:o+l]; props.append(v.decode('latin1') if t == 'S' else v); o += l
        kids = []
        while o < end:
            k, o2 = node(o)
            if k is None: o = o2; break
            kids.append(k); o = o2
        return {'name': name, 'props': props, 'kids': kids}, end
    o = 27; top = []
    while o < len(b) - 200:
        k, o = node(o)
        if k is None: break
        top.append(k)
    return top
def find(n, name): return [k for k in n['kids'] if k['name'] == name]
