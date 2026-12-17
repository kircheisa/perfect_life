#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""完美人生·第一部 —— 第一章缺失场景与道具样张（design/ART_DIRECTION.md 第 16 节配套）

产出（与本脚本同目录）：
  每张场景均出「合成 1 张 + 四层各 1 张 + 时段条 1 张」：
    scene-playground-*   L4 操场（上午基准，时段条 上午／正午）
    scene-clinic-*       L7 诊所街角（上午基准，时段条 傍晚／夜）
    scene-library-*      L11 县图书馆（上午基准，时段条 午后／傍晚）
    scene-court-*        L7 篮球场（上午基准，时段条 傍晚／夜）
    scene-palace-*       L10 少年宫中庭（上午基准，时段条 午后／傍晚）
    scene-home-*         L6 家·客厅（上午基准，时段条 傍晚／夜）
    scene-street-*       L7 街道母图（上午基准，时段条 夕阳／夜）
    scene-shop-*         小卖部内景（上午基准，时段条 傍晚／夜）
    scene-river-*        L8 河堤（上午基准，时段条 清晨／上午）
    scene-schoolroute-*  L9 上学路（上午基准，时段条 清晨／上午）
    scene-contest-*      L12 市赛赛场（上午基准，时段条 上午／午后）
    preview-ch1-remaining-scenes.png  5 张新底图 + L3 走廊对照，3×2 拼版（×1，只供人眼查看）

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


# mode -> (亮部混合色, 亮部混合比, 暗部混合色, 暗部混合比, 整体明度系数)
LUT_PARAMS = {
    'morning': ('white3', 0.18, 'dusk2', 0.20, 0.97),   # 清晨：亮部微冷，暗部 +6% 防死黑
    'noon': ('white3', 0.10, 'dusk3', 0.08, 1.03),      # 正午：亮部提一阶，影短
    'afternoon': ('sun2', 0.16, 'dusk2', 0.14, 1.00),   # 午后：暖 16%，保留层次
    'sunset': ('sun2', 0.38, 'brick0', 0.20, 0.95),      # 夕阳：暖 38%，暗部转红棕
    'dusk': ('sun2', 0.30, 'dusk2', 0.26, 0.93),        # 傍晚：暖 30% 并整体压暗
    'night': ('dusk3', 0.40, 'dusk1', 0.55, 0.88),      # 夜：亮部转暮蓝，暗部沉到 navy 档
}


def make_lut(mode):
    """1:1 色板 LUT：每个基准色映射到该时段的四阶之一，保证不产生中间色（AD-09）。"""
    keys = list(C.keys())
    if mode == 'day':
        return {k: k for k in keys}
    cool, t_light, dark, t_dark, mul = LUT_PARAMS[mode]
    out = {}
    for k in keys:
        c = RGB[k]
        lum = (0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]) / 255.0
        m = mix(c, RGB[cool], t_light) if lum > 0.55 else mix(c, RGB[dark], t_dark)
        out[k] = nearest_palette(tuple(v * mul for v in m), keys)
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


# ================================================================ 通用小件
def blob(g, x, y, w, h, base='green1', hi='green3', lo='green0'):
    """阶梯椭圆树冠：8px 台阶收边，底暗、体中、顶亮，不用渐变（AD-04）。"""
    def ellipse(cx, cy, rw, rh, key):
        for yy in range(int(y), int(y + h), 8):
            t = (yy + 4 - cy) / rh
            if abs(t) >= 1:
                continue
            ww = int(rw * math.sqrt(1 - t * t) // 8) * 8
            if ww > 0:
                g.rect(int(cx - ww // 2), yy, ww, 8, key)

    cx, cy = x + w / 2.0, y + h / 2.0
    ellipse(cx, cy, w / 2.0, h / 2.0, lo)
    ellipse(cx - 2, cy - 6, w / 2.0 - 4, h / 2.0 - 4, base)
    ellipse(cx - 4, cy - 10, w / 2.0 - 10, h / 2.0 - 10, hi)


def speckle(g, x, y, w, h, key, step=7):
    """稀疏颗粒点（煤渣、水泥、沙粒），避免大块棋盘 dither 读成格砖。"""
    for yy in range(int(h)):
        for xx in range(int(w)):
            if (xx * 5 + yy * 3) % step == 0:
                g.p(x + xx, y + yy, key)


def window(g, x, y, w, h, glass='glass0', frame='metal1', fw=2):
    """窗：框 + 玻璃 + 1px 高光 + 中挺 + 窗台。"""
    g.rect(x, y, w, h, frame)
    g.rect(x + fw, y + fw, w - 2 * fw, h - 2 * fw, glass)
    g.rect(x + fw, y + fw, w - 2 * fw, 1, 'white2')
    g.vline(x + w // 2, y + fw, h - 2 * fw, frame)
    g.hline(x, y + h - 1, w, frame)


def tent(g, x, y, base, light, dark):
    """操场大本营：48×32 阶梯三角篷（上尖下宽）+ 白条 + 底边暗线。"""
    for k in range(8):
        w = 13 + 5 * k
        g.rect(x + (48 - w) // 2, y + 4 * k, w, 4, base)
        if k in (1, 3, 5):
            g.hline(x + (48 - w) // 2, y + 4 * k + 1, w, light)
    g.rect(x, y + 28, 48, 4, dark)


def stair_ring(g, cx, cy, r, key, thick=3, step=2):
    """阶梯圆环（罚球圈）：按 2px 量化半径，只画 thick 宽的环，不产生斜边。"""
    for dy in range(-r, r + 1, step):
        w = int(math.sqrt(max(0, r * r - dy * dy)) // step) * step
        if w <= 0:
            continue
        inner = w - thick
        if inner <= 0:
            g.hline(cx - w, cy + dy, 2 * w, key)
        else:
            g.rect(cx - w, cy + dy, thick, step, key)
            g.rect(cx + inner, cy + dy, thick, step, key)


# ================================================================ L4 操场（上午基准；正午另出 LUT）
def l4_far():
    g = Layer()
    g.rect(0, 0, 480, 52, 'white2')
    g.dither(0, 0, 480, 20, 'white3', 8)
    g.rect(0, 40, 480, 4, 'glass1')
    # 实验楼（右）：红砖 3 层 × 3 列窗
    g.rect(300, 30, 180, 88, 'brick1')
    g.rect(300, 30, 180, 3, 'brick3')
    g.rect(300, 114, 180, 4, 'brick0')
    for yy in (52, 74, 96):
        g.hline(300, yy, 180, 'brick0')
    for r in range(3):
        for c in range(3):
            window(g, 312 + c * 56, 36 + r * 22, 28, 16, 'glass0', 'brick3', 1)
    # 主席台背板（左段到 300，与实验楼无缝）
    g.rect(0, 52, 300, 68, 'wallS2')
    g.rect(0, 52, 300, 3, 'wallS3')
    for yy in range(60, 120, 12):
        g.hline(0, yy, 300, 'wallS1')
    # 旗杆与旗
    g.rect(20, 20, 2, 98, 'metal2')
    g.rect(10, 24, 10, 8, 'red2')
    g.rect(14, 114, 8, 4, 'metal2')
    # 梧桐（左）与树（右）
    blob(g, -10, 24, 70, 72)
    g.rect(28, 80, 10, 38, 'wood1')
    blob(g, 436, 36, 64, 76)
    return g


def l4_mid():
    g = Layer()
    # 后排绿化带：填满 118–176，避免层间透明；主席台与大本营压在其上
    g.rect(0, 118, 480, 58, 'green1')
    g.rect(0, 118, 480, 2, 'green0')
    g.dither(0, 140, 480, 36, 'green0', 8)
    g.rect(0, 170, 480, 6, 'green0')
    # 主席台 240×56 @ (40,96)：台面 wood3、台身 brick1
    g.rect(40, 96, 240, 56, 'brick1')
    g.rect(40, 96, 240, 8, 'wood3')
    g.rect(40, 104, 240, 2, 'wood1')
    g.hline(40, 150, 240, 'brick0')
    g.rect(40, 96, 6, 56, 'brick0')
    g.rect(274, 96, 6, 56, 'brick0')
    # 红横幅 200×16 @ (60,104)：4 字块，读成标语而不是窗
    g.rect(60, 104, 200, 16, 'red2')
    g.rect(60, 104, 200, 2, 'red1')
    g.rect(60, 118, 200, 2, 'red1')
    for i in range(4):
        g.rect(78 + i * 46, 108, 8, 8, 'white2')
    # 台前三级台阶
    g.rect(120, 152, 80, 6, 'stone3')
    g.rect(112, 158, 96, 6, 'stone2')
    g.rect(104, 164, 112, 6, 'stone1')
    g.rect(104, 170, 112, 6, 'stone0')
    # 大铁皮喇叭：立杆 + 朝右的喇叭口（阶梯锥形）
    g.rect(280, 84, 4, 92, 'metal1')
    g.rect(280, 70, 6, 14, 'metal1')
    for i in range(6):
        g.rect(286, 66 + i * 4, 6 + 2 * i, 4, 'metal2')
    for i in range(6):
        g.vline(291 + 2 * i, 66 + i * 4, 4, 'metal0')
    g.hline(278, 84, 8, 'metal0')
    # 记分牌 96×48 @ (330,104)：底与边框用词典灰蓝，分差红
    g.rect(370, 150, 4, 26, 'metal0')
    g.rect(330, 104, 96, 48, 'sys1')
    g.rect(334, 108, 88, 36, 'sys3')
    g.rect(334, 108, 88, 3, 'sys1')
    g.rect(344, 118, 6, 22, 'red1')      # 一班
    g.rect(352, 132, 12, 4, 'red1')
    g.rect(386, 122, 16, 4, 'red1')      # 冒号
    g.rect(386, 132, 16, 4, 'red1')
    g.rect(414, 118, 6, 22, 'red1')      # 二班
    g.rect(414, 118, 14, 4, 'red1')
    # 两顶大本营 48×32 @ (0,144)、(432,144)
    tent(g, 0, 144, 'blue2', 'white2', 'blue1')
    tent(g, 432, 144, 'red2', 'white2', 'red1')
    return g


def l4_floor():
    g = Layer()
    # 煤渣跑道：2 阶 + 稀疏颗粒 + 收边（不用大块棋盘 dither）
    g.rect(0, 176, 480, 94, 'stone2')
    g.rect(0, 176, 480, 3, 'stone0')
    g.dither(0, 179, 480, 4, 'stone1', 2)
    speckle(g, 0, 184, 480, 58, 'stone1', 7)
    # 分道线 1px、白石灰起跑线 2px（短段，读成起跑线而不是格线）
    for yy in (206, 230, 254):
        g.hline(0, yy, 480, 'white2')
    for xx in (60, 196):
        g.rect(xx, 190, 2, 40, 'white2')
    # 沙坑 x=0–96、y=220–270：白灰边 + 沙粒 + 耙痕
    g.rect(0, 220, 96, 50, 'khaki2')
    g.rect(0, 220, 96, 2, 'white2')
    g.rect(94, 220, 2, 50, 'white2')
    speckle(g, 2, 224, 90, 44, 'khaki1', 5)
    for yy in (236, 250, 262):
        g.hline(6, yy, 84, 'khaki1')
    # 主席台落地阴影
    g.rect(104, 176, 112, 6, 'stone1')
    g.rect(40, 176, 240, 3, 'stone1')
    return g


def l4_fore():
    g = Layer()
    # 右近景梧桐树影 24×72 + 栏杆一角
    g.rect(440, 198, 40, 72, 'green0')
    g.rect(448, 198, 24, 40, 'green1')
    g.dither(440, 238, 40, 32, 'green0', 8)
    g.rect(456, 198, 4, 72, 'metal1')
    g.rect(472, 198, 4, 72, 'metal1')
    g.hline(456, 210, 20, 'metal0')
    g.hline(456, 246, 20, 'metal0')
    return g


# ================================================================ L7 诊所街角（傍晚／夜走 LUT）
def l7c_far():
    g = Layer()
    g.rect(0, 0, 480, 44, 'white2')
    g.dither(0, 0, 480, 20, 'white3', 8)
    g.rect(0, 40, 480, 4, 'glass1')
    # 对面白瓷砖楼（左）
    g.rect(0, 44, 220, 74, 'wallH2')
    g.rect(0, 44, 220, 2, 'wallH3')
    for yy in (58, 72, 86, 100):
        g.hline(0, yy, 220, 'wallH1')
    for r in range(2):
        for c in range(4):
            window(g, 12 + c * 52, 48 + r * 30, 24, 16, 'glass0', 'wallH1', 1)
    # 对面红砖楼（右）
    g.rect(240, 40, 240, 78, 'brick1')
    g.rect(240, 40, 240, 2, 'brick3')
    for yy in (54, 68, 82, 96, 110):
        g.hline(240, yy, 240, 'brick0')
    for r in range(3):
        for c in range(4):
            window(g, 252 + c * 56, 46 + r * 22, 26, 14, 'glass0', 'brick3', 1)
    # 街边梧桐
    blob(g, 208, 20, 64, 76)
    g.rect(232, 84, 10, 34, 'wood1')
    return g


def l7c_mid():
    g = Layer()
    # 左邻铺面：招牌 + 卷帘门 + 玻璃窗（读成街边小店，不是一堵空白墙）
    g.rect(0, 40, 130, 136, 'wallS2')
    g.rect(0, 40, 130, 2, 'wallS3')
    g.rect(0, 44, 124, 16, 'red2')
    g.rect(6, 48, 40, 8, 'white2')
    g.rect(56, 48, 56, 8, 'white2')
    g.rect(10, 92, 60, 84, 'metal1')
    for yy in range(96, 176, 6):
        g.hline(10, yy, 60, 'metal2')
    g.rect(80, 92, 40, 48, 'glass0')
    g.rect(80, 92, 40, 2, 'glass1')
    g.rect(98, 92, 2, 48, 'metal1')
    g.rect(76, 140, 48, 4, 'white2')
    # 诊所主体：白瓷砖 + 缝
    g.rect(130, 36, 270, 140, 'wallS3')
    for yy in range(46, 176, 10):
        g.hline(130, yy, 270, 'wallS2')
    for xx in range(130, 400, 12):
        g.vline(xx, 36, 140, 'wallS2')
    g.rect(130, 168, 270, 8, 'wallS1')
    # 门楣牌（占位字块，不用真实诊所名）
    g.rect(150, 44, 120, 26, 'white3')
    g.rect(150, 44, 120, 2, 'white2')
    g.rect(150, 68, 120, 2, 'white2')
    for i in range(4):
        g.rect(158 + i * 28, 52, 20, 10, 'blue1')
    # 红十字
    g.rect(286, 42, 30, 30, 'white3')
    g.rect(297, 46, 8, 22, 'red1')
    g.rect(290, 53, 22, 8, 'red1')
    # 玻璃门
    g.rect(196, 78, 68, 98, 'metal1')
    g.rect(200, 82, 60, 94, 'glass0')
    g.rect(200, 82, 60, 3, 'glass1')
    g.rect(228, 82, 3, 94, 'metal1')
    g.rect(250, 124, 10, 3, 'metal2')
    # 左窗
    window(g, 148, 84, 40, 52, 'glass0', 'metal1', 2)
    g.rect(148, 136, 40, 4, 'white2')
    # 右药柜窗
    g.rect(288, 78, 96, 72, 'metal1')
    g.rect(292, 82, 88, 64, 'glass0')
    for k in range(3):
        g.hline(292, 100 + k * 20, 88, 'wood3')
        for j in range(5):
            col = ('red1', 'blue2', 'green2', 'white2', 'red2')[j]
            g.rect(296 + j * 17, 86 + k * 20, 8, 12, col)
    g.rect(288, 150, 96, 4, 'white2')
    # 右侧砖墙
    g.rect(400, 40, 80, 136, 'brick1')
    for yy in (54, 68, 82, 96, 110, 124, 138, 152, 166):
        g.hline(400, yy, 80, 'brick0')
    # 三级台阶
    g.rect(186, 160, 96, 8, 'stone3')
    g.rect(186, 168, 96, 8, 'stone2')
    return g


def l7c_floor():
    g = Layer()
    g.rect(0, 176, 480, 94, 'stone2')
    g.rect(0, 176, 480, 3, 'stone0')
    g.dither(0, 179, 480, 3, 'stone1', 2)
    # 人行道方砖 48×16
    for yy in range(184, 244, 16):
        g.hline(0, yy, 480, 'stone1')
    for xx in range(0, 480, 48):
        g.vline(xx, 184, 60, 'stone1')
    # 台阶落地阴影
    g.rect(186, 176, 96, 6, 'stone1')
    g.dither(186, 182, 96, 4, 'stone0', 2)
    # 路缘与马路
    g.rect(0, 244, 480, 3, 'white2')
    g.rect(0, 247, 480, 23, 'stone1')
    speckle(g, 0, 250, 480, 20, 'stone0', 5)
    return g


def l7c_fore():
    g = Layer()
    # 左近景电线杆与变压器
    g.rect(0, 198, 12, 72, 'metal1')
    g.rect(8, 198, 4, 72, 'metal2')
    g.rect(0, 198, 12, 4, 'metal0')
    g.rect(6, 208, 18, 10, 'metal0')
    # 前景树影（阶梯冠，压住左上角）
    blob(g, -30, 192, 90, 52, 'green0', 'green0', 'green0')
    return g


# ================================================================ L11 县图书馆（午后走 LUT）
def l11_far():
    g = Layer()
    g.rect(0, 0, 480, 120, 'white2')
    g.dither(0, 0, 480, 16, 'white3', 8)
    # 窗外梧桐（右）
    blob(g, 280, 6, 200, 90)
    g.rect(300, 60, 14, 60, 'wood1')
    # 对面红砖楼（左）
    g.rect(0, 50, 240, 70, 'brick1')
    g.rect(0, 50, 240, 2, 'brick3')
    for yy in (64, 80, 96, 112):
        g.hline(0, yy, 240, 'brick0')
    for r in range(3):
        for c in range(4):
            window(g, 14 + c * 56, 56 + r * 20, 26, 12, 'glass0', 'brick3', 1)
    return g


def l11_mid():
    g = Layer()
    # 墙
    g.rect(0, 0, 480, 176, 'wallH3')
    g.rect(0, 0, 480, 6, 'wallH1')
    g.rect(0, 4, 480, 2, 'wallH0')
    # 大窗 x=300–470、y=28–118，挖空露出远景
    g.clear(300, 28, 170, 90)
    g.rect(296, 24, 178, 4, 'wood3')
    g.rect(296, 24, 4, 98, 'wood2')
    g.rect(470, 24, 4, 98, 'wood2')
    g.rect(296, 114, 178, 4, 'wood3')
    g.rect(296, 118, 178, 3, 'wood1')
    g.vline(382, 28, 86, 'wood2')
    g.hline(300, 70, 170, 'wood2')
    # 高书架 3 组 96×120 @ (0,40)、(96,40)、(192,40)
    spine = ('red1', 'blue2', 'green2', 'gold1', 'white2', 'board2', 'red2', 'blue1')
    for bx in (0, 96, 192):
        g.rect(bx, 40, 96, 120, 'wood2')
        g.rect(bx, 40, 96, 4, 'wood3')
        g.rect(bx + 2, 44, 92, 112, 'board1')
        for k in range(4):
            sy = 50 + k * 28
            x, i = bx + 4, 0
            while x < bx + 88:
                w = 6 if i % 3 == 0 else 4
                g.rect(x, sy, w, 20, spine[(i + k) % len(spine)])
                g.rect(x, sy, w, 1, 'white2')
                x += w + 1
                i += 1
            g.rect(bx + 2, sy + 20, 92, 4, 'wood3')
        g.rect(bx, 156, 96, 4, 'wood1')
    # 靠窗长椅 96×24 @ (310,150)
    g.rect(310, 132, 96, 4, 'wood2')
    g.rect(310, 150, 96, 8, 'wood3')
    g.rect(310, 158, 96, 2, 'wood2')
    for lx in (314, 396):
        g.rect(lx, 160, 5, 16, 'wood1')
        g.rect(lx, 136, 5, 14, 'wood1')
    # 长椅上的书堆
    g.rect(336, 144, 30, 6, 'white2')
    g.rect(340, 138, 22, 6, 'white2')
    return g


def l11_floor():
    g = Layer()
    # 木地板：2 阶 + 1px 缝 + 收边
    g.rect(0, 176, 480, 94, 'wood2')
    g.rect(0, 176, 480, 3, 'wood0')
    g.dither(0, 179, 480, 3, 'wood1', 2)
    for yy in range(190, 270, 12):
        g.hline(0, yy, 480, 'wood1')
    k = 0
    for yy in range(184, 270, 12):
        for xx in range((k * 32) % 96, 480, 96):
            g.vline(xx, yy, 12, 'wood1')
        k += 1
    # 午后窗光落地：阶梯平行四边形
    fill_poly(g, [(310, 184), (430, 184), (400, 236), (280, 236)], 'sun3')
    return g


def l11_fore():
    g = Layer()
    # 近景书架一角（压住右下）
    g.rect(440, 198, 40, 72, 'wood2')
    g.rect(440, 198, 40, 4, 'wood3')
    for k in range(2):
        for j in range(4):
            g.rect(444 + j * 9, 206 + k * 30, 6, 20,
                   ('red1', 'blue2', 'green2', 'gold1')[j])
    g.rect(440, 250, 40, 20, 'wood1')
    g.hline(440, 250, 40, 'wood0')
    return g


# ================================================================ L7 篮球场（傍晚／夜走 LUT）
def l7b_far():
    g = Layer()
    g.rect(0, 0, 480, 44, 'white2')
    g.dither(0, 0, 480, 20, 'white3', 8)
    g.rect(0, 40, 480, 4, 'glass1')
    # 远处白瓷砖楼（左，接红砖楼不留缝）
    g.rect(0, 44, 232, 74, 'wallH2')
    g.rect(0, 44, 232, 2, 'wallH3')
    for yy in (58, 72, 86, 100):
        g.hline(0, yy, 232, 'wallH1')
    for r in range(2):
        for c in range(4):
            window(g, 10 + c * 50, 48 + r * 30, 22, 16, 'glass0', 'wallH1', 1)
    g.rect(232, 36, 160, 82, 'brick1')
    for yy in (50, 64, 78, 92, 106):
        g.hline(232, yy, 160, 'brick0')
    # 远处矮楼（右）：补满 44–120，避免树冠阶梯缝露空
    g.rect(392, 44, 88, 76, 'wallH2')
    g.rect(392, 44, 88, 2, 'wallH3')
    for yy in (58, 76, 94, 112):
        g.hline(392, yy, 88, 'wallH1')
    # 梧桐与街灯（右）
    blob(g, 350, 20, 90, 80)
    g.rect(340, 92, 140, 28, 'green1')
    g.hline(340, 92, 140, 'green3')
    g.dither(340, 104, 140, 16, 'green0', 8)
    g.rect(456, 26, 3, 92, 'metal2')
    g.rect(444, 24, 14, 6, 'metal1')
    g.rect(444, 30, 12, 4, 'sun2')
    return g


def l7b_mid():
    g = Layer()
    # 围栏后的绿篱：填满 118–176，铁栏缝隙只透出绿篱与远景
    g.rect(0, 116, 480, 60, 'green1')
    g.rect(0, 116, 480, 2, 'green0')
    speckle(g, 0, 120, 480, 52, 'green0', 6)
    g.rect(0, 170, 480, 6, 'green0')
    # 铁围栏 x=0–340
    for xx in range(0, 340, 12):
        g.rect(xx, 64, 3, 112, 'metal1')
    g.rect(0, 64, 340, 3, 'metal2')
    g.hline(0, 104, 340, 'metal1')
    g.hline(0, 150, 340, 'metal1')
    # 右砖墙
    g.rect(400, 40, 80, 136, 'brick1')
    g.rect(400, 40, 80, 2, 'brick3')
    for yy in (54, 68, 82, 96, 110, 124, 138, 152, 166):
        g.hline(400, yy, 80, 'brick0')
    # 篮架：杆 4×76、板 32×20、圈在板中线正下方并向前探出
    g.rect(378, 100, 4, 76, 'metal2')
    g.rect(378, 100, 1, 76, 'metal1')
    g.rect(363, 93, 34, 22, 'brick0')
    g.rect(364, 94, 32, 20, 'white2')
    g.rect(364, 94, 32, 2, 'red2')
    g.rect(374, 104, 12, 10, 'red2')
    g.rect(378, 106, 4, 6, 'white2')
    g.rect(371, 114, 18, 3, 'red1')
    g.rect(374, 112, 2, 3, 'red1')
    g.rect(384, 112, 2, 3, 'red1')
    for nx in range(374, 388, 3):
        g.rect(nx, 117, 1, 5, 'white2')
    g.rect(372, 172, 16, 4, 'metal1')
    # 场边看台台阶
    g.rect(0, 140, 96, 36, 'stone2')
    g.rect(0, 140, 96, 4, 'stone3')
    g.rect(0, 156, 96, 20, 'stone1')
    g.hline(0, 156, 96, 'stone0')
    return g


def l7b_floor():
    g = Layer()
    # 水泥地：2 阶 + 颗粒 + 收边
    g.rect(0, 176, 480, 94, 'stone2')
    g.rect(0, 176, 480, 3, 'stone0')
    g.dither(0, 179, 480, 3, 'stone1', 2)
    speckle(g, 0, 182, 480, 44, 'stone1', 9)
    # 边线、中线、底线、罚球区与罚球圈（半场，篮架在右端）
    g.hline(0, 190, 480, 'white2')
    g.vline(240, 190, 80, 'white2')
    g.vline(474, 190, 80, 'white2')
    g.vline(380, 190, 56, 'white2')
    g.hline(380, 246, 94, 'white2')
    stair_ring(g, 380, 218, 18, 'white2', 3, 2)
    # 篮下阴影
    g.rect(356, 194, 48, 6, 'stone1')
    g.dither(360, 200, 40, 6, 'stone1', 2)
    return g


def l7b_fore():
    g = Layer()
    # 左近景树影
    g.rect(0, 198, 44, 72, 'green0')
    g.rect(0, 198, 20, 40, 'green1')
    g.dither(0, 238, 56, 32, 'green0', 8)
    # 右下铁网一角
    g.vline(470, 198, 72, 'metal1')
    g.hline(456, 206, 24, 'metal1')
    g.hline(462, 230, 18, 'metal0')
    return g


# ================================================================ L10 少年宫中庭（午后走 LUT）
def l10_far():
    g = Layer()
    g.rect(0, 0, 480, 44, 'white2')
    g.dither(0, 0, 480, 20, 'white3', 8)
    g.rect(0, 40, 480, 4, 'glass1')
    # 少年宫主楼
    g.rect(0, 40, 480, 80, 'wallS3')
    g.rect(0, 40, 480, 2, 'wallS2')
    g.rect(0, 116, 480, 4, 'wallS1')
    for r in range(2):
        for c in range(6):
            window(g, 14 + c * 78, 50 + r * 34, 40, 24, 'glass0', 'wallS2', 2)
    # 楼前的树冠（左）
    blob(g, -10, 8, 120, 44)
    return g


def l10_mid():
    g = Layer()
    # 主楼台基：填满 118–176，紫藤架与花架立在其上
    g.rect(0, 116, 480, 60, 'wallS2')
    g.rect(0, 116, 480, 2, 'wallS1')
    g.rect(0, 150, 480, 26, 'wallS1')
    speckle(g, 0, 152, 480, 24, 'wallS2', 7)
    # 紫藤架 160×48 @ (20,80)：立柱、横梁、垂藤、花串
    for px in (20, 96, 172):
        g.rect(px, 88, 8, 88, 'wood2')
        g.rect(px, 88, 2, 88, 'wood1')
    g.rect(20, 80, 160, 8, 'wood3')
    g.rect(20, 80, 160, 2, 'wood1')
    for xx in range(20, 182, 6):
        g.rect(xx, 86, 4, 6 + (xx // 6) % 12, 'green2')
    g.dither(20, 96, 160, 10, 'green3', 4)
    for xx in (34, 58, 82, 118, 142, 166):
        for k in range(3):
            g.rect(xx, 98 + k * 4, 4, 3, 'pink1')
        g.rect(xx + 1, 106, 2, 2, 'pink0')
    # 木长椅 96×24 @ (200,148)
    g.rect(200, 132, 96, 3, 'wood2')
    g.rect(200, 148, 96, 8, 'wood3')
    g.rect(200, 156, 96, 2, 'wood2')
    for lx in (204, 220, 272, 288):
        g.rect(lx, 158, 4, 18, 'wood1')
    for lx in (206, 286):
        g.rect(lx, 136, 4, 13, 'wood1')
    # 花架 x=304–404
    g.rect(304, 60, 4, 116, 'brick1')
    g.rect(400, 60, 4, 116, 'brick1')
    for k in range(3):
        g.rect(304, 76 + k * 34, 100, 4, 'brick2')
        for j in range(4):
            g.rect(312 + j * 24, 64 + k * 34, 10, 10, 'brick2')
            g.rect(312 + j * 24, 60 + k * 34, 10, 4, 'green3')
    # 侧门 x=412–470
    g.rect(412, 48, 58, 128, 'wood1')
    g.rect(416, 52, 50, 120, 'board1')
    g.rect(420, 56, 42, 40, 'glass0')
    g.rect(440, 120, 6, 10, 'gold1')
    return g


def l10_floor():
    g = Layer()
    g.rect(0, 176, 480, 94, 'stone2')
    g.rect(0, 176, 480, 3, 'stone0')
    g.dither(0, 179, 480, 3, 'stone1', 2)
    # 地砖 32×16 错缝
    for yy in range(184, 270, 16):
        g.hline(0, yy, 480, 'stone1')
    k = 0
    for yy in range(184, 270, 16):
        for xx in range((k * 16) % 32, 480, 32):
            g.vline(xx, yy, 16, 'stone1')
        k += 1
    # 紫藤影与檐下光斑
    speckle(g, 24, 182, 150, 30, 'stone1', 5)
    fill_poly(g, [(316, 184), (404, 184), (388, 214), (300, 214)], 'stone3')
    return g


def l10_fore():
    g = Layer()
    # 前景紫藤垂枝
    g.rect(0, 198, 120, 10, 'green0')
    for xx in range(0, 120, 10):
        g.rect(xx, 206, 4, 10 + (xx // 10) % 14, 'green2')
    for xx in (16, 48, 84):
        g.rect(xx + 2, 214, 4, 14, 'pink1')
    # 近柱
    g.rect(456, 198, 24, 72, 'wood1')
    g.rect(476, 198, 4, 72, 'wood0')
    return g


# ================================================================ L6 家·客厅（傍晚／夜走 LUT）
def l6_far():
    g = Layer()
    g.rect(0, 0, 480, 44, 'white2')
    g.dither(0, 0, 480, 20, 'white3', 8)
    g.rect(0, 40, 480, 4, 'glass1')
    # 对面家属楼（左）
    g.rect(0, 44, 210, 74, 'wallH2')
    g.rect(0, 44, 210, 2, 'wallH3')
    for yy in (58, 72, 86, 100):
        g.hline(0, yy, 210, 'wallH1')
    for r in range(2):
        for c in range(4):
            window(g, 10 + c * 50, 48 + r * 30, 22, 16, 'glass0', 'wallH1', 1)
    # 楼下梧桐
    blob(g, 208, 16, 84, 96)
    g.rect(240, 100, 10, 18, 'wood1')
    # 右侧家属楼（红砖）
    g.rect(300, 40, 180, 78, 'brick1')
    g.rect(300, 40, 180, 2, 'brick3')
    for yy in (54, 68, 82, 96, 110):
        g.hline(300, yy, 180, 'brick0')
    for r in range(3):
        for c in range(3):
            window(g, 312 + c * 56, 46 + r * 22, 26, 14, 'glass0', 'brick3', 1)
    return g


def l6_mid():
    g = Layer()
    # 墙面：上白、顶角线、墙裙绿
    g.rect(0, 0, 480, 176, 'wallH3')
    g.rect(0, 0, 480, 6, 'wallH1')
    g.rect(0, 4, 480, 2, 'wallH0')
    g.rect(0, 168, 480, 8, 'board2')
    # 左门（通楼道）
    g.rect(0, 64, 40, 112, 'wood2')
    g.rect(4, 68, 32, 108, 'board1')
    g.rect(28, 120, 4, 10, 'gold1')
    # 窗 112×84 @ (44,28)：挖空露出远景
    g.clear(44, 28, 112, 84)
    g.rect(40, 24, 120, 4, 'wood3')
    g.rect(40, 24, 4, 92, 'wood2')
    g.rect(156, 24, 4, 92, 'wood2')
    g.rect(40, 112, 120, 4, 'wood3')
    g.rect(40, 116, 120, 3, 'wood1')
    g.vline(98, 28, 84, 'wood2')
    g.hline(44, 70, 112, 'wood2')
    # 挂历 40×46 @ (180,36)：红头 + 红圈
    g.rect(180, 36, 40, 46, 'white2')
    g.rect(180, 36, 40, 8, 'red1')
    for k in range(4):
        g.hline(186, 50 + k * 8, 28, 'stone1')
    g.rect(204, 58, 12, 12, 'red1')
    g.rect(208, 62, 4, 4, 'white2')
    # 电视柜 + 黑白电视
    g.rect(240, 124, 120, 52, 'wood2')
    g.rect(240, 124, 120, 4, 'wood3')
    g.rect(244, 148, 48, 20, 'board1')
    g.rect(300, 148, 48, 20, 'board1')
    g.rect(258, 86, 52, 38, 'metal1')
    g.rect(262, 90, 44, 28, 'sys3')
    g.rect(262, 90, 44, 2, 'sys1')
    g.rect(266, 94, 36, 20, 'board2')
    g.rect(276, 80, 2, 8, 'metal2')
    g.rect(288, 76, 2, 12, 'metal2')
    # 沙发：坐垫分格 + 木扶手
    g.rect(372, 120, 108, 56, 'denim2')
    g.rect(372, 158, 108, 18, 'denim1')
    g.rect(408, 122, 2, 36, 'denim1')
    g.rect(444, 122, 2, 36, 'denim1')
    g.rect(372, 120, 8, 56, 'wood1')
    g.rect(472, 120, 8, 56, 'wood1')
    g.rect(372, 118, 108, 3, 'wood3')
    # 饭桌 140×36 @ (60,140) + 三只凳 + 苦瓜盘
    g.rect(60, 140, 140, 8, 'wood3')
    g.rect(60, 148, 140, 4, 'wood2')
    for lx in (64, 188):
        g.rect(lx, 152, 6, 24, 'wood1')
    for sx in (76, 120, 164):
        g.rect(sx, 124, 20, 6, 'wood2')
        g.rect(sx + 2, 130, 4, 10, 'wood1')
    g.rect(110, 132, 28, 6, 'white2')
    g.rect(114, 128, 20, 4, 'green2')
    return g


def l6_floor():
    g = Layer()
    # 水磨石：2 阶 + 铜条分格 48×16 + 收边
    g.rect(0, 176, 480, 94, 'stone2')
    g.rect(0, 176, 480, 3, 'stone0')
    g.dither(0, 179, 480, 3, 'stone1', 2)
    for yy in range(184, 270, 16):
        g.hline(0, yy, 480, 'stone1')
    for xx in range(24, 480, 48):
        g.vline(xx, 184, 86, 'stone1')
    # 门口地垫
    g.rect(0, 192, 40, 14, 'brick1')
    g.rect(0, 192, 40, 2, 'brick0')
    # 家具落影
    for x, w in ((60, 140), (240, 120), (372, 108)):
        g.rect(x, 176, w, 4, 'stone1')
    g.rect(0, 176, 40, 3, 'stone1')
    return g


def l6_fore():
    g = Layer()
    # 近景沙发靠背（左）：压暗 + 分格 + 木扶手
    g.rect(0, 198, 72, 72, 'denim2')
    g.rect(0, 198, 72, 6, 'denim1')
    g.rect(24, 204, 2, 66, 'denim1')
    g.rect(48, 204, 2, 66, 'denim1')
    g.rect(64, 198, 8, 72, 'denim1')
    g.rect(0, 198, 72, 3, 'wood3')
    # 右下桌角
    g.rect(420, 230, 60, 40, 'wood2')
    g.rect(420, 230, 60, 4, 'wood3')
    return g


# ================================================================ L7 街道母图（夕阳／夜走 LUT）
def l7_far():
    g = Layer()
    g.rect(0, 0, 480, 44, 'white2')
    g.dither(0, 0, 480, 20, 'white3', 8)
    g.rect(0, 40, 480, 4, 'glass1')
    # 对面白瓷砖楼（左）
    g.rect(0, 44, 212, 74, 'wallH2')
    g.rect(0, 44, 212, 2, 'wallH3')
    for yy in (58, 72, 86, 100):
        g.hline(0, yy, 212, 'wallH1')
    for r in range(2):
        for c in range(4):
            window(g, 12 + c * 50, 48 + r * 30, 22, 16, 'glass0', 'wallH1', 1)
    # 对面红砖楼（中）
    g.rect(212, 38, 150, 80, 'brick1')
    g.rect(212, 38, 150, 2, 'brick3')
    for yy in (52, 66, 80, 94, 108):
        g.hline(212, yy, 150, 'brick0')
    for r in range(3):
        for c in range(2):
            window(g, 224 + c * 62, 44 + r * 22, 30, 14, 'glass0', 'brick3', 1)
    # 梧桐（右）
    blob(g, 360, 14, 92, 104)
    g.rect(396, 96, 10, 22, 'wood1')
    # 电线：阶梯折线
    for i in range(0, 200, 8):
        g.p(210 + i, 30 + (i // 8) % 2, 'metal0')
    g.hline(410, 26, 70, 'metal0')
    return g


def l7_mid():
    g = Layer()
    # 左侧小卖部 x=0–200
    g.rect(0, 36, 200, 140, 'wallS3')
    g.rect(0, 36, 200, 2, 'wallS2')
    # 招牌 + 字块
    g.rect(8, 44, 152, 20, 'red2')
    g.rect(8, 44, 152, 2, 'red1')
    g.rect(8, 62, 152, 2, 'red1')
    g.rect(16, 49, 30, 8, 'white2')
    g.rect(54, 49, 96, 8, 'white2')
    # 玻璃窗与窗台
    g.rect(12, 72, 124, 68, 'metal1')
    g.rect(16, 76, 116, 60, 'glass0')
    g.rect(16, 76, 116, 3, 'glass1')
    g.vline(74, 76, 60, 'metal1')
    g.rect(8, 140, 132, 4, 'metal2')
    # 门口塑料桶（棒棒糖）：落在台阶上
    g.rect(146, 132, 36, 44, 'red1')
    g.rect(146, 132, 36, 3, 'red2')
    for k in range(3):
        for j in range(4):
            g.rect(150 + j * 8, 138 + k * 12, 4, 6,
                   ('pink1', 'gold1', 'white2', 'green2')[j])
    # 门楣大喇叭 24×12（挂在招牌右端）
    g.rect(150, 34, 20, 10, 'metal2')
    g.rect(150, 34, 20, 2, 'metal1')
    g.rect(168, 36, 12, 6, 'metal1')
    # 店前台阶
    g.rect(8, 156, 152, 8, 'stone3')
    g.rect(8, 164, 152, 12, 'stone2')
    # 中段砖墙与院门 x=200–330
    g.rect(200, 46, 130, 130, 'brick1')
    for yy in (60, 74, 88, 102, 116, 130, 144, 158):
        g.hline(200, yy, 130, 'brick0')
    g.rect(238, 96, 56, 80, 'metal1')
    for yy in range(100, 176, 6):
        g.hline(238, yy, 56, 'metal2')
    g.rect(230, 88, 72, 8, 'brick0')
    # 右段卷帘门铺面 x=330–430（上沿到 36，补住树冠阶梯缝）
    g.rect(330, 36, 100, 140, 'wallS2')
    g.rect(330, 36, 100, 2, 'wallS3')
    g.rect(342, 64, 76, 112, 'metal1')
    for yy in range(68, 176, 6):
        g.hline(342, yy, 76, 'metal2')
    g.rect(330, 36, 100, 10, 'red2')
    g.rect(338, 39, 24, 5, 'white2')
    # 右砖墙（先画墙，路灯压在其上）
    g.rect(428, 40, 52, 136, 'brick1')
    g.rect(428, 40, 52, 2, 'brick3')
    for yy in (54, 68, 82, 96, 110, 124, 138, 152, 166):
        g.hline(428, yy, 52, 'brick0')
    # 路灯
    g.rect(438, 30, 4, 146, 'metal2')
    g.rect(426, 26, 16, 4, 'metal1')
    g.rect(426, 30, 14, 4, 'sun2')
    return g


def l7_floor():
    g = Layer()
    # 人行道（近店一侧）
    g.rect(0, 176, 480, 70, 'stone2')
    g.rect(0, 176, 480, 3, 'stone0')
    g.dither(0, 179, 480, 3, 'stone1', 2)
    for yy in range(184, 246, 16):
        g.hline(0, yy, 480, 'stone1')
    for xx in range(0, 480, 48):
        g.vline(xx, 184, 62, 'stone1')
    speckle(g, 0, 186, 480, 56, 'stone1', 9)
    # 台阶落地影
    g.rect(8, 176, 152, 5, 'stone1')
    # 路缘 + 柏油路
    g.rect(0, 246, 480, 3, 'white2')
    g.rect(0, 249, 480, 21, 'stone1')
    speckle(g, 0, 252, 480, 16, 'stone0', 5)
    # 斑马线：阶梯斜条（1px 位移，不画斜线）
    for i in range(6):
        for k in range(9):
            g.rect(30 + i * 40 + k * 2, 252 + k * 2, 10, 2, 'white2')
    return g


def l7_fore():
    g = Layer()
    # 左近景电线杆 + 变压器
    g.rect(0, 198, 12, 72, 'metal1')
    g.rect(8, 198, 4, 72, 'metal2')
    g.rect(0, 198, 12, 4, 'metal0')
    g.rect(6, 208, 18, 10, 'metal0')
    # 左上树影
    blob(g, -34, 190, 96, 56, 'green0', 'green0', 'green0')
    return g


# ================================================================ 小卖部内景（傍晚／夜走 LUT）
def l7s_far():
    g = Layer()
    g.rect(0, 0, 480, 44, 'white2')
    g.dither(0, 0, 480, 20, 'white3', 8)
    g.rect(0, 40, 480, 4, 'glass1')
    # 门外街景：对面楼房 + 树
    g.rect(0, 44, 240, 76, 'wallH2')
    g.rect(0, 44, 240, 2, 'wallH3')
    for yy in (58, 72, 86, 100):
        g.hline(0, yy, 240, 'wallH1')
    for r in range(2):
        for c in range(4):
            window(g, 14 + c * 56, 48 + r * 30, 24, 16, 'glass0', 'wallH1', 1)
    g.rect(250, 40, 230, 80, 'brick1')
    for yy in (54, 68, 82, 96, 110):
        g.hline(250, yy, 230, 'brick0')
    blob(g, 300, 24, 90, 92)
    return g


def l7s_mid():
    g = Layer()
    # 店内墙：上白、下 khaki 墙裙
    g.rect(0, 0, 480, 176, 'white2')
    g.rect(0, 0, 480, 6, 'wallH1')
    g.rect(0, 150, 480, 26, 'khaki2')
    g.rect(0, 150, 480, 2, 'khaki1')
    # 左货架 120×144 @ (0,32)：4 层，商品 4px 块
    goods = ('red1', 'blue2', 'green2', 'gold1', 'white2', 'board2', 'red2', 'blue1')
    g.rect(0, 32, 120, 144, 'wood2')
    g.rect(0, 32, 120, 4, 'wood3')
    g.rect(2, 36, 116, 140, 'board1')
    for k in range(4):
        sy = 42 + k * 34
        x, i = 4, 0
        while x < 112:
            w = 8 if i % 2 == 0 else 6
            g.rect(x, sy, w, 24, goods[(i + k) % len(goods)])
            g.rect(x, sy, w, 1, 'white2')
            x += w + 2
            i += 1
        g.rect(2, sy + 24, 116, 4, 'wood3')
    # 玻璃柜台 168×36 @ (140,140)：木柜台身 + 玻璃罩 + 罩内散糖
    g.rect(140, 140, 168, 36, 'wood3')
    g.rect(140, 140, 168, 26, 'glass0')
    g.rect(140, 140, 168, 3, 'glass1')
    g.rect(140, 164, 168, 12, 'wood2')
    g.hline(140, 163, 168, 'wood1')
    for j in range(6):
        g.rect(150 + j * 26, 148, 10, 10, goods[j])
    for j in range(5):
        g.rect(156 + j * 30, 132, 12, 8, goods[(j + 2) % len(goods)])
    # 柜台上的黑白小电视
    g.rect(322, 60, 48, 40, 'metal1')
    g.rect(326, 64, 40, 30, 'sys3')
    g.rect(330, 68, 32, 22, 'board2')
    g.rect(352, 50, 2, 10, 'metal2')
    g.rect(360, 46, 2, 14, 'metal2')
    g.rect(318, 100, 56, 6, 'wood2')
    g.rect(326, 100, 4, 8, 'metal1')
    g.rect(362, 100, 4, 8, 'metal1')
    # 棒棒糖塑料桶 36×44 @ (378,132)
    g.rect(378, 132, 36, 44, 'red1')
    g.rect(378, 132, 36, 3, 'red2')
    for k in range(3):
        for j in range(4):
            g.rect(382 + j * 8, 138 + k * 12, 4, 6,
                   ('pink1', 'gold1', 'white2', 'green2')[j])
    # 挂历 36×44 @ (424,40)
    g.rect(424, 40, 36, 44, 'white2')
    g.rect(424, 40, 36, 8, 'red1')
    for k in range(3):
        g.hline(430, 54 + k * 8, 24, 'khaki1')
    # 右门：玻璃门
    g.rect(440, 88, 40, 88, 'wood2')
    g.rect(444, 92, 32, 80, 'glass0')
    g.rect(444, 92, 32, 3, 'glass1')
    g.rect(458, 92, 2, 80, 'wood2')
    return g


def l7s_floor():
    g = Layer()
    g.rect(0, 176, 480, 94, 'stone2')
    g.rect(0, 176, 480, 3, 'stone0')
    g.dither(0, 179, 480, 3, 'stone1', 2)
    speckle(g, 0, 182, 480, 60, 'stone1', 7)
    for yy in range(192, 270, 20):
        g.hline(0, yy, 480, 'stone1')
    # 货架与柜台落地影
    g.rect(0, 176, 120, 6, 'stone1')
    g.rect(140, 176, 168, 6, 'stone1')
    return g


def l7s_fore():
    g = Layer()
    # 近景货架一角（左）
    g.rect(0, 198, 56, 72, 'wood2')
    g.rect(0, 198, 56, 4, 'wood3')
    for k in range(2):
        for j in range(3):
            g.rect(6 + j * 16, 208 + k * 30, 10, 20,
                   ('red1', 'blue2', 'green2')[j])
    g.rect(0, 250, 56, 20, 'wood1')
    return g


# ================================================================ L8 河堤（清晨／上午走 LUT）
def l8_far():
    g = Layer()
    g.rect(0, 0, 480, 40, 'white2')
    speckle(g, 0, 0, 480, 18, 'white3', 11)
    # 河面：2 阶横向分带 + 断续波纹（不画满宽直线）
    g.rect(0, 40, 480, 26, 'glass1')
    g.rect(0, 66, 480, 18, 'glass0')
    for i, yy in enumerate(range(44, 84, 6)):
        x0 = 4 + (i * 37) % 60
        while x0 < 470:
            w = 60 + (x0 * 7) % 90
            g.hline(x0, yy, w, 'white2')
            x0 += w + 40
    # 对岸：树带 + 远处楼
    g.rect(0, 22, 480, 22, 'green1')
    g.rect(0, 22, 480, 4, 'green3')
    speckle(g, 0, 34, 480, 10, 'green0', 7)
    g.rect(300, 8, 120, 18, 'wallH2')
    for xx in range(306, 414, 24):
        g.rect(xx, 12, 14, 10, 'glass0')
    # 晨雾：一条薄带 + 稀疏白点
    g.rect(0, 28, 480, 2, 'white2')
    speckle(g, 0, 30, 480, 14, 'white2', 9)
    return g


def l8_mid():
    g = Layer()
    # 堤坡：草 + 石护坡
    g.rect(0, 84, 480, 92, 'green1')
    g.rect(0, 84, 480, 4, 'green3')
    speckle(g, 0, 88, 480, 88, 'green0', 6)
    for i in range(4):
        g.rect(0, 92 + i * 22, 480, 2, 'green0')
    # 石护坡（右段）
    g.rect(330, 92, 150, 84, 'stone2')
    for yy in range(96, 176, 12):
        g.hline(330, yy, 150, 'stone1')
    for xx in range(342, 480, 24):
        g.vline(xx, 92, 84, 'stone1')
    # 老柳树（左）
    blob(g, -20, 20, 128, 84)
    g.rect(44, 92, 14, 84, 'wood1')
    g.rect(48, 92, 6, 84, 'wood2')
    # 堤顶栏杆
    g.rect(120, 96, 360, 3, 'metal2')
    g.rect(120, 120, 360, 2, 'metal1')
    for xx in range(124, 480, 24):
        g.rect(xx, 96, 3, 80, 'metal1')
    # 警示牌
    g.rect(410, 60, 34, 24, 'white2')
    g.rect(410, 60, 34, 3, 'red1')
    g.rect(418, 68, 18, 3, 'red1')
    g.rect(423, 84, 3, 92, 'metal1')
    return g


def l8_floor():
    g = Layer()
    # 堤顶土路 + 两侧草边
    g.rect(0, 176, 480, 94, 'stone2')
    g.rect(0, 176, 480, 3, 'stone0')
    g.dither(0, 179, 480, 3, 'stone1', 2)
    speckle(g, 0, 184, 480, 80, 'stone1', 6)
    speckle(g, 0, 184, 480, 80, 'stone0', 11)
    g.rect(0, 176, 480, 10, 'green1')
    g.dither(0, 186, 480, 6, 'green0', 6)
    g.rect(0, 262, 480, 8, 'green1')
    g.rect(0, 262, 480, 3, 'green0')
    return g


def l8_fore():
    g = Layer()
    # 近景柳枝：垂条 + 小叶块
    g.rect(0, 198, 12, 72, 'wood1')
    for i, xx in enumerate(range(6, 150, 12)):
        g.rect(xx, 198, 3, 18 + (i * 7) % 30, 'green2')
        g.rect(xx - 2, 202 + (i * 5) % 20, 7, 3, 'green3')
    g.dither(0, 230, 150, 14, 'green0', 6)
    return g


# ================================================================ L9 上学路（清晨／上午走 LUT）
def l9_far():
    g = Layer()
    g.rect(0, 0, 480, 44, 'white2')
    g.dither(0, 0, 480, 20, 'white3', 8)
    g.rect(0, 40, 480, 4, 'glass1')
    # 远处彩色塑钢窗楼房（左，贴到画左，避免露空）
    g.rect(0, 34, 220, 84, 'wallH2')
    g.rect(0, 34, 220, 2, 'wallH3')
    for yy in (48, 62, 76, 90, 104):
        g.hline(0, yy, 220, 'wallH1')
    for r in range(3):
        for c in range(4):
            x = 12 + c * 44
            g.rect(x, 40 + r * 24, 24, 14, 'white2')
            g.rect(x, 40 + r * 24, 24, 2, ('blue2', 'red2', 'green2', 'blue2')[c])
            g.rect(x + 10, 40 + r * 24, 2, 14, 'wallH1')
    # 右侧另一栋
    g.rect(300, 26, 180, 92, 'brick1')
    for yy in (40, 54, 68, 82, 96, 110):
        g.hline(300, yy, 180, 'brick0')
    for r in range(3):
        for c in range(3):
            window(g, 312 + c * 56, 32 + r * 24, 26, 16, 'glass0', 'brick3', 1)
    # 行道树
    blob(g, 220, 18, 80, 92)
    g.rect(256, 100, 10, 18, 'brick1')
    # 楼间远楼：补满 220–300，树冠压在其上
    g.rect(220, 44, 80, 64, 'wallH2')
    g.hline(220, 44, 80, 'wallH3')
    for yy in (60, 76, 92):
        g.hline(220, yy, 80, 'wallH1')
    for r in range(2):
        for c in range(2):
            window(g, 230 + c * 36, 50 + r * 30, 24, 16, 'glass0', 'wallH1', 1)
    # 底部绿篱带：填满 108–120，避免层间露空
    g.rect(0, 108, 480, 12, 'green1')
    g.rect(0, 108, 480, 2, 'green3')
    return g


def l9_mid():
    g = Layer()
    # 绿化带：填满 118–176，摊子与围墙立在其上
    g.rect(0, 116, 480, 60, 'green1')
    g.rect(0, 116, 480, 2, 'green0')
    speckle(g, 0, 120, 480, 50, 'green0', 7)
    g.rect(0, 170, 480, 6, 'green0')
    # 富景花园围墙 + 铁栅栏 x=0–230
    g.rect(0, 110, 230, 66, 'brick1')
    g.rect(0, 110, 230, 3, 'brick3')
    for yy in (124, 138, 152, 166):
        g.hline(0, yy, 230, 'brick0')
    for xx in range(6, 226, 14):
        g.rect(xx, 78, 3, 32, 'metal1')
    g.rect(0, 78, 230, 3, 'metal2')
    # 门禁亭
    g.rect(230, 92, 74, 84, 'wallS3')
    g.rect(230, 92, 74, 3, 'wallS2')
    g.rect(238, 102, 58, 40, 'glass0')
    g.rect(238, 102, 58, 3, 'glass1')
    g.rect(230, 146, 74, 4, 'white2')
    g.rect(266, 150, 6, 26, 'metal1')
    # 早点摊：棚 + 蒸汽 + 蒸笼 + 台面
    g.rect(318, 74, 130, 10, 'red2')
    g.rect(318, 74, 130, 2, 'red1')
    for xx in (320, 444):
        g.rect(xx, 84, 4, 92, 'metal1')
    g.dither(332, 86, 100, 12, 'white2', 6)
    g.rect(330, 108, 106, 8, 'wood3')
    g.rect(330, 116, 106, 32, 'wood2')
    g.hline(330, 116, 106, 'wood1')
    for k in range(3):
        g.rect(336 + k * 34, 100, 18, 8, 'white2')
        g.rect(336 + k * 34, 100, 18, 1, 'white3')
    # 校门远端立柱（右）
    g.rect(452, 60, 20, 116, 'brick2')
    g.rect(452, 60, 20, 3, 'brick3')
    return g


def l9_floor():
    g = Layer()
    # 人行道
    g.rect(0, 176, 480, 58, 'stone2')
    g.rect(0, 176, 480, 3, 'stone0')
    g.dither(0, 179, 480, 3, 'stone1', 2)
    for yy in range(184, 236, 16):
        g.hline(0, yy, 480, 'stone1')
    for xx in range(8, 480, 40):
        g.vline(xx, 184, 52, 'stone1')
    # 路缘 + 柏油路
    g.rect(0, 234, 480, 3, 'white2')
    g.rect(0, 237, 480, 33, 'stone1')
    speckle(g, 0, 240, 480, 28, 'stone0', 5)
    return g


def l9_fore():
    g = Layer()
    # 近景行道树干 + 树影
    g.rect(0, 198, 34, 72, 'wood1')
    g.rect(20, 198, 14, 72, 'wood2')
    blob(g, -30, 190, 110, 60, 'green0', 'green0', 'green0')
    g.dither(0, 244, 120, 26, 'green0', 6)
    return g


# ================================================================ L12 市赛赛场（上午／午后走 LUT）
def l12_far():
    g = Layer()
    # 礼堂背景：幕布 + 横幅 + 顶灯
    g.rect(0, 0, 480, 44, 'board2')
    g.rect(0, 0, 480, 6, 'board1')
    g.rect(0, 44, 480, 76, 'board1')
    g.rect(0, 44, 480, 2, 'board2')
    for xx in range(0, 480, 24):
        g.vline(xx, 44, 76, 'board2')
    # 横幅
    g.rect(60, 54, 360, 22, 'red2')
    g.rect(60, 54, 360, 2, 'red1')
    g.rect(60, 74, 360, 2, 'red1')
    for i in range(6):
        g.rect(78 + i * 58, 60, 34, 10, 'white2')
    # 顶灯
    for xx in (70, 240, 410):
        g.rect(xx, 12, 24, 8, 'sun2')
        g.rect(xx + 4, 8, 16, 4, 'sun3')
    return g


def l12_mid():
    g = Layer()
    # 舞台台面与台裙
    g.rect(0, 120, 480, 56, 'wood2')
    g.rect(0, 120, 480, 8, 'wood3')
    g.rect(0, 128, 480, 2, 'wood1')
    for yy in range(136, 176, 14):
        g.hline(0, yy, 480, 'wood1')
    # 台裙与台沿：把台身与台前地板分开
    g.rect(0, 162, 480, 14, 'wood1')
    g.hline(0, 162, 480, 'wood0')
    g.hline(0, 176, 480, 'wood0')
    # 评委席长桌 300×40 @ (90,140)
    g.rect(90, 140, 300, 10, 'white2')
    g.rect(90, 150, 300, 26, 'wood3')
    g.rect(90, 172, 300, 4, 'wood1')
    # 话筒 2 支
    for mx in (150, 330):
        g.rect(mx, 128, 3, 12, 'metal2')
        g.rect(mx - 3, 124, 9, 5, 'metal1')
        g.rect(mx - 8, 174, 20, 3, 'metal0')
    # 校牌一排（台下）：12×16，红边白底
    for i in range(8):
        x = 24 + i * 56
        g.rect(x, 158, 12, 16, 'red2')
        g.rect(x + 2, 160, 8, 12, 'white2')
    # 台前台阶
    g.rect(150, 176, 180, 0, 'wood1')
    return g


def l12_floor():
    g = Layer()
    # 台前木地板
    g.rect(0, 176, 480, 94, 'wood2')
    g.rect(0, 176, 480, 3, 'wood0')
    g.dither(0, 179, 480, 3, 'wood1', 2)
    for yy in range(190, 270, 14):
        g.hline(0, yy, 480, 'wood1')
    k = 0
    for yy in range(184, 270, 14):
        for xx in range((k * 40) % 120, 480, 120):
            g.vline(xx, yy, 14, 'wood1')
        k += 1
    # 聚光斑
    fill_poly(g, [(150, 184), (330, 184), (300, 246), (180, 246)], 'sun3')
    return g


def l12_fore():
    g = Layer()
    # 近景观众席椅背（左右各一）
    for x in (0, 420):
        g.rect(x, 206, 60, 64, 'red1')
        g.rect(x, 206, 60, 5, 'red2')
        g.rect(x + 4, 214, 52, 22, 'board1')
        g.rect(x + (56 if x == 0 else 0), 206, 4, 64, 'red0')
    return g


SCENES = [
    # 名称, 前缀, 四层函数, 时段列表（首项为基准上午）, 时段条文件名中的两段
    ('L4 操场', 'playground', (l4_far, l4_mid, l4_floor, l4_fore), ('day', 'noon')),
    ('L7 诊所街角', 'clinic', (l7c_far, l7c_mid, l7c_floor, l7c_fore), ('dusk', 'night')),
    ('L11 县图书馆', 'library', (l11_far, l11_mid, l11_floor, l11_fore), ('afternoon', 'dusk')),
    ('L7 篮球场', 'court', (l7b_far, l7b_mid, l7b_floor, l7b_fore), ('dusk', 'night')),
    ('L10 少年宫中庭', 'palace', (l10_far, l10_mid, l10_floor, l10_fore), ('afternoon', 'dusk')),
]

# 非学校场景（第一章 3 张 + 第二至三章 3 张），登记见 16.12
SCENES_NON_SCHOOL = [
    ('L6 家·客厅', 'home', (l6_far, l6_mid, l6_floor, l6_fore), ('dusk', 'night')),
    ('L7 街道母图', 'street', (l7_far, l7_mid, l7_floor, l7_fore), ('sunset', 'night')),
    ('小卖部内景', 'shop', (l7s_far, l7s_mid, l7s_floor, l7s_fore), ('dusk', 'night')),
    ('L8 河堤', 'river', (l8_far, l8_mid, l8_floor, l8_fore), ('morning', 'day')),
    ('L9 上学路', 'schoolroute', (l9_far, l9_mid, l9_floor, l9_fore), ('morning', 'day')),
    ('L12 市赛赛场', 'contest', (l12_far, l12_mid, l12_floor, l12_fore), ('day', 'afternoon')),
]

TIME_LABEL = {'morning': '清晨', 'day': '上午', 'noon': '正午',
              'afternoon': '午后', 'sunset': '夕阳', 'dusk': '傍晚', 'night': '夜'}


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

    # ---- 剩余五张独立底图：合成 + 四层 + 两段时段条
    cards = []
    for title, prefix, fns, times in SCENES:
        layers = [f() for f in fns]
        base = composite(layers)
        cards.append(base)
        out['scene-%s-480x270.png' % prefix] = write_png(
            os.path.join(HERE, 'scene-%s-480x270.png' % prefix), W, H, base)
        for name, lay in zip(('far', 'mid', 'floor', 'fore'), layers):
            out['scene-%s-layer-%s.png' % (prefix, name)] = write_png(
                os.path.join(HERE, 'scene-%s-layer-%s.png' % (prefix, name)),
                W, H, lay.rows())
        strip = [[TRANSPARENT] * W for _ in range(H * 2)]
        for i, mode in enumerate(times):
            rows = apply_lut(base, make_lut(mode)) if mode != 'day' else base
            for y in range(H):
                strip[i * H + y] = rows[y]
        out['scene-%s-times-480x270.png' % prefix] = write_png(
            os.path.join(HERE, 'scene-%s-times-480x270.png' % prefix), W, H * 2, strip)

    # 拼版预览：6 格（5 张新底图 + L3 走廊作对照），1:1，只供人眼查看
    cards.append(day)
    grid = [[TRANSPARENT] * (W * 3) for _ in range(H * 2)]
    for i, rows in enumerate(cards):
        ox, oy = (i % 3) * W, (i // 3) * H
        for y in range(H):
            grid[oy + y][ox:ox + W] = rows[y]
    out['preview-ch1-remaining-scenes.png'] = write_png(
        os.path.join(HERE, 'preview-ch1-remaining-scenes.png'), W * 3, H * 2, grid)

    # ---- 非学校场景：合成 + 四层 + 两段时段条；两批各一张拼版
    for tag, file_name in (
            (SCENES_NON_SCHOOL[:3], 'preview-ch1-nonschool-scenes.png'),
            (SCENES_NON_SCHOOL[3:], 'preview-later-nonschool-scenes.png')):
        tag_cards = []
        for title, prefix, fns, times in tag:
            layers = [f() for f in fns]
            base = composite(layers)
            tag_cards.append(base)
            out['scene-%s-480x270.png' % prefix] = write_png(
                os.path.join(HERE, 'scene-%s-480x270.png' % prefix), W, H, base)
            for name, lay in zip(('far', 'mid', 'floor', 'fore'), layers):
                out['scene-%s-layer-%s.png' % (prefix, name)] = write_png(
                    os.path.join(HERE, 'scene-%s-layer-%s.png' % (prefix, name)),
                    W, H, lay.rows())
            strip = [[TRANSPARENT] * W for _ in range(H * 2)]
            for i, mode in enumerate(times):
                rows = apply_lut(base, make_lut(mode)) if mode != 'day' else base
                for y in range(H):
                    strip[i * H + y] = rows[y]
            out['scene-%s-times-480x270.png' % prefix] = write_png(
                os.path.join(HERE, 'scene-%s-times-480x270.png' % prefix), W, H * 2, strip)
        sheet_rows = [[TRANSPARENT] * (W * 3) for _ in range(H)]
        for i, rows in enumerate(tag_cards):
            ox = i * W
            for y in range(H):
                sheet_rows[y][ox:ox + W] = rows[y]
        out[file_name] = write_png(
            os.path.join(HERE, file_name), W * 3, H, sheet_rows)

    for name in sorted(out):
        print('%-46s %7.1f KB' % (name, out[name] / 1024.0))


if __name__ == '__main__':
    main()
