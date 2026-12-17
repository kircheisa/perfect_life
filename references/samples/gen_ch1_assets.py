#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""完美人生·第一部 —— 第一章缺失场景与道具样张（design/ART_DIRECTION.md 第 16 节配套）

产出（与本脚本同目录）：
  scene-corridor-gate-480x270.png        L3 走廊与校门口 四层合成（上午基准）
  scene-corridor-gate-layer-far.png      远景层（0–120，透明底）
  scene-corridor-gate-layer-mid.png      中景层（88–176，透明底）
  scene-corridor-gate-layer-floor.png    地面带（176–270，透明底）
  scene-corridor-gate-layer-fore.png     前景遮挡（200–270，透明底）
  scene-corridor-gate-times-480x270.png  清晨 / 上午 / 傍晚 三套时段（纵向 480×810）
  preview-scene-corridor-gate-960x540.png  同图 ×2 放大版，只供人眼查看
  prop-ch1-16dir-sheet.png               课桌 40×24 与讲台 56×32 各 16 方向，64×48 等格
  preview-prop-ch1-16dir-sheet.png       ×3 放大版

依赖：只用 Python 标准库（zlib + struct 手写 PNG），不需要 Pillow，不进游戏包。
用法：python3 references/samples/gen_ch1_assets.py

规范出处：ART_DIRECTION 第 3、4、7、14、15 节与新增第 16 节。
色板逐字取自 build/app/js/pixel.js 的 C 表，与 gen_pixel_samples.py 一致，不新增基准色。
所有图为 1px 网格、无抗锯齿、无半透明渐变；时段光用 1:1 色板 LUT 映射，不产生中间色。
"""

import math
import os
import struct
import zlib

HERE = os.path.dirname(os.path.abspath(__file__))
W, H = 480, 270

# ---------------------------------------------------------------- 色板（同 pixel.js）
C = {
    'ink': '#141414',
    'hair0': '#141414', 'hair1': '#2B2B2B', 'hair2': '#4A423C', 'hair3': '#6B6156',
    'skin0': '#C99B74', 'skin1': '#E3BC96', 'skin2': '#F6DCC4', 'skin3': '#FBEAD8',
    'tan0': '#A8703F', 'tan1': '#C68B59', 'tan2': '#DA9F6B', 'tan3': '#EBC49E',
    'white0': '#C9D2DA', 'white1': '#DEE6EC', 'white2': '#EEF2F6', 'white3': '#FBFDFF',
    'blue0': '#1F3E6B', 'blue1': '#2C548C', 'blue2': '#3F6FB5', 'blue3': '#6D96CE',
    'navy0': '#152238', 'navy1': '#1E2F4E', 'navy2': '#27406E', 'navy3': '#3C5C93',
    'red0': '#8E1F1A', 'red1': '#C8322B', 'red2': '#E0564E', 'red3': '#EE8078',
    'gold0': '#A8862F', 'gold1': '#D2A93E', 'gold2': '#E8C35A', 'gold3': '#F6DE96',
    'green0': '#3E5A34', 'green1': '#547040', 'green2': '#6E8B57', 'green3': '#8FA96E',
    'board0': '#1E352C', 'board1': '#2F4F43', 'board2': '#3E6354',
    'chalk0': '#D9D3BF', 'chalk1': '#F4F1E6',
    'wood0': '#4A3826', 'wood1': '#5A4632', 'wood2': '#7C6244', 'wood3': '#A98B60',
    'wood4': '#C9B08A',
    'brick0': '#7E3527', 'brick1': '#9A462F', 'brick2': '#B5543B', 'brick3': '#C97455',
    'wallS0': '#8E8467', 'wallS1': '#ADA083', 'wallS2': '#CBBD9B', 'wallS3': '#E4D8BC',
    'wallH0': '#9C8A6E', 'wallH1': '#BFAB8B', 'wallH2': '#D8C9AB', 'wallH3': '#EDE0C6',
    'floor0': '#6E6152', 'floor1': '#8C7E6B', 'floor2': '#B7A88A', 'floor3': '#CBBEA3',
    'stone0': '#4E4C47', 'stone1': '#6A675E', 'stone2': '#948C7E', 'stone3': '#B9B2A4',
    'dusk0': '#232C44', 'dusk1': '#2E3A57', 'dusk2': '#3B4A6B', 'dusk3': '#54648C',
    'sun0': '#9C5A32', 'sun1': '#D08A50', 'sun2': '#F2B35B', 'sun3': '#FFD9A0',
    'sys0': '#6E8391', 'sys1': '#8FA8B8', 'sys2': '#B8C9D4', 'sys3': '#D6DEE3',
    'metal0': '#4A4A4A', 'metal1': '#6E6E6E', 'metal2': '#9A9A9A', 'metal3': '#C4C4C4',
    'denim0': '#31485F', 'denim1': '#3C5A78', 'denim2': '#4E6E8C', 'denim3': '#6A8CA8',
    'pink0': '#C97A8A', 'pink1': '#E7A0B0',
    'ice0': '#7FA6C4', 'ice1': '#9FC3DC',
    'khaki0': '#8A7A56', 'khaki1': '#ADA083', 'khaki2': '#CBBD9B', 'khaki3': '#E4D8BC',
    'mouth0': '#8E5347', 'mouth1': '#B26A5C',
    'glass0': '#8FB0BE', 'glass1': '#BFD8E6',
}


def hex2rgb(v):
    return (int(v[1:3], 16), int(v[3:5], 16), int(v[5:7], 16))


RGB = {k: hex2rgb(v) for k, v in C.items()}
TRANSPARENT = (0, 0, 0, 0)


def rgba(key):
    return RGB[key] + (255,)


# ---------------------------------------------------------------- 手写 PNG（RGBA8）
def write_png(path, w, h, rows):
    raw = bytearray()
    for y in range(h):
        raw.append(0)  # filter: none
        for x in range(w):
            raw.extend(rows[y][x])

    def chunk(tag, data):
        return (struct.pack('>I', len(data)) + tag + data
                + struct.pack('>I', zlib.crc32(tag + data) & 0xffffffff))

    ihdr = struct.pack('>IIBBBBB', w, h, 8, 6, 0, 0, 0)
    png = (b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', ihdr)
           + chunk(b'IDAT', zlib.compress(bytes(raw), 9)) + chunk(b'IEND', b''))
    with open(path, 'wb') as f:
        f.write(png)
    return len(png)


# ---------------------------------------------------------------- 图层工具
class Layer(object):
    """480×270 的一层；像素存色板名，None 表示透明。"""

    def __init__(self, w=W, h=H):
        self.w, self.h = w, h
        self.g = [[None] * w for _ in range(h)]

    def p(self, x, y, c):
        x, y = int(x), int(y)
        if c and 0 <= x < self.w and 0 <= y < self.h:
            self.g[y][x] = c

    def rect(self, x, y, w, h, c):
        for yy in range(int(y), int(y + h)):
            for xx in range(int(x), int(x + w)):
                self.p(xx, yy, c)

    def hline(self, x, y, w, c):
        self.rect(x, y, w, 1, c)

    def vline(self, x, y, h, c):
        self.rect(x, y, 1, h, c)

    def clear(self, x, y, w, h):
        for yy in range(int(y), int(y + h)):
            for xx in range(int(x), int(x + w)):
                if 0 <= xx < self.w and 0 <= yy < self.h:
                    self.g[yy][xx] = None

    def dither(self, x, y, w, h, c, step=4):
        for yy in range(int(h)):
            for xx in range(int(w)):
                if (xx // step + yy // step) % 2 == 0:
                    self.p(x + xx, y + yy, c)

    def rows(self):
        return [[(rgba(c) if c else TRANSPARENT) for c in row] for row in self.g]


def composite(layers):
    rows = [[TRANSPARENT] * W for _ in range(H)]
    for lay in layers:
        for y in range(H):
            src = lay.g[y]
            dst = rows[y]
            for x in range(W):
                if src[x]:
                    dst[x] = rgba(src[x])
    return rows


def scale_rows(rows, k):
    h, w = len(rows), len(rows[0])
    out = [[None] * (w * k) for _ in range(h * k)]
    for y in range(h * k):
        src = rows[y // k]
        row = out[y]
        for x in range(w * k):
            row[x] = src[x // k]
    return out


# ---------------------------------------------------------------- 时段 LUT
def nearest_palette(rgb, keys):
    best, bd = None, 1 << 30
    for k in keys:
        c = RGB[k]
        d = 3 * (c[0] - rgb[0]) ** 2 + 4 * (c[1] - rgb[1]) ** 2 + 2 * (c[2] - rgb[2]) ** 2
        if d < bd:
            bd, best = d, k
    return best


def mix(a, b, t):
    return tuple(a[i] * (1 - t) + b[i] * t for i in range(3))


def make_lut(mode):
    """1:1 色板 LUT：每个基准色映射到该时段的四阶之一，保证不产生中间色（AD-09）。"""
    keys = list(C.keys())
    out = {}
    if mode == 'day':
        return {k: k for k in keys}
    cool = RGB['white3'] if mode == 'morning' else RGB['sun2']
    dark = RGB['dusk2']
    for k in keys:
        c = RGB[k]
        lum = (0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]) / 255.0
        if mode == 'morning':
            m = mix(c, cool, 0.18) if lum > 0.55 else mix(c, dark, 0.20)
            m = tuple(v * 0.97 for v in m)          # 清晨暗部 +6% 防死黑、亮部 −2%
        else:  # dusk
            m = mix(c, cool, 0.30) if lum > 0.55 else mix(c, dark, 0.26)
            m = tuple(v * 0.93 for v in m)          # 傍晚整体压暗
        out[k] = nearest_palette(m, keys)
    return out


def apply_lut(rows, lut):
    cache = {}
    out = []
    for row in rows:
        nr = []
        for px in row:
            if px[3] == 0:
                nr.append(px)
                continue
            if px[:3] not in cache:
                best = None
                bd = 1 << 30
                for k, v in RGB.items():
                    d = sum((px[i] - v[i]) ** 2 for i in range(3))
                    if d < bd:
                        bd, best = d, k
                cache[px[:3]] = RGB[lut[best]] + (255,)
            nr.append(cache[px[:3]])
        out.append(nr)
    return out


# ================================================================ L3 走廊与校门口
# 四层坐标（480×270）：远景 0–120 / 中景 0–176（与远景重叠 88–120）/
# 地面带 176–270 / 前景 200–270；砖 16px 对齐；接缝 y=176。

def l3_far():
    g = Layer()
    # 天空：上亮下薄雾，dither 稀疏（AD-04 禁渐变）
    g.rect(0, 0, 480, 46, 'white2')
    g.dither(0, 0, 480, 24, 'white3', 8)
    g.rect(0, 40, 480, 4, 'glass1')
    # 对面教学楼：红砖 6 列 × 2 排窗，砖缝只画横线
    g.rect(0, 44, 400, 74, 'brick1')
    g.rect(0, 44, 400, 2, 'brick3')
    g.rect(0, 114, 400, 4, 'brick0')
    for yy in (56, 68, 80, 92, 104):
        g.hline(0, yy, 400, 'brick0')
    for r in range(2):
        for c in range(6):
            x, y = 10 + c * 64, 47 + r * 32
            g.rect(x, y, 24, 18, 'dusk2')
            g.rect(x, y, 24, 2, 'white1')
            g.rect(x, y, 1, 18, 'white2')
            g.vline(x + 11, y, 18, 'brick0')
            g.hline(x - 1, y + 18, 26, 'brick3')
    # 梧桐：三块实色树冠 + 树干，边缘才用 dither
    g.rect(-20, 26, 112, 64, 'green1')
    g.rect(0, 16, 66, 22, 'green3')
    g.rect(24, 10, 34, 12, 'green3')
    g.rect(-20, 82, 84, 14, 'green0')
    g.dither(-20, 74, 96, 10, 'green0', 8)
    g.rect(44, 44, 10, 70, 'wood1')
    g.rect(47, 44, 4, 70, 'wood2')
    g.rect(34, 62, 12, 4, 'wood1')
    # 校门外（右）：远树、矮墙、街面
    g.rect(396, 40, 84, 56, 'green1')
    g.rect(404, 30, 56, 16, 'green3')
    g.rect(396, 90, 84, 8, 'green0')
    g.rect(396, 98, 84, 12, 'stone1')
    g.rect(396, 98, 84, 2, 'stone3')
    g.rect(396, 110, 84, 10, 'stone2')
    return g


def l3_mid():
    g = Layer()
    # 走廊墙：上白下绿卫生墙（1.2m 线 y=136），只留横向分阶
    g.rect(0, 0, 336, 176, 'wallS3')
    g.rect(0, 0, 336, 8, 'wallS1')
    g.rect(0, 8, 336, 1, 'wallS0')
    g.rect(0, 134, 336, 2, 'board1')
    g.rect(0, 136, 336, 40, 'board2')
    g.rect(0, 150, 336, 1, 'board1')
    g.rect(0, 166, 336, 1, 'board1')
    # 两扇窗：挖空露出远景，木框 + 中挺 + 窗台
    for wx in (24, 136):
        g.clear(wx, 48, 96, 70)
        g.rect(wx - 4, 44, 104, 4, 'wood3')
        g.rect(wx - 4, 44, 104, 1, 'wood3')
        g.rect(wx - 4, 44, 4, 80, 'wood2')
        g.rect(wx + 96, 44, 4, 80, 'wood2')
        g.rect(wx + 46, 48, 3, 70, 'wood2')
        g.rect(wx, 82, 96, 3, 'wood2')
        g.rect(wx - 5, 118, 106, 4, 'wood3')
        g.rect(wx - 5, 122, 106, 2, 'wood1')
        # 玻璃反光：两道 1px 斜线，不做半透明
        for i in range(8):
            g.p(wx + 10 + i, 52 + i, 'white3')
            g.p(wx + 14 + i, 52 + i, 'white2')
    # 横幅：红布 + 粉笔字块
    g.rect(20, 14, 160, 12, 'red1')
    g.rect(20, 25, 160, 1, 'red0')
    g.rect(20, 14, 2, 12, 'red0')
    g.rect(178, 14, 2, 12, 'red0')
    for i in range(5):
        g.rect(34 + i * 28, 18, 16, 3, 'chalk1')
        g.p(34 + i * 28 + 2, 23, 'chalk1')
    # 宣传栏：木框 + 红纸 + 三张白纸 + 一条通知
    g.rect(244, 52, 88, 74, 'wood2')
    g.rect(244, 52, 88, 2, 'wood3')
    g.rect(246, 54, 84, 70, 'red1')
    g.rect(246, 122, 84, 2, 'red0')
    g.rect(250, 58, 76, 11, 'red0')
    g.rect(255, 61, 24, 2, 'chalk1')
    g.rect(284, 61, 12, 2, 'chalk1')
    for i in range(3):
        x = 251 + i * 26
        g.rect(x, 74, 22, 26, 'white2')
        g.rect(x, 74, 22, 1, 'white1')
        g.rect(x + 3, 79, 15, 1, 'stone1')
        g.rect(x + 3, 83, 11, 1, 'stone1')
        g.rect(x + 3, 87, 14, 1, 'stone1')
        g.rect(x + 3, 93, 9, 1, 'stone1')
    g.rect(250, 104, 76, 15, 'white2')
    g.rect(250, 104, 76, 1, 'white1')
    g.rect(254, 108, 30, 2, 'blue0')
    g.rect(254, 113, 18, 2, 'red1')
    # 大铁皮喇叭（挂在走廊墙上，年代道具）
    g.rect(300, 34, 4, 6, 'metal1')
    g.rect(304, 31, 12, 10, 'metal2')
    g.rect(304, 31, 12, 1, 'metal2')
    g.rect(312, 33, 4, 6, 'metal1')
    # 走廊尽头墙边
    g.rect(336, 0, 8, 176, 'wallS1')
    g.rect(342, 0, 2, 176, 'wallS0')
    # 传达室：砖墙 + 小窗 + 校牌 + 门
    g.rect(344, 56, 58, 120, 'brick1')
    g.rect(342, 52, 62, 4, 'brick3')
    for yy in (68, 80, 92, 104, 116, 128, 140, 152, 164):
        g.hline(344, yy, 58, 'brick0')
    g.rect(352, 72, 38, 34, 'wallS1')
    g.rect(355, 75, 32, 28, 'glass1')
    g.rect(355, 75, 32, 2, 'white3')
    g.vline(370, 75, 28, 'metal2')
    g.rect(352, 106, 38, 3, 'wood2')
    # 校牌：蓝边白底 + 四个字块（本作自定校名，不用真实校名）
    g.rect(350, 112, 48, 16, 'blue1')
    g.rect(351, 113, 46, 14, 'white2')
    for i in range(4):
        x = 355 + i * 10
        g.rect(x, 117, 7, 7, 'blue0')
        g.p(x + 2, 118, 'white2')
        g.p(x + 4, 119, 'white2')
    g.rect(392, 118, 3, 3, 'red1')
    # 传达室门（半开，暗部）
    g.rect(354, 132, 32, 44, 'wood2')
    g.rect(357, 135, 26, 38, 'wood1')
    g.rect(380, 152, 2, 3, 'metal2')
    # 校门砖柱 + 铁栅栏
    for px in (402, 462):
        g.rect(px, 64, 18, 112, 'brick1')
        for yy in (76, 88, 100, 112, 124, 136, 148, 160):
            g.hline(px, yy, 18, 'brick0')
        g.rect(px - 2, 58, 22, 6, 'brick3')
        g.rect(px - 2, 58, 22, 1, 'brick3')
        g.rect(px - 2, 64, 22, 1, 'brick0')
    # 栅栏后的街面（远景被门柱遮挡的部分在这里补）
    g.rect(420, 84, 42, 92, 'stone3')
    g.rect(420, 84, 42, 10, 'white1')
    g.rect(420, 94, 42, 34, 'green1')
    g.rect(420, 94, 42, 3, 'green3')
    g.rect(420, 128, 42, 48, 'stone2')
    g.rect(420, 128, 42, 2, 'stone3')
    g.rect(424, 140, 34, 2, 'stone1')
    g.rect(424, 156, 34, 2, 'stone1')
    # 铁栅栏：竖条 + 两道横杆 + 矛头
    for bx in range(421, 462, 5):
        g.vline(bx, 86, 90, 'metal1')
        g.p(bx, 84, 'metal2')
        g.p(bx, 85, 'metal2')
    g.hline(420, 96, 42, 'metal0')
    g.hline(420, 142, 42, 'metal0')
    g.rect(420, 174, 42, 2, 'metal1')
    return g


def l3_floor():
    g = Layer()
    # 水磨石：两阶明暗 + 1px 砖缝，不做大面积 dither（AD-28）
    g.rect(0, 176, 480, 94, 'stone2')
    g.rect(0, 176, 480, 3, 'stone0')
    g.dither(0, 179, 480, 4, 'stone1', 2)
    for yy in range(192, 270, 16):
        g.hline(0, yy, 480, 'stone1')
    for xx in range(48, 480, 48):
        g.vline(xx, 182, 88, 'stone1')
    # 窗光落地：45° 斜切的平行四边形光斑（阶梯边，不用 dither）
    for px in (24, 136):
        fill_poly(g, [(px + 24, 184), (px + 96, 184), (px + 72, 224), (px, 224)], 'stone3')
    # 校门外地面更亮，门槛一条白线
    g.rect(396, 176, 3, 94, 'white2')
    g.rect(399, 176, 81, 94, 'stone3')
    g.rect(399, 176, 81, 2, 'stone1')
    # 排水沟（只在走廊内）
    g.rect(0, 246, 396, 6, 'metal1')
    g.rect(0, 246, 396, 1, 'metal0')
    g.rect(0, 251, 396, 1, 'metal0')
    for xx in range(2, 396, 8):
        g.rect(xx, 248, 4, 2, 'stone0')
    # 墙根与砖柱接触阴影（12×4 30% 黑，用两行 stone1 表现）
    g.rect(344, 176, 118, 3, 'stone1')
    for px in (402, 462):
        g.rect(px - 3, 176, 24, 5, 'stone1')
        g.dither(px - 3, 181, 24, 3, 'stone0', 2)
    return g


def l3_fore():
    g = Layer()
    # 近景左侧墙柱：压暗并留 1px 暗边，增强纵深
    g.rect(0, 0, 16, 270, 'wallS1')
    g.rect(0, 0, 16, 4, 'wallS0')
    g.rect(14, 0, 2, 270, 'wallS0')
    g.rect(2, 0, 2, 270, 'wallS2')
    # 近景栏杆：木扶手 + 铁立柱，立柱落到画面底边
    g.rect(16, 198, 150, 4, 'wood3')
    g.rect(16, 198, 150, 1, 'wood3')
    g.rect(16, 202, 150, 1, 'wood1')
    for bx in (20, 44, 68, 92, 116, 140, 162):
        g.rect(bx, 203, 3, 67, 'metal1')
        g.vline(bx, 203, 67, 'metal2')
    g.hline(16, 234, 150, 'metal0')
    g.hline(16, 254, 150, 'metal0')
    return g


# ================================================================ 道具：16 方向
def fill_poly(g, pts, key):
    """整数栅格上的多边形填充（even-odd），用于 16 方向盒体投影。"""
    ys = [p[1] for p in pts]
    y0, y1 = int(math.floor(min(ys))), int(math.ceil(max(ys)))
    for y in range(y0, y1 + 1):
        cy = y + 0.5
        xs = []
        n = len(pts)
        for i in range(n):
            ax, ay = pts[i][0], pts[i][1]
            bx, by = pts[(i + 1) % n][0], pts[(i + 1) % n][1]
            if (ay <= cy < by) or (by <= cy < ay):
                xs.append(ax + (cy - ay) * (bx - ax) / (by - ay))
        xs.sort()
        for i in range(0, len(xs) - 1, 2):
            xa, xb = xs[i], xs[i + 1]
            for x in range(int(math.ceil(xa - 0.5)), int(math.floor(xb - 0.5)) + 1):
                g.p(x, y, key)


def render_prop(boxes, theta, cell_w, cell_h, ground=1):
    """盒体列表 -> 一帧 64×48 等格图。坐标：x 右、y 上、z 向里；相机从左上前方看。"""
    ct, st = math.cos(theta), math.sin(theta)
    k = 0.30          # 略微抬高的俯视系数，与 2.5D 背景同一透视倾向
    faces = []
    for (x0, x1, y0, y1, z0, z1, cols) in boxes:
        # 8 顶点索引： (x,y,z) -> 4*yi + 2*zi + xi
        def P(xi, yi, zi):
            x = (x1 if xi else x0)
            y = (y1 if yi else y0)
            z = (z1 if zi else z0)
            xr = x * ct + z * st
            zr = -x * st + z * ct
            return (xr + cell_w * 0.5, -y - zr * k + cell_h - 3, zr)

        quads = [
            ((0, 1, 1, 0), [P(0, 1, 0), P(1, 1, 0), P(1, 1, 1), P(0, 1, 1)], cols[0]),  # 顶
            ((0, 0, 1, 0), [P(0, 0, 0), P(1, 0, 0), P(1, 1, 0), P(0, 1, 0)], cols[1]),  # 前
            ((1, 0, 1, 1), [P(1, 0, 0), P(1, 0, 1), P(1, 1, 1), P(1, 1, 0)], cols[2]),  # 右
            ((0, 0, 0, 1), [P(0, 0, 1), P(0, 0, 0), P(0, 1, 0), P(0, 1, 1)], cols[2]),  # 左
        ]
        for _, pts, col in quads:
            depth = sum(p[2] for p in pts) / 4.0
            faces.append((depth, pts, col))
    faces.sort(key=lambda f: f[0], reverse=True)   # 远面先画

    g = Layer(cell_w, cell_h)
    for _, pts, col in faces:
        fill_poly(g, pts, col)
    # 轮廓：与透明相邻的像素改本族 0 阶（AD-02）
    src = [row[:] for row in g.g]
    for y in range(g.h):
        for x in range(g.w):
            c = src[y][x]
            if not c:
                continue
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                nx, ny = x + dx, y + dy
                if not (0 <= nx < g.w and 0 <= ny < g.h) or not src[ny][nx]:
                    g.g[y][x] = c[:-1] + '0' if c[-1].isdigit() else c
                    break
    return g


DESK_BOXES = [
    # 桌面 40×3×20
    (-20, 20, 21, 24, -10, 10, ('wood4', 'wood2', 'wood1')),
    # 桌沿前围板 34×3，只压住桌面下沿，让四条腿露出来
    (-17, 17, 18, 21, 7, 10, ('wood3', 'wood2', 'wood1')),
    # 书洞隔板 30×2×14
    (-15, 15, 9, 11, -7, 7, ('wood2', 'wood1', 'wood1')),
    # 四条腿 4×21×3
    (-18, -14, 0, 21, -10, -7, ('wood3', 'wood1', 'wood1')),
    (14, 18, 0, 21, -10, -7, ('wood3', 'wood1', 'wood1')),
    (-18, -14, 0, 21, 3, 6, ('wood3', 'wood1', 'wood1')),
    (14, 18, 0, 21, 3, 6, ('wood3', 'wood1', 'wood1')),
]

PODIUM_BOXES = [
    # 台面 56×3×26
    (-28, 28, 29, 32, -13, 13, ('wood4', 'wood2', 'wood1')),
    # 台体 48×29×22
    (-24, 24, 0, 29, -11, 11, ('wood3', 'wood2', 'wood1')),
    # 正面踢脚板（暗一阶，压住台体）
    (-24, 24, 0, 5, 11, 13, ('wood2', 'wood1', 'wood1')),
    # 粉笔槽
    (-25, 25, 23, 25, 9, 13, ('wood2', 'wood1', 'wood1')),
]

PROP_CELL = (64, 48)


def prop_sheet():
    cw, ch = PROP_CELL
    sheet_w, sheet_h = cw * 16, ch * 2
    canvas = Layer(sheet_w, sheet_h)
    for row, boxes in enumerate((DESK_BOXES, PODIUM_BOXES)):
        for d in range(16):
            theta = math.radians(d * 22.5)
            cell = render_prop(boxes, theta, cw, ch)
            # 求投影包围盒，水平居中、底部对齐（脚点留在 cell 底部 1px）
            minx, maxx, miny, maxy = cw, 0, ch, 0
            for y in range(ch):
                for x in range(cw):
                    if cell.g[y][x]:
                        minx, maxx = min(minx, x), max(maxx, x)
                        miny, maxy = min(miny, y), max(maxy, y)
            if maxx < minx:
                continue
            dx = (cw - (maxx - minx + 1)) // 2 - minx
            dy = (ch - 1) - maxy
            ox, oy = d * cw, row * ch
            for y in range(ch):
                for x in range(cw):
                    c = cell.g[y][x]
                    if c:
                        canvas.p(ox + x + dx, oy + y + dy, c)
    return canvas


# ================================================================ 主流程
def main():
    far, mid, floor, fore = l3_far(), l3_mid(), l3_floor(), l3_fore()
    day = composite([far, mid, floor, fore])

    out = {}

    out['scene-corridor-gate-480x270.png'] = write_png(
        os.path.join(HERE, 'scene-corridor-gate-480x270.png'), W, H, day)

    for name, lay in (('far', far), ('mid', mid), ('floor', floor), ('fore', fore)):
        out['scene-corridor-gate-layer-%s.png' % name] = write_png(
            os.path.join(HERE, 'scene-corridor-gate-layer-%s.png' % name), W, H, lay.rows())

    # 三套时段光：清晨 / 上午（基准）/ 傍晚
    times = [('清晨', 'morning'), ('上午', 'day'), ('傍晚', 'dusk')]
    strip = [[TRANSPARENT] * W for _ in range(H * 3)]
    for i, (_, mode) in enumerate(times):
        rows = apply_lut(day, make_lut(mode)) if mode != 'day' else day
        for y in range(H):
            strip[i * H + y] = rows[y]
    out['scene-corridor-gate-times-480x270.png'] = write_png(
        os.path.join(HERE, 'scene-corridor-gate-times-480x270.png'), W, H * 3, strip)

    out['preview-scene-corridor-gate-960x540.png'] = write_png(
        os.path.join(HERE, 'preview-scene-corridor-gate-960x540.png'), W * 2, H * 2,
        scale_rows(day, 2))

    sheet = prop_sheet()
    out['prop-ch1-16dir-sheet.png'] = write_png(
        os.path.join(HERE, 'prop-ch1-16dir-sheet.png'), sheet.w, sheet.h, sheet.rows())
    out['preview-prop-ch1-16dir-sheet.png'] = write_png(
        os.path.join(HERE, 'preview-prop-ch1-16dir-sheet.png'), sheet.w * 3, sheet.h * 3,
        scale_rows(sheet.rows(), 3))

    for name in sorted(out):
        print('%-46s %7.1f KB' % (name, out[name] / 1024.0))


if __name__ == '__main__':
    main()
