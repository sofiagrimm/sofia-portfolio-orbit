# props_draw.py: the drinks and matchbook on the card-room felt, drawn by hand.
# Method (drawing-skill): every mark is typed here from a decision, never traced; stage by stage
# (block-in of fills, then ink), each stage rendered and looked at before the next.
# Fills: kalakar (hand-drawn-svg skill) solid + hachure, so colour sits a little off the line.
# Ink: the illustration-trial engine (engine/ink.py), pressure-varying tapered strokes.
import json, math, random, subprocess, sys, io
sys.path.insert(0, '/home/claude/skills-src/alfreddey_claude-illustration-trial/engine')
from ink import Paper
import cairosvg
from PIL import Image, ImageDraw, ImageFont

OUT = '/home/claude/sofia-portfolio-orbit/img/props/'
INK = (45, 36, 29, 255)
WHITE = (255, 252, 244, 235)
STAGE = sys.argv[1] if len(sys.argv) > 1 else 'all'

def circ(cx, cy, r):
    return f'M{cx-r} {cy} A{r} {r} 0 1 0 {cx+r} {cy} A{r} {r} 0 1 0 {cx-r} {cy}Z'
def poly(pts):
    return 'M' + ' L'.join(f'{x} {y}' for x, y in pts) + 'Z'

def box(p, pts, **kw):
    # four separate pen strokes, each running a little past its corner, like a hand drawing a box
    for i in range(len(pts)):
        a, b = pts[i], pts[(i + 1) % len(pts)]
        dx, dy = b[0] - a[0], b[1] - a[1]; L = math.hypot(dx, dy) or 1; o = random.uniform(2, 5)
        p.line((a[0] - dx / L * o, a[1] - dy / L * o), (b[0] + dx / L * o * .6, b[1] + dy / L * o * .6), **kw)

def fills(w, h, items):
    svg = subprocess.run(['node', '/home/claude/work/kpaint.mjs'], input=json.dumps({'w': w, 'h': h, 'items': items}), capture_output=True, text=True, cwd='/home/claude/work').stdout
    png = cairosvg.svg2png(bytestring=svg.encode(), output_width=w * 2, output_height=h * 2)
    return Image.open(io.BytesIO(png)).convert('RGBA')

def finish(name, w, h, fill_img, paper, extra=None):
    ink = paper.img.resize((w * 2, h * 2), Image.LANCZOS)
    out = Image.alpha_composite(fill_img, ink)
    if extra: extra(out)
    out.save(OUT + name + '.webp', 'WEBP', quality=90, method=6)
    out.save('/tmp/prop_' + name + '.png')
    return out

# ---------------------------------------------------------------- martini on a napkin (300 x 300)
def martini():
    W = H = 300; random.seed(3)
    nap = [(44, 58), (248, 40), (262, 244), (58, 262)]
    cx, cy = 142, 140
    items = [
        {'d': poly(nap), 'fill': '#f6efe0', 'style': {'pigmentStyle': 'solid', 'looseness': .6, 'seed': 11}},
        {'d': circ(cx + 9, cy + 11, 84), 'fill': '#5a2a22', 'op': .28, 'style': {'pigmentStyle': 'solid', 'looseness': .4, 'seed': 12}},
        {'d': circ(cx, cy, 84), 'fill': '#fdfbf6', 'op': .62, 'style': {'pigmentStyle': 'solid', 'looseness': .4, 'seed': 13}},
        {'d': circ(cx, cy, 68), 'fill': '#f08fb0', 'style': {'pigmentStyle': 'solid', 'looseness': .5, 'seed': 14}},
        # shade the far side of the drink with hatching, like a felt-tip pass
        {'d': f'M{cx+66} {cy} A66 66 0 0 1 {cx-20} {cy+63} Q{cx+30} {cy+30} {cx+66} {cy}Z', 'fill': '#d9658f', 'hatch': '#d0587f', 'hw': 2.2,
         'style': {'pigmentStyle': 'hachure', 'hatchGap': 7, 'hatchAngle': -38, 'seed': 15, 'looseness': .7}},
        {'d': circ(161, 121, 15), 'fill': '#7a8f3a', 'style': {'pigmentStyle': 'solid', 'seed': 16, 'looseness': .5}},
        {'d': circ(132, 150, 15), 'fill': '#7a8f3a', 'style': {'pigmentStyle': 'solid', 'seed': 17, 'looseness': .5}},
        {'d': circ(163, 119, 6), 'fill': '#c23a35', 'style': {'pigmentStyle': 'solid', 'seed': 18}},
        {'d': circ(134, 148, 6), 'fill': '#c23a35', 'style': {'pigmentStyle': 'solid', 'seed': 19}},
        # a lipstick kiss on the napkin corner
        {'d': 'M200 224 C205 214 214 214 219 220 C224 214 233 214 238 224 C228 229 210 229 200 224Z', 'fill': '#c23a35', 'style': {'pigmentStyle': 'solid', 'seed': 20, 'looseness': .4}},
        {'d': 'M201 226 C210 240 229 240 237 226 C228 232 210 232 201 226Z', 'fill': '#a52a2a', 'style': {'pigmentStyle': 'solid', 'seed': 21, 'looseness': .4}},
    ]
    f = fills(W, H, items)
    p = Paper(W, H, seed=4)
    if STAGE != 'fills':
        box(p, nap, w=2.6, wobble=.5, taper=.3, color=INK)
        # the napkin's stitched border, a red dashed run just inside the edge
        inset = [(54, 68), (238, 52), (250, 234), (68, 250)]
        for i in range(4):
            a, b = inset[i], inset[(i + 1) % 4]
            for t in [k / 14 for k in range(14)]:
                x0, y0 = a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t
                x1, y1 = a[0] + (b[0] - a[0]) * (t + .035), a[1] + (b[1] - a[1]) * (t + .035)
                p.line((x0, y0), (x1, y1), w=1.3, wobble=.2, color=(194, 58, 53, 200))
        p.circle(cx, cy, 84, w=3.0, wobble=.6, color=INK)
        p.circle(cx, cy, 77, w=1.2, wobble=.4, color=(45, 36, 29, 170), overshoot=-40)
        p.circle(cx, cy, 68, w=2.0, wobble=.5, color=(140, 40, 70, 255))
        p.stroke([(98, 202), (126, 172), (150, 146), (178, 116), (204, 90)], w=3.0, wobble=.25, taper=.2, color=INK)
        p.stroke([(204, 90), (212, 80), (206, 74), (198, 82), (204, 90)], w=2.0, wobble=.2, taper=.1, color=INK)
        p.circle(161, 121, 15, w=2.2, wobble=.3, color=INK)
        p.circle(132, 150, 15, w=2.2, wobble=.3, color=INK)
        # light on the glass: two quick white strokes, upper left
        p.stroke(p.ellipse_pts(cx, cy, 72, 72, 200, 250), w=5, wobble=.3, taper=.8, color=WHITE)
        p.stroke(p.ellipse_pts(cx, cy, 58, 58, 210, 232), w=3, wobble=.2, taper=.8, color=WHITE)
        p.stroke([(206, 230), (219, 226), (232, 230)], w=1.1, wobble=.2, color=(120, 20, 20, 200))
    return finish('martini', W, H, f, p)

# ---------------------------------------------------------------- whisky on the rocks (220 x 220)
def whisky():
    W = H = 220; random.seed(5)
    cx, cy = 106, 104
    cube = lambda x, y, s, a: [(x + s * math.cos(math.radians(a + k * 90)) - s * math.sin(math.radians(a + k * 90)) * 0, y + s * math.sin(math.radians(a + k * 90))) for k in range(4)]
    def sq(x, y, s, a):
        r = math.radians(a); pts = []
        for dx, dy in [(-1, -1), (1, -1), (1, 1), (-1, 1)]:
            pts.append((x + (dx * math.cos(r) - dy * math.sin(r)) * s, y + (dx * math.sin(r) + dy * math.cos(r)) * s))
        return pts
    c1, c2 = sq(88, 90, 20, 12), sq(126, 120, 18, -20)
    items = [
        {'d': circ(cx + 8, cy + 10, 82), 'fill': '#5a2a22', 'op': .28, 'style': {'pigmentStyle': 'solid', 'looseness': .4, 'seed': 31}},
        {'d': circ(cx, cy, 82), 'fill': '#fdfbf6', 'op': .55, 'style': {'pigmentStyle': 'solid', 'looseness': .4, 'seed': 32}},
        {'d': circ(cx, cy, 70), 'fill': '#d98a35', 'style': {'pigmentStyle': 'solid', 'looseness': .5, 'seed': 33}},
        {'d': f'M{cx+68} {cy+10} A70 70 0 0 1 {cx-30} {cy+62} Q{cx+40} {cy+40} {cx+68} {cy+10}Z', 'fill': '#b86a22', 'hatch': '#a95f1d', 'hw': 2.2,
         'style': {'pigmentStyle': 'hachure', 'hatchGap': 7, 'hatchAngle': -38, 'seed': 34, 'looseness': .7}},
        {'d': poly(c1), 'fill': '#eaf3f7', 'op': .9, 'style': {'pigmentStyle': 'solid', 'seed': 35, 'looseness': .6}},
        {'d': poly(c2), 'fill': '#eaf3f7', 'op': .9, 'style': {'pigmentStyle': 'solid', 'seed': 36, 'looseness': .6}},
    ]
    f = fills(W, H, items)
    p = Paper(W, H, seed=6)
    if STAGE != 'fills':
        p.circle(cx, cy, 82, w=3.0, wobble=.6, color=INK)
        p.circle(cx, cy, 70, w=1.8, wobble=.5, color=(120, 64, 20, 255))
        box(p, c1, w=2.2, wobble=.3, taper=.3, color=INK)
        box(p, c2, w=2.2, wobble=.3, taper=.3, color=INK)
        p.stroke([(c1[0][0] + 5, c1[0][1] + 6), (c1[1][0] - 8, c1[1][1] + 4)], w=2.6, wobble=.2, taper=.7, color=WHITE)
        p.stroke(p.ellipse_pts(cx, cy, 74, 74, 195, 245), w=5, wobble=.3, taper=.8, color=WHITE)
    return finish('whisky', W, H, f, p)

# ---------------------------------------------------------------- matchbook (260 x 210), shut and open
def matchbook(opened):
    W, H = 260, 210; random.seed(9 if opened else 8)
    body = [(28, 40), (232, 34), (236, 176), (32, 182)]
    items = [{'d': poly([(x + 9, y + 10) for x, y in body]), 'fill': '#5a2a22', 'op': .3, 'style': {'pigmentStyle': 'solid', 'looseness': .4, 'seed': 41}}]
    if not opened:
        items += [{'d': poly(body), 'fill': '#b8322f', 'style': {'pigmentStyle': 'solid', 'looseness': .6, 'seed': 42}},
                  {'d': poly([(28, 150), (234, 146), (236, 176), (32, 182)]), 'fill': '#8d2622', 'hatch': '#7e1f1c', 'hw': 1.6,
                   'style': {'pigmentStyle': 'hachure', 'hatchGap': 6, 'hatchAngle': 50, 'seed': 43}}]
    else:
        items += [{'d': poly(body), 'fill': '#f3e8d2', 'style': {'pigmentStyle': 'solid', 'looseness': .6, 'seed': 44}},
                  {'d': poly([(28, 150), (234, 146), (236, 176), (32, 182)]), 'fill': '#8d5a35', 'style': {'pigmentStyle': 'solid', 'seed': 45}}]
        for i in range(8):
            x = 50 + i * 22
            items.append({'d': circ(x, 62, 9), 'fill': '#2d241d' if i == 4 else '#c23a35', 'style': {'pigmentStyle': 'solid', 'seed': 46 + i}})
        items.append({'d': 'M138 54 C126 38 132 18 140 2 C150 18 154 38 142 54Z', 'fill': '#f3c969', 'style': {'pigmentStyle': 'solid', 'seed': 60}})
        items.append({'d': 'M139 50 C134 40 136 30 140 22 C145 30 147 40 141 50Z', 'fill': '#ef7f4a', 'style': {'pigmentStyle': 'solid', 'seed': 61}})
    f = fills(W, H, items)
    p = Paper(W, H, seed=10)
    if STAGE != 'fills':
        box(p, body, w=2.6, wobble=.5, taper=.3, color=INK)
        p.line((30, 150), (234, 146), w=1.8, wobble=.3, color=INK)
        if not opened:
            gold = (235, 171, 21, 255)
            box(p, [(42, 52), (220, 47), (222, 140), (44, 144)], w=1.6, wobble=.3, taper=.3, color=gold)
            for x, y in [(56, 66), (206, 62)]:
                p.stroke([(x, y - 7), (x + 6, y), (x, y + 7), (x - 6, y), (x, y - 7)], w=1.6, wobble=.2, taper=.1, color=gold)
        else:
            for i in range(8):
                x = 50 + i * 22
                p.stroke([(x, 70), (x + .5, 110), (x, 146)], w=6.5, wobble=.2, taper=.05, color=(232, 214, 176, 255))
                p.stroke([(x - 3.5, 70), (x - 3.5, 146)], w=.8, wobble=.2, color=(45, 36, 29, 120))
                p.circle(x, 62, 9, w=1.6, wobble=.2, color=INK)
            p.stroke([(138, 54), (128, 34), (140, 4), (152, 34), (142, 54)], w=1.6, wobble=.3, taper=.2, color=INK)
    def words(img):
        if opened: return
        d = ImageDraw.Draw(img)
        hand = ImageFont.truetype('/home/claude/sofia-portfolio-orbit/fonts/SofiaHand.ttf', 74)
        small = ImageFont.truetype('/home/claude/sofia-portfolio-orbit/fonts/SofiaHand.ttf', 26)
        d.text((W - 8, 176), "Sofia", font=hand, fill=(246, 234, 210, 255), anchor='mm')
        bb = d.textbbox((W - 8, 176), "Sofia", font=hand, anchor='mm')
        # her font has no apostrophe, so it is inked in by hand, then the s
        d.line([(bb[2] + 9, bb[1] + 6), (bb[2] + 5, bb[1] + 22)], fill=(246, 234, 210, 255), width=6)
        d.text((bb[2] + 26, 176), "s", font=hand, fill=(246, 234, 210, 255), anchor='mm')
        d.text((W, 236), 'card room, new haven', font=small, fill=(243, 201, 105, 255), anchor='mm')
    return finish('matches-open' if opened else 'matches', W, H, f, p, words)

if __name__ == '__main__':
    import os; os.makedirs(OUT, exist_ok=True)
    martini(); whisky(); matchbook(False); matchbook(True)
    print('drawn')
