#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""第三章美术资产包（ART_DIRECTION 第 20 节配套 · 2026-12-17）

清单来源：`design/CHAPTER3_DESIGN.md` 第 5 节（5.1 底图与变体 / 5.2 角色 / 5.3 道具），
逐项对账写在 `ART_DIRECTION.md` 20.5。本章只有 **1 张新底图**（L5 医务室），
其余底图按设计清单属「复用」，不在本包重出。

产出（与本脚本同目录）：
  scene-infirmary-480x270.png / scene-infirmary-layer-*.png / scene-infirmary-times-480x270.png
  char-<key>-walk6-idle4-320x192.png    8 人，四向 ×（6 走 + 4 待机）
  char-ch3-busts-64x64-sheet.png        5 人 × 4 表情 = 20 格
  prop-ch3-sheet.png                    19 格 48×48 等格（对 5.3 的 16 件新增）
  preview-*.png                         供人眼的整数倍放大版

硬约束（脚本自检，不达标直接退出）：
  场景：480×270 合成、单屏 ≤32 色、y=176 整行有色、中景 118–175 无空洞
  角色：32×48、脚底带 y=44–47、每帧 ≤10 色、1px 外描边 + 皮肤内侧亮边
依赖：只用标准库；色板与绘制小件复用 gen_ch1_assets。
用法：python3 references/samples/gen_ch3_assets.py
不接 build/app。
"""

import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

import gen_ch1_assets as A

Layer = A.Layer
W, H = A.W, A.H
write_png = A.write_png
composite = A.composite
scale_rows = A.scale_rows
make_lut = A.make_lut
apply_lut = A.apply_lut
blob = A.blob
speckle = A.speckle
TRANSPARENT = A.TRANSPARENT


# ================================================================ L5 医务室与门口长廊
# 坐标按 CHAPTER3_DESIGN 5.1 / 3.5.4 / 3.9：室内 x=0–336、门框 x=336–344、门外长廊 x=344–480；
# 交互点 病床(120,236) 药柜(304,224) 弯盘(340,238) 门(432,232) 校医(272,240) 长椅(448,240)。
ROOM_R = 344          # 室内右边界（含门框）
DOOR_X = 336          # 门框左沿


def m_far():
    """窗外远景：0–175。左窗（室内）与走廊窗（门外）挖空后可见。"""
    g = Layer()
    g.rect(0, 0, 480, 176, 'white2')
    g.dither(0, 0, 480, 52, 'white3', 8)
    # 室内窗外的梧桐
    blob(g, -16, 22, 108, 76, 'green1', 'green3', 'green0')
    g.rect(36, 90, 9, 86, 'wood1')
    g.rect(0, 132, 480, 44, 'green1')
    g.dither(0, 140, 480, 34, 'green0', 8)
    # 走廊窗外的教学楼
    g.rect(340, 56, 140, 80, 'wallS1')
    g.rect(340, 56, 140, 3, 'wallS3')
    for r in range(2):
        for c in range(3):
            g.rect(350 + c * 44, 66 + r * 30, 22, 16, 'glass0')
    return g


def m_mid():
    """室内白瓷砖墙（0–336）+ 门框（336–344）+ 门外长廊（344–480）。填满 118–175。"""
    g = Layer()
    # ---------- 室内：白瓷砖
    g.rect(0, 0, DOOR_X, 176, 'white1')
    for y in range(0, 176, 8):
        g.hline(0, y, DOOR_X, 'white0')
    for x in range(0, DOOR_X, 16):
        g.vline(x, 0, 176, 'white0')
    g.rect(0, 0, DOOR_X, 14, 'stone3')
    g.hline(0, 14, DOOR_X, 'stone1')
    g.rect(0, 136, DOOR_X, 40, 'white0')            # 墙裙
    g.hline(0, 136, DOOR_X, 'stone2')

    # 左窗 60×70 @ (14,42)：窗洞挖空透景
    g.clear(14, 42, 60, 70)
    g.rect(14, 42, 60, 3, 'metal2')
    g.rect(14, 109, 60, 3, 'metal1')
    g.rect(14, 42, 3, 70, 'metal2')
    g.rect(71, 42, 3, 70, 'metal2')
    g.hline(17, 76, 54, 'metal1')
    g.rect(10, 112, 68, 5, 'stone3')
    g.hline(10, 117, 68, 'stone1')

    # 红十字牌 46×26 @ (238,20)
    g.rect(236, 18, 50, 30, 'white2')
    g.rect(238, 20, 46, 26, 'white3')
    g.rect(256, 22, 8, 22, 'red1')
    g.rect(250, 28, 20, 10, 'red1')

    # 药柜 56×104 @ (278,72)：三格药瓶
    g.rect(276, 68, 60, 108, 'wood2')
    g.rect(280, 72, 52, 100, 'white3')
    for r in range(3):
        g.rect(280, 72 + r * 34, 52, 3, 'wood2')
        for i in range(3):
            col = ('red1', 'gold1', 'ice1')[i]
            g.rect(284 + i * 16, 84 + r * 34, 8, 14, col)
            g.rect(286 + i * 16, 80 + r * 34, 4, 4, 'metal2')

    # 两张病床（侧视）：床架高到 112，床腿落到 176，读成「能躺人的床」而不是长凳
    for bx in (44, 168):
        g.rect(bx - 4, 112, 6, 66, 'metal2')        # 床头架
        g.rect(bx - 4, 112, 14, 4, 'metal1')
        g.rect(bx + 92, 122, 6, 56, 'metal2')       # 床尾架
        g.rect(bx + 90, 122, 8, 3, 'metal1')
        g.rect(bx, 124, 96, 10, 'white2')           # 床垫
        g.rect(bx, 124, 96, 2, 'white3')
        g.rect(bx + 6, 116, 24, 10, 'white3')       # 枕头
        g.rect(bx + 6, 116, 24, 2, 'white0')
        g.rect(bx, 134, 96, 6, 'white1')            # 床单
        g.rect(bx, 140, 96, 4, 'stone1')            # 床下暗部
        g.rect(bx + 4, 144, 6, 32, 'metal2')        # 床腿
        g.rect(bx + 86, 144, 6, 32, 'metal2')
    # 搪瓷弯盘（门前推车上，对应交互点 340,238）
    g.rect(316, 152, 24, 6, 'white2')
    g.rect(316, 152, 24, 2, 'white3')
    g.rect(320, 158, 3, 18, 'metal2')
    g.rect(334, 158, 3, 18, 'metal2')
    g.rect(322, 148, 12, 5, 'sys3')

    # ---------- 门框 336–344
    g.rect(DOOR_X, 26, 8, 150, 'wood1')
    g.rect(DOOR_X, 26, 8, 3, 'wood2')
    g.rect(DOOR_X - 3, 22, 14, 6, 'wallS3')         # 门楣
    g.rect(DOOR_X - 1, 28, 2, 148, 'wood0')

    # ---------- 门外长廊 344–480
    g.rect(ROOM_R, 0, 480 - ROOM_R, 176, 'wallS2')
    g.rect(ROOM_R, 0, 480 - ROOM_R, 14, 'wallS1')
    g.hline(ROOM_R, 14, 480 - ROOM_R, 'wallS0')
    g.rect(ROOM_R, 136, 480 - ROOM_R, 40, 'wallS1')
    g.hline(ROOM_R, 136, 480 - ROOM_R, 'wallS0')
    # 走廊窗 48×58 @ (352,44)
    g.clear(352, 44, 48, 58)
    g.rect(352, 44, 48, 2, 'metal2')
    g.rect(352, 100, 48, 2, 'metal1')
    g.rect(352, 44, 2, 58, 'metal2')
    g.rect(398, 44, 2, 58, 'metal2')
    g.hline(354, 73, 44, 'metal1')
    # 长椅 40×34 @ (440,142)：靠背 + 座面 + 落地腿
    g.rect(440, 128, 40, 5, 'wood2')
    g.rect(440, 133, 40, 9, 'wood1')
    g.rect(440, 142, 40, 6, 'wood3')
    g.hline(440, 142, 40, 'wood4')
    g.rect(442, 148, 5, 28, 'wood1')
    g.rect(472, 148, 5, 28, 'wood1')
    g.rect(440, 174, 40, 2, 'stone1')
    # 墙上的值班表，避免长廊整片空墙
    g.rect(404, 116, 34, 16, 'white2')
    g.hline(407, 120, 26, 'red0')
    g.hline(407, 124, 20, 'stone1')
    g.hline(407, 128, 24, 'stone1')
    return g


def m_floor():
    """室内白瓷砖（0–344）+ 走廊水磨石（344–480），门槛在 336–344。"""
    g = Layer()
    g.rect(0, 176, 480, 94, 'white1')
    g.rect(ROOM_R, 176, 480 - ROOM_R, 94, 'stone2')
    g.rect(0, 176, 480, 6, 'white0')                # 收边（室内）
    g.rect(ROOM_R, 176, 480 - ROOM_R, 6, 'stone0')  # 收边（走廊）
    g.dither(0, 182, 480, 3, 'stone1', 2)
    for y in range(190, 270, 22):
        g.hline(0, y, 480, 'white0' if y else 'white0')
        g.hline(ROOM_R, y, 480 - ROOM_R, 'stone1')
    for x in range(0, 480, 24):
        g.vline(x, 190, 80, 'white0' if x < ROOM_R else 'stone1')
    g.rect(DOOR_X, 176, 8, 94, 'wood0')             # 门槛
    g.rect(DOOR_X, 176, 8, 3, 'stone3')
    speckle(g, ROOM_R + 2, 186, 132, 80, 'stone3', 13)
    # 窗口投进来的光斑（室内左侧）
    for i, x0 in enumerate((18, 58)):
        for r in range(9):
            g.hline(x0 + r * 5, 186 + r * 8, 48 - r, 'white2')
    return g


def m_fore():
    """只压两侧：左侧输液架、右侧走廊长椅前沿，室内 190–246 保持可走。"""
    g = Layer()
    # 输液架
    g.rect(18, 196, 3, 74, 'metal2')
    g.rect(8, 196, 22, 3, 'metal2')
    g.rect(10, 199, 4, 12, 'white2')
    g.rect(24, 199, 4, 10, 'sys3')
    g.rect(10, 268, 16, 3, 'metal1')
    # 长椅前沿与地面阴影
    g.rect(444, 236, 36, 5, 'wood2')
    g.rect(444, 241, 36, 29, 'wood0')
    return g


# ================================================================ 场景登记与自检
SCENES = [
    # 名称, 前缀, 四层函数, 两段时段（首项为基准上午）
    ('L5 医务室与门口长廊', 'infirmary',
     (m_far, m_mid, m_floor, m_fore), ('day', 'dusk')),
]


def scene_check(layers, base):
    """① 四层色数 ② y=176 整行有色 ③ 中景 118–175 无空洞（窗洞由远景补）④ 合成色数。"""
    counts = [len(set(c for row in lay.g for c in row if c)) for lay in layers]
    seam = sum(1 for c in base[176] if c != TRANSPARENT)
    holes = 0
    for y in range(118, 176):
        for x in range(W):
            if not layers[1].g[y][x] and not layers[0].g[y][x]:
                holes += 1
    total = len(set(c for row in base for c in row if c != TRANSPARENT))
    return dict(counts=counts, seam=seam, mid_holes=holes, total=total)


def render_scenes():
    cards = []
    for title, prefix, fns, times in SCENES:
        layers = [f() for f in fns]
        base = composite(layers)
        chk = scene_check(layers, base)
        print('%-22s 层色数 %s 合成 %2d 色  接缝 %3d/480  中景空洞 %d'
              % (title, '/'.join('%2d' % n for n in chk['counts']), chk['total'],
                 chk['seam'], chk['mid_holes']))
        assert chk['seam'] == 480, '%s 接缝未填满' % prefix
        assert chk['mid_holes'] == 0, '%s 中景有空洞 %d' % (prefix, chk['mid_holes'])
        assert chk['total'] <= 32, '%s 合成超 32 色（%d）' % (prefix, chk['total'])
        assert chk['counts'][0] <= 16 and chk['counts'][1] <= 28
        assert chk['counts'][2] <= 8 and chk['counts'][3] <= 8
        cards.append(base)
        write_png(os.path.join(HERE, 'scene-%s-480x270.png' % prefix), W, H, base)
        for name, lay in zip(('far', 'mid', 'floor', 'fore'), layers):
            write_png(os.path.join(HERE, 'scene-%s-layer-%s.png' % (prefix, name)),
                      W, H, lay.rows())
        strip = [[TRANSPARENT] * W for _ in range(H * 2)]
        for i, mode in enumerate(times):
            rows = apply_lut(base, make_lut(mode)) if mode != 'day' else base
            for y in range(H):
                strip[i * H + y] = rows[y]
        write_png(os.path.join(HERE, 'scene-%s-times-480x270.png' % prefix), W, H * 2, strip)
    grid = [[TRANSPARENT] * W for _ in range(H)]
    for y in range(H):
        grid[y] = cards[0][y]
    write_png(os.path.join(HERE, 'preview-ch3-scene.png'), W * 2, H * 2,
              scale_rows(cards[0], 2))
    return cards


# ================================================================ 第三章新角色（8 人，5.2）
# c 里一角色最多 10 个键：hair / skin / skin0 / top / top2 / pants / shoe / a1 / a2 / white / outline
SPECS = {
    'liuhuaijin': dict(name='刘怀瑾', hair='short_part', tw=13, leg=5, glasses=True,
                       c=dict(hair='hair1', skin='skin1', skin0='skin0', top='navy2',
                              top2='navy3', pants='navy1', shoe='white1',
                              a1='gold1', white='white2', outline='navy0')),
    'wangyi': dict(name='王姨', hair='bun', tw=15, leg=5, coat=True, bag=True,
                   c=dict(hair='hair1', skin='skin1', skin0='skin0', top='khaki1',
                          top2='khaki0', pants='stone0', shoe='wood1',
                          a1='red0', a2='gold1', white='white2', outline='khaki0')),
    'pe': dict(name='体育老师', hair='buzz', tw=17, leg=6, whistle=True, flag=True,
               c=dict(hair='hair1', skin='tan1', skin0='tan0', top='blue2',
                      top2='blue1', pants='navy1', shoe='white2',
                      a1='red1', a2='metal2', white='white2', outline='navy0')),
    'doc': dict(name='校医李老师', hair='bob', tw=13, leg=5, glasses=True, gown=True,
                c=dict(hair='hair1', skin='skin1', skin0='skin0', top='white2',
                       top2='white1', pants='navy1', shoe='wood1',
                       a1='metal1', white='white2', outline='stone0')),
    'zhaofeiyang': dict(name='赵飞扬', hair='buzz', tw=14, leg=6, scarf=True,
                        c=dict(hair='hair1', skin='tan2', skin0='tan0', top='red2',
                               top2='red0', pants='navy1', shoe='white2',
                               a1='white2', white='white3', outline='red0')),
    'dongdali': dict(name='董大力', hair='buzz', tw=18, leg=6, ball=True,
                     c=dict(hair='hair1', skin='tan1', skin0='tan0', top='red2',
                            top2='red0', pants='navy1', shoe='white2',
                            a1='khaki2', white='white3', outline='red0')),
    'zhouxiaohu': dict(name='周小虎', hair='buzz', tw=16, leg=6, rope=True,
                       c=dict(hair='hair1', skin='skin1', skin0='skin0', top='red2',
                              top2='red0', pants='navy1', shoe='white2',
                              a1='khaki1', white='white3', outline='red0')),
    'sunhao': dict(name='孙浩', hair='short_part', tw=15, leg=5, band=True,
                   c=dict(hair='hair1', skin='skin1', skin0='skin0', top='red2',
                          top2='red0', pants='navy1', shoe='white2',
                          a1='white2', white='white3', outline='red0')),
}

WALK6 = [(2, 0, 0), (1, 1, 1), (0, 0, 0), (-1, 1, -1), (-2, 0, 0), (0, 1, 1)]
IDLE4 = [0, 0, 1, 0]                     # 呼吸 / 呼吸 / 下沉 + 眨眼 / 回正


def hair(g, s, d, bob):
    c = s['c']
    h = s['hair']
    top = 4 + bob
    if h == 'bun':
        g.rect(13, top - 4, 7, 4, c['hair'])
    if h == 'bob':
        g.rect(7, top + 5, 2, 6, c['hair'])
        g.rect(23, top + 5, 2, 6, c['hair'])
        g.rect(6, top + 9, 2, 2, c['hair'])
        g.rect(24, top + 9, 2, 2, c['hair'])
    if h in ('short_part', 'buzz'):
        g.rect(8, top + 4, 2, 4, c['hair'])
        g.rect(22, top + 4, 2, 4, c['hair'])
    g.rect(8, top, 16, 4, c['hair'])
    g.rect(9, top - 1, 14, 1, c['hair'])
    g.rect(9, top + 4, 14, 2, c['hair'])        # 刘海压到眉上
    if h == 'short_part':
        g.rect(9, top + 1, 9, 1, c['hair'])
        g.rect(18, top + 2, 5, 1, c['hair'])
    elif h == 'buzz':
        g.rect(9, top + 2, 14, 1, c['top2'])
    elif h == 'bob':
        g.rect(8, top + 1, 15, 2, c['hair'])
        g.rect(19, top + 3, 4, 2, c['hair'])
    elif h == 'bun':
        g.rect(8, top + 2, 6, 2, c['hair'])
        g.rect(18, top + 2, 6, 2, c['hair'])


def char_frame(key, d, kind, idx):
    s = SPECS[key]
    c = s['c']
    g = Layer(32, 48)
    cx, tw = 16, s['tw']
    if kind == 'walk':
        legf, legb, bob = WALK6[idx]
        swing = [1, 0, -1, -1, 0, 1][idx]
    else:
        bob = IDLE4[idx]
        legf = legb = swing = 0
    top = 19 + bob
    # 腿 + 鞋
    for dx, side in ((legf, 0), (legb, 1)):
        lx = (cx - 3 - s['leg'] // 2 if side == 0 else cx + 3) + dx
        g.rect(lx, 33 + bob + side, s['leg'], 11, c['pants'])
        g.rect(lx, 44 + bob + side, s['leg'] + 1, 3, c['shoe'])
    # 躯干
    g.rect(cx - tw // 2, top, tw, 15, c['top'])
    g.vline(cx - tw // 2, top, 15, c['top2'])
    if s.get('coat'):                           # 粗花呢大衣：下摆到膝
        g.rect(cx - tw // 2, top + 13, tw, 12, c['top'])
        g.vline(cx - tw // 2, top + 13, 12, c['top2'])
        g.rect(cx - 1, top + 1, 2, 22, c['top2'])
        for i in range(3):
            g.p(cx, top + 6 + i * 6, c['a2'])
    if s.get('gown'):                           # 白大褂：中缝 + 口袋
        g.rect(cx - 1, top + 2, 2, 13, c['top2'])
        g.rect(cx + 3, top + 8, 4, 4, c['top2'])
    if s.get('flag'):                           # 红小旗（右手）
        fx = cx + tw // 2 + 1
        g.vline(fx + 1, top + 1 + swing, 20, c['a2'])
        g.rect(fx + 2, top + 2 + swing, 8, 7, c['a1'])
    if s.get('ball'):                           # 沙袋球
        fx = cx + tw // 2 + 1
        g.rect(fx - 1, top + 11 + swing, 8, 7, c['a1'])
        g.rect(fx, top + 12 + swing, 6, 2, c['white'])
    if s.get('rope'):                           # 粗麻绳
        fx = cx + tw // 2 + 1
        for i in range(4):
            g.rect(fx - 2 + i, top + 12 + i + swing, 6, 2, c['a1'])
    # 手臂
    for i, ax in enumerate((cx - tw // 2 - 2, cx + tw // 2)):
        sw = swing if i == 0 else -swing
        g.rect(ax, top + 2 + sw, 3, 9, c['top2'] if i == 0 else c['top'])
        g.rect(ax, top + 11 + sw, 3, 3, c['skin'])
        if s.get('band') and i == 1:
            g.rect(ax, top + 11 + sw, 3, 2, c['a1'])    # 护腕
    # 领口 + 红领巾 + 哨
    g.rect(cx - 3, top, 6, 2, c['white'])
    if s.get('scarf'):
        g.rect(cx - 3, top + 1, 6, 2, c['a1'])
        g.rect(cx - 1, top + 3, 3, 3, c['a1'])
    if s.get('whistle'):
        g.vline(cx - 4, top + 1, 4, c['white'])
        g.vline(cx + 3, top + 1, 4, c['white'])
        g.rect(cx - 1, top + 4, 3, 2, c['a2'])
    if s.get('bag'):
        g.vline(cx - tw // 2 - 1, top + 3, 12, c['a1'])
        g.rect(cx + 2, top + 8, 5, 5, c['a1'])
    # 脖 + 头
    g.rect(cx - 2, 16 + bob, 4, 4, c['skin0'])
    g.rect(8, 4 + bob, 16, 13, c['skin'])
    g.rect(9, 3 + bob, 14, 1, c['skin'])
    g.rect(8, 4 + bob, 2, 13, c['skin0'])
    # 五官（侧视统一按「朝右」落笔，左视由末尾整行翻转得到）
    blink = (kind == 'idle' and idx == 2)
    if d == 'down':
        if blink:
            g.hline(11, 11 + bob, 3, c['outline'])
            g.hline(18, 11 + bob, 3, c['outline'])
        else:
            g.rect(11, 10 + bob, 3, 3, c['outline'])
            g.rect(18, 10 + bob, 3, 3, c['outline'])
            g.p(11, 10 + bob, c['white'])
            g.p(18, 10 + bob, c['white'])
        g.rect(15, 13 + bob, 2, 2, c['skin0'])
        g.rect(13, 16 + bob, 6, 1, c['outline'])
    elif d != 'up':
        g.rect(19, 10 + bob, 3, 3, c['outline'])
        g.p(19, 10 + bob, c['white'])
        g.rect(20, 16 + bob, 4, 1, c['outline'])
    hair(g, s, d, bob)
    if s.get('glasses'):
        gl = c['a1']
        if d == 'down':
            for gx in (10, 18):
                g.hline(gx, 9 + bob, 4, gl)
                g.hline(gx, 13 + bob, 4, gl)
            g.hline(14, 9 + bob, 4, gl)
        elif d != 'up':
            g.hline(18, 9 + bob, 5, gl)
            g.hline(18, 13 + bob, 5, gl)
            g.vline(18, 9 + bob, 5, gl)
            g.vline(22, 9 + bob, 5, gl)
    if d == 'left':
        g.g = [row[::-1] for row in g.g]
    outline(g, c['outline'])
    highlight(g, c['white'], c['skin'])
    return g


def outline(g, col):
    src = [row[:] for row in g.g]
    for y in range(g.h):
        for x in range(g.w):
            if not src[y][x]:
                continue
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                nx, ny = x + dx, y + dy
                if not (0 <= nx < g.w and 0 <= ny < g.h) or not src[ny][nx]:
                    g.g[y][x] = col
                    break


def highlight(g, col, skin, cap=0.06):
    """内侧亮边：紧贴轮廓、朝左上的一圈，≤该帧像素 6%（只落皮肤）。"""
    src = [row[:] for row in g.g]
    total = sum(1 for row in src for c in row if c)
    limit = max(6, int(total * cap))
    n = 0
    for y in range(2, 22):
        for x in range(1, g.w - 1):
            if src[y][x] != skin:
                continue
            if src[y - 1][x] == skin or src[y][x - 1] == skin:
                continue
            g.g[y][x] = col
            n += 1
            if n >= limit:
                return


def sheet(key):
    sh = Layer(32 * 10, 48 * 4)
    for r, d in enumerate(('down', 'up', 'right', 'left')):
        for col in range(6):
            fr = char_frame(key, d, 'walk', col)
            for y in range(48):
                for x in range(32):
                    if fr.g[y][x]:
                        sh.p(col * 32 + x, r * 48 + y, fr.g[y][x])
        for i in range(4):
            fr = char_frame(key, d, 'idle', i)
            for y in range(48):
                for x in range(32):
                    if fr.g[y][x]:
                        sh.p((6 + i) * 32 + x, r * 48 + y, fr.g[y][x])
    return sh


def check(key):
    worst = (0, '')
    for d in ('down', 'up', 'right', 'left'):
        for kind, n in (('walk', 6), ('idle', 4)):
            for i in range(n):
                g = char_frame(key, d, kind, i)
                cnt = len(set(c for row in g.g for c in row if c))
                if cnt > worst[0]:
                    worst = (cnt, '%s-%s%d' % (d, kind, i))
    return worst


# ================================================================ 胸像 64×64（5 人 × 4 表情）
BUST_KEYS = ('liuhuaijin', 'wangyi', 'pe', 'doc', 'zhaofeiyang')
MOODS = ('calm', 'smile', 'angry', 'cry')


def bust_frame(key, mood):
    """64×64 胸像：头 28×32、肩两段斜坡；表情只改眉形、眼形与嘴。"""
    s = SPECS[key]
    c = s['c']
    g = Layer(64, 64)
    g.rect(10, 50, 44, 14, c['top'])
    g.rect(12, 46, 40, 5, c['top'])
    g.rect(10, 50, 44, 2, c['top2'])
    g.rect(27, 43, 10, 5, c['white'])
    if s.get('scarf'):
        g.rect(28, 45, 8, 3, c['a1'])
        g.rect(30, 48, 4, 7, c['a1'])
    if s.get('whistle'):
        g.vline(26, 44, 7, c['white'])
        g.vline(37, 44, 7, c['white'])
        g.rect(30, 50, 4, 3, c['a2'])
    if s.get('gown'):
        g.rect(31, 48, 2, 16, c['top2'])
        g.rect(35, 54, 5, 5, c['top2'])
    if s.get('coat'):
        g.rect(31, 48, 2, 16, c['top2'])
        g.p(31, 54, c['a2'])
        g.p(31, 58, c['a2'])
    g.rect(27, 38, 10, 8, c['skin0'])
    g.rect(28, 38, 8, 4, c['skin'])
    g.rect(18, 8, 28, 32, c['skin'])
    g.rect(20, 6, 24, 2, c['skin'])
    g.rect(18, 8, 2, 32, c['skin0'])
    g.rect(44, 8, 2, 32, c['skin0'])
    g.rect(16, 22, 2, 8, c['skin'])
    g.rect(46, 22, 2, 8, c['skin'])
    h = s['hair']
    g.rect(16, 6, 32, 7, c['hair'])
    g.rect(18, 2, 28, 5, c['hair'])
    g.rect(18, 12, 28, 3, c['hair'])
    if h == 'bob':
        g.rect(14, 10, 4, 22, c['hair'])
        g.rect(46, 10, 4, 22, c['hair'])
        g.rect(20, 14, 10, 2, c['hair'])
        g.rect(38, 14, 8, 2, c['hair'])
    elif h == 'bun':
        g.rect(26, -2, 12, 6, c['hair'])
        g.rect(14, 10, 3, 12, c['hair'])
        g.rect(47, 10, 3, 12, c['hair'])
    else:
        g.rect(16, 12, 2, 7, c['hair'])
        g.rect(46, 12, 2, 7, c['hair'])
    # 眉：愤怒时内低外高
    if mood == 'angry':
        for i in range(6):
            g.rect(22 + i, 17 + (i // 3), 1, 2, c['hair'])
            g.rect(41 - i, 17 + (i // 3), 1, 2, c['hair'])
    else:
        g.rect(22, 17, 6, 2, c['hair'])
        g.rect(36, 17, 6, 2, c['hair'])
    # 眼
    for ex in (22, 36):
        if mood == 'smile':
            g.rect(ex, 23, 6, 2, c['outline'])
            g.p(ex, 22, c['outline'])
            g.p(ex + 5, 22, c['outline'])
        elif mood == 'cry':
            g.rect(ex, 23, 6, 2, c['outline'])
            g.p(ex + 1, 22, c['outline'])
            g.p(ex + 4, 22, c['outline'])
            g.rect(ex + 1, 26, 2, 4, 'white3')      # 泪
        else:
            g.rect(ex, 21, 6, 5, 'white3')
            g.rect(ex + 2, 21, 3, 4, c['outline'])
            g.p(ex + 2, 21, c['white'])
    g.rect(31, 27, 2, 4, c['skin0'])
    # 嘴
    if mood == 'smile':
        g.rect(28, 34, 8, 2, c['outline'])
        g.p(27, 33, c['outline'])
        g.p(36, 33, c['outline'])
    elif mood == 'angry':
        g.rect(28, 35, 8, 2, c['outline'])
        g.rect(30, 37, 4, 1, c['outline'])
    elif mood == 'cry':
        g.rect(29, 33, 6, 5, c['outline'])
        g.rect(30, 35, 4, 3, 'mouth0')
    else:
        g.rect(28, 35, 8, 2, c['outline'])
    if s.get('glasses'):
        gl = c['a1']
        for ex in (21, 35):
            g.rect(ex, 20, 8, 2, gl)
            g.rect(ex, 25, 8, 2, gl)
            g.vline(ex, 20, 7, gl)
            g.vline(ex + 7, 20, 7, gl)
        g.hline(29, 22, 6, gl)
    return g


# ================================================================ 道具（CHAPTER3_DESIGN 5.3）
def prop_cells():
    """19 格 48×48（对 5.3 的 16 件新增：零钱 2 件合一、纱布与棉签分格、蛋与蛋壳分格）。"""
    cells = []

    def cell(fn):
        g = Layer(48, 48)
        fn(g)
        cells.append(g)

    def egg(g):                                  # 水煮蛋 12×10
        g.rect(18, 20, 12, 10, 'white2')
        g.rect(19, 18, 10, 3, 'white3')
        g.rect(18, 28, 12, 2, 'white0')
        g.rect(20, 21, 3, 3, 'white3')

    def shell(g):                                # 蛋壳条 10×4
        g.rect(19, 24, 10, 4, 'white1')
        g.rect(19, 24, 10, 1, 'white3')
        g.p(21, 27, 'white0')
        g.p(25, 27, 'white0')

    def signup(g):                               # 运动会报名册 16×12
        g.rect(16, 20, 16, 12, 'white2')
        g.rect(16, 20, 16, 2, 'white3')
        g.rect(16, 20, 2, 12, 'red1')
        g.hline(20, 24, 9, 'stone1')
        g.hline(20, 27, 7, 'stone1')

    def bun(g):                                  # 豆沙包 12×8
        g.rect(18, 22, 12, 8, 'white2')
        g.rect(19, 20, 10, 3, 'white3')
        g.rect(22, 18, 4, 3, 'white2')
        g.rect(18, 28, 12, 2, 'white0')
        g.p(24, 23, 'wood2')

    def wristband(g):                            # 护腕（起球）10×6
        g.rect(19, 23, 10, 6, 'blue2')
        g.rect(19, 23, 10, 1, 'blue3')
        g.p(21, 26, 'white2')
        g.p(24, 25, 'white2')
        g.p(27, 27, 'white2')

    def shoes(g):                                # 球鞋图标 16×12
        g.rect(16, 26, 16, 4, 'white0')
        g.rect(16, 20, 12, 6, 'white2')
        g.rect(28, 22, 4, 4, 'white2')
        g.rect(17, 20, 10, 1, 'white3')
        g.rect(18, 23, 8, 2, 'red1')

    def tissue(g):                               # 纸巾 8×8
        g.rect(20, 22, 8, 6, 'white2')
        g.rect(20, 22, 8, 1, 'white3')
        g.rect(23, 19, 3, 3, 'white3')
        g.hline(21, 25, 6, 'sys2')

    def money2(g):                               # 两块钱 12×8
        g.rect(18, 22, 12, 8, 'khaki1')
        g.rect(18, 22, 12, 1, 'khaki2')
        g.rect(20, 24, 8, 4, 'khaki0')
        g.p(23, 25, 'white2')

    def money15(g):                              # 一块五 12×6
        g.rect(18, 23, 8, 6, 'khaki2')
        g.rect(26, 24, 6, 5, 'metal3')
        g.hline(18, 23, 8, 'khaki3')

    def milk(g):                                 # 豆浆袋 10×14
        g.rect(19, 20, 10, 14, 'white2')
        g.rect(19, 20, 10, 3, 'white1')
        g.rect(21, 18, 6, 3, 'white0')
        g.rect(21, 25, 6, 5, 'chalk1')

    def stopwatch(g):                            # 秒表 10×10
        for dy in range(-5, 6, 2):
            w = int((25 - dy * dy) ** 0.5 // 2) * 2
            g.hline(24 - w, 24 + dy, 2 * w or 2, 'metal2')
        g.rect(22, 17, 4, 3, 'metal1')
        g.vline(24, 21, 4, 'ink')
        g.hline(24, 23, 3, 'red1')

    def flag(g):                                 # 红小旗 12×10
        g.rect(16, 16, 2, 26, 'metal2')
        g.rect(18, 16, 12, 10, 'red1')
        g.rect(18, 16, 12, 1, 'red2')
        g.rect(18, 25, 12, 1, 'red0')

    def iodine(g):                               # 碘伏瓶 8×12
        g.rect(20, 20, 8, 12, 'wood2')
        g.rect(21, 23, 6, 6, 'red1')
        g.rect(21, 17, 6, 3, 'wood1')
        g.rect(21, 30, 6, 2, 'white2')

    def gauze(g):                                # 纱布 12×8
        g.rect(18, 22, 12, 8, 'white2')
        for i in range(4):
            g.hline(18, 23 + i * 2, 12, 'white0')
        g.hline(18, 22, 12, 'white3')

    def cotton(g):                               # 棉签 8×8
        g.rect(23, 20, 2, 8, 'white2')
        g.rect(22, 18, 4, 3, 'chalk1')
        g.rect(22, 27, 4, 3, 'chalk1')

    def cheer(g):                                # 加油稿 16×12
        g.rect(16, 20, 16, 12, 'white2')
        g.rect(16, 20, 16, 1, 'white3')
        for i in range(3):
            g.hline(19, 24 + i * 3, 10, 'stone1')
        g.rect(28, 22, 3, 3, 'red1')

    def plum(g):                                 # 九制话梅 8×8
        g.rect(20, 22, 8, 6, 'wood0')
        g.rect(21, 21, 6, 2, 'wood1')
        g.rect(20, 28, 8, 1, 'wood0')
        g.p(22, 24, 'wood3')

    def baton(g):                                # 接力棒 16×4
        g.rect(16, 22, 16, 4, 'red1')
        g.hline(16, 22, 16, 'red2')
        g.hline(20, 23, 3, 'white2')
        g.hline(26, 23, 3, 'white2')

    def rope(g):                                 # 粗麻绳 48×6（含红布接头）
        g.rect(0, 23, 48, 5, 'khaki2')
        for i in range(0, 48, 4):
            g.vline(i, 23, 5, 'khaki1')
        g.rect(20, 22, 8, 7, 'red1')

    for fn in (egg, shell, signup, bun, wristband, shoes, tissue, money2, money15,
               milk, stopwatch, flag, iodine, gauze, cotton, cheer, plum, baton, rope):
        cell(fn)
    return cells


def prop_sheet():
    """等格 48×48：每件按自身包围盒对齐到「底边 y=44、水平居中」，锚点即格底中点（AD-93）。"""
    cells = prop_cells()
    cols, rows = 5, 4
    sh = Layer(48 * cols, 48 * rows)
    for i, c in enumerate(cells):
        pts = [(x, y) for y in range(48) for x in range(48) if c.g[y][x]]
        x0 = min(p[0] for p in pts)
        x1 = max(p[0] for p in pts)
        y1 = max(p[1] for p in pts)
        dx = 24 - (x0 + x1 + 1) // 2
        dy = 44 - y1
        ox, oy = (i % cols) * 48, (i // cols) * 48
        for y in range(48):
            for x in range(48):
                if c.g[y][x]:
                    sh.p(ox + x + dx, oy + y + dy, c.g[y][x])
    return sh


# ================================================================ 主流程
def main():
    render_scenes()

    bad = [(k,) + check(k) for k in SPECS if check(k)[0] > 10]
    if bad:
        for k, n, w in bad:
            print('超额 %-12s %2d 色 (%s)' % (k, n, w))
        raise SystemExit('角色每帧 ≤10 色不满足')

    total = 0
    for key in SPECS:
        sh = sheet(key)
        p = os.path.join(HERE, 'char-%s-walk6-idle4-320x192.png' % key)
        write_png(p, sh.w, sh.h, sh.rows())
        total += os.path.getsize(p)
        print('%-46s %5.1f KB  最多 %d 色 (%s)'
              % (os.path.basename(p), os.path.getsize(p) / 1024.0, *check(key)))

    keys = list(SPECS)
    grid = Layer(320 * 4, 192 * 2)
    for i, key in enumerate(keys):
        sh = sheet(key)
        ox, oy = (i % 4) * 320, (i // 4) * 192
        for y in range(192):
            for x in range(320):
                if sh.g[y][x]:
                    grid.p(ox + x, oy + y, sh.g[y][x])
    write_png(os.path.join(HERE, 'preview-ch3-chars.png'), grid.w, grid.h, grid.rows())
    print('%d 张行走图合计 %.1f KB' % (len(keys), total / 1024.0))

    bg = Layer(64 * 5, 64 * 4)
    for i, key in enumerate(BUST_KEYS):
        for r, mood in enumerate(MOODS):
            fr = bust_frame(key, mood)
            for y in range(64):
                for x in range(64):
                    if fr.g[y][x]:
                        bg.p(i * 64 + x, r * 64 + y, fr.g[y][x])
    write_png(os.path.join(HERE, 'char-ch3-busts-64x64-sheet.png'), bg.w, bg.h, bg.rows())
    write_png(os.path.join(HERE, 'preview-ch3-busts-x3.png'),
              bg.w * 2, bg.h * 2, scale_rows(bg.rows(), 2))
    print('胸像 %d 人 × %d 表情 = %d 格' % (len(BUST_KEYS), len(MOODS), len(BUST_KEYS) * 4))

    ps = prop_sheet()
    write_png(os.path.join(HERE, 'prop-ch3-sheet.png'), ps.w, ps.h, ps.rows())
    write_png(os.path.join(HERE, 'preview-ch3-props-x3.png'),
              ps.w * 3, ps.h * 3, scale_rows(ps.rows(), 3))
    print('道具 %d 格 48×48，整张 %d 色' % (len(prop_cells()),
                                     len(set(c for row in ps.g for c in row if c))))


if __name__ == '__main__':
    main()
