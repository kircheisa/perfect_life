#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""五人 × 四表情胸像交付打包：512 → 256，统一头部基准

对齐口径：头顶 y=24、头中心 x=256（512 坐标系）；缩到 256 后即头顶 y=12、
头中心 x=128。四角背景色与位移写进 manifest.json。

输出目录（共享盘）：/trae/shared/<agent>/busts5-build/
  20 张 bust-<key>-<mood>.png（或 .webp，取总体积更小者）+ manifest.json
512 原图留在 references/samples/，不回写。

用法：/tmp/venv/bin/python pack_busts256.py
"""

import hashlib
import json
import os

from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
SHARED = ('/trae/shared/agv2_d7bb67874970588984b5e706e1a01b7589b71589/'
          'busts5-build')
KEYS = ['fangluo', 'chuhanya', 'suxiaoqing', 'wenshuyao', 'zhangwei']
MOODS = ['calm', 'smile', 'angry', 'sad']
HEAD_TOP, HEAD_CX = 24, 256
OUT = 256


def corners(im):
    w, h = im.size
    return {k: list(im.crop((x, y, x + 16, y + 16)).resize((1, 1), Image.BOX)
                    .getpixel((0, 0)))
            for k, (x, y) in {'TL': (0, 0), 'TR': (w - 16, 0),
                              'BL': (0, h - 16), 'BR': (w - 16, h - 16)}.items()}


def bg_of(cv):
    return [sum(cv[k][i] for k in cv) // 4 for i in range(3)]


def head_anchor(im, bg):
    """只在中部 60% 宽度里找，并要求一行至少 12 个非背景像素，
    避免右上角被轮廓光打亮的背景被误判成头顶。"""
    px = im.load()
    w, h = im.size
    x0, x1 = int(w * 0.2), int(w * 0.8)
    thr = 62
    for y in range(int(h * 0.9)):
        run = 0
        for x in range(x0, x1):
            r, g, b = px[x, y]
            if abs(r - bg[0]) + abs(g - bg[1]) + abs(b - bg[2]) > thr:
                run += 1
        if run >= 12:
            xs = []
            for yy in range(y, min(y + 140, h)):
                for x in range(x0, x1):
                    r, g, b = px[x, yy]
                    if abs(r - bg[0]) + abs(g - bg[1]) + abs(b - bg[2]) > thr:
                        xs.append(x)
            return y, (sum(xs) // len(xs) if xs else w // 2)
    return 0, w // 2


def load_aligned(key, mood):
    src = os.path.join(HERE, 'bust-%s-%s-512.png' % (key, mood))
    im = Image.open(src).convert('RGB')
    cv = corners(im)
    bg = bg_of(cv)
    top, cx = head_anchor(im, bg)
    dx, dy = HEAD_CX - cx, HEAD_TOP - top
    if dx or dy:
        canvas = Image.new('RGB', im.size, tuple(bg))
        canvas.paste(im, (dx, dy))
        im = canvas
    return im, dict(source=os.path.relpath(src, os.path.dirname(HERE)),
                    corners={k: cv[k] for k in ('TL', 'TR', 'BL', 'BR')},
                    bg=bg, head_top_src=top, head_cx_src=cx,
                    shift=[dx, dy])


def main():
    os.makedirs(SHARED, exist_ok=True)
    items = []
    png_total = webp_total = 0
    for key in KEYS:
        for mood in MOODS:
            im, meta = load_aligned(key, mood)
            small = im.resize((OUT, OUT), Image.LANCZOS)
            base = 'bust-%s-%s' % (key, mood)
            p = os.path.join(SHARED, base + '.png')
            small.save(p, optimize=True)
            png_total += os.path.getsize(p)
            w = os.path.join(SHARED, base + '.webp')
            small.save(w, lossless=True, quality=100)
            webp_total += os.path.getsize(w)
            items.append(dict(key=key, mood=mood, base=base, meta=meta,
                              png=os.path.getsize(p), webp=os.path.getsize(w)))
    use_webp = webp_total < png_total * 0.9
    for it in items:
        keep = os.path.join(SHARED, it['base'] + ('.webp' if use_webp else '.png'))
        drop = os.path.join(SHARED, it['base'] + ('.png' if use_webp else '.webp'))
        if os.path.exists(drop):
            os.remove(drop)
        it['file'] = os.path.basename(keep)
        it['bytes'] = os.path.getsize(keep)
        it['sha256'] = hashlib.sha256(open(keep, 'rb').read()).hexdigest()[:16]
    manifest = dict(
        scheme='bust-<key>-<mood>.<ext>',
        spec=dict(size=[OUT, OUT], align='head_top_y=24, head_center_x=256 @512',
                  scale=0.5, background='kept (no keying)', format='webp-lossless'
                  if use_webp else 'png'),
        chars=KEYS, moods=MOODS,
        count=len(items),
        total_bytes=sum(i['bytes'] for i in items),
        max_bytes=max(i['bytes'] for i in items),
        format_compare=dict(png_total=png_total, webp_lossless_total=webp_total,
                            chosen='webp' if use_webp else 'png'),
        items=[dict(file=i['file'], key=i['key'], mood=i['mood'],
                    source_512=i['meta']['source'], corners=i['meta']['corners'],
                    shift_512=i['meta']['shift'],
                    head_top_src=i['meta']['head_top_src'],
                    head_cx_src=i['meta']['head_cx_src'],
                    bytes=i['bytes'], sha256_16=i['sha256']) for i in items])
    mp = os.path.join(SHARED, 'manifest.json')
    with open(mp, 'w', encoding='utf-8') as f:
        json.dump(manifest, f, ensure_ascii=False, indent=2)
    print('format:', manifest['format_compare'])
    print('files:', len(items) + 1, 'images_bytes:', manifest['total_bytes'],
          'manifest_bytes:', os.path.getsize(mp), 'max:', manifest['max_bytes'])
    print('dir:', SHARED)


if __name__ == '__main__':
    main()
