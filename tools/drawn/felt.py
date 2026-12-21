# felt.py: one big hand-inked casino felt for the card room, drawn rather than tiled.
# Method borrowed from the claudedraw skill: every line is resampled and pushed sideways by an
# Ornstein-Uhlenbeck random walk (a hand that drifts and corrects), then smoothed; nothing is a
# straight vector. Suits are drawn the same way, each a little different in size and tilt, like a
# printed fabric. The cloth itself gets fibre grain and soft mottling instead of a glow.
import math, random, sys
import numpy as np, cv2, cairocffi as cairo

W, H = int(sys.argv[2]) if len(sys.argv) > 2 else 2400, int(sys.argv[3]) if len(sys.argv) > 3 else 1500
OUT = sys.argv[1] if len(sys.argv) > 1 else '/tmp/felt.png'
random.seed(7); rng = np.random.default_rng(7)
import os
PLAIN = os.environ.get('FELT_MODE') == 'plain'
if os.environ.get('FELT_BASE') == 'green':
    BASE = (0x4f, 0x7d, 0x5a); INK = (0x5f, 0x8e, 0x69); DEEP = (0x3b, 0x63, 0x45)
else:
    BASE = (0x87, 0x33, 0x27); INK = (0xa8, 0x4a, 0x40); DEEP = (0x6a, 0x26, 0x1f)

def ou_wobble(pts, strength, decay=0.88, smooth=5):
    n = len(pts); out = []; ou = 0.0; ns = strength * math.sqrt(1 - decay ** 2)
    for i, (x, y) in enumerate(pts):
        a = pts[max(0, i - 1)]; b = pts[min(n - 1, i + 1)]
        dx, dy = b[0] - a[0], b[1] - a[1]; d = math.hypot(dx, dy) or 1
        ou = ou * decay + random.gauss(0, ns)
        out.append((x - dy / d * ou, y + dx / d * ou))
    sm = []
    for i in range(n):
        lo, hi = max(0, i - smooth // 2), min(n, i + smooth // 2 + 1)
        sm.append((sum(p[0] for p in out[lo:hi]) / (hi - lo), sum(p[1] for p in out[lo:hi]) / (hi - lo)))
    return sm

def line_pts(x0, y0, x1, y1, step=14):
    n = max(2, int(math.hypot(x1 - x0, y1 - y0) / step))
    return [(x0 + (x1 - x0) * t / n, y0 + (y1 - y0) * t / n) for t in range(n + 1)]

# 1. the cloth: base colour, slow mottling, then fibres
img = np.zeros((H, W, 3), np.float32); img[:] = BASE[::-1]
low = rng.normal(0, 1, (H // 60 + 2, W // 60 + 2)).astype(np.float32)
low = cv2.resize(low, (W, H), interpolation=cv2.INTER_CUBIC); low = cv2.GaussianBlur(low, (0, 0), 30)
low = low / (np.abs(low).max() + 1e-6)
img *= (1 + 0.05 * low)[..., None]
fine = rng.normal(0, 1, (H, W)).astype(np.float32); fine = cv2.GaussianBlur(fine, (0, 0), 0.8)
img *= (1 + 0.035 * fine / (fine.std() + 1e-6))[..., None]
img = np.clip(img, 0, 255).astype(np.uint8)
surf = cairo.ImageSurface(cairo.FORMAT_RGB24, W, H)
buf = np.ndarray((H, W, 4), np.uint8, surf.get_data()); buf[..., :3] = img; buf[..., 3] = 255
surf.mark_dirty()
c = cairo.Context(surf); c.set_line_cap(cairo.LINE_CAP_ROUND); c.set_line_join(cairo.LINE_JOIN_ROUND)

# fibres: short curved hairs at random angles, a touch lighter and darker than the cloth
for _ in range(int(W * H / 260)):
    x, y = random.random() * W, random.random() * H; a = random.random() * math.pi; L = random.uniform(3, 9)
    light = random.random() < .5
    c.set_source_rgba(*(np.array(INK if light else DEEP) / 255), random.uniform(.12, .3))
    c.set_line_width(random.uniform(.5, 1.1))
    c.move_to(x, y); c.curve_to(x + math.cos(a) * L * .3, y + math.sin(a) * L * .3 + 1, x + math.cos(a) * L * .7, y + math.sin(a) * L * .7 - 1, x + math.cos(a) * L, y + math.sin(a) * L); c.stroke()

if PLAIN:
    surf.flush(); arr = np.ndarray((H, W, 4), np.uint8, surf.get_data())[..., :3].copy(); cv2.imwrite(OUT, arr, [cv2.IMWRITE_WEBP_QUALITY, 82]); print(OUT); sys.exit()
# 2. the printed lattice: two families of diagonals, each drawn as one wobbling pen line with the
#    odd lift, line weight and ink density drifting along it
S = 118  # diamond half-diagonal
def pen(pts, base_w, alpha):
    pts = ou_wobble(pts, strength=2.2)
    i = 0
    while i < len(pts) - 1:
        run = random.randint(30, 110)  # the pen lifts now and then, leaving a hairline gap
        seg = pts[i:i + run + 1]
        if len(seg) > 1:
            c.set_source_rgba(*(np.array(INK) / 255), alpha * random.uniform(.8, 1.05))
            c.set_line_width(base_w * random.uniform(.8, 1.2))
            c.move_to(*seg[0])
            for k in range(1, len(seg) - 1, 2):
                x1, y1 = seg[k]; x2, y2 = seg[k + 1]; c.curve_to(x1, y1, x1, y1, x2, y2)
            c.stroke()
        i += run + random.randint(1, 2)
for k in range(-H // S - 2, W // S + 3):
    x = k * S * 2
    pen(line_pts(x - 40, -40, x + H + 40, H + 40), 3.0, .82)   # down-right
    pen(line_pts(x + 40, -40, x - H - 40, H + 40), 3.0, .82)   # down-left
    pen(line_pts(x - 40 + 10, -40, x + 10 + H + 40, H + 40), 1.0, .42)  # a thin second rule beside each, like a double print
for k in range(-H // S - 2, W // S + 3):
    x = k * S * 2
    pen(line_pts(x + 40 + 10, -40, x + 10 - H - 40, H + 40), 1.0, .42)

# 3. a suit in every diamond, alternating hearts and spades by row, each its own size and tilt
def heart(s):
    return [(0, -.3), (-.25, -.75), (-.85, -.55), (-.9, .0), (-.45, .45), (0, .95), (.45, .45), (.9, .0), (.85, -.55), (.25, -.75), (0, -.3)]
def spade(s):
    return [(0, -.95), (-.45, -.45), (-.9, .05), (-.7, .5), (-.25, .45), (-.12, .3), (-.32, .9), (.32, .9), (.12, .3), (.25, .45), (.7, .5), (.9, .05), (.45, -.45), (0, -.95)]
def smooth_closed(ctrl, scale, rot, cx, cy):
    pts = []
    n = len(ctrl) - 1
    for i in range(n):  # Catmull-Rom through the control points, so no corners
        p0, p1, p2, p3 = ctrl[(i - 1) % n], ctrl[i], ctrl[(i + 1) % n], ctrl[(i + 2) % n]
        for t in np.linspace(0, 1, 7, endpoint=False):
            t2, t3 = t * t, t * t * t
            x = .5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3)
            y = .5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3)
            pts.append((x, y))
    cr, sr = math.cos(rot), math.sin(rot)
    pts = [(cx + (x * cr - y * sr) * scale, cy + (x * sr + y * cr) * scale) for x, y in pts]
    return ou_wobble(pts + pts[:3], strength=.9, smooth=3)[:len(pts)]
row = 0
for yy in range(-S, H + S, S):
    for xx in range(-S * 2, W + S * 2, S * 2):
        cx = xx + (S if row % 2 else 0) + random.gauss(0, 2.5); cy = yy + random.gauss(0, 2.5)
        shape = heart if row % 2 == 0 else spade
        sc = 21 * random.uniform(.88, 1.12); rot = random.gauss(0, .14)
        pts = smooth_closed(shape(1), sc, rot, cx, cy)
        c.set_source_rgba(*(np.array(INK) / 255), random.uniform(.62, .82))
        c.move_to(*pts[0]); [c.line_to(*p) for p in pts[1:]]; c.close_path(); c.fill_preserve()
        c.set_source_rgba(*(np.array(DEEP) / 255), .25); c.set_line_width(.9); c.stroke()
    row += 1
surf.flush()
arr = np.ndarray((H, W, 4), np.uint8, surf.get_data())[..., :3].copy()
cv2.imwrite(OUT, arr, [cv2.IMWRITE_WEBP_QUALITY, 82] if OUT.endswith('.webp') else [])
print(OUT, W, H)
