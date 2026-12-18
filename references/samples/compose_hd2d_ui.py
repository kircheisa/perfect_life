#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""完美人生·第一部 —— 半写实 HD2D 角色胸像与对话界面 mock

方向（2026-12-18 推翻像素 Q 版）：角色改为半写实 3D 感胸像，512×512，叠进现有
对话框。本脚本只做两件事：

  1) 把生图底稿降到 512×512（LANCZOS），另存一份 4× 放大供人眼查质感；
  2) 用 480×270 像素教室（复用 gen_fangluo_q.classroom_bg）×2 + 现有对话框
     样式（build/app/styles.css）合成 960×540 的界面 mock，用来看半写实胸像
     与像素背景是否打架。

生图底稿不入仓（/tmp/busts），只把最终 512 胸像与 mock 写进 references/samples。

用法：/tmp/venv/bin/python compose_hd2d_ui.py
"""

import os
import sys

from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import gen_fangluo_q as Q  # noqa: E402  复用像素教室与字体

SRC = '/tmp/busts'
OUT = HERE
FILES = [('fangluo-calm', 'bust-fangluo-calm-512.png'),
         ('fangluo-smile', 'bust-fangluo-smile-512.png'),
         ('chuhanya-calm', 'bust-chuhanya-calm-512.png'),
         ('chuhanya-smile', 'bust-chuhanya-smile-512.png')]

# 现有对话框样式（styles.css, --u = 2）
PAPER = (244, 241, 230)
UNIFORM = (63, 111, 181)
UNIFORM_D = (31, 62, 107)
INK = (20, 20, 20)
SYSTEM = (143, 168, 184)
U = 2


def classroom_hd2d_bg():
    """480×270 白天教室（只为本 mock）：窗光 + 黑板 + 地面光斑 + 前景桌影。"""
    g = Q.Grid(480, 270)
    # 后墙：上浅下深 + 墙裙
    g.rect(0, 0, 480, 156, 'wallS3')
    g.rect(0, 0, 480, 26, 'wallS2')
    g.rect(0, 150, 480, 8, 'wallS1')
    g.rect(0, 132, 480, 4, 'khaki1')
    g.dither(0, 26, 480, 8, 'wallS2')
    # 窗：两扇，暖光
    for wx in (30, 186):
        g.rect(wx, 40, 104, 92, 'sun3')
        g.rect(wx, 40, 104, 4, 'sun2')
        g.rect(wx + 4, 44, 96, 84, 'sun3')
        g.dither(wx + 6, 46, 92, 80, 'sun2')
        g.rect(wx + 48, 40, 5, 92, 'wallS2')
        g.rect(wx, 84, 104, 4, 'wallS2')
        g.rect(wx - 4, 36, 4, 100, 'wood3')
        g.rect(wx, 136, 108, 4, 'wood2')
    # 黑板
    g.rect(320, 44, 148, 82, 'wood2')
    g.rect(324, 48, 140, 74, 'board1')
    g.dither(328, 96, 132, 24, 'board0')
    g.hline(336, 64, 38, 'chalk1')
    g.hline(336, 72, 76, 'chalk0')
    g.hline(336, 80, 58, 'chalk0')
    g.hline(390, 88, 42, 'chalk0')
    # 地面带 + 从窗来的光斑
    g.rect(0, 156, 480, 114, 'floor2')
    for y in (156, 172, 192, 216, 246):
        g.hline(0, y, 480, 'floor1')
    for x in range(0, 480, 36):
        g.vline(x, 156, 114, 'floor1')
    for x0, w in ((26, 96), (182, 96)):
        for i in range(0, 40, 2):
            g.hline(x0 + i // 2, 172 + i, w - i, 'floor3')
    g.dither(0, 262, 480, 8, 'floor0')
    # 前景两张课桌剪影，压住画面下缘
    for dx in (12, 210, 402):
        g.rect(dx, 224, 76, 8, 'wood1')
        g.rect(dx + 4, 232, 6, 32, 'wood0')
        g.rect(dx + 66, 232, 6, 32, 'wood0')
        g.rect(dx + 6, 226, 64, 2, 'wood2')
    return g.image()


def export_busts():
    out = []
    for src, dst in FILES:
        im = Image.open(os.path.join(SRC, src + '.png')).convert('RGB')
        im = im.resize((512, 512), Image.LANCZOS)
        im.save(os.path.join(OUT, dst))
        out.append(dst)
    return out


def font_px(size, serif=False):
    paths = ['/usr/share/fonts/opentype/noto/NotoSerifCJK-Regular.ttc',
             '/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc']
    if not serif:
        paths.reverse()
    from PIL import ImageFont
    for p in paths:
        if os.path.exists(p):
            try:
                return ImageFont.truetype(p, size)
            except Exception:
                continue
    return None


def rect_px(dr, x, y, w, h, fill, outline=None, width=0):
    dr.rectangle((x, y, x + w - 1, y + h - 1), fill=fill, outline=outline,
                 width=width)


def build_mock(bust_name='bust-fangluo-calm-512.png', speaker='方洛',
               lines=('课本先放桌角，别压着作业本。', '你手上的墨，洗得掉吗？'),
               out='ui-dialogue-hd2d-960x540.png'):
    # 背景：像素教室 ×2（与灰盒同源，用来看画风是否打架）
    bg = classroom_hd2d_bg().convert('RGB').resize((960, 540), Image.NEAREST)
    im = bg.copy()
    dr = ImageDraw.Draw(im)

    # 对话框：left/right 18、bottom 12、padding 8/14、border 4、脸框 128
    face = 64 * U
    pad_x, pad_y = 7 * U, 4 * U
    bw = 2 * U
    box_h = face + pad_y * 2 + bw * 2
    x0 = 9 * U
    x1 = 960 - 9 * U
    y1 = 540 - 6 * U
    y0 = y1 - box_h
    # 硬投影
    rect_px(dr, x0 + 4, y0 + 4, x1 - x0, box_h, (0, 0, 0, 0), (0, 0, 0))
    dr.rectangle((x0 + 4, y0 + 4, x1 + 4, y1 + 4), fill=(38, 34, 28))
    # 纸底 + 校服蓝框
    rect_px(dr, x0, y0, x1 - x0, box_h, PAPER)
    dr.rectangle((x0, y0, x1 - 1, y1 - 1), outline=UNIFORM, width=bw)
    # 内嵌像素高光/暗边（inset 1u / -2u）
    dr.line((x0 + bw, y0 + bw, x1 - bw - 1, y0 + bw), fill=(251, 253, 255))
    dr.line((x0 + bw, y0 + bw, x0 + bw, y1 - bw - 1), fill=(251, 253, 255))
    dr.line((x0 + 2, y1 - bw - 2, x1 - 2, y1 - bw - 2), fill=(201, 210, 218))
    dr.line((x1 - 2, y0 + 2, x1 - 2, y1 - 2), fill=(201, 210, 218))

    # 脸框：128×128，对齐底部，border 2px --system
    fx = x0 + bw + pad_x
    fy = y1 - bw - pad_y - face
    bust = Image.open(os.path.join(OUT, bust_name)).convert('RGB')
    bust = bust.resize((face - 4, face - 4), Image.LANCZOS)
    rect_px(dr, fx, fy, face, face, (223, 230, 236))
    im.paste(bust, (fx + 2, fy + 2))
    dr.rectangle((fx, fy, fx + face - 1, fy + face - 1), outline=SYSTEM, width=2)

    # 名字牌：校服蓝块 + 白字，压在文字列左上
    tx = fx + face + 6 * U
    plate_font = font_px(int(5.4 * U) + 2)
    tw = dr.textlength(speaker, font=plate_font) if plate_font else 24
    pw, ph = int(tw) + 12, int(7 * U) + 4
    rect_px(dr, tx, fy - ph + 6, pw, ph, UNIFORM)
    dr.rectangle((tx, fy - ph + 6, tx + pw - 1, fy - ph + 6 + ph - 1),
                 outline=UNIFORM_D, width=1)
    if plate_font:
        dr.text((tx + 6, fy - ph + 4), speaker, font=plate_font, fill=(255, 255, 255))

    # 对白：16px，行高 1.6
    body = font_px(16, serif=True)
    cy = fy + 10
    for ln in lines:
        if body:
            dr.text((tx, cy), ln, font=body, fill=INK)
        cy += int(16 * 1.6)
    # 继续标记
    if body:
        dr.text((x1 - 40, cy - 14), '▼', font=font_px(14), fill=(154, 164, 173))

    # 左上 HUD：任务行（词典风），顺手检查冷色面板
    hfont = font_px(13)
    if hfont:
        dr.rectangle((16, 14, 292, 44), fill=(214, 222, 227),
                     outline=(110, 131, 145), width=2)
        dr.text((26, 21), '今天：开学第一天 · 距月考 28 天', font=hfont,
                fill=(36, 49, 58))
        dr.rectangle((742, 14, 944, 44), fill=(214, 222, 227),
                     outline=(110, 131, 145), width=2)
        dr.text((756, 21), '¥ 12.50', font=hfont, fill=(36, 49, 58))
        dr.ellipse((916, 22, 932, 38), fill=(232, 195, 90),
                   outline=(168, 134, 47))

    im.save(os.path.join(OUT, out))
    return out


def main():
    names = export_busts()
    mock = build_mock()
    print('胸像:', ', '.join(names))
    print('mock:', mock)


if __name__ == '__main__':
    main()
