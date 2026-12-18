#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""完美人生·第一部 —— 五人 × 四表情半写实胸像总表与五人同框界面 mock

输入：/tmp/busts2/{char}-{mood}.png（生图底稿 2048×2048，不入仓）
产出（本目录）：
  bust-{char}-{mood}-512.png     20 张 512×512 交付胸像
  cast5-4moods-sheet.png         五人 × 四表情总表（带行列标签）
  strip-{char}-4moods.png        单人四表情条 ×5
  ui-cast5-960x540.png           五人同框 + 现有对话框的界面 mock

规范见 design/ART_DIRECTION.md 第 16 节。
用法：/tmp/venv/bin/python compose_cast5.py
"""

import os
import sys

from PIL import Image, ImageDraw, ImageEnhance

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import compose_hd2d_ui as C5  # noqa: E402  复用教室背景与字体

SRC = '/tmp/busts2'
CHARS = [('fangluo', '方洛'), ('chuhanya', '楚涵雅'), ('suxiaoqing', '苏小晴'),
         ('wenshuyao', '温书瑶'), ('zhangwei', '张伟')]
MOODS = [('calm', '平静'), ('smile', '微笑'), ('angry', '生气'), ('sad', '委屈')]
BG = (26, 24, 22)


def load(c, m):
    # 统一从已交付的 512 胸像读，底稿不入仓；缺文件时回落到 /tmp 草稿
    p = os.path.join(HERE, 'bust-%s-%s-512.png' % (c, m))
    if not os.path.exists(p):
        p = os.path.join(SRC, '%s-%s.png' % (c, m))
        return Image.open(p).convert('RGB').resize((512, 512), Image.LANCZOS)
    return Image.open(p).convert('RGB')


def export():
    for c, _ in CHARS:
        for m, _ in MOODS:
            load(c, m).save(os.path.join(HERE, 'bust-%s-%s-512.png' % (c, m)))


def label(dr, xy, text, font, fill=(232, 226, 214)):
    if font:
        dr.text(xy, text, font=font, fill=fill)


def total_sheet(cell=320, gap=8, left=132, top=64):
    rows = len(CHARS)
    cols = len(MOODS)
    w = left + cols * (cell + gap) + gap
    h = top + rows * (cell + gap) + gap
    im = Image.new('RGB', (w, h), BG)
    dr = ImageDraw.Draw(im)
    f = C5.font_px(26)
    fs = C5.font_px(20)
    for j, (_, mn) in enumerate(MOODS):
        label(dr, (left + j * (cell + gap) + cell // 2 - 26, 20), mn, f)
    for i, (c, cn) in enumerate(CHARS):
        label(dr, (22, top + i * (cell + gap) + cell // 2 - 14), cn, f)
        for j, (m, _) in enumerate(MOODS):
            im.paste(load(c, m).resize((cell, cell), Image.LANCZOS),
                     (left + j * (cell + gap), top + i * (cell + gap)))
    im.save(os.path.join(HERE, 'cast5-4moods-sheet.png'))
    return im


def strips(cell=256):
    f = C5.font_px(22)
    for c, cn in CHARS:
        im = Image.new('RGB', (4 * cell, cell + 40), BG)
        dr = ImageDraw.Draw(im)
        for j, (m, mn) in enumerate(MOODS):
            im.paste(load(c, m).resize((cell, cell), Image.LANCZOS), (j * cell, 0))
            label(dr, (j * cell + 8, cell + 8), mn, f)
        label(dr, (4 * cell - 96, cell + 8), cn, f)
        im.save(os.path.join(HERE, 'strip-%s-4moods.png' % c))


def cast_mock(out='ui-cast5-960x540.png'):
    bg = C5.classroom_hd2d_bg().convert('RGB').resize((960, 540), Image.NEAREST)
    # 场景压一档：让胸像条浮起来（与第 5.2 节的暗角口径一致）
    bg = ImageEnhance.Brightness(bg).enhance(0.86)
    dr = ImageDraw.Draw(bg)
    card = 104
    gap = 18
    total = 5 * card + 4 * gap
    x0 = (960 - total) // 2
    y0 = 46
    for i, (c, cn) in enumerate(CHARS):
        x = x0 + i * (card + gap)
        # 卡底 + 像素双描边（系统灰蓝，冷色只给界面）
        dr.rectangle((x - 3, y0 - 3, x + card + 2, y0 + card + 2), fill=(15, 14, 13))
        dr.rectangle((x - 1, y0 - 1, x + card, y0 + card), fill=(214, 222, 227))
        bg.paste(load(c, 'calm').resize((card, card), Image.LANCZOS), (x, y0))
        dr.rectangle((x, y0, x + card - 1, y0 + card - 1), outline=(110, 131, 145))
        nm = C5.font_px(14)
        if nm:
            tw = dr.textlength(cn, font=nm)
            dr.rectangle((x + card / 2 - tw / 2 - 5, y0 + card - 2,
                          x + card / 2 + tw / 2 + 5, y0 + card + 17),
                         fill=(63, 111, 181))
            dr.text((x + card / 2 - tw / 2, y0 + card), cn, font=nm,
                    fill=(255, 255, 255))
    # 顶部左侧任务行、右侧钱包（沿用 mock 口径）
    hf = C5.font_px(13)
    if hf:
        dr.rectangle((16, 14, 300, 44), fill=(214, 222, 227),
                     outline=(110, 131, 145), width=2)
        dr.text((26, 21), '今天：开学第一天 · 距月考 28 天', font=hf, fill=(36, 49, 58))
        dr.rectangle((742, 14, 944, 44), fill=(214, 222, 227),
                     outline=(110, 131, 145), width=2)
        dr.text((756, 21), '¥ 12.50', font=hf, fill=(36, 49, 58))
        dr.ellipse((916, 22, 932, 38), fill=(232, 195, 90), outline=(168, 134, 47))
    # 对话框：苏小晴说话（脸框 128，与 CSS 一致）
    face, pad_x, pad_y, bw = 128, 14, 8, 4
    box_h = face + pad_y * 2 + bw * 2
    x0d, x1d = 18, 942
    y1d = 540 - 12
    y0d = y1d - box_h
    dr.rectangle((x0d + 4, y0d + 4, x1d + 4, y1d + 4), fill=(38, 34, 28))
    dr.rectangle((x0d, y0d, x1d, y1d), fill=C5.PAPER)
    dr.rectangle((x0d, y0d, x1d - 1, y1d - 1), outline=C5.UNIFORM, width=bw)
    dr.line((x0d + bw, y0d + bw, x1d - bw - 1, y0d + bw), fill=(251, 253, 255))
    fx = x0d + bw + pad_x
    fy = y1d - bw - pad_y - face
    bg.paste(load('suxiaoqing', 'smile').resize((face - 4, face - 4), Image.LANCZOS),
             (fx + 2, fy + 2))
    dr.rectangle((fx, fy, fx + face - 1, fy + face - 1), outline=C5.SYSTEM, width=2)
    pf = C5.font_px(15)
    tx = fx + face + 12
    tw = dr.textlength('苏小晴', font=pf)
    dr.rectangle((tx, fy - 12, tx + tw + 12, fy + 8), fill=C5.UNIFORM)
    dr.rectangle((tx, fy - 12, tx + tw + 11, fy + 7), outline=C5.UNIFORM_D)
    dr.text((tx + 6, fy - 10), '苏小晴', font=pf, fill=(255, 255, 255))
    bf = C5.font_px(16, serif=True)
    for k, ln in enumerate(('本女侠早饭没吃，你那半个馒头，分我呗？',
                            '切，我又不是讨饭的——就一口。')):
        dr.text((tx, fy + 22 + k * 26), ln, font=bf, fill=C5.INK)
    dr.text((x1d - 40, y0d + box_h - 34), '▼', font=C5.font_px(14), fill=(154, 164, 173))
    bg.save(os.path.join(HERE, out))


def main():
    total_sheet()
    strips()
    cast_mock()
    print('done')


if __name__ == '__main__':
    main()
