#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""完美人生·第一部 —— 方洛像素形象 v2（照 ART_DIRECTION 15.9 的栅格重画）

背景：试玩反馈「角色太丑、和参考视频差距大」。旧版（gen_pixel_samples.py）
主要问题：头 16px 立在 3 头身上、眼只有 2×2 黑块、头发一整块 #2B2B2B、
描边只有一级。本脚本按视频人物（蓬松外翘黑短发、冷脸、藏青运动套装 +
袖侧白双条纹、3.5–4 头身）重定栅格：

  32×48：头 0–13（14px，3.4 头身）/ 脖 14 / 躯干 15–28 / 腿 29–43 / 鞋 44–47
  眼睛：5×3（眼白 + 3px 虹膜 + 1px 眼神光），眉与上眼睑分开
  头发：3 阶（hair1 底 / hair2 中间调 / hair3 高光）+ hair0 描边
  描边：L0 外轮廓 1px（本族最深阶）/ L1 材质交界内线 / L2 2×2 抖动内阴影

产出（与本脚本同目录）：
  char-fangluo-v2-32x48-sheet.png   四向 ×6 帧行走 + 4 帧待机 = 28 帧
  char-fangluo-v2-busts-64x64.png   4 表情胸像
  ab-fangluo-v2-compare.png         与旧版 1×/4×/8× 的 A/B 对比（含色数标注）
  preview-*.png                     整数倍放大，只供人眼看

用法：python3 gen_fangluo_v2.py [--no-text]
依赖：Pillow（仅本工具；游戏本体仍是零依赖纯静态）
色板：第 4 节 48 色，不新增基准色；脚本末尾打印占用与单帧色数。
"""

import os
import sys

from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
BG = (247, 244, 238)
NO_TEXT = '--no-text' in sys.argv

# ---------------------------------------------------------------- 48 色板
# 与 design/ART_DIRECTION.md 第 4 节、build/app/js/pixel.js 的 C 表一致。
# 每族 0 最暗 / 1 暗 / 2 基准 / 3 亮；描边取本族 0 阶，不用纯黑（AD-02）。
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
    'brick0': '#7E3527', 'brick1': '#9A462F', 'brick2': '#B5543B', 'brick3': '#C97455',
    'wallS0': '#8E8467', 'wallS1': '#ADA083', 'wallS2': '#CBBD9B', 'wallS3': '#E4D8BC',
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
}

FONT_PATHS = [
    '/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc',
    '/usr/share/fonts/opentype/noto/NotoSerifCJK-Regular.ttc',
]


def hex2rgb(v):
    return (int(v[1:3], 16), int(v[3:5], 16), int(v[5:7], 16))


def darkest(key):
    fam = key.rstrip('0123456789')
    return key if fam == key else fam + '0'


def font(size):
    if NO_TEXT:
        return None
    for p in FONT_PATHS:
        if os.path.exists(p):
            try:
                return ImageFont.truetype(p, size)
            except Exception:
                continue
    return None


class Grid(object):
    """一格一像素的作图缓冲；颜色用色板名，最后统一转 RGB。"""

    def __init__(self, w, h):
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

    def dither(self, x, y, w, h, c, step=2):
        """L2 内阴影：2×2 棋盘，禁止渐变（AD-06）。"""
        for j in range(int(h)):
            for i in range(int(w)):
                if (i // step + j // step) % 2 == 0:
                    self.p(x + i, y + j, c)

    def rows(self, x, y, rows, m):
        """字符串图：'.' 跳过，其余按 m 映射成色板名。"""
        for j, row in enumerate(rows):
            for i, ch in enumerate(row):
                if ch in m:
                    self.p(x + i, y + j, m[ch])

    def spans(self, y, segs):
        """[(x0, x1, color)]，x1 含端点。"""
        for x0, x1, c in segs:
            self.rect(x0, y, x1 - x0 + 1, 1, c)

    def outline(self, keymap=None):
        """L0 外轮廓：与空白相邻的像素改成本族 0 阶（AD-02，不用纯黑）。"""
        src = [row[:] for row in self.g]
        for y in range(self.h):
            for x in range(self.w):
                c = src[y][x]
                if not c:
                    continue
                for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    nx, ny = x + dx, y + dy
                    if not (0 <= nx < self.w and 0 <= ny < self.h) or not src[ny][nx]:
                        self.g[y][x] = (keymap or {}).get(c, darkest(c))
                        break
        return self

    def colors(self):
        return {c for row in self.g for c in row if c}

    def image(self):
        img = Image.new('RGBA', (self.w, self.h), (0, 0, 0, 0))
        px = img.load()
        for y in range(self.h):
            for x in range(self.w):
                c = self.g[y][x]
                if c:
                    px[x, y] = hex2rgb(C[c]) + (255,)
        return img


# ---------------------------------------------------------------- 角色设定
# 方洛：藏青运动套装 + 袖侧白双条纹，蓬松外翘黑短发，冷脸。
SP = dict(
    skin=dict(base='skin1', light='skin2', hi='skin3', shade='skin0'),
    top0='navy0', top1='navy1', top2='navy2', top3='navy3', zip='white1',
    pants0='navy0', pants1='navy1', pants2='navy2', pants3='navy3',
    shoe='white2', shoe0='white0', shoe1='white1',
    stripe='white1', scarf0='red0', scarf1='red1', scarf2='red2',
)
CX = 15.5                      # 32 宽画布的对称轴，位于 x15 与 x16 之间
EYE_W = 5

# 眼睛 5×3：上眼睑 1px + 眼白/虹膜 2 行；虹膜 3px、两侧各留 1px 眼白，
# 眼神光 1px 落在虹膜上缘中间（夹在深色里才读得出「光」，贴着眼白会糊掉）
EYE = ['.kkkk', 'wiiGi', 'wiiiw']
EYE_R = ['kkkk.', 'iGiww', 'wiiiw']          # 右眼镜像：外眼角放在外侧
EYE_BLINK = ['.kkkk', 'sssss', 'sssss']      # s = 本族暗阶（上眼睑投影）
EMAP = {'k': 'hair0', 'w': 'white3', 'i': 'hair1', 's': 'skin0',
        'G': 'white3'}


def face_shape(g, rows):
    """肤色椭圆：左上受光（左端 light）、右侧 shade；行宽由 rows 给定（偶数宽）。"""
    sk = SP['skin']
    for y, w in rows:
        x0 = 16 - w // 2
        g.rect(x0, y, w, 1, sk['base'])
        g.p(x0 + w - 1, y, sk['shade'])


# 脸：颧 14 → 颌 12 → 下巴 8；y4 发际线，y5–13 可见皮肤
FACE_DOWN = [(4, 10), (5, 14), (6, 14), (7, 14), (8, 14), (9, 14), (10, 14),
             (11, 12), (12, 10), (13, 6)]

# 发：'a' 底阶 / 'A' 中间调 / 'k' 最暗。刘海在 y5 分簇，露出眉心与眉
HAIR_DOWN = {
    0: [(12, 13, 'a'), (17, 18, 'a')],
    1: [(10, 13, 'a'), (16, 18, 'a'), (20, 20, 'a')],
    2: [(9, 14, 'a'), (15, 19, 'a'), (20, 22, 'a')],
    3: [(8, 16, 'a'), (17, 20, 'a'), (21, 22, 'a'), (6, 6, 'a')],
    4: [(7, 21, 'a'), (22, 22, 'a'), (23, 24, 'k'), (25, 25, 'a')],
    5: [(7, 10, 'a'), (12, 13, 'a'), (19, 20, 'a'), (22, 23, 'a')],
    6: [(7, 8, 'a'), (13, 13, 'a'), (19, 19, 'a'), (23, 24, 'a')],
    7: [(8, 8, 'a'), (23, 23, 'a')],
    8: [(8, 8, 'a'), (23, 23, 'a')],
}
HAIR_M = {'a': 'hair1', 'A': 'hair2', 'k': 'hair0', 'K': 'hair3'}


def tint(g, x, y, w, h, c, fam='hair'):
    """只把已有的同族像素改成另一阶，避免高光/阴影画到皮肤或背景上。"""
    for j in range(int(h)):
        for i in range(int(w)):
            v = g.g[y + j][x + i]
            if v and v.startswith(fam):
                g.g[y + j][x + i] = c


def head_down(g, blink=False):
    sk = SP['skin']
    face_shape(g, FACE_DOWN)
    for y, segs in HAIR_DOWN.items():
        g.spans(y, [(a, b, HAIR_M[c]) for a, b, c in segs])
    # 头发 3 阶：左上一条斜向中间调带 + 最亮阶 3px + 右缘最暗阶
    tint(g, 7, 1, 10, 2, 'hair2')
    tint(g, 8, 3, 7, 2, 'hair2')
    tint(g, 9, 1, 4, 1, 'hair3')
    tint(g, 22, 3, 3, 5, 'hair0')
    # L1：发际压一阶，让头发从额头浮起来
    g.p(8, 6, 'hair0'); g.p(23, 6, 'hair0')
    # 眉（y6）：3px 一段 + 内端落一格 → 内低外高，冷脸
    g.p(10, 5, 'hair1'); g.hline(11, 6, 3, 'hair1')
    g.p(20, 5, 'hair1'); g.hline(17, 6, 3, 'hair1')
    # 眼（y8–10）：上睑 1px + 虹膜 2 行；虹膜上缘 4px、眼白落在下缘两角与两颊
    m = dict(EMAP)
    if blink:
        g.rows(10, 8, EYE_BLINK, m)
        g.rows(17, 8, [r[::-1] for r in EYE_BLINK], m)
    else:
        g.rows(10, 8, EYE, m)
        g.rows(17, 8, EYE_R, m)
        g.hline(11, 11, 3, sk['shade'])            # 下眼睑
        g.hline(18, 11, 3, sk['shade'])
    # 鼻 1px、嘴 3px、下巴收边
    g.p(16, 11, sk['shade'])
    g.hline(15, 12, 2, 'mouth0')
    g.hline(14, 13, 4, sk['shade'])


def head_up(g):
    """背面：靠发型分片与后颈读出来。"""
    sk = SP['skin']
    segs = {
        0: [(12, 14, 'a')],
        1: [(10, 18, 'a')],
        2: [(9, 20, 'a')],
        3: [(8, 21, 'a')],
        4: [(7, 22, 'a')],
        5: [(7, 23, 'a')],
        6: [(8, 23, 'a')],
        7: [(8, 22, 'a')],
        8: [(9, 22, 'a')],
        9: [(9, 21, 'a')],
        10: [(10, 20, 'a')],
        11: [(11, 19, 'a')],
        12: [(12, 18, 'a')],
        13: [(13, 17, 'a')],
    }
    for y, ss in segs.items():
        g.spans(y, [(a, b, 'hair1') for a, b, _ in ss])
    # 分片：左上中间调 + 发尖 + 两处最暗
    g.rect(10, 2, 5, 3, 'hair2')
    g.rect(8, 5, 3, 5, 'hair2')
    g.rect(15, 1, 2, 2, 'hair1')
    g.rect(19, 3, 2, 3, 'hair2')
    g.p(11, 2, 'hair3'); g.p(12, 3, 'hair3')
    g.rect(14, 8, 3, 1, 'hair0')
    g.rect(12, 11, 4, 1, 'hair0')
    g.rect(16, 4, 4, 2, 'hair2')
    g.rect(18, 7, 3, 4, 'hair1')
    g.vline(17, 5, 6, 'hair0')
    g.p(19, 10, 'hair0')
    g.p(9, 4, 'hair3')
    g.p(21, 6, 'hair3')
    g.hline(13, 13, 5, sk['shade'])               # 后颈阴影


def head_side(g):
    """侧面（朝右）：脸 x13–22、鼻尖 x23；后脑压在 x8–12，整体 16 宽。"""
    sk = SP['skin']
    for y, x0, w in ((4, 15, 7), (5, 14, 8), (6, 13, 10), (7, 13, 10),
                     (8, 13, 10), (9, 13, 10), (10, 13, 11), (11, 14, 9),
                     (12, 14, 8), (13, 15, 6)):
        g.rect(x0, y, w, 1, sk['base'])
        g.p(x0 + w - 1, y, sk['shade'])
    g.p(16, 5, sk['light']); g.p(16, 9, sk['light'])
    # 后脑 + 顶部 + 刘海
    segs = {
        0: [(12, 16, 'a')],
        1: [(10, 17, 'a')],
        2: [(9, 19, 'a')],
        3: [(8, 20, 'a')],
        4: [(8, 14, 'a'), (15, 20, 'a')],
        5: [(8, 13, 'a'), (19, 21, 'a')],
        6: [(8, 10, 'a'), (20, 21, 'a')],
        7: [(8, 10, 'a')],
        8: [(8, 10, 'a')],
        9: [(8, 10, 'a')],
        10: [(8, 9, 'a')],
    }
    for y, ss in segs.items():
        g.spans(y, [(a, b, 'hair1') for a, b, _ in ss])
    tint(g, 9, 1, 9, 3, 'hair2')
    tint(g, 10, 1, 3, 1, 'hair3')
    g.rect(13, 0, 2, 1, 'hair1')
    g.rect(17, 0, 1, 1, 'hair1')
    g.p(21, 7, 'hair1')
    tint(g, 18, 3, 4, 4, 'hair0')
    g.rect(7, 4, 1, 3, 'hair1')                   # 后脑外翘
    g.rect(6, 3, 1, 2, 'hair1')
    g.p(8, 6, 'hair0')
    # 耳
    g.rect(14, 8, 2, 3, sk['base'])
    g.vline(14, 8, 3, sk['shade'])
    g.p(15, 9, sk['light'])
    # 单眼 4 宽
    g.rows(18, 7, ['.kkk', 'wiGi', 'wiii'], dict(EMAP))
    g.p(18, 6, 'hair1'); g.p(19, 6, 'hair1'); g.p(21, 6, 'hair1')
    g.p(22, 10, sk['shade'])                      # 鼻尖
    g.hline(18, 11, 3, sk['shade'])
    g.p(20, 11, 'mouth0'); g.p(19, 11, 'mouth1')
    g.hline(16, 13, 4, sk['shade'])


# ---------------------------------------------------------------- 身体
def body_down(g, bob=0, legl=(0, 0), legr=(0, 0), arm=0):
    """躯干 x10–21（12 宽）/ 腿 y29–43 / 鞋 y44–47（藏青鞋面 + 白底）。"""
    y_t = 15 + bob
    y_leg = 29 + bob
    for x0, (lift, spread) in ((10, legl), (17, legr)):
        x0 += spread
        h = 44 - y_leg - lift
        if h > 0:
            g.rect(x0, y_leg, 5, h, SP['pants2'])
            g.vline(x0 + (4 if x0 < 16 else 0), y_leg, h, SP['pants1'])
            go = x0 if x0 < 16 else x0 + 4          # 外侧
            g.vline(go + (1 if x0 < 16 else -1), y_leg, h, SP['stripe'])
            g.dither(x0 + 1, y_leg + h - 2, 3, 2, SP['pants1'])
        # 鞋：鞋面 2 行 + 白底 2 行，鞋头一点白
        sy = 44 - lift
        g.rect(x0 - 1, sy, 6, 2, 'navy1')
        g.hline(x0 - 1, sy, 6, 'navy0')
        g.p(x0 + (0 if x0 < 16 else 5), sy + 1, 'navy2')
        g.rect(x0 - 1, sy + 2, 6, 1, SP['shoe'])
        g.rect(x0 - 1, sy + 3, 6, 1, SP['shoe0'])
    # 躯干
    g.rect(10, y_t, 12, 14, SP['top2'])
    g.vline(10, y_t + 1, 5, SP['top3'])           # 左上受光的肩角
    g.hline(10, y_t + 1, 3, SP['top3'])
    g.vline(21, y_t, 14, SP['top1'])
    g.vline(20, y_t + 2, 9, 'navy1')
    g.dither(19, y_t + 6, 2, 4, 'navy1')          # L2 内阴影
    g.hline(10, y_t + 13, 12, SP['top0'])         # 下摆
    # 白衬领 + 红领巾：领口两行，红巾压在白领下
    g.hline(13, y_t, 6, 'white2')
    g.p(13, y_t, 'white3'); g.p(18, y_t, 'white0')
    g.p(12, y_t, 'white0'); g.p(19, y_t, 'white0')
    g.hline(14, y_t + 1, 4, 'red1')
    g.p(14, y_t + 1, 'red2'); g.p(17, y_t + 1, 'red0')
    g.rect(15, y_t + 1, 2, 2, 'red1')             # 结
    g.p(15, y_t + 1, 'red2')
    g.p(15, y_t + 3, 'red1'); g.p(16, y_t + 3, 'red0')
    g.p(15, y_t + 4, 'red0')
    # 拉链：从结下方起
    g.vline(16, y_t + 5, 8, SP['zip'])
    # 手臂：4 宽，外两列夹一列藏青 = 袖侧白双条纹
    for i, ax in enumerate((6, 22)):
        dy = arm if i == 0 else -arm
        ay = y_t + 1 + dy
        g.rect(ax, ay, 4, 10, SP['top2'])
        if i == 0:                                   # 左臂：外→内
            g.vline(ax, ay, 10, 'navy3')
            g.vline(ax + 1, ay, 10, SP['stripe'])
            g.vline(ax + 3, ay, 10, 'navy1')
        else:                                        # 右臂：内→外
            g.vline(ax + 3, ay, 10, 'navy1')
            g.vline(ax + 2, ay, 10, SP['stripe'])
            g.vline(ax, ay, 10, 'navy1')
        # 手
        g.rect(ax, ay + 10, 4, 2, SP['skin']['base'])
        g.p(ax + 1, ay + 11, SP['skin']['shade'])
        g.hline(ax, ay + 9, 4, SP['top0'])
    g.rect(6, y_t, 4, 1, 'navy2')                 # 肩盖：让手臂接在肩线上
    g.rect(22, y_t, 4, 1, 'navy1')
    # 脖
    g.rect(14, 14 + bob, 4, 1, SP['skin']['shade'])


def body_up(g, bob=0, arm=0):
    y_t = 15 + bob
    for x0, outer in ((10, False), (17, True)):
        g.rect(x0, 29 + bob, 5, 15, SP['pants2'])
        g.vline(x0, 29 + bob, 15, SP['pants3'])
        g.vline(x0 + 4, 29 + bob, 15, SP['pants1'])
        g.vline(x0 + (4 if outer else 0), 29 + bob, 15, SP['stripe'])
        g.rect(x0 - 1, 44, 6, 2, 'navy1')
        g.hline(x0 - 1, 44, 6, 'navy0')
        g.rect(x0 - 1, 46, 6, 1, SP['shoe'])
        g.rect(x0 - 1, 47, 6, 1, SP['shoe0'])
    g.rect(10, y_t, 12, 14, SP['top2'])
    g.vline(10, y_t, 14, SP['top3'])
    g.vline(21, y_t, 14, SP['top1'])
    g.vline(20, y_t + 2, 10, 'navy1')
    g.dither(11, y_t + 6, 2, 5, 'navy1')
    g.hline(10, y_t + 13, 12, SP['top0'])
    g.vline(15, y_t + 2, 11, 'navy1')             # 后背中缝
    g.p(16, y_t + 2, 'navy0')
    for i, ax in enumerate((6, 22)):
        dy = arm if i == 0 else -arm
        ay = y_t + 1 + dy
        g.rect(ax, ay, 4, 10, SP['top2'])
        g.vline(ax + (1 if i == 0 else 2), ay, 10, SP['stripe'])
        g.vline(ax + (2 if i == 0 else 1), ay, 10, 'navy1')
        g.vline(ax + (3 if i == 0 else 0), ay, 10, SP['stripe'])
        g.rect(ax, ay + 10, 4, 2, SP['skin']['base'])
        g.hline(ax, ay + 9, 4, SP['top0'])
    # 后领：白衬领一条，红领巾只在两侧露出 1px
    g.hline(12, y_t, 8, 'white2')
    g.p(12, y_t, 'white3'); g.p(19, y_t, 'white0')
    g.hline(13, y_t + 1, 6, 'red1')
    g.p(13, y_t + 1, 'red2'); g.p(18, y_t + 1, 'red0')


def body_side(g, bob=0, swing=(0, 0), arm=0):
    """侧面：躯干 9 宽（x11–19），两条腿前后错开。"""
    y_t = 15 + bob
    for i, (dx, lift) in enumerate(((0, swing[0]), (-2, swing[1]))):
        x0 = 13 + dx
        h = 44 - (29 + bob) - lift
        c2 = SP['pants2'] if i == 0 else SP['pants1']
        g.rect(x0, 29 + bob, 5, h, c2)
        g.vline(x0, 29 + bob, h, SP['pants3'] if i == 0 else SP['pants1'])
        g.vline(x0 + 4, 29 + bob, h, SP['pants1'])
        g.vline(x0 + 2, 29 + bob, h, SP['stripe'])
        sy = 44 - lift
        g.rect(x0 - 1, sy, 7, 2, 'navy1')
        g.hline(x0 - 1, sy, 7, 'navy0')
        g.rect(x0 - 1, sy + 2, 7, 1, SP['shoe'])
        g.rect(x0 - 1, sy + 3, 7, 1, SP['shoe0'])
        g.p(x0 + 5, sy + 1, SP['shoe'])
    g.rect(11, y_t, 9, 14, SP['top2'])
    g.vline(11, y_t, 14, SP['top1'])
    g.vline(19, y_t, 14, SP['top3'])
    g.dither(12, y_t + 4, 2, 6, 'navy1')
    g.hline(11, y_t + 13, 9, SP['top0'])
    # 前臂
    ax = 14
    g.rect(ax, y_t + 1 + arm, 4, 10, SP['top2'])
    g.vline(ax + 1, y_t + 1 + arm, 10, SP['stripe'])
    g.vline(ax + 3, y_t + 1 + arm, 10, SP['stripe'])
    g.vline(ax, y_t + 1 + arm, 10, 'navy0')
    g.rect(ax + 1, y_t + 11 + arm, 2, 2, SP['skin']['base'])
    g.p(ax + 1, y_t + 12 + arm, SP['skin']['shade'])
    g.hline(ax, y_t + 10 + arm, 4, SP['top0'])
    # 领 + 领巾
    g.hline(13, y_t, 4, 'white2')
    g.p(14, y_t + 1, 'red1'); g.p(15, y_t + 1, 'red0')
    g.p(16, y_t + 1, 'red1')
    g.p(15, y_t + 2, 'red0')


# ---------------------------------------------------------------- 32×48 单帧
def walk_pose(f, walking=True):
    """六帧循环：接触 / 下沉 / 通过 ×2；待机 4 帧（呼吸 + 眨眼）。"""
    if not walking:
        return None
    return [
        dict(bob=0, legl=(0, 0), legr=(0, 1), arm=0),
        dict(bob=1, legl=(0, 0), legr=(1, 1), arm=1),
        dict(bob=0, legl=(0, 0), legr=(2, 0), arm=2),
        dict(bob=0, legl=(0, 1), legr=(0, 0), arm=0),
        dict(bob=1, legl=(1, 1), legr=(0, 0), arm=1),
        dict(bob=0, legl=(2, 0), legr=(0, 0), arm=2),
    ][f]


IDLE = [dict(bob=0, blink=False), dict(bob=1, blink=False),
        dict(bob=0, blink=False), dict(bob=0, blink=True)]


def draw_frame(d, f, walking=True):
    g = Grid(32, 48)
    if walking:
        p = walk_pose(f)
        bob, legl, legr, arm = p['bob'], p['legl'], p['legr'], p['arm']
        blink = False
    else:
        p = IDLE[f]
        bob, legl, legr, arm, blink = p['bob'], (0, 0), (0, 0), 0, p['blink']
    if d == 'down':
        body_down(g, bob, legl, legr, arm)
        g.rect(14, 14 + bob, 2, 1, SP['skin']['base'])
        head_down(g, blink)
    elif d == 'up':
        body_up(g, bob, arm)
        g.rect(14, 14 + bob, 4, 1, SP['skin']['shade'])
        head_up(g)
    else:
        sw = (0, 0) if not walking else [(0, 0), (1, 0), (2, 1), (0, 0),
                                        (1, 0), (2, 1)][f]
        body_side(g, bob, sw, arm)
        g.rect(15, 14 + bob, 3, 1, SP['skin']['shade'])
        head_side(g)
    img = g.outline().image()
    if d == 'left':
        img = img.transpose(Image.FLIP_LEFT_RIGHT)
    return img, g.colors()


# ---------------------------------------------------------------- 64×64 胸像
BUST_FACE = [(9, 14), (10, 18), (11, 22), (12, 24), (13, 26), (14, 26),
             (15, 28), (16, 28), (17, 28), (18, 28), (19, 28), (20, 28),
             (21, 28), (22, 28), (23, 28), (24, 28), (25, 26), (26, 26),
             (27, 24), (28, 22), (29, 20), (30, 18), (31, 14), (32, 10)]

# 眼 9×7：上睑 7px / 眼白 2px / 虹膜 5px（瞳孔 3px + 1px 眼神光）/ 下眼睑 1px
BUST_EYE = [
    '.kkkkkkk.',
    'kwwiiiiww',
    'wwiiiiiww',
    'wwiiiiiww',
    'wwiiiiiww',
    '.wwiiiww.',
    '..sssss..',
]
BUST_EYE_BLINK = [
    '.........',
    '.........',
    '.kkkkkkk.',
    '.sssssss.',
    '.........',
    '.........',
    '.........',
]
BUST_EMAP = {'k': 'hair0', 'w': 'white3', 'i': 'hair1', 's': 'skin0'}


def bust_eye_paint(g, x, y, mood):
    """x/y 为眼的左上角；混乱的虹膜内部在这里补瞳孔、眼神光与下缘反光。"""
    if mood == 'smile':
        g.rows(x, y, ['.kkkkkkk.', '..wwwww..', '...www...', '.........',
                      '.........', '.........', '..sssss..'], BUST_EMAP)
        return
    rows = BUST_EYE_BLINK if mood == 'cry' else BUST_EYE
    g.rows(x, y, rows, BUST_EMAP)
    if mood == 'cry':
        g.hline(x + 2, y + 3, 5, 'skin0')
        return
    # 瞳孔 3px + 眼神光 1px（左上）+ 虹膜下缘受光
    g.rect(x + 3, y + 2, 3, 3, 'hair0')
    g.p(x + 3, y + 2, 'white3')
    g.p(x + 4, y + 3, 'hair1')
    g.hline(x + 3, y + 4, 3, 'hair2')
    if mood == 'angry':
        g.hline(x + 3, y + 1, 3, 'hair0')


def bust_hair(g, mood):
    """蓬松外翘：主体到 y16，两侧压到鬓角；刘海三簇尖垂到眉上。"""
    segs = {
        1: [(26, 37, 'a')],
        2: [(22, 41, 'a'), (45, 47, 'a')],
        3: [(18, 44, 'a')],
        4: [(15, 47, 'a')],
        5: [(12, 50, 'a')],
        6: [(10, 52, 'a')],
        7: [(9, 53, 'a')],
        8: [(8, 54, 'a')],
        9: [(8, 55, 'a')],
        10: [(8, 55, 'a')],
        11: [(8, 55, 'a')],
        12: [(8, 55, 'a')],
        13: [(9, 54, 'a')],
        14: [(9, 54, 'a')],
        15: [(10, 53, 'a')],
        16: [(10, 53, 'a')],
        17: [(11, 52, 'a')],
        18: [(12, 51, 'a')],
        19: [(13, 50, 'a')],
        20: [(14, 49, 'a')],
    }
    for y, ss in segs.items():
        g.spans(y, [(a, b, 'hair1') for a, b, _ in ss])
    # 发尖：顶部与两侧外翘
    g.rect(25, 0, 3, 2, 'hair1')
    g.rect(33, 0, 4, 2, 'hair1')
    g.rect(41, 1, 2, 2, 'hair1')
    g.rect(20, 2, 3, 2, 'hair1')
    g.rect(13, 4, 3, 4, 'hair1')
    g.rect(10, 6, 3, 5, 'hair1')
    g.rect(49, 4, 3, 5, 'hair1')
    g.rect(52, 7, 3, 4, 'hair1')
    # 中间调：左上受光两片 + 右侧一片
    tint(g, 14, 2, 18, 6, 'hair2')
    tint(g, 11, 6, 8, 6, 'hair2')
    tint(g, 40, 4, 10, 4, 'hair2')
    # 高光只给 5px
    g.rect(21, 4, 4, 1, 'hair3')
    g.p(20, 5, 'hair3'); g.p(26, 3, 'hair3')
    # 最暗阶：右缘、鬓角内侧、刘海根部
    tint(g, 50, 8, 6, 10, 'hair0')
    g.rect(16, 12, 2, 6, 'hair0')
    g.rect(50, 12, 2, 6, 'hair0')
    # 刘海：三簇尖，压到 y17，中间留眉心
    g.rect(15, 13, 9, 4, 'hair1')
    g.rect(24, 13, 3, 5, 'hair1')
    g.rect(28, 13, 2, 3, 'hair1')
    g.rect(31, 13, 3, 4, 'hair1')
    g.rect(36, 13, 4, 5, 'hair1')
    g.rect(40, 13, 8, 3, 'hair1')
    g.p(23, 18, 'hair1'); g.p(24, 18, 'hair1')
    g.p(35, 18, 'hair1'); g.rect(36, 18, 2, 1, 'hair1')
    g.rect(17, 13, 3, 1, 'hair2')
    g.p(21, 14, 'hair2'); g.p(38, 14, 'hair2')
    # 鬓角
    g.rect(12, 15, 2, 10, 'hair1')
    g.rect(50, 15, 2, 10, 'hair1')
    g.p(13, 24, 'hair0'); g.p(51, 24, 'hair0')
    g.rect(14, 19, 2, 5, 'hair2')
    if mood == 'cry':
        g.p(16, 10, 'hair0')


def draw_bust(mood='calm'):
    """64×64 胸像：头 y1–32、脖 y31–40、领口 y37–46、领巾 y42–52、夹克 y44–63。"""
    g = Grid(64, 64)
    sk = SP['skin']
    for y, w in BUST_FACE:
        x0 = 32 - w // 2
        g.rect(x0, y, w, 1, sk['base'])
        g.rect(x0, y, 3, 1, sk['light'])
        g.rect(x0 + w - 2, y, 2, 1, sk['shade'])
    # 耳
    g.rect(16, 18, 3, 8, sk['base'])
    g.rect(45, 18, 3, 8, sk['base'])
    g.vline(16, 18, 8, sk['shade'])
    g.rect(47, 18, 1, 8, sk['shade'])
    g.p(17, 20, sk['light'])
    # 下颌与颧骨
    g.hline(26, 31, 12, sk['shade'])
    g.hline(18, 22, 2, sk['shade'])
    g.hline(44, 22, 2, sk['shade'])
    bust_hair(g, mood)
    # 眉：内端压低 = 冷脸
    g.hline(19, 16, 8, 'hair1')
    g.hline(24, 17, 4, 'hair1')
    g.hline(37, 17, 4, 'hair1')
    g.hline(37, 16, 8, 'hair1')
    g.p(18, 15, 'hair1'); g.p(45, 15, 'hair1')
    # 眼
    bust_eye_paint(g, 18, 18, mood)
    bust_eye_paint(g, 37, 18, mood)
    # 鼻
    g.p(31, 27, sk['shade']); g.p(32, 27, sk['shade'])
    g.p(32, 28, sk['shade'])
    g.p(30, 27, sk['light'])
    # 嘴
    if mood == 'calm':
        g.hline(29, 30, 6, 'mouth0')
        g.hline(30, 30, 4, 'mouth1')
        g.hline(29, 31, 6, sk['shade'])
    elif mood == 'smile':
        g.rows(26, 29, ['.m.....m', '..mmmmm.'], {'m': 'mouth0'})
        g.hline(27, 30, 9, 'mouth1')
        g.hline(28, 31, 7, sk['shade'])
    elif mood == 'angry':
        g.hline(27, 30, 9, 'mouth0')
        g.hline(28, 31, 7, 'hair0')
    else:
        g.rows(28, 29, ['..m...m', '..mmmmm'], {'m': 'mouth0'})
        g.hline(28, 31, 7, sk['shade'])
    # 脖
    g.rect(26, 31, 12, 10, sk['base'])
    g.vline(26, 33, 7, sk['shade'])
    g.vline(37, 33, 7, sk['shade'])
    g.hline(27, 31, 10, sk['shade'])
    g.hline(28, 32, 8, sk['light'])
    # 白衬领
    for j in range(7):
        g.hline(24 - j, 37 + j, 4 + j, 'white2')
        g.hline(36, 37 + j, 4 + j, 'white2')
    g.vline(24, 37, 7, 'white3')
    g.p(23, 38, 'white3'); g.p(24, 38, 'white3')
    g.hline(43, 37, 1, 'white0'); g.hline(42, 38, 2, 'white0')
    g.p(30, 43, 'white0'); g.p(33, 43, 'white0')
    # 红领巾：结 + 两片垂角
    g.spans(41, [(28, 35, 'red1')])
    g.spans(42, [(27, 36, 'red1')])
    g.spans(43, [(28, 35, 'red1')])
    g.rect(29, 44, 6, 3, 'red1')
    g.rect(30, 45, 4, 1, 'red2')
    g.p(29, 46, 'red0'); g.p(34, 46, 'red0')
    g.spans(48, [(27, 31, 'red1'), (33, 37, 'red1')])
    g.spans(49, [(26, 32, 'red1'), (32, 38, 'red1')])
    g.spans(50, [(25, 31, 'red1'), (33, 39, 'red1')])
    g.spans(51, [(25, 30, 'red1'), (34, 39, 'red1')])
    g.spans(52, [(24, 29, 'red0'), (35, 40, 'red1')])
    g.spans(53, [(24, 28, 'red0'), (36, 40, 'red0')])
    g.vline(26, 47, 6, 'red2')
    # 夹克：肩线 y44 起，向两侧铺开
    g.spans(42, [(15, 25, 'navy2'), (38, 48, 'navy2')])
    g.spans(43, [(11, 26, 'navy2'), (37, 52, 'navy2')])
    g.spans(44, [(8, 27, 'navy2'), (36, 55, 'navy2')])
    g.spans(45, [(6, 28, 'navy2'), (35, 57, 'navy2')])
    for y in range(46, 64):
        g.hline(4, y, 56, SP['top2'])
    g.vline(4, 46, 18, 'navy3')
    g.vline(59, 46, 18, 'navy1')
    g.dither(52, 50, 8, 13, 'navy1')
    g.hline(4, 63, 56, 'navy0')
    # 立领
    for j in range(6):
        g.hline(14 - j, 40 + j, 12 + j, 'navy2')
        g.hline(38, 40 + j, 12 + j, 'navy2')
    g.vline(13, 41, 4, 'navy3'); g.vline(14, 40, 3, 'navy3')
    g.vline(50, 41, 4, 'navy1'); g.vline(49, 40, 3, 'navy1')
    # 拉链
    g.vline(31, 45, 19, 'white1')
    g.vline(32, 45, 19, 'navy1')
    g.p(31, 45, 'white2')
    # 袖侧白双条纹：从肩斜下来
    for x0, sgn in ((7, 1), (57, -1)):
        for j in range(0, 18):
            y = 46 + j
            x = x0 + (j // 5) * sgn
            g.p(x, y, 'white1')
            g.p(x + 2 * sgn, y, 'white1')
    # 口袋
    g.hline(12, 54, 7, 'navy1')
    g.hline(45, 54, 7, 'navy1')
    img = g.outline({'white3': 'skin0', 'white2': 'white0', 'white1': 'white0',
                     'skin3': 'skin0', 'skin2': 'skin0', 'skin1': 'skin0',
                     'hair3': 'hair0', 'hair2': 'hair0'}).image()
    return img, g.colors()


# ---------------------------------------------------------------- 素材表
def sheet_frames():
    out = []
    for d in ('down', 'up', 'right', 'left'):
        for f in range(6):
            out.append(draw_frame(d, f, True)[0])
    for f in range(4):
        out.append(draw_frame('down', f, False)[0])
    return out


def save_sheet(frames, path, gap=2):
    w = len(frames) * (32 + gap) - gap
    im = Image.new('RGB', (w, 48), BG)
    for i, fr in enumerate(frames):
        im.paste(fr, (i * (32 + gap), 0), fr)
    im.save(path)
    im.resize((w * 4, 48 * 4), Image.NEAREST).save(
        os.path.join(HERE, 'preview-' + os.path.basename(path)))
    return im


def save_busts(path):
    moods = ['calm', 'smile', 'angry', 'cry']
    im = Image.new('RGB', (4 * 66 - 2, 64), BG)
    imgs = []
    for i, m in enumerate(moods):
        b, cols = draw_bust(m)
        imgs.append((b, cols))
        im.paste(b, (i * 66, 0), b)
    im.save(path)
    im.resize((im.width * 4, 64 * 4), Image.NEAREST).save(
        os.path.join(HERE, 'preview-' + os.path.basename(path)))
    return imgs


# ---------------------------------------------------------------- A/B 对比
def old_frames():
    """从旧素材表切出「下向行走 4 帧 + 2 待机」和旧胸像。"""
    p = os.path.join(HERE, 'char-fangluo-32x48-sheet.png')
    im = Image.open(p).convert('RGBA')
    walk = [im.crop((i * 34, 0, i * 34 + 32, 48)) for i in range(4)]
    idle = [im.crop((16 * 34 + i * 34, 0, 16 * 34 + i * 34 + 32, 48))
            for i in range(2)]
    bp = os.path.join(HERE, 'char-busts-64x64-sheet.png')
    b = Image.open(bp).convert('RGBA').crop((0, 0, 64, 64))
    return walk, idle, b


def label(dr, xy, text, size=15, fill=(40, 36, 32)):
    f = font(size)
    if f:
        dr.text(xy, text, font=f, fill=fill)


def build_compare(path):
    walk_old, idle_old, bust_old = old_frames()
    walk_new = [draw_frame('down', f, True)[0] for f in range(6)]
    idle_new = [draw_frame('down', f, False)[0] for f in range(4)]
    bust_new, _ = draw_bust('calm')
    S = 4
    LW = 150                                     # 左侧标签列
    W = LW + 6 * (32 * S + 4) + 30
    row_h = 48 * S + 18
    H = 46 + row_h * 3 + 64 * S + 34 + 15 * 8 + 92
    im = Image.new('RGB', (W, H), BG)
    dr = ImageDraw.Draw(im)
    label(dr, (16, 12),
          '方洛 · A/B：旧版 3 头身 / 2×2 黑块眼 → 新版 3.4 头身 / 5×3 眼（含眼白与眼神光）',
          size=17)
    y = 46

    def row(items, tag, sub):
        nonlocal y
        label(dr, (16, y + 2), tag, size=15)
        label(dr, (16, y + 22), sub, size=12, fill=(122, 112, 102))
        x = LW
        for fr in items:
            big = fr.resize((fr.width * S, fr.height * S), Image.NEAREST)
            im.paste(big, (x, y), big)
            x += fr.width * S + 4
        y += row_h

    row(walk_old, '行走（下向）', '旧版：4 帧循环 / 头 16px')
    row(walk_new, '行走（下向）', '新版：6 帧循环（接触/下沉/通过 ×2）')
    x = LW
    label(dr, (16, y + 2), '待机', size=15)
    label(dr, (16, y + 22), '旧 2 帧 → 新 4 帧（含眨眼）', size=12,
          fill=(122, 112, 102))
    for i, fr in enumerate(idle_old):
        big = fr.resize((32 * S, 48 * S), Image.NEAREST)
        im.paste(big, (x, y), big)
        x += 32 * S + 4
    x += 16
    for i, fr in enumerate(idle_new):
        big = fr.resize((32 * S, 48 * S), Image.NEAREST)
        im.paste(big, (x, y), big)
        x += 32 * S + 4
    y += row_h
    # 胸像 4×
    label(dr, (16, y + 2), '胸像 64×64', size=15)
    label(dr, (16, y + 22), '旧 / 新，各 4×', size=12, fill=(122, 112, 102))
    for i, b in enumerate((bust_old, bust_new)):
        big = b.resize((64 * S, 64 * S), Image.NEAREST)
        im.paste(big, (LW + i * (64 * S + 20), y), big)
        label(dr, (LW + i * (64 * S + 20), y - 16), '旧' if i == 0 else '新',
              size=12, fill=(122, 112, 102))
    y += 64 * S + 34
    # 头部 8×
    label(dr, (16, y + 2), '头部 8×', size=15)
    label(dr, (16, y + 22), '旧 16px / 新 14px', size=12, fill=(122, 112, 102))
    ho = walk_old[0].crop((6, 0, 26, 16)).resize((20 * 8, 16 * 8), Image.NEAREST)
    hn = walk_new[0].crop((6, 0, 26, 15)).resize((20 * 8, 15 * 8), Image.NEAREST)
    im.paste(ho, (LW, y), ho)
    im.paste(hn, (LW + 20 * 8 + 20, y), hn)
    ty = y + 16 * 8 + 6
    label(dr, (LW, ty), '旧：眼只有 2×2 黑块，头发一整块 #2B2B2B', size=12,
          fill=(122, 112, 102))
    label(dr, (LW, ty + 18), '新：眼白+3px 虹膜+1px 眼神光，头发 3 阶 + L0/L1 描边',
          size=12, fill=(122, 112, 102))
    im.save(path)
    return im


# ---------------------------------------------------------------- 主流程
def main():
    frames = sheet_frames()
    p1 = os.path.join(HERE, 'char-fangluo-v2-32x48-sheet.png')
    save_sheet(frames, p1)
    p2 = os.path.join(HERE, 'char-fangluo-v2-busts-64x64.png')
    busts = save_busts(p2)
    p3 = os.path.join(HERE, 'ab-fangluo-v2-compare.png')
    build_compare(p3)

    # ---- 色板占用与单帧色数
    allc = set()
    for d in ('down', 'up', 'right', 'left'):
        for f in range(6):
            _, cs = draw_frame(d, f, True)
            allc |= cs
    for f in range(4):
        _, cs = draw_frame('down', f, False)
        allc |= cs
    per = {}
    for name, (img, cols) in zip(('calm', 'smile', 'angry', 'cry'), busts):
        allc |= cols
        per[name] = len(cols)
    allhex = {C[c] for c in allc}
    pal = {v for v in C.values()}
    print('行走/待机帧数: %d' % len(frames))
    print('用到的色板条目: %d 个（去重色值 %d 个）' % (len(allc), len(allhex)))
    print('全 48 色板去重色值: %d 个' % len(pal))
    print('越界色: %s' % sorted(allhex - pal))
    for d in ('down', 'up', 'right', 'left'):
        ns = [len(draw_frame(d, f, True)[1]) for f in range(6)]
        print('  %-5s 单帧色数: %s' % (d, ns))
    print('待机单帧色数: %s' % [len(draw_frame('down', f, False)[1])
                              for f in range(4)])
    print('胸像单帧色数: %s' % per)
    for p in (p1, p2, p3):
        print('写出 %s' % os.path.relpath(p, os.path.dirname(HERE)))


if __name__ == '__main__':
    main()
