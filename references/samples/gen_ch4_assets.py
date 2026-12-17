#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""第四章冬季资产包（ART_DIRECTION 第 21 节配套 · 2026-12-17）

清单来源：`design/CHAPTER4_DESIGN.md` 5.1（底图与变体）/ 5.2（角色）/ 5.3（道具）。
本章「新增独立底图 0 张」，全部是母图的冬季变体 + 一张共用雪覆盖层。

产出（与本脚本同目录）：
  scene-ch4-<prefix>-480x270.png + scene-ch4-<prefix>-layer-*.png + -times
  scene-ch4-snowoverlay-480x270.png      雪覆盖层（操场与校门共用）
  char-<key>-winter-walk6-idle4-320x192.png   6 套冬装（5 主角 + 小林老师 P1）
  prop-ch4-sheet.png                     19 格 48×48 道具与贴件
  preview-ch4-*.png                      整数倍放大版

硬约束（脚本自检）：四层 480×270、单层 16/28/8/8、合成 ≤32 色、y=176 整行有色、
中景 118–175 无空洞；角色 32×48、脚底 44–47、每帧 ≤10 色。
用法：python3 references/samples/gen_ch4_assets.py   （不接 build/app）
"""

import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

import gen_ch1_assets as A
import gen_ch2_assets as B
import gen_ch1_ch2_chars as C

Layer = A.Layer
W, H = A.W, A.H
write_png = A.write_png
composite = A.composite
scale_rows = A.scale_rows
make_lut = A.make_lut
apply_lut = A.apply_lut
speckle = A.speckle
TRANSPARENT = A.TRANSPARENT


# ================================================================ 冬季换色（AD-29：只换中景元素，坐标不动）
INDOOR_MAP = {
    # 室内不落雪、也不动地板带（AD-30：保住角色对比度）。只把绿植与窗台暖色降温成中性灰
    'green0': 'stone1', 'green1': 'stone2', 'green2': 'stone2', 'green3': 'stone3',
    'khaki1': 'stone2', 'khaki2': 'stone2', 'khaki3': 'stone3',
}

OUTDOOR_MAP = {
    # 室外：绿化与暖色换成雪与冷灰，同一族只落一个目标色，避免出现棋盘噪点
    'green0': 'white1', 'green1': 'white1', 'green2': 'white2', 'green3': 'white2',
    'gold0': 'white0', 'gold1': 'white1', 'gold2': 'white2', 'gold3': 'white2',
    'sun1': 'white1', 'sun2': 'white2', 'sun3': 'white2',
    'khaki1': 'stone1', 'khaki2': 'stone2', 'khaki3': 'stone2',
    'white3': 'white2',                       # 远景天空的棋盘噪点压平
}


def winterize(lay, M):
    g = Layer(lay.w, lay.h)
    g.g = [[M.get(c, c) for c in row] for row in lay.g]
    return g


def merge(base, over):
    g = Layer(base.w, base.h)
    g.g = [[oc if oc else bc for bc, oc in zip(brow, orow)]
           for brow, orow in zip(base.g, over.g)]
    return g


def top_caps(lay, y0=30, y1=176, col='white2', thick=2):
    """给中景每个列的最上缘盖 1–2px 雪（屋顶、墙头、树冠）。"""
    for x in range(lay.w):
        for y in range(y0, y1):
            if lay.g[y][x]:
                for k in range(thick):
                    if y + k < y1:
                        lay.g[y + k][x] = col if k else 'white3'
                break
    return lay


def glass_boxes(lay, gap=6):
    """按列聚类找窗玻璃，返回包围盒列表（各母图的窗位置不同，写死会压到黑板）。"""
    cols = {}
    for y in range(0, min(176, lay.h)):
        for x in range(lay.w):
            if lay.g[y][x] in ('glass0', 'glass1'):
                cols.setdefault(x, []).append(y)
    if not cols:
        return []
    xs = sorted(cols)
    groups, cur = [], [xs[0]]
    for x in xs[1:]:
        if x - cur[-1] <= gap:
            cur.append(x)
        else:
            groups.append(cur)
            cur = [x]
    groups.append(cur)
    out = []
    for gp in groups:
        if len(gp) < 12:
            continue
        ys = [y for x in gp for y in cols[x]]
        out.append((gp[0], min(ys), gp[-1] - gp[0] + 1, max(ys) - min(ys) + 1))
    return out


def frost_glass(lay, box, seed=5):
    """窗玻璃雾／冰花：只压窗框内侧一圈 + 少量散点，不做网格，避免读成棋盘。"""
    x0, y0, w, h = box
    x1, y1 = x0 + w - 1, y0 + h - 1
    for i in range(w):
        for (yy, off) in ((y0 + 1, 0), (y1 - 1, 1), (y0 + 2, 2)):
            if (i * 5 + off * 3 + seed) % 4 == 0:
                lay.g[yy][x0 + i] = 'white3'
    for j in range(h):
        for (xx, off) in ((x0 + 1, 0), (x1 - 1, 1)):
            if (j * 7 + off + seed) % 5 == 0:
                lay.g[y0 + j][xx] = 'white3'
    for k in range(0, w * h // 40):              # 稀疏散点
        xx = x0 + (k * 37 + seed * 11) % w
        yy = y0 + (k * 23 + seed * 7) % h
        lay.g[yy][xx] = 'white3'
    return lay


def snow_overlay():
    """共用雪覆盖层：地面带上缘压一条 176–206 的连续雪被 + 三处雪堆 + 零散雪点。
    只覆盖顶缘，不重画地面带颜色（AD-30），跑道下沿仍露出。"""
    g = Layer()
    for x in range(0, 480, 4):                  # 4px 块阶梯边缘，避免 1px 锯齿
        h = 8 + ((x * 7) // 36) % 6
        g.rect(x, 176, 4, h, 'white2')
        g.hline(x, 176, 4, 'white3')
        g.hline(x, 176 + h, 4, 'white3')
    for cx, cy, w, h in ((62, 190, 74, 14), (238, 196, 96, 10), (398, 188, 62, 16)):
        for i in range(h):
            ww = w - abs(i - h // 2) * 4
            g.hline(cx - ww // 2, cy + i, ww, 'white2')
    speckle(g, 0, 202, 480, 56, 'white3', 11)
    return g


# ================================================================ 五屏冬季变体
def v_classroom():
    far = winterize(B.l1a_far(), OUTDOOR_MAP)
    mid = winterize(B.l1a_mid(), INDOOR_MAP)
    for i, box in enumerate(glass_boxes(mid)):
        frost_glass(mid, box, seed=3 + i * 2)
    return [far, mid, B.l1a_floor(), B.l1a_fore()]


def v_palace():
    far = winterize(A.l10_far(), OUTDOOR_MAP)
    mid = top_caps(winterize(A.l10_mid(), OUTDOOR_MAP), 20, 176, 'white2', 2)
    floor = merge(winterize(A.l10_floor(), OUTDOOR_MAP), snow_overlay())
    fore = winterize(A.l10_fore(), OUTDOOR_MAP)
    return [far, mid, floor, fore]


def v_home():
    far = winterize(A.l6_far(), OUTDOOR_MAP)
    mid = winterize(A.l6_mid(), INDOOR_MAP)
    for i, box in enumerate(glass_boxes(A.l6_mid())):
        frost_glass(mid, box, seed=7 + i * 3)
    return [far, mid, A.l6_floor(), A.l6_fore()]


def v_playground():
    far = winterize(A.l4_far(), OUTDOOR_MAP)
    mid = top_caps(winterize(A.l4_mid(), OUTDOOR_MAP), 20, 176, 'white2', 2)
    floor = merge(winterize(A.l4_floor(), OUTDOOR_MAP), snow_overlay())
    fore = winterize(A.l4_fore(), OUTDOOR_MAP)
    return [far, mid, floor, fore]


def v_gate():
    far = winterize(A.l3_far(), OUTDOOR_MAP)
    mid = top_caps(winterize(A.l3_mid(), OUTDOOR_MAP), 20, 176, 'white2', 2)
    floor = merge(winterize(A.l3_floor(), OUTDOOR_MAP), snow_overlay())
    fore = winterize(A.l3_fore(), OUTDOOR_MAP)
    return [far, mid, floor, fore]


SCENES = [
    ('L1 教室·冬季', 'classroom', v_classroom, ('morning', 'noon', 'dusk')),
    ('L10 少年宫·冬季', 'palace', v_palace, ('morning',)),
    ('L6 家·冬季', 'home', v_home, ('morning', 'dusk', 'night')),
    ('L4 操场·雪覆盖', 'playground', v_playground, ('afternoon', 'sunset')),
    ('L3 校门·雪覆盖', 'gate', v_gate, ('morning', 'dusk')),
]


def scene_check(layers, base):
    counts = [len(set(c for row in lay.g for c in row if c)) for lay in layers]
    seam = sum(1 for c in base[176] if c != TRANSPARENT)
    holes = 0
    for y in range(118, 176):
        for x in range(W):
            if not layers[1].g[y][x] and not layers[0].g[y][x]:
                holes += 1
    total = len(set(c for row in base for c in row if c != TRANSPARENT))
    return counts, seam, holes, total


def render_scenes():
    ov = snow_overlay()
    write_png(os.path.join(HERE, 'scene-ch4-snowoverlay-480x270.png'), W, H, ov.rows())
    cards = []
    for title, prefix, fn, times in SCENES:
        layers = fn()
        base = composite(layers)
        counts, seam, holes, total = scene_check(layers, base)
        print('%-18s 层 %s 合成 %2d 色 接缝 %3d/480 空洞 %d'
              % (title, '/'.join('%2d' % n for n in counts), total, seam, holes))
        assert seam == 480 and holes == 0, '%s 接缝或空洞不达标' % prefix
        assert total <= 32, '%s 合成 %d 色' % (prefix, total)
        assert counts[0] <= 16 and counts[1] <= 28 and counts[2] <= 8 and counts[3] <= 8
        write_png(os.path.join(HERE, 'scene-ch4-%s-480x270.png' % prefix), W, H, base)
        for name, lay in zip(('far', 'mid', 'floor', 'fore'), layers):
            write_png(os.path.join(HERE, 'scene-ch4-%s-layer-%s.png' % (prefix, name)),
                      W, H, lay.rows())
        strip = [[TRANSPARENT] * W for _ in range(H * len(times))]
        for i, mode in enumerate(times):
            rows = base if i == 0 else apply_lut(base, make_lut(mode))
            for y in range(H):
                strip[i * H + y] = rows[y]
        write_png(os.path.join(HERE, 'scene-ch4-%s-times-480x270.png' % prefix),
                  W, H * len(times), strip)
        cards.append(base)
    # 五屏拼版（×1 横排，够看差异）
    grid = [[TRANSPARENT] * (W * len(cards)) for _ in range(H)]
    for i, rows in enumerate(cards):
        for y in range(H):
            grid[y][i * W:(i + 1) * W] = rows[y]
    write_png(os.path.join(HERE, 'preview-ch4-scenes.png'), W * len(cards), H, grid)
    write_png(os.path.join(HERE, 'preview-ch4-scene-classroom-x2.png'), W * 2, H * 2,
              scale_rows(cards[0], 2))


# ================================================================ 六套冬装（5.2）
WINTER_SPECS = {
    'fangluo': dict(hair='fluffy', tw=14, leg=5, scarf=True,
                    c=dict(hair='hair1', skin='skin1', skin0='skin0', top='navy2',
                           top2='navy1', pants='navy0', shoe='stone0',
                           a1='stone3', white='white2', outline='navy0')),
    'chuhanya': dict(hair='ponytail', tw=14, leg=6, armband=True,
                     c=dict(hair='hair1', skin='skin1', skin0='skin0', top='stone1',
                            top2='stone0', pants='navy2', shoe='navy0',
                            a1='red1', white='white2', outline='stone0')),
    'suqing': dict(hair='bob', tw=13, leg=5, scarf=True,
                   c=dict(hair='hair2', skin='skin1', skin0='skin0', top='blue2',
                          top2='blue1', pants='navy2', shoe='stone0',
                          a1='red1', white='white2', outline='navy0')),
    'wenshuyao': dict(hair='long', tw=13, leg=5, scarf=True,
                      c=dict(hair='hair1', skin='skin1', skin0='skin0', top='ice1',
                             top2='ice0', pants='navy1', shoe='stone0',
                             a1='white2', white='white3', outline='navy0')),
    'zhangwei': dict(hair='buzz', tw=15, leg=6,
                     c=dict(hair='hair1', skin='skin2', skin0='skin1', top='green1',
                            top2='green0', pants='navy1', shoe='stone0',
                            a1='white2', white='white3', outline='green0')),
    'xiaolin': dict(hair='bun', tw=13, leg=5, scarf=True,
                    c=dict(hair='hair1', skin='skin1', skin0='skin0', top='khaki1',
                           top2='khaki0', pants='stone1', shoe='wood1',
                           a1='red0', white='white2', outline='khaki0')),
}


def render_chars():
    C.SPECS.update(WINTER_SPECS)
    total = 0
    for key in WINTER_SPECS:
        n, where = C.check(key)
        if n > 10:
            raise SystemExit('%s 每帧 %d 色（%s）超 10' % (key, n, where))
        sh = C.sheet(key)
        p = os.path.join(HERE, 'char-%s-winter-walk6-idle4-320x192.png' % key)
        write_png(p, sh.w, sh.h, sh.rows())
        total += os.path.getsize(p)
        print('%-48s %5.1f KB 最多 %d 色' % (os.path.basename(p),
                                         os.path.getsize(p) / 1024.0, n))
    keys = list(WINTER_SPECS)
    grid = Layer(320 * 3, 192 * 2)
    for i, key in enumerate(keys):
        sh = C.sheet(key)
        ox, oy = (i % 3) * 320, (i // 3) * 192
        for y in range(192):
            for x in range(320):
                if sh.g[y][x]:
                    grid.p(ox + x, oy + y, sh.g[y][x])
    write_png(os.path.join(HERE, 'preview-ch4-chars.png'), grid.w, grid.h, grid.rows())
    print('%d 套冬装合计 %.1f KB' % (len(keys), total / 1024.0))


# ================================================================ 道具与贴件（5.3）
def prop_cells():
    cells = []

    def cell(fn):
        g = Layer(96, 48)                        # 96 宽以容纳板书贴件
        fn(g)
        cells.append(g)

    def pencilcase(g):                           # 彩色铅笔盒 16×12
        g.rect(16, 22, 16, 10, 'red1')
        g.rect(16, 22, 16, 2, 'red2')
        for i, col in enumerate(('blue2', 'gold1', 'green2')):
            g.rect(18 + i * 4, 18, 3, 5, col)
        g.hline(16, 30, 16, 'red0')

    def envelope(g):                             # 投稿信封 12×8
        g.rect(18, 22, 12, 8, 'white2')
        g.hline(18, 22, 12, 'white3')
        g.rect(18, 22, 12, 1, 'white0')
        g.rect(24, 22, 1, 8, 'stone1')
        g.rect(22, 25, 4, 3, 'red1')             # 邮票

    def jar(g, top):                             # 糖果瓶 16×24
        g.rect(16, 20, 16, 22, 'glass1')
        g.rect(17, 22, 14, 18, top)
        g.rect(16, 20, 16, 2, 'white3')
        g.rect(19, 14, 10, 6, 'metal3')
        g.rect(19, 14, 10, 2, 'metal2')
        for i in range(8):
            g.p(19 + (i * 5) % 12, 26 + (i * 7) % 12, 'white3')

    def sweetpotato(g):                          # 烤红薯 12×12
        g.rect(18, 22, 12, 8, 'wood2')
        g.rect(20, 20, 8, 3, 'wood3')
        g.rect(18, 29, 12, 2, 'wood1')
        g.p(21, 24, 'gold3')
        g.p(26, 23, 'gold3')

    def newsprint(g):                            # 报纸 16×12
        g.rect(16, 20, 16, 12, 'chalk1')
        for i in range(4):
            g.hline(18, 23 + i * 2, 12, 'stone1')
        g.rect(16, 20, 16, 1, 'chalk0')

    def mitten(g):                               # 连指手套 10×8
        g.rect(19, 22, 8, 7, 'red1')
        g.rect(20, 20, 5, 3, 'red1')
        g.rect(23, 18, 4, 3, 'red1')
        g.rect(19, 28, 8, 2, 'red0')
        g.rect(18, 24, 2, 3, 'white2')

    def blackboard(g):                           # 板书贴件 96×48（客厅件，单独一格 96×48）
        g.rect(0, 6, 96, 34, 'wood1')
        g.rect(2, 8, 92, 30, 'board1')
        for i in range(4):
            g.hline(8, 14 + i * 7, 80 - i * 9, 'chalk1')

    def stamp(g):                                # 小红花印戳 10×10
        g.rect(19, 20, 10, 6, 'wood3')
        g.rect(21, 26, 6, 3, 'wood2')
        g.rect(20, 16, 8, 4, 'red1')
        g.p(23, 21, 'red2')

    def inkpad(g):                               # 印泥 8×8
        g.rect(20, 22, 8, 7, 'metal1')
        g.rect(21, 23, 6, 5, 'red1')

    def award(g):                                # 奖状 16×12
        g.rect(16, 20, 16, 12, 'white2')
        g.rect(16, 20, 16, 2, 'gold1')
        g.rect(22, 24, 4, 4, 'red1')
        g.hline(18, 29, 12, 'stone1')

    def homework(g):                             # 寒假作业 16×12
        g.rect(16, 20, 16, 12, 'white2')
        g.rect(16, 20, 3, 12, 'blue2')
        g.hline(21, 24, 9, 'stone1')
        g.hline(21, 27, 7, 'stone1')

    def answers(g):                              # 答案页 12×16
        g.rect(18, 18, 12, 16, 'white2')
        for i in range(5):
            g.hline(20, 21 + i * 3, 8, 'stone1')
        g.rect(18, 18, 12, 1, 'white3')

    def gum(g):                                  # 泡泡糖 6×6
        g.rect(21, 23, 6, 5, 'pink1')
        g.rect(21, 23, 6, 1, 'pink0')
        g.p(24, 27, 'white2')

    def snowball(g):                             # 雪球 8×8
        g.rect(20, 22, 8, 6, 'white2')
        g.rect(21, 20, 6, 3, 'white2')
        g.rect(22, 21, 3, 2, 'white3')
        g.rect(20, 28, 8, 1, 'white0')

    def scarf(g):                                # 围巾贴件 8×8
        g.rect(19, 20, 10, 4, 'red1')
        g.rect(19, 22, 3, 8, 'red1')
        g.rect(19, 20, 10, 1, 'red2')
        g.p(21, 24, 'red0')

    def cuff(g):                                 # 袖口贴件 8×8
        g.rect(19, 21, 10, 5, 'blue2')
        g.rect(19, 21, 10, 1, 'blue3')
        g.rect(19, 25, 10, 1, 'blue1')

    for fn in (pencilcase, envelope,
               lambda g: jar(g, 'green2'), lambda g: jar(g, 'red2'), lambda g: jar(g, 'blue2'),
               sweetpotato, newsprint, mitten, blackboard, stamp, inkpad, award,
               homework, answers, gum, snowball, scarf, cuff):
        cell(fn)
    return cells


def prop_sheet():
    cells = prop_cells()
    cols, rows = 5, 4
    sh = Layer(96 * cols, 48 * rows)
    for i, c in enumerate(cells):
        pts = [(x, y) for y in range(48) for x in range(96) if c.g[y][x]]
        x0 = min(p[0] for p in pts)
        x1 = max(p[0] for p in pts)
        y1 = max(p[1] for p in pts)
        dx = 48 - (x0 + x1 + 1) // 2
        dy = 44 - y1
        ox, oy = (i % cols) * 96, (i // cols) * 48
        for y in range(48):
            for x in range(96):
                if c.g[y][x]:
                    sh.p(ox + x + dx, oy + y + dy, c.g[y][x])
    return sh


def main():
    render_scenes()
    render_chars()
    ps = prop_sheet()
    write_png(os.path.join(HERE, 'prop-ch4-sheet.png'), ps.w, ps.h, ps.rows())
    write_png(os.path.join(HERE, 'preview-ch4-props-x2.png'),
              ps.w * 2, ps.h * 2, scale_rows(ps.rows(), 2))
    print('道具 %d 格 96×48 等格，整张 %d 色'
          % (len(prop_cells()), len(set(c for row in ps.g for c in row if c))))
    render_small_parts()
    atlas_manifest()




# ================================================================ 21.7 冬季胸像（5.2 的 20 张）
BUST_WINTER = {
    'fangluo': dict(name='方洛', skin='skin1', skin0='skin0', skin2='skin2', hair='fluffy',
                    top='navy2', top1='navy1', top2='navy2', top3='stone3',
                    pants='navy0', pants1='navy0', shoe='stone0', tw=14, scarf=True),
    'chuhanya': dict(name='楚涵雅', skin='skin1', skin0='skin0', skin2='skin2', hair='ponytail',
                     top='stone1', top1='stone0', top2='stone1', top3='stone3',
                     pants='navy2', pants1='navy0', shoe='navy0', tw=14, scarf=False),
    'suqing': dict(name='苏小晴', skin='skin1', skin0='skin0', skin2='skin2', hair='bob',
                   top='blue2', top1='blue1', top2='blue2', top3='blue3',
                   pants='navy2', pants1='navy1', shoe='stone0', tw=13, scarf=True),
    'wenshuyao': dict(name='温书瑶', skin='skin1', skin0='skin0', skin2='skin2', hair='long',
                      top='ice1', top1='ice0', top2='ice1', top3='white2',
                      pants='navy1', pants1='navy1', shoe='stone0', tw=13, scarf=True),
    'zhangwei': dict(name='张伟', skin='skin2', skin0='skin1', skin2='skin2', hair='buzz',
                     top='green1', top1='green0', top2='green1', top3='green0',
                     pants='navy1', pants1='navy0', shoe='stone0', tw=15, scarf=False),
}
# 围巾改色：`bust_body` 的围巾写死 red1/red2，这里按角色换（楚涵雅无围巾，走 V 领）
SCARF_COL = {'fangluo': ('stone3', 'stone2'), 'wenshuyao': ('white2', 'white3')}


def bust_frame(key, mood):
    g = B.draw_bust(key, mood)
    if key in SCARF_COL:
        a, b = SCARF_COL[key]
        for y in range(42, g.h):
            for x in range(g.w):
                if g.g[y][x] == 'red1':
                    g.g[y][x] = a
                elif g.g[y][x] == 'red2':
                    g.g[y][x] = b
    return g


def bust_sheet():
    B.CHARS.update(BUST_WINTER)
    cols, rows = len(BUST_WINTER), len(B.MOODS)
    sh = Layer(64 * cols, 64 * rows)
    for i, key in enumerate(BUST_WINTER):
        for j, mood in enumerate(B.MOODS):
            f = bust_frame(key, mood)
            for y in range(64):
                for x in range(64):
                    if f.g[y][x]:
                        sh.p(i * 64 + x, j * 64 + y, f.g[y][x])
    return sh


# ================================================================ 21.8 通用冬季外套叠层（1 套 3 色）
COATS = (('navy', 'navy2', 'navy1'), ('green', 'green1', 'green0'), ('stone', 'stone1', 'stone0'))


def coat_frame(big, small, d, kind, idx):
    """32×48 透明叠层：只画棉袄（躯干 + 双臂 + 领口 + 下摆），可叠在任一季行走图上。"""
    g = Layer(32, 48)
    if kind == 'walk':
        _, _, bob = C.WALK6[idx]
        swing = [1, 0, -1, -1, 0, 1][idx]
    else:
        bob = C.IDLE4[idx]
        swing = 0
    top = 19 + bob
    tw = 14
    g.rect(16 - tw // 2, top, tw, 16, big)                 # 躯干（比夏季长 1px 盖住腰）
    g.vline(16 - tw // 2, top, 16, small)                  # 左缝
    g.vline(16 + tw // 2 - 1, top, 16, small)              # 右缝
    g.rect(16 - 3, top, 6, 2, 'white2')                    # 领口
    g.vline(16, top + 2, 11, small)                        # 门襟
    for i, ax in enumerate((16 - tw // 2 - 2, 16 + tw // 2)):
        sw = swing if i == 0 else -swing
        g.rect(ax, top + 2 + sw, 3, 10, small)             # 袖子到腕
    g.hline(16 - tw // 2, top + 15, tw, small)             # 下摆
    if d == 'up':
        g.g = [[c for c in row] for row in g.g]            # 背面：不画领口与门襟
        for y in range(top, top + 16):
            for x in range(13, 19):
                if g.g[y][x] in ('white2', small) and (x == 16 or 10 <= y - top <= 12):
                    g.g[y][x] = big
    if d == 'right':
        g.g = [[row[i] if i < 12 else (big if row[i] == small else row[i]) for i in range(32)]
               for row in g.g]
    if d == 'left':
        g.g = [row[::-1] for row in g.g]
    C.outline(g, small)
    return g


def coat_sheet(big, small):
    sh = Layer(320, 192)
    for r, d in enumerate(('down', 'up', 'right', 'left')):
        for i in range(10):
            kind, idx = ('walk', i) if i < 6 else ('idle', i - 6)
            f = coat_frame(big, small, d, kind, idx)
            for y in range(48):
                for x in range(32):
                    if f.g[y][x]:
                        sh.p(i * 32 + x, r * 48 + y, f.g[y][x])
    return sh


def render_small_parts():
    bs = bust_sheet()
    write_png(os.path.join(HERE, 'char-ch4-busts-winter-64x64-sheet.png'),
              bs.w, bs.h, bs.rows())
    write_png(os.path.join(HERE, 'preview-ch4-busts-x3.png'),
              bs.w * 3, bs.h * 3, scale_rows(bs.rows(), 3))
    print('胸像 %d 人 × %d 表情 = %d 格（64×64，列＝表情 平静/笑/生气/哭）'
          % (len(BUST_WINTER), len(B.MOODS), len(BUST_WINTER) * len(B.MOODS)))
    total = 0
    cards = []
    for name, big, small in COATS:
        sh = coat_sheet(big, small)
        p = os.path.join(HERE, 'char-ch4-coat-overlay-%s-320x192.png' % name)
        write_png(p, sh.w, sh.h, sh.rows())
        total += os.path.getsize(p)
        cards.append(sh)
    grid = Layer(320 * len(cards), 192)
    for i, sh in enumerate(cards):
        for y in range(192):
            for x in range(320):
                if sh.g[y][x]:
                    grid.p(i * 320 + x, y, sh.g[y][x])
    write_png(os.path.join(HERE, 'preview-ch4-coats-x2.png'),
              grid.w * 2, grid.h * 2, scale_rows(grid.rows(), 2))
    print('外套叠层 %d 色，合计 %.1f KB' % (len(COATS), total / 1024.0))


def atlas_manifest():
    """逐格点名字，防「以为缺格」——18 件全部在位。"""
    names = ('彩色铅笔盒', '投稿信封', '糖果瓶·智力', '糖果瓶·体魄', '糖果瓶·外貌',
             '烤红薯', '报纸', '连指手套', '板书贴件', '小红花印戳', '印泥', '奖状',
             '寒假作业', '答案页', '泡泡糖', '雪球', '围巾', '袖口')
    for i, n in enumerate(names):
        print('  格 %2d（%d 行 %d 列）%s' % (i + 1, i // 5 + 1, i % 5 + 1, n))
    print('  图集 5×4＝20 格，实填 %d 格，末两格留空' % len(names))

if __name__ == '__main__':
    main()
