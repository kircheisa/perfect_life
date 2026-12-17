#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""第一、二章角色动画源图（ART_DIRECTION 18.3 AD-119…AD-123 落地）
16 人 = 19.2 的 11 名主角 + 19.5 的 5 名次要角色（爸爸／妈妈／王建国／老大爷／同学）

产出（与本脚本同目录，每人一张等格表）：
  char-<key>-walk6-idle4-320x192.png
    行＝四向（下 / 上 / 右 / 左）；列＝ 6 帧行走 + 4 帧待机（待机第 3 帧眨眼）
    格＝32×48；脚底接触带 y=44–47，锚点与现有行走图一致
  preview-chars-walk6-idle4.png   全员拼版（×1，4 列）

硬约束（脚本自检，不达标直接退出）：
  每帧独立色数 ≤10（含 1px 外描边与 1px 内侧亮边）
  外描边统一取该角色 outline 一色；内侧亮边只落左上受光侧，≤该帧像素 8%

依赖：只用标准库；色板复用 gen_ch1_assets.C。
用法：python3 references/samples/gen_ch1_ch2_chars.py
不接 build/app。
"""

import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

import gen_ch1_assets as A

Layer = A.Layer

# ---------------------------------------------------------------- 角色表
# c 里一角色最多 10 个键：hair / skin / skin0 / top / top2 / pants / shoe / a1 / a2 / outline / white
SPECS = {
    'fangluo': dict(name='方洛', hair='fluffy', tw=12, leg=5, scarf=True,
                    c=dict(hair='hair1', skin='skin1', skin0='skin0', top='navy1',
                           top2='navy2', pants='navy1', shoe='white1',
                           a1='red1', white='white2', outline='navy0')),
    'zhangwei': dict(name='张伟', hair='buzz', tw=17, leg=6, scarf=True,
                     c=dict(hair='hair1', skin='skin1', skin0='skin0', top='green2',
                            top2='green3', pants='khaki2', shoe='khaki1',
                            a1='white2', white='white2', outline='green0')),
    'suqing': dict(name='苏小晴', hair='bob', tw=14, leg=6, stance=2, vest=True,
                   c=dict(hair='hair1', skin='tan2', skin0='tan0', top='denim2',
                          top2='denim1', pants='denim1', shoe='white1',
                          a1='blue2', a2='white2', white='white2', outline='denim0')),
    'chuhanya': dict(name='楚涵雅', hair='ponytail', tw=12, leg=5, armband=True,
                     hairpin=True,
                     c=dict(hair='hair1', skin='skin1', skin0='skin0', top='white2',
                            top2='white1', pants='khaki2', shoe='wood1',
                            a1='red1', a2='pink1', white='white2', outline='hair1')),
    'wenshuyao': dict(name='温书瑶', hair='long', tw=12, leg=5, bag=True, ribbon=True,
                      c=dict(hair='hair1', skin='skin1', skin0='skin0', top='white2',
                             top2='ice1', pants='khaki1', shoe='wood1',
                             a1='ice1', a2='wood2', white='white2', outline='hair1')),
    'xiaolin': dict(name='小林老师', hair='bun', tw=13, leg=5, hairpin=True,
                    c=dict(hair='hair1', skin='skin1', skin0='skin0', top='pink1',
                           top2='pink0', pants='navy1', shoe='wood1',
                           a1='pink1', a2='white2', white='white2', outline='navy0')),
    'zhouwei': dict(name='周薇', hair='mushroom', tw=13, leg=5, scarf=True,
                    c=dict(hair='hair1', skin='skin1', skin0='skin0', top='blue2',
                           top2='blue3', pants='navy2', shoe='white1',
                           a1='red1', a2='white1', white='white2', outline='navy1')),
    'letianyang': dict(name='乐天阳', hair='buzz', tw=14, leg=5, scarf=True,
                       c=dict(hair='hair1', skin='skin1', skin0='skin0', top='blue2',
                              top2='blue3', pants='navy2', shoe='white1',
                              a1='red1', a2='white1', white='white2', outline='navy1')),
    'chenziang': dict(name='陈子昂', hair='fluffy', tw=13, leg=5, scarf=True,
                      c=dict(hair='hair1', skin='skin1', skin0='skin0', top='blue2',
                             top2='blue3', pants='navy2', shoe='white1',
                             a1='red1', a2='white1', white='white2', outline='navy1')),
    'sufu': dict(name='苏父', hair='adult_short', tw=17, leg=6, vest=True,
                 c=dict(hair='hair1', skin='tan1', skin0='tan0', top='navy2',
                        top2='navy3', pants='denim1', shoe='metal1',
                        a1='white2', a2='tan1', white='white2', outline='navy1')),
    'jizhe': dict(name='记者', hair='adult_short', tw=16, leg=6, jacket=True,
                  c=dict(hair='hair1', skin='skin1', skin0='skin0', top='tan2',
                         top2='tan3', pants='stone1', shoe='wood1',
                         a1='gold1', a2='stone1', white='white2', outline='stone0')),
    # ---- 19.5 次要角色（家长 / 班主任 / 小卖部老大爷 / 通用同学）
    'baba': dict(name='爸爸', hair='adult_short', tw=16, leg=6, shirt=True, glasses=True,
                 c=dict(hair='hair1', skin='skin1', skin0='skin0', top='stone1',
                        top2='stone0', pants='navy2', shoe='navy0',
                        a1='gold1', white='white2', outline='navy0')),
    'mama': dict(name='妈妈', hair='bun', tw=14, leg=5, apron=True,
                 c=dict(hair='hair1', skin='skin1', skin0='skin0', top='ice1',
                        top2='ice0', pants='stone0', shoe='stone0',
                        a1='pink1', a2='white2', white='white2', outline='navy0')),
    'wangjianguo': dict(name='王建国', hair='bald', tw=18, leg=6, belly=True, thermos=True,
                        c=dict(hair='hair2', skin='skin1', skin0='skin0', top='navy2',
                               top2='navy1', pants='stone0', shoe='metal1',
                               a1='metal1', white='white2', outline='navy0')),
    'laodaye': dict(name='老大爷', hair='adult_short', tw=16, leg=5, glasses=True, fan=True,
                    c=dict(hair='white0', skin='tan1', skin0='tan0', top='stone2',
                           top2='stone1', pants='stone0', shoe='stone0',
                           a1='wood1', a2='green3', white='white2', outline='stone0')),
    'tongxue': dict(name='同学', hair='buzz', tw=14, leg=6, scarf=True, cap=True,
                    c=dict(hair='hair1', skin='tan1', skin0='tan0', top='blue2',
                           top2='blue3', pants='navy2', shoe='white1',
                           a1='red1', a2='white1', white='white2', outline='navy1')),
}

WALK6 = [(2, 0, 0), (1, 1, 1), (0, 0, 0), (-1, 1, -1), (-2, 0, 0), (0, 1, 1)]
IDLE4 = [0, 0, 1, 0]                     # 呼吸 / 呼吸 / 下沉+眨眼 / 回正


def hair(g, s, d, bob):
    c = s['c']
    h = s['hair']
    top = 4 + bob
    if h == 'bald':                          # 地中海：只留两鬓与后脑一圈
        if d == 'up':
            g.rect(8, top, 16, 5, c['hair'])
            g.rect(9, top + 5, 14, 1, c['hair'])
        else:
            g.rect(7, top + 2, 3, 9, c['hair'])
            g.rect(22, top + 2, 3, 9, c['hair'])
        return
    if h == 'bun':
        g.rect(13, top - 4, 6, 3, c['hair'])
    if h == 'ponytail':
        g.rect(4, top + 4, 3, 12, c['hair'])          # 马尾在后（正视为右侧，左视靠翻转）
        g.rect(3, top + 14, 2, 4, c['hair'])
    if h == 'long':
        g.rect(6, top + 2, 3, 15, c['hair'])
        g.rect(23, top + 2, 3, 15, c['hair'])
    if h == 'bob':
        g.rect(7, top + 5, 2, 5, c['hair'])
        g.rect(23, top + 5, 2, 5, c['hair'])
        g.rect(6, top + 9, 2, 2, c['hair'])
        g.rect(24, top + 9, 2, 2, c['hair'])
    if h == 'mushroom':
        g.rect(7, top + 3, 2, 7, c['hair'])
        g.rect(23, top + 3, 2, 7, c['hair'])
    if h == 'adult_short':
        g.rect(8, top + 5, 2, 4, c['hair'])
        g.rect(22, top + 5, 2, 4, c['hair'])
    g.rect(8, top, 16, 4, c['hair'])
    g.rect(9, top - 1, 14, 1, c['hair'])
    g.rect(9, top + 4, 14, 2, c['hair'])        # 刘海压到眉上，别只剩一顶帽子
    if h in ('fluffy', 'bob', 'long', 'ponytail'):
        for i, (x, w) in enumerate(((8, 4), (13, 3), (17, 3), (21, 3))):
            g.rect(x, top + 2, w, 2 + (i % 2), c['hair'])
        g.rect(6, top + 2, 2, 3, c['hair'])
        g.rect(24, top + 2, 2, 3, c['hair'])
    elif h == 'buzz':
        g.rect(9, top + 2, 14, 1, c['top2'])
    elif h == 'mushroom':
        g.rect(7, top + 2, 18, 3, c['hair'])
        g.rect(8, top + 4, 5, 2, c['hair'])
        g.rect(19, top + 4, 5, 2, c['hair'])
    elif h == 'bun':
        g.rect(8, top + 3, 5, 2, c['hair'])
        g.rect(19, top + 3, 5, 2, c['hair'])
        g.rect(13, top + 3, 6, 2, c['hair'])
    else:
        g.rect(9, top + 2, 5, 2, c['hair'])
        g.rect(18, top + 2, 6, 2, c['hair'])
    if s.get('hairpin'):
        g.p(21, top + 1, c['a2'])
        g.p(22, top + 2, c['a2'])
    if s.get('ribbon'):
        g.p(22, top + 2, c['a1'])
        g.p(23, top + 3, c['a1'])


def char_frame(key, d, kind, idx):
    s = SPECS[key]
    c = s['c']
    g = Layer(32, 48)
    cx, tw = 16, s['tw']
    stance = s.get('stance', 0)
    if kind == 'walk':
        legf, legb, bob = WALK6[idx]
        swing = [1, 0, -1, -1, 0, 1][idx]
    else:
        bob = IDLE4[idx]
        legf = legb = swing = 0
    top = 19 + bob
    pad = 2 if s.get('belly') else 0
    # 腿 + 鞋
    for dx, side in ((legf, 0), (legb, 1)):
        lx = (cx - 3 - s['leg'] // 2 if side == 0 else cx + 3) + dx + (stance if side == 0 else -stance)
        g.rect(lx, 33 + bob + side, s['leg'], 11, c['pants'])
        g.rect(lx, 44 + bob + side, s['leg'] + 1, 3, c['shoe'])
    # 躯干（belly：下摆外扩 2px 做啤酒肚）
    g.rect(cx - tw // 2, top, tw, 15, c['top'])
    if pad:
        g.rect(cx - tw // 2 - pad, top + 7, tw + 2 * pad, 8, c['top'])
        g.rect(cx - tw // 2 - pad, top + 13, tw + 2 * pad, 2, c['top2'])
    g.vline(cx - tw // 2, top, 15, c['top2'])
    if s.get('shirt'):                       # 敞口夹克里的白衬衫
        g.rect(cx - 2, top + 2, 5, 10, c['white'])
        g.vline(cx - 3, top + 2, 10, c['top2'])
        g.vline(cx + 2, top + 2, 10, c['top2'])
    if s.get('apron'):                       # 碎花围裙
        g.rect(cx - 5, top + 2, 10, 11, c['a2'])
        for dx, dy in ((-3, 3), (1, 5), (-2, 7), (2, 8), (0, 10)):
            g.p(cx + dx, top + dy, c['a1'])
        g.vline(cx - 5, top + 2, 11, c['top2'])
    if s.get('vest'):
        g.rect(cx - 2, top + 1, 5, 12, c['a1'] if c['a1'] == 'white2' else c['white'])
        g.vline(cx - 3, top + 1, 12, c['top2'])
        g.vline(cx + 2, top + 1, 12, c['top2'])
    if s.get('jacket'):
        g.vline(cx, top + 1, 13, c['top2'])
    # 手臂
    for i, ax in enumerate((cx - tw // 2 - 2 - pad, cx + tw // 2 + pad)):
        sw = swing if i == 0 else -swing
        g.rect(ax, top + 2 + sw, 3, 9, c['top2'] if i == 0 else c['top'])
        g.rect(ax, top + 11 + sw, 3, 3, c['skin'])
    # 手中物（保温杯 / 芭蕉扇），落在右手
    if s.get('thermos'):
        hx = cx + tw // 2 + pad - 3
        g.rect(hx, top + 8 + swing, 4, 7, c['a1'])
        g.rect(hx, top + 6 + swing, 4, 2, c['outline'])
    if s.get('fan'):
        fx = cx + tw // 2 + 1
        g.vline(fx + 2, top + 9 + swing, 5, c['a1'])
        for i, w in enumerate((4, 6, 7, 7, 6, 4)):
            g.hline(fx + (7 - w) // 2, top + 13 + i, w, c['a2'])
    # 领口 + 红领巾
    g.rect(cx - 3, top, 6, 2, c['white'])
    if s.get('scarf'):
        g.rect(cx - 3, top + 1, 6, 2, c['a1'])
        g.rect(cx - 1, top + 3, 3, 3, c['a1'])
    if s.get('armband'):
        g.rect(cx + tw // 2, top + 5, 3, 3, c['a1'])
    if s.get('bag'):
        g.vline(cx - tw // 2 - 1, top + 2, 13, c['outline'])
        g.rect(cx + 1, top + 6, 5, 6, c['a2'])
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
    if s.get('cap'):                          # 棒球帽：帽体 + 帽檐
        hb = 4 + bob
        g.rect(7, hb - 3, 18, 5, c['a2'])
        if d == 'down':
            g.rect(6, hb + 2, 20, 2, c['pants'])
        elif d == 'up':
            g.rect(7, hb + 2, 18, 2, c['a2'])
        else:
            g.rect(17, hb + 2, 13, 2, c['pants'])
    if s.get('glasses'):                      # 金丝边 / 老花镜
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
    """内侧亮边：紧贴轮廓、朝左上的一圈，≤8% 像素（AD-122）。"""
    src = [row[:] for row in g.g]
    total = sum(1 for row in src for c in row if c)
    limit = max(6, int(total * cap))
    n = 0
    for y in range(2, 22):                   # 只给头肩一圈受光边，避免躯干出现白条
        for x in range(1, g.w - 1):
            c = src[y][x]
            if c != skin:                        # 亮边只落皮肤，避免发丝里冒白点
                continue
            if src[y - 1][x] == c or src[y][x - 1] == c:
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


def main():
    bad = [(k,) + check(k) for k in SPECS if check(k)[0] > 10]
    if bad:
        for k, n, w in bad:
            print('超额 %-10s %2d 色 (%s)' % (k, n, w))
        raise SystemExit('每帧 ≤10 色不满足')
    total = 0
    for key, s in SPECS.items():
        sh = sheet(key)
        p = os.path.join(HERE, 'char-%s-walk6-idle4-320x192.png' % key)
        A.write_png(p, sh.w, sh.h, sh.rows())
        total += os.path.getsize(p)
        print('%-44s %5.1f KB  最多 %d 色 (%s)'
              % (os.path.basename(p), os.path.getsize(p) / 1024.0, *check(key)))
    keys = list(SPECS)
    cols = 4
    rows = (len(keys) + cols - 1) // cols
    grid = Layer(320 * cols, 192 * rows)
    for i, key in enumerate(keys):
        sh = sheet(key)
        ox, oy = (i % cols) * 320, (i // cols) * 192
        for y in range(192):
            for x in range(320):
                if sh.g[y][x]:
                    grid.p(ox + x, oy + y, sh.g[y][x])
    A.write_png(os.path.join(HERE, 'preview-chars-walk6-idle4.png'),
                grid.w, grid.h, grid.rows())
    print('%d 张合计 %.1f KB' % (len(keys), total / 1024.0))


if __name__ == '__main__':
    main()
