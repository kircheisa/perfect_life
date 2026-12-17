#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""参考片源升级样张（design/ART_DIRECTION.md 第 18 节配套）

产出（与本脚本同目录）：
  sprite-fangluo-walk6-idle4-320x192.png   方洛 四向 ×（6 帧走 + 4 帧待机），32×48 等格
  preview-sprite-fangluo-upgrade.png       同图 ×4 放大
  scene-room501-depth-up-480x270.png       501 集训室「三层空气透视 + 暖光 + 暗角」升级版
  preview-room501-depth-vs.png             现状 / 升级版 上下对照（480×540）

依赖：只用标准库，绘制与色板复用 gen_ch1_assets.py 与 gen_ch2_assets.py。
用法：python3 references/samples/gen_ref_upgrade.py

片源结论见 ART_DIRECTION 18.1–18.3；本脚本只产出 18.6 的两组样张，不接入 build/app。
"""

import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

import gen_ch1_assets as A          # 图层、PNG、LUT、绘制小件
import gen_ch2_assets as B          # 501 的四层

Layer = A.Layer
C, RGB, rgba = A.C, A.RGB, A.rgba


# ---------------------------------------------------------------- 方洛 32×48
FL = {
    'hair': 'hair1', 'hair2': 'hair2',
    'skin': 'skin1', 'skin0': 'skin0', 'skin2': 'skin2',
    'top': 'navy1', 'top1': 'navy0', 'top2': 'navy2', 'top3': 'navy3',
    'pant': 'navy1', 'pant0': 'navy0',
    'shoe': 'white1', 'shoe0': 'white0', 'scarf': 'red1', 'scarf0': 'red0',
}

# 六帧走：(前腿 dx, 前腿 dy, 后腿 dx, 后腿 dy, 手臂摆幅, 上身起伏)
WALK6 = [
    (2, 0, -2, 0, 1, 0),      # 接触
    (1, 1, -1, 0, 0, 1),      # 下沉
    (0, 0, 0, 1, -1, 0),      # 通过
    (-1, 0, 1, 1, -1, -1),    # 抬升
    (-2, 0, 2, 0, 0, 0),      # 接触（反）
    (0, 1, 1, 0, 1, 1),       # 下沉（反）
]
IDLE4 = [(0, 0), (0, 0), (0, 1), (0, 0)]     # 呼吸 / 呼吸 / 下沉 / 回正


def fangluo(d, frame, bob, legf, legb, swing, blink=False):
    s = FL
    g = Layer(32, 48)
    cx, top = 16, 19 + bob
    # 腿
    for dx, dy, tone in ((legf, 0, s['pant']), (legb, 1, s['pant0'])):
        lx = (cx - 6 if dy == 0 else cx + 2) + dx
        g.rect(lx, 33 + bob + dy, 4, 11, tone)
        g.vline(lx + (3 if dy else 0), 35 + bob + dy, 8, 'white2')      # 裤侧白条纹
        g.rect(lx, 44 + bob + dy, 5, 3, s['shoe'])
        g.rect(lx, 46 + bob + dy, 5, 1, s['shoe0'])
    # 躯干（藏青运动服，袖侧白双条纹）
    g.rect(cx - 6, top, 12, 15, s['top'])
    g.rect(cx - 6, top, 2, 15, s['top2'])
    g.rect(cx + 4, top, 2, 15, s['top1'])
    g.hline(cx - 6, top + 14, 12, s['top1'])
    # 手臂
    for i, ax in enumerate((cx - 8, cx + 5)):
        sw = swing if i == 0 else -swing
        g.rect(ax, top + 2 + sw, 3, 9, s['top2'] if i else s['top'])
        g.vline(ax + (2 if i == 0 else 0), top + 2 + sw, 9, s['top3'])
        g.vline(ax + (2 if i == 0 else 0), top + 4 + sw, 5, 'white2')   # 袖侧白条纹
        g.rect(ax, top + 11 + sw, 3, 3, s['skin'])
    # 领口 + 红领巾
    g.rect(cx - 3, top, 6, 2, 'white2')
    g.rect(cx - 3, top + 1, 6, 2, s['scarf'])
    g.rect(cx - 1, top + 3, 3, 3, s['scarf0'])
    # 脖 + 头
    g.rect(cx - 2, 16 + bob, 4, 4, s['skin0'])
    g.rect(8, 4 + bob, 16, 13, s['skin'])
    g.rect(9, 3 + bob, 14, 1, s['skin'])
    g.rect(8, 4 + bob, 2, 13, s['skin2'])
    g.rect(22, 6 + bob, 2, 10, s['skin0'])
    # 五官（四向：下/上/右/左）
    if d == 'down':
        if blink:
            g.hline(11, 11 + bob, 3, s['hair2'])
            g.hline(18, 11 + bob, 3, s['hair2'])
        else:
            g.rect(11, 10 + bob, 3, 3, 'hair1')
            g.rect(18, 10 + bob, 3, 3, 'hair1')
            g.p(11, 10 + bob, 'white2')
            g.p(18, 10 + bob, 'white2')
        g.rect(15, 13 + bob, 2, 2, s['skin0'])
        g.rect(13, 16 + bob, 6, 1, 'mouth0')
    elif d in ('right', 'left'):
        mx = (lambda x: 31 - x) if d == 'left' else (lambda x: x)
        g.rect(mx(19), 10 + bob, 3, 3, 'hair1')
        g.p(mx(19), 10 + bob, 'white2')
        g.rect(mx(23), 13 + bob, 1, 2, s['skin0'])
        g.rect(mx(20), 16 + bob, 4, 1, 'mouth0')
    # 蓬松短发：外翘碎发，鬓角短
    g.rect(8, 4 + bob, 16, 4, s['hair'])
    g.rect(9, 3 + bob, 14, 1, s['hair'])
    for i, (x, w) in enumerate(((8, 4), (13, 3), (17, 3), (21, 3))):
        g.rect(x, 6 + bob, w, 2 + (i % 2), s['hair'])
    g.rect(6, 6 + bob, 2, 3, s['hair'])          # 左鬓外翘
    g.rect(24, 6 + bob, 2, 3, s['hair'])
    g.rect(7, 8 + bob, 2, 2, s['hair'])
    g.rect(23, 8 + bob, 2, 2, s['hair'])
    g.rect(21, 5 + bob, 3, 1, s['hair'])
    g.rect(10, 3 + bob, 4, 1, s['hair2'])
    g.rect(15, 4 + bob, 3, 1, s['hair2'])
    g.p(12, 5 + bob, s['hair2'])
    # 描边
    B.outline(g)
    return g


def sprite_sheet():
    dirs = ['down', 'up', 'right', 'left']
    cols = 6 + 4
    sheet = Layer(32 * cols, 48 * len(dirs))
    for r, d in enumerate(dirs):
        for c in range(6):
            legf, dyf, legb, dyb, swing, bob = WALK6[c]
            fr = fangluo(d, c, bob, legf, -legb, swing)
            if d == 'left':
                fr.g = [row[::-1] for row in fr.g]
            for y in range(48):
                for x in range(32):
                    c2 = fr.g[y][x]
                    if c2:
                        sheet.p(c * 32 + x, r * 48 + y, c2)
        for c, (bob, _) in enumerate(IDLE4):
            fr = fangluo(d, 100 + c, bob, 0, 0, 0, blink=(c == 2))
            if d == 'left':
                fr.g = [row[::-1] for row in fr.g]
            for y in range(48):
                for x in range(32):
                    c2 = fr.g[y][x]
                    if c2:
                        sheet.p((6 + c) * 32 + x, r * 48 + y, c2)
    return sheet


# ---------------------------------------------------------------- 501 三层空气透视
FOG = 'sys2'          # 雾色取 #B8C9D4（片源实测 #8A8D9B 冷灰紫的像素化落点）
FOG2 = 'sys1'


def haze(lay, every):
    """空气透视：按 1/every 的棋盘密度在原色上叠雾点，保留材质本色（不用整色重映射）。"""
    out = Layer(480, 270)
    for y in range(270):
        for x in range(480):
            c = lay.g[y][x]
            if not c:
                continue
            out.g[y][x] = FOG if (x + 2 * y) % every == 0 else c
    return out


def fog_layer(lay, t):
    """按比例把远端层向雾色靠，只映射回色板，不产生中间色。"""
    out = Layer(480, 270)
    cache = {}
    for y in range(270):
        for x in range(480):
            c = lay.g[y][x]
            if not c:
                continue
            if c not in cache:
                a, b = RGB[c], RGB[FOG]
                m = tuple(a[i] * (1 - t) + b[i] * t for i in range(3))
                cache[c] = A.nearest_palette(m, list(C.keys()))
            out.g[y][x] = cache[c]
    return out


def darken(lay, k):
    out = Layer(480, 270)
    cache = {}
    for y in range(270):
        for x in range(480):
            c = lay.g[y][x]
            if not c:
                continue
            if c not in cache:
                v = RGB[c]
                cache[c] = A.nearest_palette(tuple(v[i] * k for i in range(3)),
                                             list(C.keys()))
            out.g[y][x] = cache[c]
    return out


def vignette(rows, strength=0.34):
    out = []
    vcache = {}
    for y in range(270):
        nr = []
        dy = (y - 135) / 135.0
        for x in range(480):
            p = rows[y][x]
            if p[3] == 0:
                nr.append(p)
                continue
            dx = (x - 240) / 240.0
            r = min(1.0, (dx * dx + dy * dy) ** 0.5)
            k = 1.0 - strength * r * r
            rgb = tuple(int(p[i] * k + 0.5) for i in range(3))
            if rgb not in vcache:
                vcache[rgb] = A.rgba(A.nearest_palette(rgb, list(C.keys())))
            nr.append(vcache[rgb])
        out.append(nr)
    return out


def light_pool(lay, x0, y0, w, h, c='stone3', step=8):
    """窗光落地：向右下错位的平行四边形，稀疏 dither（AD-05 只画静态斑，动态光柱交运行）。"""
    for yy in range(y0, y0 + h):
        shift = int((yy - y0) * 0.45)
        for xx in range(x0 + shift, min(480, x0 + shift + w)):
            lay.p(xx, yy, c)
            if (xx + yy) % 7 == 0:
                lay.p(xx, yy, 'stone2')


def main():
    # ---- 样张 1：方洛 6 帧走 + 4 帧待机
    sh = sprite_sheet()
    A.write_png(os.path.join(HERE, 'sprite-fangluo-walk6-idle4-320x192.png'),
                sh.w, sh.h, sh.rows())
    up = A.scale_rows(sh.rows(), 4)
    A.write_png(os.path.join(HERE, 'preview-sprite-fangluo-upgrade.png'),
                sh.w * 4, sh.h * 4, up)

    # ---- 样张 2：501 三层空气透视
    far = haze(B.s501_far(), 4)              # 只压远景：1/4 稀疏雾点，中景不动
    mid = B.s501_mid()
    floor = darken(B.s501_floor(), 0.95)
    fore = darken(B.s501_fore(), 0.88)
    light_pool(floor, 318, 178, 70, 58)      # 窗光落在走位带上的斜光斑
    light_pool(floor, 410, 178, 70, 58)
    rows = A.composite([far, mid, floor, fore])
    A.write_png(os.path.join(HERE, 'scene-room501-depth-up-480x270.png'), 480, 270, rows)

    base = A.read_png(os.path.join(HERE, 'scene-room501-480x270.png'))[2] \
        if hasattr(A, 'read_png') else None
    if base is None:                                # 无读取器时退回本脚本自带合成
        base = A.composite([B.s501_far(), B.s501_mid(), B.s501_floor(), B.s501_fore()])
    both = base + rows
    A.write_png(os.path.join(HERE, 'preview-room501-depth-vs.png'), 480, 540, both)

    for n in ('sprite-fangluo-walk6-idle4-320x192.png', 'preview-sprite-fangluo-upgrade.png',
              'scene-room501-depth-up-480x270.png', 'preview-room501-depth-vs.png'):
        print('%-46s %5.1f KB' % (n, os.path.getsize(os.path.join(HERE, n)) / 1024.0))


if __name__ == '__main__':
    main()
