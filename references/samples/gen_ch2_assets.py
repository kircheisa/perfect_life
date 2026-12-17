#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""完美人生·第一部 —— 第二章美术资产包（design/CHAPTER2_DESIGN.md 5.1–5.3 配套）

产出（与本脚本同目录）：
  底图（新 2 张，其余 4 张复用 gen_ch1_assets 的 16.11／16.12 样张）：
    scene-room501-480x270.png + 四层 + times       L13 集训室 501（教室变体）
    scene-classroom-autumn-480x270.png + 四层 + times  L1 教室深秋变体
  角色：
    char-ch2-walk-sheet.png       6 套 × 四向 × 三帧，32×48 等格（384×288）
    char-ch2-bust-sheet.png       5 人 × 4 表情，64×64 等格（256×320）
  道具：
    prop-ch2-sheet.png            15 件，48×48 等格（192×192）
  预览：preview-*（×2／×3，只供人眼查看）

依赖：只用标准库（与 gen_ch1_assets.py 同一套 zlib 手写 PNG），不需要 Pillow。
用法：python3 references/samples/gen_ch2_assets.py
色板：逐字取自 build/app/js/pixel.js 的 C 表（经 gen_ch1_assets.C 转发），不新增基准色。
"""

import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

from gen_ch1_assets import (  # noqa: E402  复用第一章的图层、PNG、LUT 与绘制小件
    C, RGB, W, H, TRANSPARENT, Layer, write_png, composite, scale_rows,
    make_lut, apply_lut, blob, speckle, window, fill_poly, rgba)

# ---------------------------------------------------------------- 第二章时段
# 深秋：亮部转金黄、暗部轻压；其余档沿用 gen_ch1_assets.LUT_PARAMS
AUTUMN = ('gold2', 0.16, 'brick0', 0.10, 0.99)


def lut_autumn(rows):
    keys = list(C.keys())
    out = []
    cache = {}
    for row in rows:
        nr = []
        for px in row:
            if px[3] == 0:
                nr.append(px)
                continue
            if px[:3] not in cache:
                best, bd = None, 1 << 30
                for k, v in RGB.items():
                    d = sum((px[i] - v[i]) ** 2 for i in range(3))
                    if d < bd:
                        bd, best = d, k
                c = RGB[best]
                lum = (0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]) / 255.0
                if lum > 0.55:
                    m = tuple(c[i] * (1 - AUTUMN[1]) + RGB[AUTUMN[0]][i] * AUTUMN[1]
                              for i in range(3))
                else:
                    m = tuple(c[i] * (1 - AUTUMN[3]) + RGB[AUTUMN[2]][i] * AUTUMN[3]
                              for i in range(3))
                m = tuple(v * AUTUMN[4] for v in m)
                nk, nd = None, 1 << 30
                for k2 in keys:
                    v2 = RGB[k2]
                    d2 = sum((m[i] - v2[i]) ** 2 for i in range(3))
                    if d2 < nd:
                        nd, nk = d2, k2
                cache[px[:3]] = rgba(nk)
            nr.append(cache[px[:3]])
        out.append(nr)
    return out


# ================================================================ 家具小件
def desk(g, x, y, seats=1):
    """课桌：40×24（单座）／56×24（双座）／72×24（三人桌），底边对齐 y。"""
    w = 24 + seats * 16
    g.rect(x, y - 24, w, 3, 'wood3')          # 桌面
    g.rect(x, y - 21, w, 2, 'wood2')
    g.rect(x + 2, y - 19, w - 4, 8, 'wood2')  # 书洞围板
    g.rect(x + 4, y - 17, w - 8, 5, 'board1')
    for lx in (x + 2, x + w - 6):             # 腿
        g.rect(lx, y - 11, 4, 11, 'wood1')


def stool(g, x, y):
    g.rect(x, y - 8, 12, 2, 'wood3')
    g.rect(x + 1, y - 6, 2, 6, 'wood1')
    g.rect(x + 9, y - 6, 2, 6, 'wood1')


def chair(g, x, y):
    g.rect(x, y - 14, 2, 14, 'wood1')          # 靠背立杆
    g.rect(x, y - 14, 12, 2, 'wood2')
    g.rect(x, y - 8, 12, 2, 'wood3')           # 座面
    g.rect(x + 1, y - 6, 2, 6, 'wood1')
    g.rect(x + 9, y - 6, 2, 6, 'wood1')


def seat(g, x, y, seats=1):
    """课桌 + 椅背：椅背高出桌面，才能读成「一排桌椅」而不是长凳。"""
    for i in range(seats):
        cx = x + 8 + i * 16
        g.rect(cx, y - 40, 14, 16, 'wood2')
        g.rect(cx + 1, y - 39, 12, 12, 'wood3')
        g.rect(cx, y - 40, 14, 2, 'wood1')
        g.rect(cx + 2, y - 26, 2, 4, 'wood1')
    desk(g, x, y, seats)


def podium(g, x, y):
    """讲台 56×32，底边对齐 y。"""
    g.rect(x, y - 32, 56, 3, 'wood4')
    g.rect(x, y - 29, 56, 2, 'wood2')
    g.rect(x + 3, y - 27, 50, 24, 'wood2')
    g.rect(x + 3, y - 23, 50, 2, 'wood1')
    g.rect(x + 3, y - 9, 50, 6, 'wood1')


def noticeboard(g, x, y, papers=('white2',)):
    """公告栏 64×40，左上角锚点；papers 决定贴纸张数。"""
    g.rect(x, y, 64, 40, 'khaki2')
    g.rect(x, y, 64, 2, 'khaki1')
    for k in range(3):
        g.hline(x + 2, y + 14 + k * 10, 60, 'khaki1')
    for i, col in enumerate(papers):
        px, py = x + 4 + i * 20, y + 6
        g.rect(px, py, 16, 22, col)
        g.rect(px, py, 16, 2, 'red2' if i == 0 else 'stone1')


# ================================================================ L13 集训室 501
def s501_far():
    g = Layer()
    g.rect(0, 0, 480, 44, 'white2')
    g.dither(0, 0, 480, 18, 'white3', 8)
    g.rect(0, 40, 480, 4, 'glass1')
    # 窗外底衬：校园绿化带，避免窗洞露空
    g.rect(0, 44, 480, 76, 'green1')
    g.rect(0, 44, 480, 3, 'green3')
    speckle(g, 0, 60, 480, 58, 'green0', 9)
    # 窗外：秋梧桐（黄绿）与实验楼
    blob(g, -10, 6, 180, 100, 'green2', 'gold2', 'green0')
    blob(g, 300, 12, 200, 96, 'green2', 'gold2', 'green0')
    g.rect(150, 30, 140, 80, 'brick1')
    g.rect(150, 30, 140, 2, 'brick3')
    for yy in (44, 58, 72, 86, 100):
        g.hline(150, yy, 140, 'brick0')
    for r in range(3):
        for c in range(2):
            window(g, 162 + c * 60, 36 + r * 22, 30, 14, 'glass0', 'brick3', 1)
    # 落叶
    for i in range(24):
        g.p(8 + i * 19, 20 + (i * 13) % 78, 'gold2' if i % 3 else 'gold1')
    return g


def s501_mid():
    g = Layer()
    # 墙：上白下绿卫生墙
    g.rect(0, 0, 480, 176, 'wallS3')
    g.rect(0, 0, 480, 8, 'wallS1')
    g.rect(0, 7, 480, 2, 'wallS0')
    g.rect(0, 156, 480, 3, 'board1')
    g.rect(0, 159, 480, 17, 'board2')
    g.rect(0, 172, 480, 4, 'board1')
    # 黑板 240×80 @ (24,36) + 名单板书
    g.rect(20, 32, 248, 88, 'wood2')
    g.rect(24, 36, 240, 80, 'board1')
    for i in range(4):
        g.hline(36, 52 + i * 14, 60 + i * 22, 'chalk1')
    g.rect(196, 44, 52, 30, 'chalk0')       # 板书名单块
    for i in range(3):
        g.hline(200, 50 + i * 8, 44, 'board2')
    g.rect(20, 120, 248, 4, 'wood1')        # 粉笔槽
    # 两扇窗（挖空露远景）
    for wx in (300, 392):
        g.clear(wx, 44, 72, 68)
        g.rect(wx - 4, 40, 80, 4, 'wood3')
        g.rect(wx - 4, 40, 4, 76, 'wood2')
        g.rect(wx + 72, 40, 4, 76, 'wood2')
        g.rect(wx - 4, 108, 80, 4, 'wood3')
        g.rect(wx - 5, 112, 82, 3, 'wood1')
        g.vline(wx + 34, 44, 68, 'wood2')
    # 后排课桌：三张三人桌 + 两张双人桌（底边贴 y=176，落在中景）
    for x in (96, 168, 240):
        seat(g, x, 176, 3)
    for x in (320, 380):
        seat(g, x, 176, 2)
    # 公告栏（贴红纸名单）+ 讲台（靠左，不压桌面）
    noticeboard(g, 268, 112, ('white2', 'red2'))
    podium(g, 24, 176)
    # 门（右后）与门牌：5 缺一笔
    g.rect(436, 60, 44, 116, 'wood2')
    g.rect(440, 64, 36, 112, 'board1')
    g.rect(430, 48, 56, 12, 'white2')
    g.rect(436, 51, 6, 6, 'red1')            # “5”：缺左上笔
    g.rect(446, 51, 6, 2, 'red1')
    g.rect(446, 55, 6, 2, 'red1')
    g.rect(458, 51, 6, 6, 'red1')
    return g


def s501_floor():
    g = Layer()
    g.rect(0, 176, 480, 94, 'stone2')
    g.rect(0, 176, 480, 3, 'stone0')
    g.dither(0, 179, 480, 3, 'stone1', 2)
    for yy in range(192, 270, 16):
        g.hline(0, yy, 480, 'stone1')
    for xx in range(24, 480, 48):
        g.vline(xx, 184, 86, 'stone1')
    # 三张三人桌 + 一张双人桌的落影（与 16.6 同栅格：桌 40×24）
    for x, y, w in ((24, 176, 120), (200, 176, 120), (360, 176, 100),
                    (60, 176, 96)):
        g.rect(x, y, w, 4, 'stone1')
    g.dither(0, 200, 480, 10, 'stone3', 8)
    return g


def s501_fore():
    g = Layer()
    # 近景前排桌椅（左右各一组，压住下角，增强纵深）
    seat(g, 0, 250, 3)
    seat(g, 300, 250, 3)
    return g


# ================================================================ L1 教室·深秋变体
def l1a_far():
    g = Layer()
    g.rect(0, 0, 480, 44, 'white2')
    g.dither(0, 0, 480, 18, 'white3', 8)
    g.rect(0, 40, 480, 4, 'glass1')
    # 窗外底衬：秋色树墙，避免窗洞露空
    g.rect(0, 44, 480, 76, 'gold1')
    g.rect(0, 44, 480, 3, 'gold3')
    speckle(g, 0, 58, 480, 60, 'wood2', 9)
    blob(g, -10, 4, 200, 108, 'gold1', 'gold3', 'wood2')
    blob(g, 280, 10, 210, 100, 'gold1', 'gold3', 'wood2')
    g.rect(60, 60, 10, 56, 'wood1')
    g.rect(120, 50, 8, 66, 'wood1')
    g.rect(330, 56, 10, 60, 'wood1')
    # 远处教学楼（红砖）
    g.rect(180, 40, 110, 78, 'brick1')
    g.rect(180, 40, 110, 2, 'brick3')
    for yy in (54, 68, 82, 96, 110):
        g.hline(180, yy, 110, 'brick0')
    for r in range(3):
        window(g, 190 + (r % 2) * 46, 46 + r * 22, 30, 14, 'glass0', 'brick3', 1)
    # 飘落的黄叶
    for i in range(30):
        g.p(10 + i * 15, 16 + (i * 11) % 86, 'gold2' if i % 2 else 'gold1')
    return g


def l1a_mid():
    g = Layer()
    g.rect(0, 0, 480, 176, 'wallS3')
    g.rect(0, 0, 480, 8, 'wallS1')
    g.rect(0, 7, 480, 2, 'wallS0')
    g.rect(0, 156, 480, 3, 'board1')
    g.rect(0, 159, 480, 17, 'board2')
    g.rect(0, 172, 480, 4, 'board1')
    # 黑板
    g.rect(20, 32, 248, 88, 'wood2')
    g.rect(24, 36, 240, 80, 'board1')
    for i in range(3):
        g.hline(36, 52 + i * 16, 90 + i * 30, 'chalk1')
    g.rect(20, 120, 248, 4, 'wood1')
    # 两扇窗
    for wx in (300, 392):
        g.clear(wx, 44, 72, 68)
        g.rect(wx - 4, 40, 80, 4, 'wood3')
        g.rect(wx - 4, 40, 4, 76, 'wood2')
        g.rect(wx + 72, 40, 4, 76, 'wood2')
        g.rect(wx - 4, 108, 80, 4, 'wood3')
        g.rect(wx - 5, 112, 82, 3, 'wood1')
        g.vline(wx + 34, 44, 68, 'wood2')
    # 后排课桌：双人桌 3 列（底边贴 y=176）
    for x in (96, 190, 284):
        seat(g, x, 176, 2)
    # 后墙公告栏 + 讲台（靠左，不压桌面）
    noticeboard(g, 368, 112, ('white2',))
    podium(g, 24, 176)
    # 后门
    g.rect(436, 48, 44, 128, 'wood2')
    g.rect(440, 52, 36, 124, 'board1')
    g.rect(468, 104, 4, 10, 'gold1')
    return g


def l1a_floor():
    g = Layer()
    g.rect(0, 176, 480, 94, 'stone2')
    g.rect(0, 176, 480, 3, 'stone0')
    g.dither(0, 179, 480, 3, 'stone1', 2)
    for yy in range(192, 270, 16):
        g.hline(0, yy, 480, 'stone1')
    for xx in range(24, 480, 48):
        g.vline(xx, 184, 86, 'stone1')
    # 落叶堆与桌影
    for x, y, w in ((40, 176, 160), (220, 176, 160)):
        g.rect(x, y, w, 4, 'stone1')
    for i in range(26):
        x = 6 + (i * 37) % 468
        y = 186 + (i * 23) % 78
        g.rect(x, y, 4, 3, 'gold2' if i % 3 else 'gold1')
        g.p(x + 1, y - 1, 'gold1')
    g.dither(300, 180, 120, 24, 'gold3', 8)
    return g


def l1a_fore():
    g = Layer()
    # 近景前排桌椅 + 飘落的梧桐叶
    seat(g, 0, 250, 2)
    seat(g, 356, 250, 2)
    for x, y, w in ((140, 200, 8), (196, 236, 7), (330, 210, 9),
                    (404, 244, 8), (452, 202, 7)):
        g.rect(x, y, w, 5, 'gold2')
        g.rect(x + 1, y + 2, w - 2, 3, 'gold1')
        g.p(x + w // 2, y - 1, 'wood2')
    return g


# ================================================================ 角色：32×48 行走图
# 四向 × 三帧；脚底接触带 y=44–47；与第一章同栅格
CHARS = {
    'xiaolin': dict(name='小林老师', skin='skin1', skin0='skin0', skin2='skin2',
                    hair='bun', top='pink1', top1='pink0', top2='pink1',
                    top3='white2', pants='navy1', pants1='navy0', shoe='wood2',
                    tw=14, scarf=False, flower=True),
    'zhouwei': dict(name='周薇', skin='skin1', skin0='skin0', skin2='skin2',
                    hair='mushroom', top='blue2', top1='blue1', top2='blue2',
                    top3='blue3', pants='navy2', pants1='navy1', shoe='white2',
                    tw=13, scarf=True),
    'letianyang': dict(name='乐天阳', skin='skin1', skin0='skin0', skin2='skin2',
                       hair='buzz', top='blue2', top1='blue1', top2='blue2',
                       top3='blue3', pants='navy2', pants1='navy1', shoe='white2',
                       tw=14, scarf=True),
    'chenziang': dict(name='陈子昂', skin='skin1', skin0='skin0', skin2='skin2',
                      hair='fluffy', top='blue2', top1='blue1', top2='blue2',
                      top3='blue3', pants='navy2', pants1='navy1', shoe='white2',
                      tw=13, scarf=True),
    'sufu': dict(name='苏父', skin='tan1', skin0='tan0', skin2='tan2',
                 hair='adult_short', top='navy2', top1='navy1', top2='navy2',
                 top3='navy3', pants='denim1', pants1='denim0', shoe='metal1',
                 tw=17, scarf=False, vest=True),
    'jizhe': dict(name='记者', skin='skin1', skin0='skin0', skin2='skin2',
                  hair='adult_short', top='tan2', top1='tan1', top2='tan2',
                  top3='tan3', pants='stone1', pants1='stone0', shoe='wood1',
                  tw=16, scarf=False, jacket=True),
}
WALK_KEYS = ('xiaolin', 'zhouwei', 'letianyang', 'chenziang', 'sufu', 'jizhe')
BUST_KEYS = ('xiaolin', 'zhouwei', 'letianyang', 'chenziang', 'sufu')
DIRS = ('down', 'up', 'right', 'left')
MOODS = ('calm', 'smile', 'angry', 'cry')


def fam0(c):
    """取同族最深阶做 1px 描边（AD-02：不用纯黑）。"""
    if not c:
        return c
    k = c[:-1] + '0'
    return k if k in RGB else c


def outline(g):
    src = [row[:] for row in g.g]
    for y in range(g.h):
        for x in range(g.w):
            c = src[y][x]
            if not c:
                continue
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                nx, ny = x + dx, y + dy
                if not (0 <= nx < g.w and 0 <= ny < g.h) or not src[ny][nx]:
                    g.g[y][x] = fam0(c)
                    break


def hair_walk(g, s, x0, hw, d):
    h = s['hair']
    if h == 'bun':
        g.rect(x0, 3, hw, 4, 'hair1')
        g.rect(x0 + 1, 2, hw - 2, 1, 'hair1')
        g.rect(x0 + 5, 0, 6, 3, 'hair1')                 # 丸子（画在画布内）
        g.p(x0 + 6, 1, 'hair2'); g.p(x0 + 9, 1, 'hair2')
        g.rect(x0, 7, 2, 3, 'hair1')
        g.rect(x0 + hw - 2, 7, 2, 3, 'hair1')
        if s.get('flower'):
            g.p(x0 + hw - 3, 4, 'pink1'); g.p(x0 + hw - 4, 5, 'pink0')
    elif h == 'mushroom':
        g.rect(x0 - 1, 2, hw + 2, 5, 'hair1')
        g.rect(x0 - 1, 7, 2, 8, 'hair1')                  # 两侧片子
        g.rect(x0 + hw - 1, 7, 2, 8, 'hair1')
        g.rect(x0, 7, 3, 2, 'hair1')                      # 刘海只压眉梢
        g.rect(x0 + hw - 3, 7, 3, 2, 'hair1')
        g.rect(x0 + 2, 2, 6, 1, 'hair2')
        g.p(x0 + hw - 3, 8, 'hair2')
    elif h == 'buzz':
        g.rect(x0 + 1, 2, hw - 2, 4, 'hair1')
        g.rect(x0 + 2, 1, hw - 4, 1, 'hair1')
        g.rect(x0 + 3, 2, 4, 1, 'hair2')
    elif h == 'fluffy':
        g.rect(x0, 2, hw, 4, 'hair1')
        g.rect(x0 + 1, 1, hw - 2, 1, 'hair1')
        g.rect(x0 + 3, 1, 3, 1, 'hair2')
        g.rect(x0 + 2, 6, 4, 1, 'hair1')
        g.rect(x0 + 8, 6, 3, 1, 'hair1')
        g.rect(x0 - 1, 3, 2, 2, 'hair1')
        g.rect(x0 + hw - 1, 3, 2, 2, 'hair1')
    else:  # adult_short
        g.rect(x0 + 1, 1, hw - 2, 4, 'hair1')
        g.rect(x0, 3, 2, 3, 'hair1')
        g.rect(x0 + hw - 2, 3, 2, 3, 'hair1')
        g.rect(x0 + 4, 2, 5, 1, 'hair2')
        g.p(x0 + 2, 1, 'hair2')


def draw_char(key, d, frame):
    s = CHARS[key]
    g = Layer(32, 48)
    cx, tw = 16, s['tw']
    side = d in ('right', 'left')
    sw = ((0, 0), (1, -1), (0, 1))[frame]
    # 腿 + 鞋
    if side:
        for i, lx in enumerate((cx - 5, cx - 1)):
            dy = (sw[0] if i == 0 else sw[1])
            g.rect(lx + 2, 31 + dy, 4, 12, s['pants'])
            g.vline(lx + 5, 31 + dy, 12, s['pants1'])
            g.rect(lx + 1, 43 + dy, 7, 4, s['shoe'])
            g.hline(lx + 1, 46 + dy, 7, fam0(s['shoe']))
    else:
        for i, lx in enumerate((cx - 6, cx + 1)):
            dy = (sw[0] if i == 0 else sw[1])
            g.rect(lx, 31 + dy, 5, 12, s['pants'])
            g.vline(lx + 4 if i == 0 else lx, 31 + dy, 12, s['pants1'])
            g.rect(lx, 43 + dy, 6, 4, s['shoe'])
            g.hline(lx, 46 + dy, 6, fam0(s['shoe']))
    # 躯干
    tx, tt, th = cx - tw // 2, 17, 14
    g.rect(tx, tt, tw, th, s['top'])
    g.vline(tx, tt, th, s['top3'])
    g.vline(tx + tw - 1, tt, th, s['top1'])
    g.hline(tx, tt + th - 1, tw, s['top1'])
    # 手臂
    for i, ax in enumerate((tx - 3, tx + tw)):
        dy = sw[0] if i == 0 else sw[1]
        g.rect(ax, tt + 2 + dy, 3, 10, s['top'] if i else s['top2'])
        g.vline(ax + (2 if i == 0 else 0), tt + 2 + dy, 10, s['top1'])
        g.rect(ax, tt + 12 + dy, 3, 3, s['skin'])
    # 马甲／夹克的中缝
    if s.get('vest'):
        g.rect(cx - 4, tt + 1, 8, 7, 'white2')          # 只露胸口白 T
        g.vline(cx, tt + 8, th - 8, s['top1'])
    if s.get('jacket'):
        g.vline(cx, tt + 1, th - 2, s['top1'])
    # 红领巾
    if s['scarf']:
        g.rect(cx - 4, tt, 9, 2, 'red1')
        g.rect(cx - 1, tt + 2, 3, 3, 'red2')
    # 脖 + 头
    g.rect(cx - 2, 16, 4, 2, s['skin0'])
    hw = 16
    x0 = cx - hw // 2
    g.rect(x0, 3, hw, 12, s['skin'])
    g.rect(x0 + 1, 2, hw - 2, 1, s['skin'])
    g.rect(x0 + 1, 15, hw - 2, 1, s['skin'])
    g.vline(x0, 4, 10, s['skin2'])
    g.rect(x0 + hw - 1, 4, 1, 10, s['skin0'])
    # 五官
    if d == 'up':
        pass
    elif side:
        ex = x0 + 10
        g.rect(ex, 8, 2, 2, 'hair0')
        g.p(x0 + hw - 1, 9, s['skin0'])
        g.rect(ex + 2, 12, 3, 1, 'mouth0')
        g.p(x0 + 2, 8, s['skin0'])
    else:
        g.rect(x0 + 4, 8, 2, 2, 'hair0')
        g.rect(x0 + 10, 8, 2, 2, 'hair0')
        g.p(x0 + 7, 10, s['skin0'])
        g.rect(x0 + 6, 12, 4, 1, 'mouth0')
        g.p(x0 + 3, 11, s['skin2']); g.p(x0 + 12, 11, s['skin2'])
    hair_walk(g, s, x0, hw, d)
    if d == 'left':
        g.g = [row[::-1] for row in g.g]
    outline(g)
    return g


# ================================================================ 角色：64×64 胸像
def bust_hair(g, s):
    h = s['hair']
    if h == 'bun':                              # 丸子先画，压在头盖后
        g.rect(26, 0, 12, 7, 'hair1')
        g.rect(28, 0, 8, 2, 'hair2')
    dome = [20, 28, 34, 38, 38, 36]
    for j, w in enumerate(dome):
        g.rect(32 - w // 2, 2 + j, w, 1, 'hair1')
    g.hline(19, 5, 8, 'hair2')
    g.hline(36, 6, 5, 'hair3')
    if h in ('mushroom', 'bun'):
        for x in (15, 45):
            g.rect(x, 8, 4, 18, 'hair1')
    elif h == 'fluffy':
        for x in (16, 44):
            g.rect(x, 8, 4, 12, 'hair1')
    elif h == 'adult_short':
        for x in (16, 44):
            g.rect(x, 8, 3, 10, 'hair1')
    if h == 'mushroom':
        g.rect(16, 8, 32, 3, 'hair1')
        g.rect(17, 11, 10, 2, 'hair1')
        g.rect(37, 11, 10, 2, 'hair1')
        g.rect(14, 24, 5, 4, 'hair1')
        g.rect(45, 24, 5, 4, 'hair1')
    elif h == 'fluffy':
        for i, x in enumerate((17, 23, 29, 35, 41)):
            g.rect(x, 8, 5, 2 + (i % 2), 'hair1')
    elif h == 'buzz':
        g.rect(18, 8, 28, 1, 'hair2')
    elif h == 'bun':
        g.rect(16, 8, 8, 2, 'hair1')
        g.rect(40, 8, 8, 2, 'hair1')
        g.rect(26, 8, 4, 2, 'hair1')
    else:
        g.rect(16, 8, 6, 2, 'hair1')
        g.rect(42, 8, 6, 2, 'hair1')
        g.rect(20, 6, 3, 1, 'hair2')
    if s.get('flower'):
        g.rect(43, 5, 5, 4, 'pink1')
        g.p(42, 6, 'pink0')
        g.p(47, 8, 'pink0')


def bust_body(g, s):
    widths = [30, 36, 42, 48, 54, 58, 60, 60, 60]
    for j, w in enumerate(widths):
        g.rect(32 - w // 2, 42 + j, w, 1, s['top'])
    g.rect(2, 51, 60, 13, s['top'])
    g.vline(2, 51, 13, s['top3'])
    g.vline(61, 51, 13, s['top1'])
    g.hline(2, 63, 60, s['top1'])
    if s.get('flower'):                        # 碎花衬衫
        for i in range(16):
            x = 6 + (i * 17) % 52
            y = 48 + (i * 11) % 14
            g.p(x, y, 'pink0')
            g.p(x + 2, y + 1, 'white2')
    if s.get('vest'):                          # 工装马甲：白 T 只露胸口
        g.rect(20, 42, 24, 22, 'white2')
        g.rect(18, 42, 2, 22, s['top1'])
        g.rect(44, 42, 2, 22, s['top1'])
        g.vline(31, 42, 22, s['top1'])
    g.rect(26, 40, 12, 2, 'white2')            # 领口
    g.rect(24, 42, 3, 3, 'white2')
    g.rect(37, 42, 3, 3, 'white2')
    if s['scarf']:
        for k in range(8):
            g.rect(22 + k, 43 + k, 20 - 2 * k, 1, 'red1')
        g.rect(29, 43, 6, 3, 'red2')
        g.p(32, 47, 'red0')
    else:
        for k in range(7):
            g.rect(28 + k, 43 + k, 8 - 2 * k, 1, s['top1'])
        g.p(31, 46, 'gold1')


def draw_bust(key, mood):
    s = CHARS[key]
    g = Layer(64, 64)
    bust_body(g, s)
    g.rect(27, 34, 10, 10, s['skin0'])         # 脖
    g.rect(29, 34, 6, 10, s['skin'])
    g.rect(18, 12, 28, 26, s['skin'])          # 脸
    g.rect(20, 10, 24, 2, s['skin'])
    g.rect(20, 38, 24, 2, s['skin'])
    g.rect(16, 16, 2, 18, s['skin'])
    g.rect(46, 16, 2, 18, s['skin'])
    g.rect(18, 12, 2, 18, s['skin2'])
    g.rect(44, 14, 2, 22, s['skin0'])
    g.hline(20, 38, 24, s['skin0'])
    g.rect(15, 24, 3, 6, s['skin'])            # 耳
    g.rect(46, 24, 3, 6, s['skin'])
    for ex in (22, 36):                        # 眼
        g.rect(ex, 21, 6, 6, 'white2')
        g.rect(ex + 2, 22, 3, 5, 'hair0')
        g.p(ex + 2, 22, 'white2')
    if mood == 'angry':                        # 眉
        g.rect(21, 18, 7, 2, 'hair1')
        g.rect(36, 18, 7, 2, 'hair1')
        g.rect(21, 20, 3, 1, 'hair1')
        g.rect(40, 20, 3, 1, 'hair1')
    else:
        g.rect(21, 18, 6, 1, 'hair1')
        g.rect(37, 18, 6, 1, 'hair1')
    g.rect(31, 28, 2, 3, s['skin0'])           # 鼻
    if mood == 'calm':                         # 嘴
        g.rect(28, 33, 8, 1, 'mouth0')
    elif mood == 'smile':
        g.rect(27, 33, 10, 2, 'mouth0')
        g.p(26, 32, 'mouth1')
        g.p(37, 32, 'mouth1')
        g.rect(30, 33, 5, 1, 'white2')
    elif mood == 'angry':
        g.rect(28, 33, 8, 2, 'mouth0')
        g.rect(29, 34, 6, 1, 'mouth1')
        g.rect(14, 28, 4, 2, 'red3')
        g.rect(46, 28, 4, 2, 'red3')
    else:
        g.rect(27, 32, 10, 7, 'mouth1')
        g.rect(29, 33, 6, 5, 'mouth0')
        g.rect(30, 36, 4, 2, 'red3')
        for ex in (19, 42):
            g.rect(ex, 26, 2, 8, 'ice1')
            g.p(ex, 34, 'glass1')
    if mood in ('smile', 'cry'):
        g.rect(17, 30, 4, 2, 'pink1')
        g.rect(43, 30, 4, 2, 'pink1')
    bust_hair(g, s)
    outline(g)
    return g


# ================================================================ 道具：15 件
PROP_CELL = 48


def p_paper(g, x, y, lines=4, col='white2', head='stone1'):
    g.rect(x, y, 20, 14, col)
    g.rect(x, y, 20, 1, head)
    for i in range(lines):
        g.hline(x + 2, y + 4 + i * 3, 14 - (i % 2) * 4, 'stone1')


def p_chalk(g, x, y):                      # 搪瓷缸 8×8
    g.rect(x, y, 9, 9, 'white2')
    g.rect(x, y, 9, 1, 'white3')
    g.rect(x, y + 8, 9, 1, 'white0')
    g.rect(x + 2, y + 2, 5, 2, 'red1')
    g.rect(x + 7, y + 2, 2, 5, 'metal2')


def p_helmet(g, x, y):                      # 头盔 16×12
    g.rect(x, y + 3, 18, 8, 'red1')
    g.rect(x + 2, y, 14, 4, 'red2')
    g.rect(x + 4, y, 8, 2, 'red3')
    g.rect(x, y + 8, 18, 2, 'red0')
    g.rect(x + 2, y + 6, 12, 2, 'metal1')


def p_watermelon(g, x, y):                  # 整瓜 24×12
    g.rect(x, y + 2, 24, 10, 'green1')
    g.rect(x + 2, y, 20, 4, 'green2')
    for i in range(4):
        g.rect(x + 2 + i * 6, y + 3, 2, 8, 'green0')
    g.rect(x, y + 11, 24, 1, 'green0')


def p_melon_slice(g, x, y):                 # 切块 16×8
    g.rect(x, y + 2, 16, 6, 'red2')
    g.rect(x, y + 2, 16, 1, 'red1')
    g.rect(x, y + 7, 16, 2, 'green3')
    g.p(x + 4, y + 4, 'white1'); g.p(x + 9, y + 5, 'white1')
    g.p(x + 12, y + 4, 'white1')


def p_newspaper(g, x, y):                   # 报纸 24×10
    g.rect(x, y, 24, 10, 'white2')
    g.rect(x, y, 24, 2, 'chalk0')
    for i in range(2):
        g.hline(x + 2, y + 4 + i * 3, 12, 'stone1')
    g.rect(x + 15, y + 4, 6, 5, 'stone1')


def p_note(g, x, y):                        # 纸条 8×6
    g.rect(x, y, 9, 6, 'white2')
    g.hline(x + 1, y + 2, 6, 'stone1')
    g.hline(x + 1, y + 4, 5, 'stone1')


def p_redlist(g, x, y):                     # 红纸名单 48×34
    g.rect(x, y, 48, 34, 'red2')
    g.rect(x, y, 48, 2, 'red1')
    g.rect(x, y + 32, 48, 2, 'red1')
    for i in range(5):
        g.hline(x + 5, y + 6 + i * 5, 38 - (i % 3) * 6, 'chalk0')
    g.rect(x + 34, y + 24, 8, 6, 'red0')


def p_question(g, x, y):                    # 题纸 16×12
    g.rect(x, y, 16, 12, 'white2')
    g.rect(x, y, 16, 1, 'stone1')
    for i in range(3):
        g.hline(x + 2, y + 3 + i * 3, 12, 'stone1')
    g.p(x + 13, y + 9, 'red1')


def p_number(g, x, y):                      # 号码牌 8×10
    g.rect(x, y, 10, 12, 'white2')
    g.rect(x, y, 10, 1, 'stone1')
    g.rect(x + 2, y + 3, 2, 6, 'blue2')
    g.rect(x + 5, y + 3, 3, 2, 'blue2')
    g.rect(x + 5, y + 7, 3, 2, 'blue2')
    g.p(x + 4, y + 10, 'blue1')


def p_bin(g, x, y):                         # 垃圾桶 16×24
    g.rect(x, y + 4, 18, 20, 'metal1')
    g.rect(x, y + 4, 18, 2, 'metal2')
    g.rect(x - 1, y, 20, 4, 'metal0')
    for i in range(3):
        g.vline(x + 4 + i * 5, y + 7, 15, 'metal0')
    g.rect(x, y + 22, 18, 2, 'metal0')


def p_duty(g, x, y):                        # 值日表 24×18
    g.rect(x, y, 26, 20, 'white2')
    g.rect(x, y, 26, 3, 'blue1')
    for i in range(4):
        g.hline(x + 2, y + 6 + i * 4, 22, 'stone1')
    g.vline(x + 9, y + 4, 15, 'stone1')
    g.vline(x + 19, y + 4, 15, 'stone1')


def p_seat(g, x, y):                        # 座位表 16×12
    g.rect(x, y, 18, 14, 'white2')
    for i in range(3):
        for j in range(3):
            g.rect(x + 2 + j * 5, y + 2 + i * 4, 4, 3, 'khaki2')


def p_camera(g, x, y):                      # 相机 12×10
    g.rect(x, y + 2, 14, 8, 'metal1')
    g.rect(x + 3, y, 6, 3, 'metal2')
    g.rect(x + 4, y + 3, 6, 6, 'glass0')
    g.rect(x + 5, y + 4, 3, 3, 'glass1')
    g.rect(x + 11, y + 3, 2, 2, 'red1')


PROPS = [
    ('成绩单', lambda g, x, y: p_paper(g, x, y, 4)),
    ('家访记录本', lambda g, x, y: (p_paper(g, x, y, 3, 'white2', 'red2'),
                                g.rect(x + 1, y + 11, 18, 3, 'red1'))),
    ('搪瓷缸', p_chalk),
    ('头盔', p_helmet),
    ('冰西瓜整瓜', p_watermelon),
    ('冰西瓜切块', p_melon_slice),
    ('包瓜报纸', p_newspaper),
    ('纸条', p_note),
    ('红纸名单', p_redlist),
    ('题纸', p_question),
    ('号码牌', p_number),
    ('垃圾桶', p_bin),
    ('值日表', p_duty),
    ('座位表', p_seat),
    ('相机', p_camera),
]


# ================================================================ 拼版
def sheets():
    # 行走图：6 行（角色）× 12 列（四向 × 三帧）
    ww, wh = 32, 48
    walk = Layer(ww * 12, wh * 6)
    for r, key in enumerate(WALK_KEYS):
        col = 0
        for d in DIRS:
            for f in range(3):
                cell = draw_char(key, d, f)
                ox, oy = col * ww, r * wh
                for y in range(wh):
                    for x in range(ww):
                        if cell.g[y][x]:
                            walk.p(ox + x, oy + y, cell.g[y][x])
                col += 1
    # 胸像：5 行 × 4 表情
    bw = 64
    bust = Layer(bw * 4, bw * 5)
    for r, key in enumerate(BUST_KEYS):
        for c, mood in enumerate(MOODS):
            cell = draw_bust(key, mood)
            ox, oy = c * bw, r * bw
            for y in range(bw):
                for x in range(bw):
                    if cell.g[y][x]:
                        bust.p(ox + x, oy + y, cell.g[y][x])
    # 道具：4×4 格
    props = Layer(PROP_CELL * 4, PROP_CELL * 4)
    for i, (name, fn) in enumerate(PROPS):
        cell = Layer(PROP_CELL, PROP_CELL)
        fn(cell, 6, 8)
        ox, oy = (i % 4) * PROP_CELL, (i // 4) * PROP_CELL
        # 底边中点对齐
        for y in range(PROP_CELL):
            for x in range(PROP_CELL):
                if cell.g[y][x]:
                    props.p(ox + x, oy + y, cell.g[y][x])
    return walk, bust, props


# ================================================================ 主流程
SCENES = [
    ('L13 集训室 501', 'room501', (s501_far, s501_mid, s501_floor, s501_fore),
     ('day', 'afternoon')),
    ('L1 教室·深秋', 'classroom-autumn',
     (l1a_far, l1a_mid, l1a_floor, l1a_fore), ('day', 'dusk')),
]


def main():
    out = {}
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
            if mode == 'autumn':
                rows = lut_autumn(base)
            elif mode == 'day':
                rows = base
            else:
                rows = apply_lut(base, make_lut(mode))
            for y in range(H):
                strip[i * H + y] = rows[y]
        out['scene-%s-times-480x270.png' % prefix] = write_png(
            os.path.join(HERE, 'scene-%s-times-480x270.png' % prefix), W, H * 2, strip)

    grid = [[TRANSPARENT] * (W * 2) for _ in range(H)]
    for i, rows in enumerate(cards):
        for y in range(H):
            grid[y][i * W:(i + 1) * W] = rows[y]
    out['preview-ch2-scenes.png'] = write_png(
        os.path.join(HERE, 'preview-ch2-scenes.png'), W * 2, H, grid)

    walk, bust, props = sheets()
    out['char-ch2-walk-sheet.png'] = write_png(
        os.path.join(HERE, 'char-ch2-walk-sheet.png'), walk.w, walk.h, walk.rows())
    out['preview-char-ch2-walk-sheet.png'] = write_png(
        os.path.join(HERE, 'preview-char-ch2-walk-sheet.png'),
        walk.w * 2, walk.h * 2, scale_rows(walk.rows(), 2))
    out['char-ch2-bust-sheet.png'] = write_png(
        os.path.join(HERE, 'char-ch2-bust-sheet.png'), bust.w, bust.h, bust.rows())
    out['preview-char-ch2-bust-sheet.png'] = write_png(
        os.path.join(HERE, 'preview-char-ch2-bust-sheet.png'),
        bust.w * 2, bust.h * 2, scale_rows(bust.rows(), 2))
    out['prop-ch2-sheet.png'] = write_png(
        os.path.join(HERE, 'prop-ch2-sheet.png'), props.w, props.h, props.rows())
    out['preview-prop-ch2-sheet.png'] = write_png(
        os.path.join(HERE, 'preview-prop-ch2-sheet.png'),
        props.w * 2, props.h * 2, scale_rows(props.rows(), 2))

    for name in sorted(out):
        print('%-46s %7.1f KB' % (name, out[name] / 1024.0))


if __name__ == '__main__':
    main()
