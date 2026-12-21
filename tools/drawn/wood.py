# wood.py: rail wood for the pool table. Long grain lines, each a pen line pushed by an
# Ornstein-Uhlenbeck wobble (claudedraw), a couple of knots the grain bends around, no straight vectors.
import math, random, sys, numpy as np, cv2, cairocffi as cairo
sys.path.insert(0, '/home/claude/work'); random.seed(21); rng = np.random.default_rng(21)
W, H = 1600, 400; OUT = sys.argv[1]
surf = cairo.ImageSurface(cairo.FORMAT_RGB24, W, H); c = cairo.Context(surf)
c.set_source_rgb(0x8d / 255, 0x5a / 255, 0x35 / 255); c.paint()
knots = [(random.uniform(100, W - 100), random.uniform(60, H - 60), random.uniform(14, 26)) for _ in range(4)]
def ou(n, s, d=.9):
    v = 0; out = []
    for _ in range(n): v = v * d + random.gauss(0, s * math.sqrt(1 - d * d)); out.append(v)
    return out
y = -10
while y < H + 10:
    y += random.uniform(5, 13)
    n = W // 8 + 2; off = ou(n, 2.4)
    pts = []
    for i in range(n):
        x = i * 8; yy = y + off[i]
        for kx, ky, kr in knots:  # grain swerves round a knot
            d = math.hypot(x - kx, yy - ky)
            if d < kr * 4: yy += (yy - ky) / (d + 1) * kr * 1.6 * (1 - d / (kr * 4))
        pts.append((x, yy))
    dark = random.random() < .55
    c.set_source_rgba(*(((0x67, 0x3a, 0x20) if dark else (0xa5, 0x6c, 0x40))), 1)
    c.set_source_rgba((0x67 if dark else 0xa8) / 255, (0x3a if dark else 0x6e) / 255, (0x20 if dark else 0x42) / 255, random.uniform(.35, .75))
    c.set_line_width(random.uniform(.8, 2.6)); c.move_to(*pts[0])
    for p in pts[1:]: c.line_to(*p)
    c.stroke()
for kx, ky, kr in knots:
    for r in (kr * .5, kr * .8, kr):
        c.set_source_rgba(0x5a / 255, 0x32 / 255, 0x1a / 255, .55); c.set_line_width(1.6)
        c.save(); c.translate(kx, ky); c.scale(1.8, 1); c.arc(0, 0, r * .6, 0, 6.3); c.restore(); c.stroke()
surf.flush(); arr = np.ndarray((H, W, 4), np.uint8, surf.get_data())[..., :3].copy()
cv2.imwrite(OUT, arr, [cv2.IMWRITE_WEBP_QUALITY, 82]); print(OUT)
