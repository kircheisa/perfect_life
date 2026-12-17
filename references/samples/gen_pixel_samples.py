#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""完美人生·第一部 —— 新版像素样张生成脚本（design/ART_DIRECTION.md 第 15 节配套）

产出（与本脚本同目录）：
  char-fangluo-32x48-sheet.png   方洛 四向 ×4 帧 + 2 待机 = 18 帧
  char-core5-32x48-sheet.png     五名核心角色四向待机，看剪影差异
  char-busts-64x64-sheet.png     64×64 表情胸像：方洛 4 表情 + 其余各 2 表情
  ui-dialogue-960x540.png        对话框 / 选项 / 任务行 / 钱包 一屏
  ui-components-960x540.png      界面部件板（常态 / 悬停 / 按下 / 禁用）
  fx-perfect-moment-960x540.png  完美时刻定格 + 金色描边 + 辉光
  preview-*.png                  同批样张的整数倍放大版，只供人眼看

依赖：Pillow（仅本生成工具需要；游戏本体仍是零依赖纯静态）
字体：Noto Serif CJK / Noto Sans CJK（高分辨率文字层），缺失时跳过文字并提示
用法：python3 references/samples/gen_pixel_samples.py [--no-text]

规范出处：ART_DIRECTION 第 3–6、8、9 节与第 15 节。
色板与 build/app/js/pixel.js 的 C 表一致；第 15 节只改分阶与用法，不新增基准色。
"""

import os
import sys

from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
BG = (250, 247, 240)
NO_TEXT = '--no-text' in sys.argv

# ---------------------------------------------------------------- 色板
# 每族 4 阶：0 最暗 / 1 暗 / 2 基准 / 3 亮。描边取本族 0 阶（AD-02）。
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


def hex2rgb(v):
    return (int(v[1:3], 16), int(v[3:5], 16), int(v[5:7], 16))


def darkest(key):
    fam = key.rstrip('0123456789')
    return key if fam == key else fam + '0'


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
        for j in range(int(h)):
            for i in range(int(w)):
                if (i // step + j // step) % 2 == 0:
                    self.p(x + i, y + j, c)

    def outline(self):
        """轮廓描边：与空白相邻的像素改成同族 0 阶（AD-02）。"""
        src = [row[:] for row in self.g]
        for y in range(self.h):
            for x in range(self.w):
                c = src[y][x]
                if not c:
                    continue
                for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    nx, ny = x + dx, y + dy
                    if not (0 <= nx < self.w and 0 <= ny < self.h) or not src[ny][nx]:
                        self.g[y][x] = darkest(c)
                        break
        return self

    def image(self):
        """输出带 alpha 的图：未落笔的像素透明，方便直接贴进场景。"""
        img = Image.new('RGBA', (self.w, self.h), (0, 0, 0, 0))
        px = img.load()
        for y in range(self.h):
            for x in range(self.w):
                c = self.g[y][x]
                if c:
                    px[x, y] = hex2rgb(C[c]) + (255,)
        return img


def centered(g, cx, y, widths, c):
    for j, w in enumerate(widths):
        if w > 0:
            g.rect(cx - w // 2, y + j, w, 1, c)


# ---------------------------------------------------------------- 角色设定
SKIN_LIGHT = dict(base='skin1', light='skin2', hi='skin3', shade='skin0')
SKIN_TAN = dict(base='tan1', light='tan2', hi='tan3', shade='tan0')

SPECS = {
    'fangluo': dict(
        name='方洛', skin=SKIN_LIGHT, headW=16, tw=12,
        top2='navy2', top3='navy3', top1='navy1', top0='navy0', zip='white1',
        pants='navy2', pants1='navy1', pants0='navy0',
        shoe='white2', shoe0='white0',
        hair='fluffy', scarf=True, build='slim'),
    'zhangwei': dict(
        name='张伟', skin=SKIN_LIGHT, headW=18, tw=18,
        top2='green2', top3='green3', top1='green1', top0='green0',
        pants='khaki2', pants1='khaki1', pants0='khaki0',
        shoe='white2', shoe0='white0',
        hair='buzz', scarf=False, build='round'),
    'suxiaoqing': dict(
        name='苏小晴', skin=SKIN_TAN, headW=16, tw=14,
        top2='denim2', top3='denim3', top1='denim1', top0='denim0',
        pants='khaki2', pants1='khaki1', pants0='khaki0',
        shoe='white2', shoe0='white0',
        hair='shaggy', scarf=False, build='broad'),
    'chuhanya': dict(
        name='楚涵雅', skin=SKIN_LIGHT, headW=15, tw=12,
        top2='chalk1', top3='white3', top1='khaki2', top0='khaki0',
        pants='khaki2', pants1='khaki1', pants0='khaki0',
        shoe='wood2', shoe0='wood0',
        hair='ponytail', scarf=False, armband=True, build='slim'),
    'wenshuyao': dict(
        name='温书瑶', skin=SKIN_LIGHT, headW=16, tw=12,
        top2='blue2', top3='blue3', top1='blue1', top0='blue0',
        pants='navy2', pants1='navy1', pants0='navy0',
        shoe='white2', shoe0='white0',
        hair='long', scarf=False, build='slim'),
}

# 32×48 纵向分区：头 0–15 / 脖 16 / 躯干 17–30 / 裤 31–43 / 鞋 44–47
Y_NECK, Y_TORSO, Y_LEG, Y_SHOE = 16, 18, 31, 44


# ---------------------------------------------------------------- 32×48 行走图
def hair32(g, s, x0, hw, d):
    """发型：3 阶 + 左上 1px 高光；剪影优先（AD-19）。"""
    h = s['hair']
    if h == 'fluffy':
        g.rect(x0 + 4, 0, hw - 8, 1, 'hair1')                 # 顶部收圆
        g.rect(x0 + 2, 1, hw - 4, 1, 'hair1')
        g.rect(x0 + 1, 2, hw - 2, 2, 'hair1')
        g.rect(x0, 4, hw, 3, 'hair1')
        g.rect(x0 + 4, 1, 4, 1, 'hair2')
        g.p(x0 + 5, 1, 'hair3'); g.p(x0 + 6, 1, 'hair3')
        g.p(x0 - 1, 4, 'hair1'); g.p(x0 - 2, 3, 'hair1')      # 左侧外翘
        g.p(x0 + hw, 3, 'hair1'); g.p(x0 + hw + 1, 4, 'hair1')  # 右侧外翘
        g.rect(x0, 5, 2, 3, 'hair1'); g.rect(x0 + hw - 2, 5, 2, 3, 'hair1')
        # 刘海三簇，只压到 y=6，露出额头与眉
        g.rect(x0 + 2, 5, 3, 2, 'hair1')
        g.rect(x0 + 6, 5, 4, 2, 'hair1')
        g.rect(x0 + 11, 5, 3, 2, 'hair1')
        g.p(x0 + 7, 6, 'hair2'); g.p(x0 + 10, 6, 'hair1')
        g.p(x0 + 3, 6, 'hair2'); g.p(x0 + 12, 6, 'hair2')
    elif h == 'buzz':
        g.rect(x0 + 2, 1, hw - 4, 1, 'hair1')
        g.rect(x0 + 1, 2, hw - 2, 3, 'hair1')
        g.rect(x0 + 4, 2, 5, 1, 'hair2')
        g.p(x0 + 6, 2, 'hair3')
        g.p(x0 + 1, 5, 'hair1'); g.p(x0 + hw - 2, 5, 'hair1')
    elif h == 'shaggy':
        g.rect(x0 + 1, 0, hw - 2, 1, 'hair1')
        g.rect(x0, 1, hw, 4, 'hair1')
        g.rect(x0 + 3, 1, 5, 1, 'hair2')
        g.p(x0 + 5, 1, 'hair3')
        g.rect(x0 - 1, 5, 2, 5, 'hair1')
        g.rect(x0 + hw - 1, 5, 2, 5, 'hair1')
        g.rect(x0 - 3, 9, 2, 2, 'hair1')                     # 发尾外翘
        g.rect(x0 + hw + 1, 9, 2, 2, 'hair1')
        g.rect(x0 + 1, 5, 4, 2, 'hair1')
        g.rect(x0 + 6, 5, 4, 3, 'hair1')
        g.rect(x0 + 11, 5, 4, 2, 'hair1')
    elif h == 'ponytail':
        g.rect(x0 + 2, 0, hw - 4, 1, 'hair1')
        g.rect(x0 + 1, 1, hw - 2, 3, 'hair1')
        g.rect(x0, 2, hw, 3, 'hair1')
        g.rect(x0 + 3, 1, 5, 1, 'hair2')
        g.p(x0 + 4, 1, 'hair3')
        g.rect(x0 - 1, 5, 2, 5, 'hair1')
        g.rect(x0 + hw - 1, 5, 2, 4, 'hair1')
        g.rect(x0 + 2, 5, 4, 3, 'hair1')
        g.rect(x0 + 7, 5, 3, 2, 'hair2')
        g.rect(x0 + 11, 5, 3, 3, 'hair1')
        g.rect(x0 + hw, 7, 2, 8, 'hair1')                    # 低马尾
        g.rect(x0 + hw, 11, 2, 4, 'hair2')
        g.p(x0 + 3, 2, 'pink1'); g.p(x0 + 4, 2, 'pink0')     # 粉色发夹
    elif h == 'long':
        g.rect(x0 + 2, 0, hw - 4, 1, 'hair1')
        g.rect(x0 + 1, 1, hw - 2, 3, 'hair1')
        g.rect(x0, 2, hw, 3, 'hair1')
        g.rect(x0 + 3, 1, 5, 1, 'hair2')
        g.p(x0 + 4, 1, 'hair3')
        g.rect(x0 - 2, 4, 2, 10, 'hair1')
        g.rect(x0 + hw, 4, 2, 10, 'hair1')
        g.rect(x0 - 2, 11, 2, 3, 'hair2')
        g.rect(x0 + hw, 11, 2, 3, 'hair2')
        g.rect(x0 + 1, 4, 4, 3, 'hair1')
        g.rect(x0 + 6, 4, 4, 2, 'hair2')
        g.rect(x0 + 11, 4, 3, 3, 'hair1')
        g.rect(x0 + 1, 2, 2, 1, 'ice1')                      # 淡蓝丝带
    # 侧视：后脑补一块，避免「正面脸贴侧面」
    if d in ('left', 'right'):
        g.rect(x0 - 1, 2, 4, 10, 'hair1')
        g.rect(x0, 8, 2, 4, 'hair2')
        g.p(x0, 3, 'hair3')


def face32(g, s, x0, hw, d):
    """脸：逐行宽度的椭圆（颧骨最宽、下巴收窄），左上受光，右侧 1px 暗部。"""
    sk = s['skin']
    widths = [6, 8, 10, 11, 11, 11, 11, 11, 10, 8, 5]
    cx = x0 + hw // 2
    if d in ('left', 'right'):
        cx += 1
    centered(g, cx, 5, widths, sk['base'])
    for j, w in enumerate(widths):
        y = 5 + j
        g.p(cx - w // 2, y, sk['light'])
        g.p(cx + w // 2 - 1, y, sk['shade'])
    g.hline(cx - 3, 14, 6, sk['shade'])
    g.p(x0 + 1, 9, sk['shade']); g.p(x0 + 1, 10, sk['shade'])          # 耳
    g.p(x0 + hw - 2, 9, sk['shade']); g.p(x0 + hw - 2, 10, sk['shade'])

    if d == 'up':
        return

    if d == 'down':
        for ex in (cx - 5, cx + 3):
            g.rect(ex, 10, 2, 2, 'hair0')
            g.p(ex, 10, 'white3')
            g.hline(ex - 1, 8, 3, 'hair1')
        g.p(cx - 6, 12, sk['shade']); g.p(cx + 5, 12, sk['shade'])
        g.hline(cx - 1, 13, 2, 'mouth1')
        if s['hair'] in ('shaggy', 'ponytail', 'long'):
            g.p(cx - 4, 12, 'pink1'); g.p(cx + 3, 12, 'pink1')
    else:
        ex = cx + 2
        g.rect(ex, 10, 2, 2, 'hair0')
        g.p(ex, 10, 'white3')
        g.hline(ex - 1, 8, 3, 'hair1')
        g.p(cx + 5, 11, sk['shade'])                                    # 鼻尖
        g.hline(cx + 2, 13, 2, 'mouth1')


def draw_walk(key, d, frame):
    """32×48：四向 ×4 帧 + 2 待机；脚底接触带 y=44–47（第 15 节）。"""
    s = SPECS[key]
    g = Grid(32, 48)
    cx = 16
    walking = frame < 4
    f = frame if walking else 0
    side = d in ('left', 'right')
    mirror = d == 'left'
    bob = [0, 1, 0, 0][f] if walking else (1 if frame == 5 else 0)

    tw = s['tw'] - (3 if side else 0)
    tx = cx - tw // 2
    sk = s['skin']

    # ---- 腿与鞋
    lift = [(0, 0), (1, 0), (0, 0), (0, 1)][f] if walking else (0, 0)
    if side:
        swing = ([(1, -1), (2, 1), (1, 0), (0, 2)][f] if walking else (0, 0))
        for lx, sw, col, shd in ((cx - 3, swing[0], s['pants1'], s['shoe0']),
                                 (cx - 1, swing[1], s['pants'], s['shoe'])):
            lx += sw
            g.rect(lx, Y_LEG, 4, 12, col)
            g.vline(lx + 3, Y_LEG, 12, s['pants0'])
            g.rect(lx - 1, Y_SHOE - 1, 6, 3, shd)
            g.hline(lx - 1, Y_SHOE + 2, 6, s['shoe0'])
    else:
        leg_w = 5 if s['tw'] < 16 else 6
        for lx, lf in ((cx - 1 - leg_w, lift[0]), (cx + 1, lift[1])):
            g.rect(lx, Y_LEG - lf, leg_w, 12, s['pants'])
            g.vline(lx + (leg_w - 1 if lx > cx else 0), Y_LEG - lf, 12, s['pants1'])
            g.hline(lx, Y_LEG, leg_w, s['pants1'])
            g.rect(lx - 1, Y_SHOE - lf, leg_w + 1, 3, s['shoe'])
            g.rect(lx - 1, Y_SHOE - lf, leg_w + 1, 1, s['shoe'])
            g.hline(lx - 1, Y_SHOE + 2 - lf, leg_w + 1, s['shoe0'])

    # ---- 躯干（17–30）
    t_top = Y_TORSO - bob
    t_h = Y_LEG - t_top
    g.rect(tx, t_top, tw, t_h, s['top2'])
    g.vline(tx, t_top, t_h, s['top3'])
    g.vline(tx + tw - 1, t_top, t_h, s['top1'])
    g.hline(tx, t_top + t_h - 1, tw, s['top0'])     # 下摆收边
    if s['build'] == 'round':
        g.rect(tx - 1, t_top + 6, tw + 2, t_h - 6, s['top2'])
        g.vline(tx - 1, t_top + 6, t_h - 6, s['top3'])
        g.vline(tx + tw, t_top + 6, t_h - 6, s['top1'])
    if s.get('zip'):
        g.rect(cx, t_top + 4, 1, t_h - 6, s['zip'])
    if s['hair'] == 'shaggy':                       # 牛仔马甲 + 白 T
        g.rect(tx, t_top, 3, t_h, 'denim2')
        g.rect(tx + tw - 3, t_top, 3, t_h, 'denim1')
        g.vline(tx + 2, t_top, t_h, 'denim0')
        g.vline(tx + tw - 3, t_top, t_h, 'denim3')
        g.rect(tx + 3, t_top, tw - 6, t_h, 'white2')
        g.rect(cx - 1, t_top + 4, 2, 2, 'blue2')    # 胸前蓝星
    if s['hair'] == 'ponytail':                     # 格纹背心裙
        g.rect(tx, t_top, tw, 3, 'white2')
        g.rect(tx, t_top + 3, tw, t_h - 3, 'khaki2')
        for i in range(2, tw, 3):
            g.vline(tx + i, t_top + 3, t_h - 3, 'khaki1')
        g.rect(tx + 1, t_top, 2, 5, 'khaki1')
        g.rect(tx + tw - 3, t_top, 2, 5, 'khaki1')

    # ---- 手臂（袖比躯干暗一阶 + 内侧 1px 最深阶，和躯干分开）
    swing = [0, 1, 0, -1][f] if walking else 0
    if side:
        ax = tx + tw - 1
        g.rect(ax, t_top + 2 + swing, 3, 10, s['top1'])
        g.vline(ax, t_top + 2 + swing, 10, s['top0'])
        g.rect(ax, t_top + 12 + swing, 3, 3, sk['base'])
        g.p(ax + 2, t_top + 5 + swing, 'white2')
    else:
        for i, ax in enumerate((tx - 3, tx + tw)):
            dy = swing if i == 0 else -swing
            g.rect(ax, t_top + 1 + dy, 3, 10, s['top2'] if i == 0 else s['top1'])
            g.vline(ax + (2 if i == 0 else 0), t_top + 1 + dy, 10, s['top0'])
            g.rect(ax, t_top + 11 + dy, 3, 3, sk['base'])
            g.p(ax, t_top + 13 + dy, sk['shade'])
            g.p(ax + 1, t_top + 3 + dy, 'white2')   # 袖侧单条纹
        if s.get('armband'):
            g.rect(tx + tw + 1, t_top + 4, 2, 3, 'red1')
            g.p(tx + tw + 1, t_top + 6, 'white2')

    # ---- 领口 / 红领巾（小面积，避免变成「红围兜」）
    if s['hair'] == 'buzz':
        g.rect(27, 33, 10, 2, s['skin']['shade'])
        g.hline(28, 35, 8, 'green1')
    if s['scarf']:
        g.rect(tx + 2, t_top, tw - 4, 1, 'white2')
        g.rect(tx + 3, t_top + 1, tw - 6, 1, 'red1')
        g.rect(cx - 1, t_top + 1, 2, 2, 'red1')
        g.p(cx - 1, t_top + 1, 'red2')
        g.rect(cx - 1, t_top + 3, 2, 2, 'red0')
        g.p(cx, t_top + 5, 'red0')
    else:
        g.rect(cx - 2, t_top - 1, 4, 1, sk['shade'])
        g.rect(cx - 2, t_top, 4, 1, 'white2' if s['hair'] != 'buzz' else 'green1')

    # ---- 脖
    g.rect(cx - 2, Y_NECK, 4, 1, sk['shade'])
    g.rect(cx - 1, Y_NECK, 2, 1, sk['base'])

    # ---- 头
    hw = s['headW']
    x0 = cx - hw // 2
    face32(g, s, x0, hw, d)
    if d == 'up':
        # 后脑：逐行收圆 + 3 阶，避免一个黑方块
        back = [hw - 6, hw - 4, hw - 2, hw - 1, hw, hw, hw, hw, hw - 1, hw - 2, hw - 4, hw - 6]
        for j, w in enumerate(back):
            g.rect(cx - w // 2, 1 + j, w, 1, 'hair1')
        g.hline(x0 + 3, 2, 5, 'hair2')
        g.p(x0 + 5, 3, 'hair3')
        g.vline(x0, 5, 5, 'hair2')
        g.rect(x0 + 2, 13, hw - 4, 1, sk['shade'])   # 后颈
        g.rect(x0 + 3, 14, hw - 6, 1, sk['base'])
    else:
        hair32(g, s, x0, hw, d)

    img = g.outline().image()
    if mirror:
        img = img.transpose(Image.FLIP_LEFT_RIGHT)
    return img


def sheet_walk(keys, path, scale=4, gap=2, row_gap=8):
    grid = []
    for key in keys:
        row = []
        for d in ('down', 'up', 'right', 'left'):
            for f in range(4):                    # 四向 ×4 帧
                row.append(draw_walk(key, d, f))
        row.append(draw_walk(key, 'down', 4))     # 待机 2 帧
        row.append(draw_walk(key, 'down', 5))
        grid.append(row)
    w = len(grid[0]) * (32 + gap) - gap
    h = len(grid) * (48 + row_gap) - row_gap
    out = Image.new('RGB', (w, h), BG)
    for j, row in enumerate(grid):
        for i, im in enumerate(row):
            out.paste(im, (i * (32 + gap), j * (48 + row_gap)), im)
    out.save(path)
    out.resize((w * scale, h * scale), Image.NEAREST).save(
        os.path.join(HERE, 'preview-' + os.path.basename(path)))
    return path


# ---------------------------------------------------------------- 64×64 表情胸像
# 头肩特写：头高 27px 起（y=8–34）、脸最宽 40px、肩线 y=40。
# 胸像不按全身头身比画；「4 头身」只约束五官位置（眼在头高中线略上），落地数值如下。
FACE_Y = 8
FACE_W = [12, 18, 24, 29, 33, 36, 38, 39, 40, 40, 40, 40, 40, 40, 40,
          40, 39, 38, 37, 35, 33, 30, 26, 20, 14]


FACE_SCALE = {'zhangwei': 1.07, 'chuhanya': 0.95, 'wenshuyao': 0.97}


def bust_face(g, s):
    sk = s['skin']
    k = FACE_SCALE.get(s['name'] and [k for k, v in SPECS.items() if v is s][0], 1.0)
    for j, w in enumerate(FACE_W):
        w = int(round(w * k))
        y = FACE_Y + j
        g.rect(32 - w // 2, y, w, 1, sk['base'])
        g.rect(32 - w // 2, y, 3, 1, sk['light'])
        g.rect(32 + w // 2 - 3, y, 3, 1, sk['shade'])
    g.hline(26, 32, 12, sk['shade'])              # 下巴 1px 收边
    g.rect(10, 20, 3, 8, sk['base'])              # 耳
    g.rect(51, 20, 3, 8, sk['base'])
    g.vline(10, 20, 8, sk['shade'])
    g.vline(53, 20, 8, sk['shade'])


EYE_OPEN = [
    ".kkkkk.",
    "kwwkkkk",
    "kwwkkkk",
    "kkkkkkk",
    "kkkkkkk",
    ".kkkkk.",
    "..sss..",
]
EYE_SMILE = [
    "..kkk..",
    ".k...k.",
    "k.....k",
    ".......",
    ".......",
    "..kkk..",
    "..sss..",
]
EYE_CRY = [
    ".kkkkk.",
    "kwwkkkk",
    "kwkkkkk",
    "kkkkkkk",
    "kkkkkkk",
    ".kkkkk.",
    "..sss..",
]
EYE_MAP = {'k': 'hair0', 'w': 'white3', 's': 'skin0'}


def paint_rows(g, rows, x, y, m):
    for j, row in enumerate(rows):
        for i, ch in enumerate(row):
            c = m.get(ch)
            if c:
                g.p(x + i, y + j, c)


def bust_eyes(g, s, mood):
    sk = s['skin']
    eye = EYE_SMILE if mood == 'smile' else (EYE_CRY if mood == 'cry' else EYE_OPEN)
    m = dict(EYE_MAP)
    m['s'] = sk['shade']
    for ex in (19, 39):
        paint_rows(g, eye, ex, 16, m)
        if mood == 'cry':
            g.rect(ex + 3, 23, 1, 4, 'ice1')
            g.p(ex + 2, 24, 'ice1')
    # 眉：7px 平眉，外侧压低 1px 保留男孩感
    if mood == 'angry':
        paint_rows(g, [".bbbbb.", "bb....."], 19, 12, {'b': 'hair1'})
        paint_rows(g, [".bbbbb.", ".....bb"], 39, 12, {'b': 'hair1'})
    elif mood == 'cry':
        paint_rows(g, ["bb.....", ".bbbbb."], 19, 12, {'b': 'hair1'})
        paint_rows(g, [".....bb", ".bbbbb."], 39, 12, {'b': 'hair1'})
    else:
        paint_rows(g, [".bbbbb."], 19, 13, {'b': 'hair1'})
        paint_rows(g, [".bbbbb."], 39, 13, {'b': 'hair1'})


def bust_mouth(g, s, mood):
    mm = {'m': 'mouth1', 'M': 'mouth0'}
    if mood == 'smile':
        paint_rows(g, ["m.....m", ".mmmmm."], 28, 27, mm)
    elif mood == 'angry':
        paint_rows(g, [".MMMMM."], 28, 28, mm)
    elif mood == 'cry':
        paint_rows(g, ["..mmm..", ".MMMMM.", ".MMMMM."], 28, 26, mm)
    else:
        paint_rows(g, ["..mmm.."], 28, 27, mm)


def bust_body(g, s):
    widths = [34, 42, 50, 56, 60]
    for j, w in enumerate(widths):
        g.rect(32 - w // 2, 34 + j, w, 1, s['top2'])
    g.rect(2, 39, 60, 25, s['top2'])
    g.rect(2, 39, 2, 25, s['top3'])
    g.rect(60, 39, 2, 25, s['top1'])
    g.hline(2, 63, 60, s['top1'])
    if s['hair'] == 'shaggy':                        # 牛仔马甲 + 白 T
        g.rect(2, 39, 12, 25, 'denim2')
        g.rect(50, 39, 12, 25, 'denim1')
        g.vline(13, 39, 25, 'denim0')
        g.vline(50, 39, 25, 'denim3')
        g.rect(14, 38, 36, 26, 'white2')
        g.rect(28, 44, 7, 6, 'blue2')                # 胸前蓝星
        g.rect(30, 42, 3, 1, 'blue2')
    if s['hair'] == 'ponytail':                      # 白衬衫 + 卡其背心裙
        g.rect(10, 34, 44, 7, 'white2')
        g.rect(12, 41, 40, 23, 'khaki2')
        for x in range(14, 50, 5):
            g.vline(x, 41, 23, 'khaki1')
        g.hline(12, 46, 40, 'khaki1')
        g.rect(15, 34, 5, 7, 'khaki1')               # 肩带
        g.rect(44, 34, 5, 7, 'khaki1')
    if s.get('armband'):
        g.rect(52, 44, 8, 4, 'red1')                 # 左臂袖章
        g.hline(52, 45, 8, 'white2')


def bust_hair(g, s, mood):
    h = s['hair']
    dome = {'fluffy': [18, 26, 34, 40, 44, 46, 46, 46, 46, 46],
            'buzz': [18, 26, 34, 40, 44, 46, 46, 46],
            'shaggy': [18, 26, 34, 42, 46, 48, 48, 48, 48],
            'ponytail': [18, 26, 34, 40, 44, 46, 46, 46, 46],
            'long': [18, 26, 34, 40, 44, 46, 46, 46, 46]}[h]
    top = 0 if h != 'buzz' else 2
    for j, w in enumerate(dome):
        g.rect(32 - w // 2, top + j, w, 1, 'hair1')
    # 左上高光：两段阶梯，落在发顶而不是横贯一条线
    g.hline(21, top + 4, 13, 'hair2')
    g.hline(24, top + 5, 8, 'hair3')
    g.hline(17, top + 2, 6, 'hair2')
    g.p(16, top + 3, 'hair3')
    g.vline(32 - dome[3] // 2, top + 3, 7, 'hair2')

    if h == 'fluffy':
        for x, sgn in ((13, -1), (47, 1)):          # 鬓角：3px，只到太阳穴
            g.rect(x, 8, 3, 8, 'hair1')
            g.p(x + (2 if sgn < 0 else 0), 16, 'hair1')
        g.rect(6, 4, 3, 5, 'hair1'); g.p(5, 3, 'hair1')          # 左外翘
        g.rect(55, 5, 3, 6, 'hair1'); g.p(58, 7, 'hair1')        # 右外翘
        # 刘海：三簇短尖，露额头
        g.rect(13, 9, 10, 3, 'hair1')
        g.rect(22, 9, 9, 2, 'hair2')
        g.rect(29, 9, 11, 4, 'hair1')
        g.rect(16, 12, 3, 2, 'hair1')
        g.rect(34, 13, 3, 2, 'hair1')
        g.p(26, 11, 'hair1'); g.p(28, 10, 'hair2')
    elif h == 'buzz':
        g.rect(11, 9, 3, 7, 'hair1'); g.rect(50, 9, 3, 7, 'hair1')
        g.hline(19, top + 4, 15, 'hair2')
        g.hline(23, top + 5, 9, 'hair3')
    elif h == 'shaggy':
        for x, sgn in ((9, -1), (50, 1)):            # 齐耳碎发 + 发尾外翘
            g.rect(x, 8, 4, 14, 'hair1')
            g.vline(x + (3 if sgn < 0 else 0), 8, 14, 'hair2')
            g.rect(x + (-1 if sgn < 0 else 1), 21, 5, 4, 'hair1')
            g.p(x + (-2 if sgn < 0 else 2), 24, 'hair1')
        g.rect(13, 9, 11, 3, 'hair1')
        g.rect(23, 9, 9, 2, 'hair2')
        g.rect(31, 9, 10, 4, 'hair1')
        g.rect(17, 12, 3, 2, 'hair1')
        g.rect(36, 13, 3, 2, 'hair1')
    elif h == 'ponytail':
        g.rect(12, 8, 3, 9, 'hair1'); g.rect(49, 8, 3, 9, 'hair1')
        g.rect(14, 9, 10, 3, 'hair1')
        g.rect(23, 9, 9, 2, 'hair2')
        g.rect(30, 9, 10, 3, 'hair1')
        # 低马尾：垂到肩前，末端收尖
        g.rect(50, 12, 5, 26, 'hair1')
        g.rect(51, 24, 4, 12, 'hair2')
        g.rect(50, 36, 4, 3, 'hair1')
        g.p(53, 39, 'hair0')
        g.rect(41, 5, 4, 3, 'pink1')                 # 粉色小花发夹
        g.p(43, 4, 'pink1'); g.p(40, 7, 'pink0'); g.p(45, 7, 'pink0')
    elif h == 'long':
        for x, sgn in ((8, -1), (51, 1)):
            g.rect(x, 8, 4, 32, 'hair1')
            g.vline(x + (3 if sgn < 0 else 0), 8, 32, 'hair2')
            g.rect(x + (1 if sgn < 0 else 0), 38, 3, 2, 'hair2')
        g.rect(13, 9, 11, 3, 'hair1')
        g.rect(24, 9, 8, 2, 'hair2')
        g.rect(32, 9, 10, 3, 'hair1')
        g.rect(39, 5, 6, 3, 'ice1')                  # 淡蓝丝带
        g.p(41, 8, 'ice0'); g.p(37, 8, 'ice1')


def draw_bust(key, mood):
    s = SPECS[key]
    g = Grid(64, 64)
    sk = s['skin']
    bust_body(g, s)
    g.rect(27, 28, 10, 8, sk['shade'])               # 脖（大部分被下巴与领口压住）
    g.rect(29, 29, 6, 6, sk['base'])
    bust_face(g, s)
    bust_eyes(g, s, mood)
    bust_mouth(g, s, mood)
    g.p(31, 24, sk['shade']); g.p(32, 24, sk['shade'])
    g.p(31, 25, sk['light'])
    if key in ('suxiaoqing', 'chuhanya', 'wenshuyao') or mood == 'smile':
        g.hline(17, 25, 4, 'pink1')
        g.hline(43, 25, 4, 'pink1')
    if mood == 'angry':
        g.hline(16, 24, 5, 'red3')
        g.hline(43, 24, 5, 'red3')
    bust_hair(g, s, mood)
    if s['hair'] == 'buzz':
        g.rect(27, 33, 10, 2, s['skin']['shade'])
        g.hline(28, 35, 8, 'green1')
    if s['scarf']:
        g.rect(20, 31, 24, 2, 'white2')              # 白领
        g.rect(26, 33, 12, 1, 'white2')
        g.rect(29, 33, 6, 2, 'red1')
        g.hline(23, 33, 4, 'red1'); g.hline(37, 33, 4, 'red1')
        g.rect(28, 34, 8, 5, 'red1')                 # 结
        g.rect(28, 34, 3, 5, 'red2')
        g.rect(28, 39, 6, 5, 'red0')                 # 两条尾
        g.p(34, 39, 'red1'); g.p(34, 42, 'red1')
    return g.outline().image()


def sheet_busts(path):
    rows = [('fangluo', ('calm', 'smile', 'angry', 'cry')),
            ('zhangwei', ('calm', 'smile')),
            ('suxiaoqing', ('calm', 'smile')),
            ('chuhanya', ('calm', 'angry')),
            ('wenshuyao', ('calm', 'smile'))]
    cols = max(len(r[1]) for r in rows)
    gap = 4
    w = cols * (64 + gap) - gap
    h = len(rows) * (64 + gap) - gap
    out = Image.new('RGB', (w, h), BG)
    for j, (key, moods) in enumerate(rows):
        for i, mood in enumerate(moods):
            b = draw_bust(key, mood)
            out.paste(b, (i * (64 + gap), j * (64 + gap)), b)
    out.save(path)
    out.resize((w * 3, h * 3), Image.NEAREST).save(
        os.path.join(HERE, 'preview-' + os.path.basename(path)))
    return path


# ---------------------------------------------------------------- 480×270 场景（傍晚教室）
def draw_classroom():
    g = Grid(480, 270)
    # 墙
    g.rect(0, 0, 480, 176, 'wallS2')
    g.rect(0, 0, 480, 22, 'wallS1')
    g.hline(0, 22, 480, 'wallS0')
    # 左侧窗（下午斜光从左上进来）
    for wx in (10, 74):
        g.rect(wx, 26, 52, 96, 'sun3')
        g.rect(wx, 26, 52, 96, 'sun2') if False else None
        g.rect(wx + 4, 30, 44, 88, 'sun3')
        g.rect(wx, 26, 3, 96, 'wood1')
        g.rect(wx + 49, 26, 3, 96, 'wood0')
        g.rect(wx, 26, 52, 3, 'wood1')
        g.rect(wx, 70, 52, 3, 'wood0')
        g.rect(wx, 119, 52, 3, 'wood1')
        g.rect(wx + 25, 30, 2, 88, 'wood1')
        g.rect(wx - 2, 122, 56, 4, 'wallS3')      # 窗台
        g.hline(wx - 2, 126, 56, 'wallS0')
    # 黑板
    g.rect(146, 30, 168, 78, 'wood1')
    g.rect(150, 34, 160, 70, 'board1')
    g.rect(150, 34, 160, 3, 'board2')
    g.hline(158, 52, 60, 'chalk0'); g.hline(158, 58, 44, 'chalk0')
    g.hline(158, 66, 88, 'chalk0'); g.hline(158, 74, 52, 'chalk0')
    g.rect(158, 84, 30, 2, 'chalk1')
    g.rect(226, 84, 44, 2, 'chalk0')
    g.rect(292, 92, 16, 5, 'wood0')               # 粉笔槽
    # 挂钟
    g.rect(348, 32, 26, 26, 'white2')
    g.rect(348, 32, 26, 2, 'white0'); g.rect(348, 56, 26, 2, 'white0')
    g.rect(360, 38, 1, 8, 'ink'); g.rect(361, 44, 6, 1, 'red1')
    # 后墙公告栏
    g.rect(388, 40, 74, 52, 'wood2')
    g.rect(391, 43, 68, 46, 'wallS3')
    g.rect(396, 48, 22, 16, 'red1'); g.rect(424, 48, 24, 10, 'white2')
    g.rect(396, 68, 28, 14, 'chalk1'); g.rect(430, 62, 20, 20, 'white2')
    # 地面带 176–270
    g.rect(0, 176, 480, 94, 'floor2')
    g.rect(0, 176, 480, 8, 'floor0')
    g.dither(0, 182, 480, 2, 'floor1')
    for y in range(190, 270, 12):
        g.hline(0, y, 480, 'floor1')
    for x in range(0, 480, 48):
        g.vline(x, 190, 80, 'floor1')
    # 前景课桌（压住脚部，制造纵深）
    for dx in (16, 300, 404):
        g.rect(dx, 232, 92, 6, 'wood3')
        g.rect(dx, 238, 6, 22, 'wood1')
        g.rect(dx + 86, 238, 6, 22, 'wood1')
        g.rect(dx, 258, 92, 4, 'wood0')
        g.rect(dx + 4, 226, 30, 6, 'wood2')
    return g.image().convert('RGB')


def post_process(img, vignette=0.20, shafts=True, warm=True):
    """模拟第 15 节的后处理：暖高光 / 冷阴影分离 + 体积光贴片 + 暗角。"""
    w, h = img.size
    px = img.load()
    warm_c = (255, 217, 160)
    cool_c = (42, 53, 80)
    for y in range(h):
        for x in range(w):
            r, gg, b = px[x, y]
            lum = (r * 0.3 + gg * 0.59 + b * 0.11) / 255.0
            if warm:
                t = 0.10 * lum
                r = r + (warm_c[0] - r) * t
                gg = gg + (warm_c[1] - gg) * t
                b = b + (warm_c[2] - b) * t
                t2 = 0.09 * (1 - lum)
                r = r + (cool_c[0] - r) * t2
                gg = gg + (cool_c[1] - gg) * t2
                b = b + (cool_c[2] - b) * t2
            if shafts:
                for sx, sw, alpha in ((26, 46, 0.13), (96, 34, 0.10), (150, 22, 0.07)):
                    if sx - (y * 0.45) <= x <= sx - (y * 0.45) + sw:
                        r = r + (255, 243, 196)[0] * alpha if False else r + ((255, 243, 196)[0] - r) * alpha
                        gg = gg + ((255, 243, 196)[1] - gg) * alpha
                        b = b + ((255, 243, 196)[2] - b) * alpha
            r = (r - 128) * 1.06 + 128
            gg = (gg - 128) * 1.06 + 128
            b = (b - 128) * 1.06 + 128
            if vignette > 0:
                dx = (x - w / 2) / (w / 2)
                dy = (y - h / 2) / (h / 2)
                d = min(1.0, (dx * dx + dy * dy) ** 0.5)
                k = 1 - vignette * d * d
                r, gg, b = r * k, gg * k, b * k
            px[x, y] = (max(0, min(255, int(r))), max(0, min(255, int(gg))), max(0, min(255, int(b))))
    return img


# ---------------------------------------------------------------- 高分辨率文字层
FONTS = {
    'serif': '/usr/share/fonts/opentype/noto/NotoSerifCJK-Regular.ttc',
    'serif_b': '/usr/share/fonts/opentype/noto/NotoSerifCJK-Bold.ttc',
    'sans': '/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc',
    'sans_b': '/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc',
}
_fcache = {}


def font(kind, size):
    key = (kind, size)
    if key not in _fcache:
        path = FONTS[kind]
        try:
            _fcache[key] = ImageFont.truetype(path, size)
        except Exception:
            _fcache[key] = ImageFont.load_default()
    return _fcache[key]


def put_text(d, xy, s, kind='serif', size=18, fill='#2B2620', italic=False):
    if NO_TEXT:
        return
    f = font(kind, size)
    x, y = xy
    d.text((x, y), s, font=f, fill=fill)
    if italic:
        pass


# ---------------------------------------------------------------- 界面绘制（480×270 像素层）
def px_frame(g, x, y, w, h, fill, border, hi=None, bw=2):
    """像素框体：2px 硬边描边 + 顶部 1px 高光，无圆角无模糊。"""
    g.rect(x, y, w, h, border)
    g.rect(x + bw, y + bw, w - bw * 2, h - bw * 2, fill)
    if hi:
        g.hline(x + bw, y + bw, w - bw * 2, hi)


def draw_dialogue(g, x=10, y=194, w=460, h=68, name='楚涵雅', selected=True):
    px_frame(g, x, y, w, h, 'chalk1', 'blue2', 'white3')
    g.hline(x + 2, y + h - 3, w - 4, 'white0')          # 底部 1px 压边
    # 头像（64×64 压住上沿）
    g.rect(x + 6, y - 6, 68, 68, 'sys1')
    g.rect(x + 8, y - 4, 64, 64, 'chalk1')


def draw_nameplate(g, x=86, y=182, w=84, h=18):
    g.rect(x, y, w, h, 'blue2')
    g.hline(x, y, w, 'blue3')
    g.hline(x, y + h - 1, w, 'blue0')


def draw_choice(g, x, y, w=168, h=26, state='normal'):
    fill = {'normal': 'chalk1', 'hover': 'red1', 'press': 'blue1', 'lock': 'sys3'}[state]
    border = {'normal': 'blue2', 'hover': 'red1', 'press': 'blue0', 'lock': 'sys1'}[state]
    px_frame(g, x, y, w, h, fill, border, 'white3' if state != 'lock' else None, bw=2)
    if state == 'hover':                                  # 悬停：左侧 4px 红条
        g.rect(x + 2, y + 2, 4, h - 4, 'red1')


def draw_hud(g, ty=8, wy=8, py=168, px=10, wx=396, tw=148):
    # 任务行（左上）
    px_frame(g, px, ty, tw, 20, 'sys3', 'sys1', 'white3', bw=1)
    g.rect(px + 4, ty + 4, 12, 12, 'gold2')
    g.rect(px + 5, ty + 5, 10, 10, 'gold1')
    g.rect(px + 8, ty + 7, 4, 4, 'gold3')
    # 钱包（右上）
    px_frame(g, wx, wy, 74, 20, 'sys3', 'sys1', 'white3', bw=1)
    g.rect(wx + 5, wy + 4, 12, 12, 'gold0')
    g.rect(wx + 6, wy + 5, 10, 10, 'gold2')
    g.rect(wx + 8, wy + 7, 6, 6, 'gold3')
    g.rect(wx + 13, wy + 9, 2, 2, 'gold1')
    # 交互提示（左下）
    px_frame(g, px, py, 104, 20, 'sys3', 'sys1', 'white3', bw=1)
    g.rect(px + 5, py + 5, 8, 8, 'red1')
    g.rect(px + 6, py + 6, 6, 6, 'chalk1')
    g.rect(px + 7, py + 7, 4, 4, 'red1')


def screen_base():
    img = post_process(draw_classroom(), vignette=0.16)
    # 角色：脚点排序后贴图（方洛与楚涵雅）
    for key, fx, fy, mood in (('chuhanya', 214, 194, 'calm'), ('fangluo', 178, 190, 'calm')):
        shadow = Image.new('RGBA', (14, 5), (0, 0, 0, 0))
        sd = ImageDraw.Draw(shadow)
        sd.rectangle([0, 1, 13, 3], fill=(0, 0, 0, 76))
        img.paste(Image.new('RGBA', (14, 5), (30, 26, 22, 255)),
                  (fx - 7, fy - 2), shadow)
        spr = draw_walk(key, 'down', 5)
        img.paste(spr, (fx - 16, fy - 46), spr)
    return img


def compose_ui_screen(path):
    img = screen_base()
    g = Grid(480, 270)
    draw_hud(g, tw=128, wx=390)
    draw_dialogue(g)
    draw_nameplate(g)
    draw_choice(g, 296, 96, state='normal')
    draw_choice(g, 296, 126, state='hover')
    draw_choice(g, 296, 156, state='normal')
    # 像素层叠加：只把画了东西的像素贴上去
    ov = g.image().convert('RGB')
    mask = Image.new('L', (480, 270), 0)
    mk = mask.load()
    for y in range(270):
        for x in range(480):
            if g.g[y][x]:
                mk[x, y] = 255
    img.paste(ov, (0, 0), mask)
    # 头像贴进对话框
    pb = draw_bust('chuhanya', 'calm')
    img.paste(pb, (18, 188), pb)
    big = img.resize((960, 540), Image.NEAREST)
    d = ImageDraw.Draw(big)
    put_text(d, (190, 368), '楚涵雅', 'sans_b', 16, '#FFFFFF')
    put_text(d, (196, 402), '「不准把漫画带进教室里来。」', 'serif', 18, '#2B2620')
    put_text(d, (200, 436), '（她的记名本已经摊开了。）', 'serif', 16, '#6B5E50')
    d.rectangle([188, 434, 189, 462], fill='#6B5E50')
    put_text(d, (612, 200), '我这就收起来', 'sans', 18, '#2B2620')
    put_text(d, (612, 260), '放大镜 · 她的记名本', 'sans', 18, '#FFFFFF')
    put_text(d, (612, 320), '第 8 页，比一比', 'sans', 18, '#2B2620')
    put_text(d, (60, 24), '今日任务 · 距月考 3 天', 'sans', 14, '#22303A')
    put_text(d, (924, 24), '12', 'sans_b', 14, '#8A6B1F')
    put_text(d, (56, 344), '点击 走廊', 'sans', 14, '#22303A')
    big.save(path)
    return path


def compose_components(path):
    img = Image.new('RGB', (480, 270), (235, 228, 211))
    g = Grid(480, 270)
    # 行 1：对话框
    draw_dialogue(g, 12, 16, 456, 54)
    draw_nameplate(g, 88, 6)
    # 行 2：选项四态
    for i, st in enumerate(('normal', 'hover', 'press', 'lock')):
        draw_choice(g, 12 + i * 116, 86, w=108, h=22, state=st)
    # 行 3：HUD
    draw_hud(g, ty=126, wy=126, py=126, px=12, wx=136, tw=116)
    for i, c in enumerate(('gold2', 'red1', 'blue2', 'green2', 'pink1', 'wood2')):
        x = 348 + i * 20
        g.rect(x, 126, 16, 16, 'sys3')
        g.rect(x + 4, 130, 8, 8, c)
        g.rect(x, 126, 16, 1, 'sys1')
        g.rect(x, 141, 16, 1, 'sys1')
    # 行 4：系统面板
    px_frame(g, 196, 160, 276, 96, 'sys3', 'sys0', 'white3', bw=2)
    g.rect(204, 168, 260, 12, 'sys1')
    g.hline(204, 180, 260, 'sys0')
    g.rect(204, 186, 84, 5, 'blue1')
    g.rect(204, 196, 200, 5, 'sys2')
    g.rect(204, 206, 168, 5, 'sys2')
    g.rect(204, 216, 220, 5, 'sys2')
    g.rect(204, 230, 54, 18, 'sys2'); g.rect(204, 230, 54, 2, 'white3')
    g.rect(266, 230, 54, 18, 'sys2'); g.rect(266, 230, 54, 2, 'white3')
    # 行 4 左：转场两帧
    for i, (x, cut) in enumerate(((12, 40), (104, 66))):
        px_frame(g, x, 160, 88, 96, 'chalk1', 'blue0', 'white3', bw=2)
        g.rect(x + 2, 162, cut, 92, 'dusk2')
        g.rect(x + 2, 162, 6, 92, 'dusk3')
        g.rect(x + 2 + cut, 162, 84 - cut, 92, 'dusk1')
    ov = g.image().convert('RGB')
    mask = Image.new('L', (480, 270), 0)
    mk = mask.load()
    for y in range(270):
        for x in range(480):
            if g.g[y][x]:
                mk[x, y] = 255
    img.paste(ov, (0, 0), mask)
    pb = draw_bust('fangluo', 'calm')
    img.paste(pb, (16, 6), pb)
    big = img.resize((960, 540), Image.NEAREST)
    d = ImageDraw.Draw(big)
    put_text(d, (184, 40), '「这一页不是这么算的。」', 'serif', 18, '#2B2620')
    put_text(d, (184, 74), '（她把本子往我这边推了两寸。）', 'serif', 16, '#6B5E50')
    d.rectangle([176, 72, 177, 96], fill='#6B5E50')
    put_text(d, (28, 144), '对话框：纸白底 + 2px 蓝边，头像 64×64，心声单独一行', 'sans', 13, '#3A332B')
    put_text(d, (52, 264), '今日任务', 'sans', 13, '#22303A')
    put_text(d, (392, 264), '12', 'sans_b', 13, '#8A6B1F')
    put_text(d, (452, 264), '点击 走廊', 'sans', 13, '#22303A')
    put_text(d, (28, 218), '选项：常态 / 悬停（红底白字）/ 按下（下沉 2px）/ 条件不足', 'sans', 13, '#3A332B')
    put_text(d, (28, 180), '我这就收起来', 'sans', 16, '#2B2620')
    put_text(d, (272, 180), '放大镜 · 记名本', 'sans', 16, '#FFFFFF')
    put_text(d, (504, 180), '按下的反馈', 'sans', 16, '#FFFFFF')
    put_text(d, (736, 180), '第 8 页', 'sans', 16, '#66707A')
    put_text(d, (28, 292), '任务行 · 钱包 · 交互提示 · 图标 16×16：全部走词典灰蓝，硬边无阴影', 'sans', 13, '#3A332B')
    put_text(d, (24, 522), '转场：翻页两帧（4px 步进，淡入 220ms）', 'sans', 13, '#3A332B')
    put_text(d, (400, 522), '系统面板：画面唯一冷色，2px 框、无圆角、无毛玻璃', 'sans', 13, '#3A332B')
    big.save(path)
    return path


def compose_perfect_moment(path):
    img = screen_base()
    img = post_process(img, vignette=0.28, shafts=True)
    g = Grid(480, 270)
    # 金色 1px 描边 + 四角缺口
    for i in range(480):
        g.p(i, 4, 'gold2'); g.p(i, 265, 'gold2')
    for j in range(270):
        g.p(4, j, 'gold2'); g.p(475, j, 'gold2')
    for i in range(0, 480, 24):
        g.p(i, 4, 'gold3'); g.p(i + 12, 265, 'gold3')
    for j in range(0, 270, 24):
        g.p(4, j, 'gold3'); g.p(475, j + 12, 'gold3')
    for x, y in ((4, 4), (475, 4), (4, 265), (475, 265)):
        g.rect(x - 1, y - 1, 3, 3, 'gold1')
    ov = g.image().convert('RGB')
    mask = Image.new('L', (480, 270), 0)
    mk = mask.load()
    for y in range(270):
        for x in range(480):
            if g.g[y][x]:
                mk[x, y] = 255
    img.paste(ov, (0, 0), mask)
    big = img.resize((960, 540), Image.NEAREST)
    d = ImageDraw.Draw(big)
    d.rectangle([40, 448, 920, 512], fill='#1B150F')
    put_text(d, (62, 456), '完美人生时刻', 'serif_b', 26, '#E8C35A')
    put_text(d, (250, 464), '第 1 章 · 她第一次没有记我的名字', 'serif', 18, '#F6DE96')
    put_text(d, (62, 486), '点按继续（可提前到 0.6 秒结束）', 'sans', 13, '#B9A574')
    big.save(path)
    return path


if __name__ == '__main__':
    outs = []
    outs.append(sheet_walk(['fangluo'], os.path.join(HERE, 'char-fangluo-32x48-sheet.png'), scale=4))
    outs.append(sheet_walk(['fangluo', 'zhangwei', 'suxiaoqing', 'chuhanya', 'wenshuyao'],
                           os.path.join(HERE, 'char-core5-32x48-sheet.png'), scale=2))
    outs.append(sheet_busts(os.path.join(HERE, 'char-busts-64x64-sheet.png')))
    outs.append(compose_ui_screen(os.path.join(HERE, 'ui-dialogue-960x540.png')))
    outs.append(compose_components(os.path.join(HERE, 'ui-components-960x540.png')))
    outs.append(compose_perfect_moment(os.path.join(HERE, 'fx-perfect-moment-960x540.png')))
    for p in outs:
        print('wrote', os.path.basename(p))
