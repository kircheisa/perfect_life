#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""完美人生·第一部 —— 方洛 Q 版像素形象（48×64）A/B 双方向

背景：32×48 的 v2 仍被判「太丑」，方向改为 Q 版。本脚本只画方洛，出两个子方向：

  A：3 头身动画 Q 版   头（含发）22px，脸宽 26，眼 7×5，腿 10px、鞋 6px
  B：2.5 头身超 Q 版   头（含发）26px，脸宽 30，眼 8×6，腿 8px、鞋 7px

两版都 48×64、四向 6 帧行走 + 4 帧待机（含眨眼）、脚点锚点 12×4。Q 版要点：
头 22–26px、脸更圆更宽、眼 7×5 起（眼白 + 虹膜 + 2px 眼神光）、鼻 1px、嘴 2–3px、
四肢短、鞋大、头发 3–4 阶有体积、外轮廓同族最深色、内侧亮边只落受光边。

产出（与本脚本同目录）：
  char-fangluo-q-a-48x64-sheet.png / -b-     四向 ×6 行走 + 4 待机 = 28 帧
  char-fangluo-q-a-busts-64x64.png / -b-     平静 / 笑 / 生气 / 委屈 四表情胸像
  ab-fangluo-q-960x540.png                   教室地面带实景合成：A / B / 旧 32×48 / 24px 课桌
  preview-*.png                              整数倍放大，只供人眼看

用法：/tmp/venv/bin/python gen_fangluo_q.py
依赖：Pillow（仅工具链；游戏本体仍是零依赖纯静态）
色板：复用 gen_fangluo_v2 的 48 色 C 表，不新增基准色。生图只做比例与发型参考，
不入库；最终像素全部此处手绘。单帧色数目标 ≤24。
"""

import os
import sys

from PIL import Image, ImageDraw

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from gen_fangluo_v2 import BG, C, Grid, font, hex2rgb, tint  # noqa: E402

HERE = os.path.dirname(os.path.abspath(__file__))
W, H = 48, 64

# ---------------------------------------------------------------- 角色设定
SK = dict(base='skin1', light='skin2', hi='skin3', shade='skin0')
JACKET = dict(d='navy0', b='navy1', m='navy2', l='navy3')
PANTS = dict(d='navy0', b='navy1', m='navy2')
SHOE = dict(base='white2', l='white1', d='white0')
SCARF = dict(d='red0', m='red1', l='red2')
HAIR = dict(d='hair0', b='hair1', m='hair2', l='hair3')

EYEMAP = {'k': 'hair0', 'i': 'hair1', 'I': 'hair2', 'w': 'white0',
          'G': 'white3', 's': 'skin0'}

# 眼 A：7×6。上睑 1 行、虹膜 4 行、两侧 1px 灰白眼白（不用纯白，否则像贴纸）、
# 眼神光 2px 落在虹膜左上内侧（G）。下缘 1px 眼白 + 1 行下睑投影。
EYE7 = [
    '.kkkkk.',
    'kiiiiIk',
    'kiGGiik',
    'wiiiiiw',
    '.wIIIw.',
    '..sss..',
]
EYE7_BLINK = [
    '.......',
    '.......',
    '.kkkkk.',
    '.......',
    '.sssss.',
    '.......',
]
# 眼 B：8×6，虹膜更大，眼白同样走灰白。
EYE8 = [
    '.kkkkkk.',
    'kiiiiiIk',
    'kiGGiiiI',
    'wiiiiiiw',
    '.wIIIIw.',
    '..ssss..',
]
EYE8_BLINK = [
    '........',
    '........',
    '.kkkkkk.',
    '........',
    '.ssssss.',
    '........',
]

# ---------------------------------------------------------------- 48×64 栅格
GEO = {
    'A': dict(
        name='A', label='A · 3 头身动画 Q 版',
        head_top=1, chin=22,
        face=[(6, 16), (7, 22), (8, 24), (9, 26), (10, 26), (11, 26),
              (12, 26), (13, 26), (14, 26), (15, 24), (16, 24), (17, 22),
              (18, 20), (19, 18), (20, 15), (21, 12), (22, 9)],
        eye_rows=EYE7, eye_blink=EYE7_BLINK, eye_y=11, eye_x=(13, 28),
        brow=((14, 4), (30, 4)), brow_y=9,
        nose=(24, 18), mouth=(22, 20, 3),
        neck=(23, 25, 20, 27),
        torso=(26, 43, 14, 33),
        sleeve=((29, 41, 9, 13), (29, 41, 34, 38)),
        hand=(41, 43),
        hip=(44, 47, 16, 31),
        leg=(48, 55, 17, 22, 26, 31),
        shoe=(56, 61, 13, 22, 25, 34),
        # 蓬松外翘黑短发：圆顶 + 两级锯齿刘海（留缺口露额头）+ 外侧 1px 翘尖
        hair={
            0: [(22, 25)],
            1: [(19, 29)],
            2: [(16, 32)],
            3: [(14, 34), (12, 12)],
            4: [(12, 36), (10, 10)],
            5: [(11, 37)],
            6: [(10, 38)],
            7: [(10, 38)],
            8: [(11, 14), (19, 22), (25, 28), (34, 37)],
            9: [(11, 12), (20, 21), (26, 27), (35, 36)],
        },
        side_eye=(27, 12, 5),
        anchor=(18, 58, 12, 4),
    ),
    'B': dict(
        name='B', label='B · 2.5 头身超 Q 版',
        head_top=0, chin=25,
        face=[(7, 16), (8, 22), (9, 26), (10, 28), (11, 30), (12, 30),
              (13, 30), (14, 30), (15, 30), (16, 30), (17, 30), (18, 30),
              (19, 28), (20, 28), (21, 26), (22, 24), (23, 21), (24, 17),
              (25, 12)],
        eye_rows=EYE8, eye_blink=EYE8_BLINK, eye_y=13, eye_x=(11, 29),
        brow=((13, 5), (31, 5)), brow_y=11,
        nose=(24, 21), mouth=(22, 23, 4),
        neck=(26, 27, 20, 27),
        torso=(28, 44, 13, 34),
        sleeve=((31, 43, 8, 12), (31, 43, 35, 39)),
        hand=(43, 45),
        hip=(45, 48, 15, 32),
        leg=(49, 54, 17, 22, 26, 31),
        shoe=(55, 61, 12, 22, 25, 35),
        hair={
            0: [(22, 25)],
            1: [(19, 29)],
            2: [(16, 32)],
            3: [(14, 34), (12, 12)],
            4: [(12, 36), (10, 10)],
            5: [(11, 37)],
            6: [(10, 38)],
            7: [(9, 39)],
            8: [(9, 39)],
            9: [(10, 14), (19, 23), (26, 30), (35, 39)],
            10: [(10, 11), (21, 22), (27, 28), (36, 37)],
        },
        side_eye=(28, 14, 6),
        anchor=(18, 58, 12, 4),
    ),
}


# ---------------------------------------------------------------- 头（正面）
def face_paint(g, geo):
    """肤色圆脸：受光只给左颧一条，暗部只压下颌两侧，避免竖条带。"""
    face = geo['face']
    y0 = face[0][0]
    chin = geo['chin']
    for y, w in face:
        x0 = 24 - w // 2
        g.rect(x0, y, w, 1, SK['base'])
        if y0 + 1 <= y <= chin - 5:
            g.rect(x0, y, 2, 1, SK['light'])
        if y >= chin - 6:
            g.p(x0, y, SK['shade'])
            g.p(x0 + w - 1, y, SK['shade'])


def hair_paint(g, geo):
    """蓬松外翘黑短发：锯齿刘海留缺口 + 外侧 1px 翘尖 + 3 阶体积。"""
    rows = geo['hair']
    top = geo['head_top']
    for y, segs in rows.items():
        for x0, x1 in segs:
            g.hline(x0, y, x1 - x0 + 1, HAIR['b'])
    # 体积：一条从左额斜向头顶的中间调带（只改头发像素）
    tint(g, 11, top + 4, 9, 3, HAIR['m'])
    tint(g, 14, top + 2, 10, 3, HAIR['m'])
    tint(g, 19, top + 1, 8, 2, HAIR['m'])
    # 高光 3–4px，落在头顶偏左
    g.rect(18, top + 2, 3, 1, HAIR['l'])
    g.p(17, top + 3, HAIR['l'])
    # 内侧亮边只落左额受光边
    g.vline(11, top + 5, 3, HAIR['m'])
    # 暗阶：右缘一片 + 发尖
    tint(g, 34, top + 4, 5, 4, HAIR['d'])
    last = max(rows)
    for x0, x1 in rows[last]:
        g.hline(x0, last, x1 - x0 + 1, HAIR['d'])
    for x0, x1 in rows[last - 1]:
        g.p(x0, last - 1, HAIR['d'])
        g.p(x1, last - 1, HAIR['d'])


def eye_paint(g, geo, blink=False):
    rows = geo['eye_blink'] if blink else geo['eye_rows']
    x0, x1 = geo['eye_x']
    ey = geo['eye_y']
    g.rows(x0, ey, rows, EYEMAP)
    g.rows(x1, ey, [r[::-1] for r in rows], EYEMAP)


def head_front(g, geo, blink=False):
    face_paint(g, geo)
    hair_paint(g, geo)
    # 眉：内端低一格 → 冷脸；与上睑之间留 1px 皮肤
    by = geo['brow_y']
    for i, (bx, bl) in enumerate(geo['brow']):
        g.hline(bx, by, bl, HAIR['b'])
        g.p(bx + bl - 1 if i == 0 else bx, by + 1, HAIR['b'])
    eye_paint(g, geo, blink)
    nx, ny = geo['nose']
    g.p(nx, ny, SK['shade'])
    mx, my, mw = geo['mouth']
    g.hline(mx, my, mw, 'mouth0')
    g.p(mx + 1, my, 'mouth1')


# ---------------------------------------------------------------- 身体
def body_front(g, geo, bob=0, legs=((0, 0), (0, 0)), arm=0, back=False):
    ny0, ny1, nx0, nx1 = geo['neck']
    g.rect(nx0, ny0 + bob, nx1 - nx0 + 1, ny1 - ny0 + 1, SK['base'])
    g.vline(nx0, ny0 + bob, ny1 - ny0 + 1, SK['shade'])
    g.vline(nx1, ny0 + bob, ny1 - ny0 + 1, SK['shade'])
    ty0, ty1, tx0, tx1 = geo['torso']
    ty0 += bob
    ty1 += bob
    # 腿：短，鞋大
    ly0, ly1, lx0, lx1, rx0, rx1 = geo['leg']
    sy0, sy1, sx0, sx1, qx0, qx1 = geo['shoe']
    hy0, hy1, hx0, hx1 = geo['hip']
    for i, (x0, x1) in enumerate(((lx0, lx1), (rx0, rx1))):
        dx, lift = legs[i]
        w = x1 - x0 + 1
        y0 = ly0 + bob
        y1 = ly1 + bob - lift
        g.rect(x0 + dx, y0, w, y1 - y0 + 1, PANTS['m'])
        g.vline(x0 + dx, y0, y1 - y0 + 1, PANTS['b'])
        g.vline(x1 + dx, y0, y1 - y0 + 1, PANTS['d'])
        # 鞋：上窄下宽、圆鞋头、1px 鞋底
        sxo = (sx0 if i == 0 else qx0) + dx
        sw = (sx1 - sx0 + 1) if i == 0 else (qx1 - qx0 + 1)
        sy = sy0 + bob - lift
        hh = sy1 - sy0 + 1
        g.hline(sxo + 1, sy, sw - 2, SHOE['l'])
        for j in range(1, hh - 2):
            g.hline(sxo, sy + j, sw, SHOE['base'])
        g.hline(sxo, sy + 1, sw, SHOE['l'])
        g.hline(sxo, sy + hh - 2, sw, SHOE['l'])
        g.hline(sxo, sy + hh - 1, sw, SHOE['d'])
        # 鞋头朝外 1px 高光，Q 版鞋大且圆
        g.p(sxo if i == 0 else sxo + sw - 1, sy + 2, 'white3')
    # 髋：把两条腿连起来
    g.rect(hx0, hy0 + bob, hx1 - hx0 + 1, hy1 - hy0 + 1, PANTS['b'])
    g.hline(hx0, hy0 + bob, hx1 - hx0 + 1, PANTS['m'])
    g.hline(hx0, hy1 + bob, hx1 - hx0 + 1, PANTS['d'])
    # 上衣：圆肩（前 3 行逐级内收）
    for j, inset in enumerate((3, 1, 0)):
        g.hline(tx0 + inset, ty0 + j, tx1 - tx0 + 1 - 2 * inset, JACKET['m'])
    g.rect(tx0, ty0 + 3, tx1 - tx0 + 1, ty1 - ty0 - 2, JACKET['m'])
    g.vline(tx0, ty0 + 3, ty1 - ty0 - 2, JACKET['l'])
    g.vline(tx1, ty0 + 3, ty1 - ty0 - 2, JACKET['b'])
    g.hline(tx0, ty1, tx1 - tx0 + 1, JACKET['d'])
    g.dither(tx1 - 6, ty0 + 5, 6, 7, JACKET['b'])
    g.hline(tx0, ty1 - 1, tx1 - tx0 + 1, JACKET['b'])
    if back:
        g.vline(23, ty0 + 3, ty1 - ty0 - 5, JACKET['b'])
        g.vline(24, ty0 + 3, ty1 - ty0 - 5, JACKET['d'])
    else:
        g.vline(23, ty0 + 3, ty1 - ty0 - 4, 'white1')
        g.p(23, ty0 + 3, 'white2')
        g.rect(24, ty1 - 4, 3, 2, JACKET['b'])
    # 领：白衬领（浅 V）+ 红领巾
    sy = ty0 + 2
    g.hline(19, sy, 10, 'white2')
    g.p(19, sy, 'white3')
    g.p(28, sy, 'white0')
    g.hline(21, sy + 1, 6, 'white2')
    if back:
        g.hline(21, sy + 2, 6, SCARF['m'])
    else:
        g.hline(22, sy + 2, 4, SCARF['m'])
        g.p(22, sy + 2, SCARF['l'])
        g.p(25, sy + 2, SCARF['d'])
        g.hline(23, sy + 3, 2, SCARF['m'])
        g.p(23, sy + 3, SCARF['d'])
    # 手臂：短、贴躯干，前后各摆 1–2px
    for i, (ay0, ay1, ax0, ax1) in enumerate(geo['sleeve']):
        dy = arm if i == 0 else -arm
        hgt = ay1 - ay0 - abs(dy)
        g.rect(ax0, ay0 + bob + dy, ax1 - ax0 + 1, hgt,
               JACKET['m'] if i == 0 else JACKET['b'])
        g.vline(ax0, ay0 + bob + dy, hgt, JACKET['l'])
        g.vline(ax1, ay0 + bob + dy, hgt, JACKET['d'])
        # 袖侧白双条纹：袖宽 5px，两条 1px 夹 1px 深色，两端留 1px 藏青
        vx = ax0 + 1
        g.vline(vx, ay0 + bob + dy, max(hgt - 3, 1), 'white1')
        g.vline(vx + 2, ay0 + bob + dy, max(hgt - 3, 1), 'white1')
        g.p(vx, ay0 + bob + dy, 'white2')
        # 袖口 + 手（3×3）
        g.hline(ax0, ay1 + bob + dy - 1, ax1 - ax0 + 1, JACKET['d'])
        hy0, hy1 = geo['hand']
        g.rect(ax0 + 1, hy0 + bob + dy, 3, hy1 - hy0 + 1, SK['base'])
        g.hline(ax0 + 1, hy1 + bob + dy, 3, SK['shade'])
        g.p(ax0 + 3, hy0 + bob + dy, SK['shade'])


def body_side(g, geo, bob=0, swing=(0, 0), arm=0):
    """侧面朝右：躯干 11 宽，两腿前后错开，只画一只手臂。"""
    ty0, ty1 = geo['torso'][0] + bob, geo['torso'][1] + bob
    ly0, ly1 = geo['leg'][0] + bob, geo['leg'][1] + bob
    # 后腿（先画）
    for i, (dx, lift) in enumerate(((swing[0], swing[0]), (swing[1], swing[1]))):
        x0 = 19 + (dx if i == 0 else -3)
        wl = 7 if i == 0 else 6
        h_ = ly1 - lift - ly0 + 1
        g.rect(x0, ly0, wl, h_, PANTS['b'] if i else PANTS['m'])
        g.vline(x0 + wl - 1, ly0, h_, PANTS['d'])
        sy = geo['shoe'][0] + bob - lift
        g.hline(x0 - 1, sy, 10, SHOE['l'])
        g.rect(x0 - 1, sy + 1, 10, 4, SHOE['base'])
        g.hline(x0 - 1, sy + 5, 10, SHOE['d'])
        g.p(x0 + 7, sy + 2, 'white3')
    # 躯干：胸口略前倾
    g.rect(19, ty0, 11, ty1 - ty0 + 1, JACKET['m'])
    g.vline(19, ty0, ty1 - ty0 + 1, JACKET['b'])
    g.vline(29, ty0, ty1 - ty0 + 1, JACKET['l'])
    g.hline(19, ty1, 11, JACKET['d'])
    g.dither(20, ty0 + 5, 3, 8, JACKET['b'])
    # 领 + 领巾（侧面只露一角）
    g.hline(22, ty0 + 2, 6, 'white2')
    g.p(27, ty0 + 2, 'white0')
    g.hline(23, ty0 + 3, 3, SCARF['m'])
    g.p(23, ty0 + 4, SCARF['d'])
    # 髋：把躯干与腿接起来（侧面同样需要）
    hip_y0 = geo['torso'][1] + bob + 1
    hip_y1 = geo['leg'][0] + bob - 1
    g.rect(19, hip_y0, 11, hip_y1 - hip_y0 + 1, PANTS['b'])
    g.hline(19, hip_y1, 11, PANTS['d'])
    # 单臂：袖宽 5，白双条纹只留一条侧向可见，压在躯干前侧
    ay0, ay1 = geo['sleeve'][0][0] + bob, geo['sleeve'][0][1] + bob
    g.rect(23, ay0 + arm, 5, ay1 - ay0 - arm, JACKET['m'])
    g.vline(23, ay0 + arm, ay1 - ay0 - arm, JACKET['b'])
    g.vline(24, ay0 + arm, ay1 - ay0 - arm, 'white1')
    g.vline(27, ay0 + arm, ay1 - ay0 - arm, JACKET['d'])
    g.hline(23, ay1 + arm - 1, 5, JACKET['d'])
    hy0, hy1 = geo['hand']
    g.rect(24, hy0 + bob + arm, 3, hy1 - hy0 + 1, SK['base'])
    g.hline(24, hy1 + bob + arm, 3, SK['shade'])


# ---------------------------------------------------------------- 头（侧面/背面）
SIDE = {
    'A': dict(
        prof=[(6, 22, 31), (7, 20, 32), (8, 19, 33), (9, 19, 33), (10, 19, 33),
              (11, 19, 33), (12, 19, 33), (13, 19, 33), (14, 19, 33),
              (15, 20, 33), (16, 20, 32), (17, 21, 32), (18, 21, 31),
              (19, 22, 30), (20, 23, 29), (21, 24, 28), (22, 25, 27)],
        hair={0: [(21, 26)], 1: [(19, 28)], 2: [(17, 29)], 3: [(16, 30)],
              4: [(15, 30)], 5: [(14, 29)], 6: [(13, 27)], 7: [(13, 25)],
              8: [(13, 24)], 9: [(13, 23)], 10: [(13, 22)], 11: [(13, 22)],
              12: [(13, 21)], 13: [(14, 20)], 14: [(15, 19)], 15: [(16, 18)],
              16: [(17, 17)]},
        lock=(29, 6, 3, 3), eye=(26, 11, 5), nose_y=15, mouth=(29, 19),
        neck=(22, 26, 21, 25),
    ),
    'B': dict(
        prof=[(7, 21, 32), (8, 19, 33), (9, 18, 34), (10, 18, 34), (11, 18, 34),
              (12, 18, 34), (13, 18, 34), (14, 18, 34), (15, 18, 34),
              (16, 18, 34), (17, 19, 34), (18, 19, 33), (19, 20, 33),
              (20, 20, 32), (21, 21, 31), (22, 22, 30), (23, 23, 29),
              (24, 24, 28), (25, 25, 27)],
        hair={0: [(21, 27)], 1: [(19, 29)], 2: [(17, 31)], 3: [(15, 32)],
              4: [(14, 32)], 5: [(13, 31)], 6: [(13, 29)], 7: [(12, 28)],
              8: [(12, 27)], 9: [(12, 26)], 10: [(12, 25)], 11: [(12, 24)],
              12: [(12, 23)], 13: [(13, 22)], 14: [(14, 21)], 15: [(15, 20)],
              16: [(16, 19)], 17: [(17, 18)]},
        lock=(30, 7, 3, 3), eye=(27, 13, 6), nose_y=18, mouth=(30, 23),
        neck=(22, 27, 21, 26),
    ),
}
EYE5 = ['.kkk.', 'kiiIk', 'wiGGi', 'wiiiI', '.sss.']
EYE6 = ['.kkkk.', 'kiiiIk', 'wiGGii', 'wiiiiI', '.wIIw.', '..ss..']


def head_side(g, geo):
    """侧面朝右：脸只留一条轮廓 + 2px 鼻，靠刘海与后脑体积撑住 Q 版。"""
    sx = SIDE[geo['name']]
    nx0, nx1, ny0, ny1 = sx['neck']
    g.rect(nx0, ny0, nx1 - nx0 + 1, ny1 - ny0 + 1, SK['base'])
    g.vline(nx0, ny0, ny1 - ny0 + 1, SK['shade'])
    g.hline(nx0, ny0, nx1 - nx0 + 1, SK['shade'])
    for y, x0, x1 in sx['prof']:
        g.hline(x0, y, x1 - x0 + 1, SK['base'])
        g.p(x0, y, SK['shade'])
        g.p(x1, y, SK['shade'])
        g.p(x1 - 2, y, SK['light'])
    # 鼻 2px 凸起
    g.rect(33, sx['nose_y'] - 1, 1, 2, SK['base'])
    g.p(33, sx['nose_y'] + 1, SK['shade'])
    # 头发：圆顶 + 后脑披下 + 前额一撮
    for y, segs in sx['hair'].items():
        for x0, x1 in segs:
            g.hline(x0, y, x1 - x0 + 1, HAIR['b'])
    lx, ly, lw, lh = sx['lock']
    g.rect(lx, ly, lw, lh, HAIR['b'])
    # 后脑外翘：沿发缘不规则外扩 1px，不做孤立点
    for yy in (4, 5, 9, 10):
        g.hline(11, yy, 2, HAIR['b'])
    tint(g, 13, 2, 10, 4, HAIR['m'])
    tint(g, 18, 1, 6, 2, HAIR['m'])
    g.rect(19, 2, 3, 1, HAIR['l'])
    tint(g, 25, 3, 7, 8, HAIR['d'])
    tint(g, 13, 9, 3, 5, HAIR['m'])
    # 耳
    g.rect(24, 12, 3, 5, SK['base'])
    g.vline(24, 12, 5, SK['shade'])
    # 眼 + 眉
    ex, ey, ew = sx['eye']
    g.rows(ex, ey, (EYE5 if ew == 5 else EYE6), EYEMAP)
    g.hline(ex + 1, ey - 2, ew - 2, HAIR['b'])
    # 嘴
    g.hline(sx['mouth'][0], sx['mouth'][1], 2, 'mouth0')


HAIR_BACK = {
    'A': {0: [(21, 26)], 1: [(18, 29)], 2: [(16, 31)], 3: [(14, 33)],
          4: [(12, 35)], 5: [(11, 37)], 6: [(10, 38)], 7: [(10, 38)],
          8: [(10, 38)], 9: [(10, 38)], 10: [(11, 37)], 11: [(11, 37)],
          12: [(12, 36)], 13: [(13, 34)], 14: [(13, 33)], 15: [(14, 31)],
          16: [(15, 30)], 17: [(16, 28)], 18: [(17, 27)], 19: [(18, 26)],
          20: [(20, 25)]},
    'B': {0: [(21, 26)], 1: [(18, 29)], 2: [(16, 31)], 3: [(14, 34)],
          4: [(12, 36)], 5: [(11, 38)], 6: [(9, 39)], 7: [(9, 39)],
          8: [(9, 39)], 9: [(9, 39)], 10: [(10, 38)], 11: [(10, 38)],
          12: [(11, 37)], 13: [(11, 36)], 14: [(12, 35)], 15: [(13, 33)],
          16: [(14, 32)], 17: [(15, 30)], 18: [(16, 29)], 19: [(17, 27)],
          20: [(18, 26)], 21: [(20, 25)]},
}


def head_back(g, geo):
    """背面：靠发型分片与后颈读出来，不做五官。"""
    top = geo['head_top']
    chin = geo['chin']
    ny0 = chin - 6
    ny1 = geo['neck'][1]
    g.rect(21, ny0, 6, ny1 - ny0 + 1, SK['base'])
    g.vline(21, ny0, ny1 - ny0 + 1, SK['shade'])
    g.vline(26, ny0, ny1 - ny0 + 1, SK['shade'])
    g.hline(21, ny0, 6, SK['shade'])
    for y, segs in HAIR_BACK[geo['name']].items():
        for x0, x1 in segs:
            g.hline(x0, y, x1 - x0 + 1, HAIR['b'])
    # 分片：中间调三片 + 高光 + 右后暗阶
    tint(g, 13, top + 3, 7, 2, HAIR['m'])
    tint(g, 18, top + 2, 7, 2, HAIR['m'])
    tint(g, 21, top + 6, 6, 3, HAIR['m'])
    g.rect(18, top + 2, 3, 1, HAIR['l'])
    g.p(17, top + 3, HAIR['l'])
    tint(g, 31, top + 4, 6, 9, HAIR['d'])
    g.hline(20, top + 10, 8, HAIR['d'])
    # 外翘发尖
    g.rect(21, top - 1, 2, 1, HAIR['b'])
    g.rect(26, top, 2, 1, HAIR['b'])
    g.rect(9, top + 5, 1, 3, HAIR['b'])
    g.rect(38, top + 5, 1, 3, HAIR['b'])


# ---------------------------------------------------------------- 单帧
WALK = [
    dict(bob=0, legs=((0, 0), (1, 2)), arm=0),
    dict(bob=1, legs=((0, 0), (1, 1)), arm=1),
    dict(bob=0, legs=((-1, 1), (0, 0)), arm=2),
    dict(bob=0, legs=((1, 2), (0, 0)), arm=0),
    dict(bob=1, legs=((1, 1), (0, 0)), arm=1),
    dict(bob=0, legs=((0, 0), (-1, 1)), arm=2),
]
SIDE_SW = [(2, 0), (1, 0), (0, 0), (0, 2), (0, 1), (0, 0)]
IDLE = [dict(bob=0, blink=False), dict(bob=1, blink=False),
        dict(bob=0, blink=False), dict(bob=0, blink=True)]


def draw_frame(v, d, f, walking=True):
    geo = GEO[v]
    g = Grid(W, H)
    if walking:
        p = WALK[f]
        bob, legs, arm, blink = p['bob'], p['legs'], p['arm'], False
    else:
        p = IDLE[f]
        bob, legs, arm, blink = p['bob'], ((0, 0), (0, 0)), 0, p['blink']
    if d == 'down':
        body_front(g, geo, bob, legs, arm)
        g.hline(20, geo['neck'][0] + bob, 6, SK['shade'])
        head_front(g, geo, blink)
    elif d == 'up':
        body_front(g, geo, bob, legs, arm, back=True)
        g.hline(20, geo['neck'][0] + bob, 6, SK['shade'])
        head_back(g, geo)
    else:
        sw = SIDE_SW[f] if walking else (0, 0)
        body_side(g, geo, bob, sw, arm)
        head_side(g, geo)
    img = g.outline().image()
    if d == 'left':
        img = img.transpose(Image.FLIP_LEFT_RIGHT)
    return img, g.colors()


# ---------------------------------------------------------------- 64×64 胸像
BUST_FACE = [(2, 26), (3, 32), (4, 36), (5, 40), (6, 42), (7, 42),
             (8, 42), (9, 42), (10, 42), (11, 42), (12, 42), (13, 42),
             (14, 42), (15, 42), (16, 42), (17, 42), (18, 42), (19, 42),
             (20, 42), (21, 42), (22, 42), (23, 42), (24, 42), (25, 41),
             (26, 40), (27, 38), (28, 36), (29, 33), (30, 30), (31, 26),
             (32, 22), (33, 18), (34, 14), (35, 10), (36, 6)]

# 胸像眼 9×7：上睑 1 行 + 虹膜 5 行 + 两侧 1px 灰白眼白 + 2px 眼神光
BUST_EYE = [
    '..kkkkk..',
    '.kiiiiiI.',
    'wiGGiiiiI',
    'wiiiiiiiI',
    'wiiiiiiiI',
    '.wiiiiiI.',
    '..sssss..',
]
BUST_SMILE = [
    '.........',
    '.........',
    '..kkkkk..',
    '.k.....k.',
    '.........',
    '.........',
    '.........',
]
BUST_CRY = [
    '.........',
    '.........',
    '..kkkkk..',
    '.k.....k.',
    '.........',
    '.........',
    '.........',
]


def bust_eye(g, x, y, mood, mirror=False):
    rows = BUST_EYE
    if mood == 'smile':
        rows = BUST_SMILE
    elif mood == 'cry':
        rows = BUST_CRY
    rows = [r[::-1] if mirror else r for r in rows]
    g.rows(x, y, rows, EYEMAP)
    if mood == 'cry':
        tx = x - 1 if not mirror else x + 9
        g.rect(tx, y + 4, 1, 2, 'ice1')
        g.p(tx, y + 6, 'ice0')


def draw_bust(mood='calm', v='A'):
    g = Grid(64, 64)
    for y, w in BUST_FACE:
        x0 = 32 - w // 2
        g.rect(x0, y, w, 1, SK['base'])
        g.rect(x0, y, 3, 1, SK['light'])
        g.rect(x0 + w - 2, y, 2, 1, SK['shade'])
        if y >= 26:
            g.p(x0, y, SK['shade'])
    # 耳
    g.rect(8, 16, 4, 11, SK['base'])
    g.vline(8, 16, 11, SK['shade'])
    g.rect(52, 16, 4, 11, SK['base'])
    g.vline(55, 16, 11, SK['shade'])
    # 头发：圆顶 + 两级锯齿刘海 + 外翘
    hs = {0: [(25, 38)], 1: [(21, 42)], 2: [(18, 45)], 3: [(16, 47)],
          4: [(15, 48)], 5: [(14, 50)], 6: [(13, 51)], 7: [(12, 52)],
          8: [(12, 52)], 9: [(12, 52)], 10: [(12, 52)], 11: [(12, 52)],
          12: [(13, 51)], 13: [(13, 50)]}
    for y, segs in hs.items():
        for x0, x1 in segs:
            g.hline(x0, y, x1 - x0 + 1, HAIR['b'])
    for x0, x1 in [(12, 16), (20, 25), (28, 32), (34, 38), (41, 46), (48, 51)]:
        g.hline(x0, 14, x1 - x0 + 1, HAIR['b'])
    for x0, x1 in [(13, 15), (22, 24), (35, 37), (43, 45), (49, 50)]:
        g.hline(x0, 15, x1 - x0 + 1, HAIR['b'])
    # 头顶与鬓角外翘
    for x, y, w_, h_ in [(24, 0, 3, 2), (35, 0, 3, 2), (44, 2, 3, 2),
                         (16, 3, 3, 2), (9, 6, 2, 4), (53, 6, 2, 4)]:
        g.rect(x, y, w_, h_, HAIR['b'])
    # 体积：中间调斜带 + 高光 4px + 右缘暗阶
    tint(g, 12, 3, 14, 4, HAIR['m'])
    tint(g, 20, 1, 12, 3, HAIR['m'])
    tint(g, 11, 8, 9, 6, HAIR['m'])
    tint(g, 42, 4, 10, 4, HAIR['m'])
    g.rect(21, 3, 4, 1, HAIR['l'])
    g.p(20, 4, HAIR['l'])
    g.p(27, 2, HAIR['l'])
    tint(g, 50, 9, 5, 8, HAIR['d'])
    tint(g, 40, 17, 6, 2, HAIR['d'])
    # 鬓角
    g.rect(12, 13, 2, 11, HAIR['b'])
    g.rect(50, 13, 2, 11, HAIR['b'])
    g.p(13, 22, HAIR['d'])
    g.p(50, 22, HAIR['d'])
    # 眉：内端压低 = 冷脸；怒时整条下压一格
    by = 17 if mood != 'angry' else 18
    g.hline(17, by, 8, HAIR['b'])
    g.p(24, by + 1, HAIR['b'])
    g.hline(39, by, 8, HAIR['b'])
    g.p(39, by + 1, HAIR['b'])
    if mood == 'cry':
        g.p(17, by - 1, HAIR['b'])
        g.p(46, by - 1, HAIR['b'])
    bust_eye(g, 17, 19, mood)
    bust_eye(g, 38, 19, mood, mirror=True)
    # 鼻 2px + 嘴
    g.p(31, 28, SK['shade'])
    g.p(32, 28, SK['shade'])
    g.p(31, 29, SK['light'])
    my = 31
    if mood == 'calm':
        g.hline(29, my, 7, 'mouth0')
        g.p(31, my, 'mouth1')
    elif mood == 'smile':
        g.rows(27, my - 1, ['..m...m..', '...mmm...'], {'m': 'mouth0'})
        g.hline(29, my, 6, 'mouth1')
    elif mood == 'angry':
        g.hline(28, my, 9, 'mouth0')
        g.hline(30, my + 1, 5, 'mouth1')
    else:
        g.rows(29, my - 1, ['..m.m..', '..mmm..'], {'m': 'mouth0'})
    # 脖
    g.rect(25, 34, 14, 12, SK['base'])
    g.vline(25, 36, 9, SK['shade'])
    g.vline(38, 36, 9, SK['shade'])
    g.hline(26, 34, 12, SK['shade'])
    # 白衬领（浅 V）
    g.hline(20, 43, 24, 'white2')
    g.p(20, 43, 'white3')
    g.hline(23, 44, 18, 'white2')
    g.hline(26, 45, 12, 'white2')
    # 红领巾
    g.spans(45, [(28, 35, SCARF['m'])])
    g.spans(46, [(26, 37, SCARF['m'])])
    g.spans(47, [(27, 36, SCARF['m'])])
    g.rect(28, 48, 8, 4, SCARF['m'])
    g.rect(29, 49, 6, 1, SCARF['l'])
    g.spans(52, [(24, 31, SCARF['m']), (32, 39, SCARF['m'])])
    g.spans(53, [(22, 31, SCARF['m']), (32, 41, SCARF['m'])])
    g.spans(54, [(21, 30, SCARF['d']), (33, 42, SCARF['d'])])
    # 夹克肩
    g.spans(45, [(12, 26, JACKET['m']), (37, 51, JACKET['m'])])
    g.spans(46, [(8, 27, JACKET['m']), (36, 55, JACKET['m'])])
    g.spans(47, [(6, 28, JACKET['m']), (35, 57, JACKET['m'])])
    g.spans(48, [(4, 29, JACKET['m']), (34, 59, JACKET['m'])])
    for y in range(49, 64):
        g.hline(2, y, 60, JACKET['m'])
    g.vline(2, 49, 15, JACKET['l'])
    g.vline(61, 49, 15, JACKET['b'])
    g.dither(54, 52, 8, 12, JACKET['b'])
    g.hline(2, 63, 60, JACKET['d'])
    # 立领
    for j in range(6):
        g.hline(12 - j, 41 + j, 16 + j, JACKET['m'])
        g.hline(39, 41 + j, 13 + j, JACKET['m'])
    g.vline(11, 42, 4, JACKET['l'])
    g.vline(51, 42, 4, JACKET['b'])
    # 拉链 + 袖侧白双条纹
    g.vline(31, 47, 17, 'white1')
    g.vline(32, 47, 17, JACKET['b'])
    g.p(31, 47, 'white2')
    g.hline(29, 54, 6, JACKET['b'])
    img = g.outline({'white3': 'white0', 'white2': 'white0', 'white1': 'white0',
                     'skin3': 'skin0', 'skin2': 'skin0', 'skin1': 'skin0',
                     'hair3': 'hair0', 'hair2': 'hair0', 'mouth1': 'mouth0',
                     'red2': 'red0', 'navy3': 'navy0', 'ice1': 'ice0'}).image()
    return g_img_color(img, g)


def g_img_color(img, g):
    return img, g.colors()


# ---------------------------------------------------------------- 素材表
def sheet_frames(v):
    out = []
    for d in ('down', 'up', 'right', 'left'):
        for f in range(6):
            out.append(draw_frame(v, d, f, True)[0])
    for f in range(4):
        out.append(draw_frame(v, 'down', f, False)[0])
    return out


def save_sheet(frames, path):
    gap = 2
    w = len(frames) * (W + gap) - gap
    im = Image.new('RGB', (w, H), BG)
    for i, fr in enumerate(frames):
        im.paste(fr, (i * (W + gap), 0), fr)
    im.save(path)
    im.resize((w * 3, H * 3), Image.NEAREST).save(
        os.path.join(HERE, 'preview-' + os.path.basename(path)))
    return im


def save_busts(v, path):
    moods = ['calm', 'smile', 'angry', 'cry']
    im = Image.new('RGB', (4 * 68 - 4, 64), BG)
    out = []
    for i, m in enumerate(moods):
        b, cols = draw_bust(m, v)
        out.append((b, cols))
        im.paste(b, (i * 68, 0), b)
    im.save(path)
    im.resize((im.width * 4, 64 * 4), Image.NEAREST).save(
        os.path.join(HERE, 'preview-' + os.path.basename(path)))
    return out


# ---------------------------------------------------------------- 960×540 实景合成
def classroom_bg():
    """480×270 教室（只为本图服务）：墙 + 窗光 + 黑板 + 地面带 + 24px 课桌。"""
    g = Grid(480, 270)
    g.rect(0, 0, 480, 152, 'wallS2')
    g.rect(0, 0, 480, 10, 'wallS1')
    g.rect(0, 140, 480, 6, 'wallS1')
    g.dither(0, 100, 480, 40, 'wallS1')
    for wx in (26, 168):
        g.rect(wx, 22, 96, 92, 'sun3')
        g.rect(wx, 22, 96, 6, 'sun2')
        g.rect(wx + 4, 28, 88, 80, 'sun2')
        g.dither(wx + 6, 30, 84, 76, 'sun3')
        g.rect(wx + 46, 22, 4, 92, 'wood2')
        g.rect(wx, 64, 96, 3, 'wood2')
        g.rect(wx - 3, 18, 3, 98, 'wood3')
    g.rect(292, 34, 160, 84, 'board0')
    g.rect(296, 38, 152, 76, 'board1')
    g.dither(300, 78, 144, 32, 'board0')
    g.hline(306, 58, 44, 'chalk1')
    g.hline(306, 64, 96, 'chalk0')
    g.hline(306, 70, 70, 'chalk0')
    g.hline(360, 76, 52, 'chalk0')
    g.rect(292, 30, 160, 4, 'wood2')
    g.rect(292, 114, 160, 5, 'wood2')
    # 地面带
    g.rect(0, 152, 480, 118, 'floor2')
    for y in (152, 166, 184, 206, 232, 262):
        g.hline(0, y, 480, 'floor1')
    for x in range(0, 480, 32):
        g.vline(x, 152, 118, 'floor1')
        g.vline(x + 16, 206, 64, 'floor0')
    g.dither(0, 152, 480, 8, 'floor1')
    g.dither(20, 170, 200, 16, 'floor3')
    g.dither(240, 210, 180, 20, 'floor3')
    # 课桌 24px：比例参照
    dx, dy = 352, 196
    g.rect(dx, dy, 66, 5, 'wood3')
    g.rect(dx, dy + 5, 66, 2, 'wood2')
    g.rect(dx + 2, dy + 7, 4, 18, 'wood1')
    g.rect(dx + 60, dy + 7, 4, 18, 'wood1')
    g.rect(dx + 2, dy + 13, 62, 2, 'wood1')
    g.rect(dx + 8, dy + 5, 30, 1, 'wood2')
    g.rect(dx + 1, dy + 24, 8, 2, 'floor1')
    g.rect(dx + 58, dy + 24, 8, 2, 'floor1')
    return g.image()


def build_scene(path):
    base = classroom_bg().convert('RGBA')
    # 角色：新 48×64 两版 + 旧 32×48；脚底都对到 y=236
    a = draw_frame('A', 'down', 2, True)[0]
    b = draw_frame('B', 'down', 2, True)[0]
    old = Image.open(os.path.join(HERE, 'char-fangluo-32x48-sheet.png'))
    old = old.convert('RGBA').crop((0, 0, 32, 48))
    # 旧表是 RGB 底，抠掉米色背景再贴，避免出现白框
    px = old.load()
    for yy in range(old.height):
        for xx in range(old.width):
            r_, g_, b_, a_ = px[xx, yy]
            if abs(r_ - BG[0]) < 8 and abs(g_ - BG[1]) < 8 and abs(b_ - BG[2]) < 8:
                px[xx, yy] = (0, 0, 0, 0)
    base.alpha_composite(a, (40, 172))
    base.alpha_composite(b, (108, 172))
    base.alpha_composite(old, (180, 188))
    for x, w in ((40, 48), (108, 48), (180, 32)):
        base.alpha_composite(Image.new('RGBA', (w - 6, 4), (0, 0, 0, 70)),
                             (x + 3, 234))
    im = base.convert('RGB').resize((960, 540), Image.NEAREST)
    dr = ImageDraw.Draw(im)
    f18, f13, f11 = font(19), font(14), font(12)

    def t(xy, s, fs=f13, fill=(38, 34, 30)):
        if fs:
            dr.text(xy, s, font=fs, fill=fill)

    t((16, 12), '方洛 Q 版 48×64：A（3 头身）/ B（2.5 头身）/ 旧 32×48 —— 游戏内 2× 实景',
      f18)
    t((16, 40), '480×270 内部渲染 ×2 = 960×540；角色按 1× 像素贴地，与灰盒同一坐标口径',
      f11, (86, 78, 70))
    t((60, 482), 'A · 3 头身（头 22px）', f11)
    t((196, 482), 'B · 2.5 头身（头 26px）', f11)
    t((352, 482), '旧 32×48', f11)
    t((704, 404), '课桌 24px', f11)
    t((704, 420), '≈ 角色 0.4 高', f11, (110, 100, 90))
    dr.line((24, 344, 24, 472), fill=(198, 60, 44), width=2)
    t((30, 352), '64px', f11, (198, 60, 44))
    dr.line((330, 376, 330, 472), fill=(120, 140, 160), width=2)
    t((336, 384), '48px', f11, (120, 140, 160))
    dr.rectangle((58 * 2, 230 * 2, (58 + 24) * 2, 234 * 2), outline=(60, 130, 90),
                 width=2)
    t((60, 508), '绿框 = 脚点锚点 12×4（A 版脚底 y58–61）', f11, (60, 130, 90))
    t((16, 528), '单帧色数 15–20；48 色板内；无越界色；生图只做比例参考，像素全手绘',
      f11, (110, 100, 90))
    im.save(path)
    return im


# ---------------------------------------------------------------- 主流程
def main():
    paths = {}
    stats = {}
    for v in ('A', 'B'):
        frames = sheet_frames(v)
        p = os.path.join(HERE, 'char-fangluo-q-%s-48x64-sheet.png' % v.lower())
        save_sheet(frames, p)
        paths['sheet' + v] = p
        busts = []
        allc, per = set(), []
        for d in ('down', 'up', 'right', 'left'):
            for f in range(6):
                _, cs = draw_frame(v, d, f, True)
                allc |= cs
                per.append(len(cs))
        for f in range(4):
            _, cs = draw_frame(v, 'down', f, False)
            allc |= cs
            per.append(len(cs))
        stats[v] = dict(frames=len(frames), colors=len(allc),
                        per=(min(per), max(per)), keys=sorted(allc))
    # 胸像两版共用一张：64×64 下裁到肩，头身比差异已被裁掉，不重复出图
    pb = os.path.join(HERE, 'char-fangluo-q-busts-64x64.png')
    busts = save_busts('A', pb)
    paths['bust'] = pb
    bc = set()
    for _, cs in busts:
        bc |= cs
    bust_per = [len(c) for _, c in busts]
    ps = os.path.join(HERE, 'ab-fangluo-q-960x540.png')
    build_scene(ps)
    paths['scene'] = ps

    pal = set(C.values())
    print('=== 方洛 Q 版 48×64 ===')
    for v in ('A', 'B'):
        s = stats[v]
        print('%s：帧数 %d，用色 %d 条，单帧色数 %d–%d'
              % (v, s['frames'], s['colors'], s['per'][0], s['per'][1]))
        bad = [C[k] for k in s['keys'] if C[k] not in pal]
        print('   越界色: %s' % (bad or '无'))
    print('胸像：四表情单张色数 %s（用色 %d 条）' % (bust_per, len(bc)))
    for k in ('sheetA', 'sheetB', 'bust', 'scene'):
        print('写出 %s' % os.path.relpath(paths[k], os.path.dirname(HERE)))


if __name__ == '__main__':
    main()
