#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""温书瑶四表情重出后的后处理：对齐 + 量四角色值

输入：/tmp/wen2/wenshuyao-{mood}.png（2048 生图底稿，不入仓）
产出：references/samples/bust-wenshuyao-{mood}-512.png（覆盖旧版）

做两件事：
1) 512 降采样；
2) 按「头顶贴 y=24、头中心 x=256」统一头部位置，四张可同参数裁切；
   平移不够时用边缘背景色补边，不缩放（缩放会改脸型）。

背景不做抠像：模型给的是柔和渐变底，硬 key 会在发梢留灰边（上一轮已验证）。
四角实测色值随脚本打印，供接入时定裁切底。
"""

import os
import sys

from PIL import Image

HERE = '/workspace/perfect_life-maisue9e/references/samples'
SRC = '/tmp/wen2'
MOODS = ('calm', 'smile', 'angry', 'sad')
HEAD_TOP = 24
HEAD_CX = 256


def corner_values(im):
    w, h = im.size
    pts = {'TL': (0, 0), 'TR': (w - 16, 0), 'BL': (0, h - 16), 'BR': (w - 16, h - 16)}
    out = {}
    for k, (x, y) in pts.items():
        box = im.crop((x, y, x + 16, y + 16)).resize((1, 1), Image.BOX)
        out[k] = box.getpixel((0, 0))
    return out


def bg_ref(im):
    c = corner_values(im)
    return tuple(sum(c[k][i] for k in c) // 4 for i in range(3))


def head_box(im, bg):
    px = im.load()
    w, h = im.size
    xs, ys = [], []
    for y in range(0, int(h * 0.85), 2):
        for x in range(0, w, 2):
            r, g, b = px[x, y]
            if abs(r - bg[0]) + abs(g - bg[1]) + abs(b - bg[2]) > 62:
                xs.append(x)
                ys.append(y)
    if not xs:
        return None
    top = min(ys)
    band = [(x, y) for x, y in zip(xs, ys) if y < top + 150]
    cx = sum(x for x, _ in band) // len(band)
    return top, cx


def main():
    for m in MOODS:
        im = Image.open(os.path.join(SRC, 'wenshuyao-%s.png' % m)).convert('RGB')
        im = im.resize((512, 512), Image.LANCZOS)
        bg = bg_ref(im)
        hb = head_box(im, bg)
        cv = corner_values(im)
        dx = dy = 0
        if hb:
            top, cx = hb
            dx, dy = HEAD_CX - cx, HEAD_TOP - top
            canvas = Image.new('RGB', (512, 512), bg)
            canvas.paste(im, (dx, dy))
            im = canvas
        im.save(os.path.join(HERE, 'bust-wenshuyao-%s-512.png' % m))
        print('%s: bg=%s 四角=%s 平移=(%+d,%+d)' % (m, bg, cv, dx, dy))


if __name__ == '__main__':
    main()
