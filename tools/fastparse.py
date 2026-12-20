# Rewrites the big models/*.js asset files so the data is a JSON string handed to JSON.parse()
# instead of a JavaScript object literal. JSON.parse is several times faster than the JS parser
# on multi-megabyte literals, which is most of the game's start-up time.
import sys, os, glob, json, re

SRC = '/home/claude/chartmitra/app/src/main/assets/3d/models'


def spans(s):
    """byte spans of every top-level {...} literal that follows '= ' or '|| {}, '"""
    out = []
    for m in re.finditer(r'(?:=\s*|\|\|\s*\{\},\s*)(\{)', s):
        i = m.start(1)
        if out and i < out[-1][1]: continue
        d, j, q = 0, i, False
        while j < len(s):
            c = s[j]
            if q:
                if c == '\\': j += 2; continue
                if c == '"': q = False
            elif c == '"': q = True
            elif c == '{': d += 1
            elif c == '}':
                d -= 1
                if d == 0: out.append((i, j + 1)); break
            j += 1
    return out


def conv(path):
    s = open(path).read()
    sp = spans(s)
    if not sp: return 0, 'no literal'
    big = [(a, b) for a, b in sp if b - a > 20000]
    if not big: return 0, 'small'
    out, last, n = [], 0, 0
    for a, b in big:
        body = s[a:b]
        try:
            obj = json.loads(body)
        except Exception as e:
            return 0, 'not json: %s' % e
        txt = json.dumps(obj, separators=(',', ':'))
        if "'" in txt or '\\' in txt:
            txt = txt.replace('\\', '\\\\').replace("'", "\\'")
        out.append(s[last:a]); out.append("JSON.parse('" + txt + "')"); last = b; n += 1
    out.append(s[last:])
    open(path, 'w').write(''.join(out))
    return n, 'ok'


tot = 0
for p in sorted(glob.glob(SRC + '/*.js')):
    if 'JSON.parse(' in open(p).read(): print(os.path.basename(p), 'already done', file=sys.stderr); continue
    n, msg = conv(p); tot += n
    print('%-16s %s %s' % (os.path.basename(p), n, msg), file=sys.stderr)
print('converted', tot, 'literals', file=sys.stderr)
