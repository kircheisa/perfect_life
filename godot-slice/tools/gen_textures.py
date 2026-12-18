#!/usr/bin/env python3
"""为 godot-slice 生成程序化贴图。

不读取、不修改 build/app；唯一的输入是仓库里已有的方洛胸像（用于取色/做 2D 立牌），
输出到 godot-slice/assets/tex/。可重复运行，结果确定（固定随机种子）。

用法： python3 tools/gen_textures.py
"""
import json
import os
import math
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REPO = os.path.dirname(ROOT)
OUT = os.path.join(ROOT, "assets", "tex")
BUST = os.path.join(REPO, "build", "app", "assets", "busts5", "bust-fangluo-calm.webp")
os.makedirs(OUT, exist_ok=True)

RNG = np.random.default_rng(20261218)


# ---------------------------------------------------------------- noise utils
def value_noise(h, w, cells, seed):
    rng = np.random.default_rng(seed)
    g = rng.random((cells + 1, cells + 1)).astype(np.float32)
    img = np.array(Image.fromarray(g, mode="F").resize((w, h), Image.BICUBIC))
    return img


def fbm(h, w, cells0, octaves=4, seed=1, persistence=0.5):
    acc = np.zeros((h, w), np.float32)
    amp = 1.0
    norm = 0.0
    c = cells0
    for o in range(octaves):
        acc += amp * value_noise(h, w, c, seed + o * 97)
        norm += amp
        amp *= persistence
        c *= 2
    return acc / norm


def lerp(a, b, t):
    return a + (b - a) * t


def to_img(arr, alpha=None):
    """arr: HxWx3 float 0..1"""
    rgb = np.clip(arr * 255.0, 0, 255).astype(np.uint8)
    if alpha is None:
        return Image.fromarray(rgb, "RGB")
    a = np.clip(alpha * 255.0, 0, 255).astype(np.uint8)
    return Image.fromarray(np.dstack([rgb, a]), "RGBA")


def colorize(h, w, dark, light, t):
    d = np.array(dark, np.float32) / 255.0
    l = np.array(light, np.float32) / 255.0
    t3 = t[..., None]
    return d * (1 - t3) + l * t3


# ------------------------------------------------------------------ wood floor
def wood_floor():
    H = W = 1024
    planks = 6
    ph = H // planks
    img = np.zeros((H, W, 3), np.float32)
    grain = fbm(H, W, 4, 5, seed=11)
    streak = fbm(H, W, 2, 6, seed=23)
    for i in range(planks):
        y0, y1 = i * ph, (i + 1) * ph
        base = 0.55 + 0.10 * RNG.random()
        hue = RNG.normal(0, 0.045)
        t = np.zeros((ph, W), np.float32)
        t += 0.58 * grain[y0:y1]
        t += 0.20 * streak[y0:y1]
        # 木纹：横向拉长的细线
        lines = value_noise(ph, W, 40, 300 + i)
        t += 0.16 * (np.sin(lines * 34.0 + np.linspace(0, 6, W)[None, :]) * 0.5 + 0.5)
        t = np.clip((t - 0.35) * 1.2, 0, 1)
        col = colorize(ph, W, (118, 84, 58), (208, 172, 134), t)
        # 每块板整体明暗
        col *= base + 0.22
        # 板缝/端头暗线
        col[0:2, :] *= 0.55
        col[-2:, :] *= 0.6
        img[y0:y1] = np.clip(col, 0, 1)
    # 使用痕迹：不规则暗斑
    dirt = fbm(H, W, 3, 4, seed=77)
    img *= (0.86 + 0.20 * dirt)[..., None]
    # 轻微高光（打蜡地板）
    sheen = fbm(H, W, 6, 3, seed=91)
    img = np.clip(img + (sheen[..., None] - 0.5) * 0.06, 0, 1)
    to_img(img).save(os.path.join(OUT, "wood_floor.png"))


# ------------------------------------------------------------------ wall / desk
def plaster(name, lower=(255, 250, 240), upper=(228, 218, 202)):
    H = W = 512
    n = fbm(H, W, 3, 5, seed=31)
    n2 = fbm(H, W, 8, 4, seed=41)
    t = np.clip(0.45 * n + 0.55 * n2, 0, 1)
    img = colorize(H, W, lower, upper, t)
    # 水渍/污点
    stains = fbm(H, W, 2, 5, seed=55)
    mask = np.clip((stains - 0.62) * 4.0, 0, 1)
    img *= (1.0 - 0.16 * mask)[..., None]
    # 细颗粒
    img += (RNG.random((H, W, 1)).astype(np.float32) - 0.5) * 0.02
    to_img(np.clip(img, 0, 1)).save(os.path.join(OUT, name))


def desk_wood():
    H = W = 512
    n = fbm(H, W, 5, 5, seed=13)
    lines = value_noise(H, W, 64, 17)
    t = np.clip(0.45 + 0.5 * n + 0.12 * np.sin(lines * 40 + np.linspace(0, 8, W)[None, :]), 0, 1)
    img = colorize(H, W, (104, 66, 38), (206, 158, 108), t)
    scratch = fbm(H, W, 40, 3, seed=19)
    img *= (0.92 + 0.16 * scratch)[..., None]
    to_img(np.clip(img, 0, 1)).save(os.path.join(OUT, "desk_wood.png"))


def blackboard():
    W, H = 1024, 512
    n = fbm(H, W, 4, 5, seed=61)
    img = colorize(H, W, (26, 42, 34), (58, 82, 66), np.clip(n * 1.2, 0, 1))
    # 擦痕：横向浅色条带
    for _ in range(26):
        y = RNG.integers(0, H)
        h = RNG.integers(6, 34)
        x0 = RNG.integers(-100, W)
        w = RNG.integers(160, 640)
        band = np.zeros((H, W), np.float32)
        band[max(0, y):y + h, max(0, x0):min(W, x0 + w)] = 1.0
        band = np.array(Image.fromarray((band * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(9)),
                        np.float32) / 255.0
        img = np.clip(img + band[..., None] * 0.055, 0, 1)
    # 粉笔白灰
    dust = fbm(H, W, 30, 3, seed=67)
    img = np.clip(img + (dust[..., None] - 0.5) * 0.05, 0, 1)
    img[:6, :, :] *= 0.8
    to_img(img).save(os.path.join(OUT, "blackboard.png"))


# ------------------------------------------------------------------ outfit cloth
def cloth(name, base=(238, 240, 240), size=256, weave=0.035):
    H = W = size
    n = fbm(H, W, 6, 4, seed=71)
    img = np.repeat(np.array(base, np.float32)[None, None, :] / 255.0, H, 0).repeat(W, 1)
    img *= (0.94 + 0.12 * n)[..., None]
    yy, xx = np.mgrid[0:H, 0:W]
    img += (np.sin(xx * 2.4) * np.sin(yy * 2.4))[..., None] * weave
    to_img(np.clip(img, 0, 1)).save(os.path.join(OUT, name))


# ------------------------------------------------------------------ hair cards
def hair_card(name, seed, shape="bang", size=512):
    """生成一束发丝的 alpha 卡：发根宽、发梢收，多股叠出体积，轮廓参差。"""
    S = size
    img = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    rng = np.random.default_rng(seed)

    def strand(x0, top, bot, curl, width, col, steps=20, wob=0.016):
        left, right = [], []
        for s in range(steps + 1):
            t = s / steps
            x = x0 + curl * (t ** 2) + math.sin(t * 2.7 + x0 * 0.05) * S * wob
            y = lerp(top, bot, t)
            wd = width * (1.0 - t) ** 0.85 * 0.5 + 0.6
            left.append((x - wd, y))
            right.append((x + wd, y))
        d.polygon(left + right[::-1], fill=col)

    # 底层：短而宽的发股铺满卡片，构成发团体积
    for i in range(70):
        x0 = rng.uniform(-S * 0.02, S * 1.02)
        top = rng.uniform(-S * 0.25, S * 0.06)
        length = rng.uniform(S * 0.30, S * 0.72)
        shade = rng.uniform(0.0, 0.55)
        col = (int(lerp(24, 58, shade)), int(lerp(18, 44, shade)), int(lerp(17, 40, shade)), 255)
        strand(x0, top, top + length, rng.uniform(-0.1, 0.1) * S, rng.uniform(9, 22), col, steps=8, wob=0.01)
    # 上层：细长发丝，末端收尖
    for i in range(140):
        x0 = rng.uniform(-S * 0.02, S * 1.02)
        if shape == "bang":
            top = rng.uniform(-S * 0.3, -S * 0.02)
            bot = rng.uniform(S * 0.45, S * (0.98 if i % 3 else 0.8))
        elif shape == "back":
            top = rng.uniform(-S * 0.3, -S * 0.02)
            bot = rng.uniform(S * 0.7, S * 1.05)
        else:  # side
            top = rng.uniform(-S * 0.25, S * 0.08)
            bot = rng.uniform(S * 0.55, S)
        curl = rng.uniform(-0.14, 0.14) * S
        shade = rng.uniform(0.0, 1.0)
        col = (int(lerp(32, 96, shade)), int(lerp(24, 74, shade)), int(lerp(22, 66, shade)), 255)
        strand(x0, top, bot, curl, rng.uniform(4.0, 15.0), col)
    img = img.filter(ImageFilter.GaussianBlur(0.7))
    # 轮廓：把边缘的 alpha 打散成参差发梢
    a = np.array(img.split()[3], np.float32) / 255.0
    ragged = fbm(S, S, 24, 3, seed=seed + 7)
    a = a * np.clip(0.55 + ragged * 0.9, 0, 1)
    a = np.array(Image.fromarray((a * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.2)), np.float32) / 255.0
    rgb = np.array(img.convert("RGB"), np.float32)
    Image.fromarray(np.dstack([rgb, a * 255]).astype(np.uint8), "RGBA").save(os.path.join(OUT, name))


# ------------------------------------------------------------------ face parts
def eye_tex():
    S = 256
    img = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    # 眼白（水平橄榄形）
    d.ellipse([8, 62, S - 8, S - 62], fill=(246, 240, 236, 255))
    # 虹膜
    cx, cy, r = S / 2, S / 2, 62
    for i in range(r, 0, -1):
        t = i / r
        col = (int(lerp(20, 92, 1 - t)), int(lerp(14, 60, 1 - t)), int(lerp(12, 44, 1 - t)), 255)
        d.ellipse([cx - i, cy - i * 1.04, cx + i, cy + i * 1.04], fill=col)
    # 瞳孔
    d.ellipse([cx - 26, cy - 28, cx + 26, cy + 28], fill=(9, 7, 7, 255))
    # 高光
    d.ellipse([cx - 34, cy - 40, cx - 6, cy - 14], fill=(255, 252, 248, 235))
    d.ellipse([cx + 12, cy + 12, cx + 26, cy + 26], fill=(255, 250, 245, 90))
    # 上眼睑阴影 + 睫毛线
    d.arc([6, 56, S - 6, S - 40], start=185, end=355, fill=(38, 26, 24, 255), width=9)
    d.arc([10, 66, S - 10, S - 46], start=190, end=350, fill=(120, 96, 90, 110), width=5)
    # 下眼睑
    d.arc([12, 74, S - 12, S - 54], start=15, end=165, fill=(150, 118, 108, 120), width=4)
    img = img.filter(ImageFilter.GaussianBlur(0.7))
    img.save(os.path.join(OUT, "eye.png"))


def mouth_tex():
    W, H = 256, 128
    img = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    # 闭合微笑：中间厚、两端收细，整体落在画布中央
    pts = []
    for i in range(41):
        t = i / 40
        x = lerp(46, W - 46, t)
        y = H * 0.40 + math.sin(t * math.pi) * H * 0.17
        pts.append((x, y))
    for i in range(40):
        x0, y0 = pts[i]
        x1, y1 = pts[i + 1]
        w = 2 + int(7 * math.sin(math.pi * ((i + 0.5) / 40)))
        d.line([(x0, y0), (x1, y1)], fill=(74, 34, 32, 255), width=w)
    img = img.filter(ImageFilter.GaussianBlur(1.0))
    lip = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    dl = ImageDraw.Draw(lip)
    dl.ellipse([60, 62, W - 60, H - 6], fill=(188, 112, 104, 52))
    dl.ellipse([70, 12, W - 70, 52], fill=(196, 128, 118, 26))
    lip = lip.filter(ImageFilter.GaussianBlur(8))
    img = Image.alpha_composite(lip, img)
    img.save(os.path.join(OUT, "mouth.png"))


def brow_tex():
    W, H = 256, 96
    img = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    for i in range(48):
        t = i / 47
        x0 = lerp(20, W - 20, t)
        y0 = H * 0.62 - math.sin(t * math.pi) * H * 0.24
        x1 = lerp(20, W - 20, t + 1 / 47)
        y1 = H * 0.62 - math.sin((t + 1 / 47) * math.pi) * H * 0.24
        w = int(lerp(9, 3, t ** 0.7))
        d.line([(x0, y0), (x1, y1)], fill=(34, 24, 21, 255), width=w)
    img = img.filter(ImageFilter.GaussianBlur(1.4))
    img.save(os.path.join(OUT, "brow.png"))


# ------------------------------------------------------------------ light gobo
def sun_cookie():
    S = 1024
    img = Image.new("L", (S, S), 255)
    d = ImageDraw.Draw(img)
    # 窗框：3 列 × 2 行，中间竖梃/横档
    cols, rows = 3, 2
    m = 26
    w = (S - m * 2) / cols
    h = (S - m * 2 - 40) / rows
    for c in range(cols):
        for r in range(rows):
            x0 = m + c * w
            y0 = m + r * h
            d.rectangle([x0, y0, x0 + w, y0 + h], fill=255)
    # 框线变暗
    frame = Image.new("L", (S, S), 0)
    df = ImageDraw.Draw(frame)
    for c in range(cols + 1):
        x = m + c * w
        df.rectangle([x - 11, m - 11, x + 11, S - m + 11], fill=255)
    for r in range(rows + 1):
        y = m + r * h
        df.rectangle([m - 11, y - 11, S - m + 11, y + 11], fill=255)
    df.rectangle([0, 0, S, m - 12], fill=255)
    df.rectangle([0, S - m + 12, S, S], fill=255)
    frame = frame.filter(ImageFilter.GaussianBlur(5))
    dark = Image.new("L", (S, S), 255)
    dark.paste(frame, (0, 0))
    img = Image.composite(Image.new("L", (S, S), 40), img, dark)
    # 树叶斑驳：把部分区域再压暗
    n = fbm(S, S, 9, 5, seed=101)
    n_img = Image.fromarray((np.clip((n - 0.5) * 3 + 0.5, 0, 1) * 255).astype(np.uint8)).filter(
        ImageFilter.GaussianBlur(7))
    img = Image.composite(img, Image.new("L", (S, S), 120), Image.fromarray(
        (np.clip(np.array(n_img, np.float32) / 255.0 * 1.4 - 0.55, 0, 1) * 255).astype(np.uint8)))
    img = img.filter(ImageFilter.GaussianBlur(3))
    img.save(os.path.join(OUT, "sun_cookie.png"))


def exterior():
    """窗外背景：暖色天空 + 失焦红楼与树影（自带模糊，读作景深散景）。"""
    W, H = 1024, 640
    img = Image.new("RGB", (W, H), (255, 236, 206))
    d = ImageDraw.Draw(img)
    for y in range(H):
        t = y / H
        col = (int(lerp(176, 255, t ** 0.8)), int(lerp(198, 226, t ** 0.9)), int(lerp(228, 196, t)))
        d.line([(0, y), (W, y)], fill=col)
    # 红砖教学楼
    d.rectangle([120, 250, 720, 640], fill=(178, 96, 74))
    for r in range(6):
        for c in range(9):
            x = 150 + c * 62
            y = 280 + r * 58
            d.rectangle([x, y, x + 34, y + 34], fill=(112, 76, 66))
    d.rectangle([120, 240, 720, 258], fill=(206, 190, 168))
    # 树冠
    rng = np.random.default_rng(5)
    for i in range(70):
        x = rng.uniform(-60, 340)
        y = rng.uniform(-40, 500)
        r = rng.uniform(40, 120)
        g = rng.uniform(0.55, 1.0)
        d.ellipse([x - r, y - r, x + r, y + r], fill=(int(96 * g + 40), int(126 * g + 30), int(58 * g + 20)))
    img = img.filter(ImageFilter.GaussianBlur(7))
    # 阳光过曝
    glow = Image.new("RGB", (W, H), (0, 0, 0))
    dg = ImageDraw.Draw(glow)
    dg.ellipse([-200, -260, 700, 360], fill=(120, 100, 70))
    glow = glow.filter(ImageFilter.GaussianBlur(120))
    img = Image.blend(img, Image.new("RGB", (W, H), (255, 232, 196)), 0.18)
    arr = np.array(img, np.float32) + np.array(glow, np.float32) * 0.9
    Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8)).save(os.path.join(OUT, "exterior.png"))


# ------------------------------------------------------------- bust -> cutout
def bust_cutout():
    """胸像 -> 羽化 alpha 卡（2D 立牌用）。不做精细抠图，只做椭圆羽化，如实报告。"""
    im = Image.open(BUST).convert("RGB")
    im = im.resize((512, 512), Image.LANCZOS)
    W, H = im.size
    yy, xx = np.mgrid[0:H, 0:W]
    cx, cy = 0.5, 0.40
    nx = (xx / W - cx) / 0.395
    ny = (yy / H - cy) / 0.435
    r = np.sqrt(nx ** 2 + ny ** 2)
    alpha = np.clip((1.0 - r) / 0.075, 0, 1) ** 0.7
    alpha *= np.clip((yy / H - 0.02) * 8, 0, 1)
    a = (alpha * 255).astype(np.uint8)
    out = np.dstack([np.array(im), a])
    Image.fromarray(out, "RGBA").save(os.path.join(OUT, "bust_fangluo_cutout.png"))


def blob_shadow():
    S = 256
    yy, xx = np.mgrid[0:S, 0:S].astype(np.float32)
    r = np.sqrt(((xx - S / 2) / (S * 0.5)) ** 2 + ((yy - S / 2) / (S * 0.5)) ** 2)
    a = np.clip((1.0 - r) / 0.85, 0, 1) ** 1.6
    rgb = np.repeat(np.zeros((S, S, 1), np.float32) + 0.02, 3, 2)
    Image.fromarray(np.dstack([rgb * 255, a * 255]).astype(np.uint8), "RGBA").save(
        os.path.join(OUT, "blob_shadow.png"))


def skin_palette():
    """从方洛胸像采样皮肤/头发/衣服基色，供 3D 材质取色。"""
    im = np.array(Image.open(BUST).convert("RGB").resize((256, 256)), np.float32) / 255.0

    def patch(x, y, s=6):
        p = im[y - s:y + s, x - s:x + s].reshape(-1, 3)
        return [round(float(v), 4) for v in np.median(p, axis=0)]

    pal = {
        "_note": "由 build/app/assets/busts5/bust-fangluo-calm.webp 采样，作为 3D 材质基色，供美术校色",
        "skin_check": patch(128, 150),
        "skin_forehead": patch(128, 108),
        "hair": patch(128, 44),
        "uniform_white": patch(120, 236),
        "scarf_red": patch(150, 244),
        "bg": patch(20, 20),
    }
    with open(os.path.join(OUT, "skin_palette.json"), "w") as f:
        json.dump(pal, f, indent=2)
    print("skin palette:", json.dumps(pal, ensure_ascii=False))


def skin_face():
    """头部球面 UV 贴图（u=方位角/2π，正面在 u=0.25；v=纬度，顶部 0）。
    只做很轻的色差：脸颊血se、眼窝阴影、下颌冷影，配合 SSS 让脸不吃塑料感。"""
    W, H = 2048, 1024
    base = np.array([0.615, 0.455, 0.385], np.float32)
    img = np.repeat(np.repeat(base[None, None, :], H, 0), W, 1)
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    u = xx / W
    v = yy / H

    def blob(cu, cv, ru, rv, col, amt):
        nonlocal img
        d = np.sqrt(((u - cu) / ru) ** 2 + ((v - cv) / rv) ** 2)
        m = np.clip(1.0 - d, 0.0, 1.0) ** 1.6 * amt
        m3 = m[..., None]
        c = np.array(col, np.float32)
        img = img * (1 - m3) + c * m3

    # 脸颊（左右对称，正面 u=0.25；v=acos(y)/π，眼在 v≈0.50）
    for du in (-0.075, 0.075):
        blob(0.25 + du, 0.552, 0.075, 0.070, (0.86, 0.47, 0.40), 0.34)
    # 鼻头/嘴唇周围
    blob(0.25, 0.588, 0.030, 0.026, (0.87, 0.50, 0.43), 0.24)
    blob(0.25, 0.612, 0.058, 0.020, (0.80, 0.44, 0.40), 0.16)
    # 眼窝轻微压暗
    for du in (-0.085, 0.085):
        blob(0.25 + du, 0.482, 0.055, 0.030, (0.70, 0.48, 0.40), 0.26)
    # 下颌/颈部冷影
    blob(0.25, 0.700, 0.15, 0.050, (0.62, 0.45, 0.42), 0.22)
    # 耳朵略红（u≈0.0 与 0.5 是 ±X 两侧）
    for cu in (0.005, 0.495):
        blob(cu, 0.545, 0.022, 0.045, (0.86, 0.50, 0.44), 0.32)

    # 鼻孔（很轻）
    for du in (-0.017, 0.017):
        blob(0.25 + du, 0.5825, 0.010, 0.006, (0.52, 0.36, 0.33), 0.32)

    # 细颗粒，避免大片纯色
    n = fbm(H, W, 60, 3, seed=131)
    img *= (0.97 + 0.05 * n)[..., None]
    img = np.clip(img, 0, 1)
    # 图像模糊一点点，去掉斑点感
    im = to_img(img).filter(ImageFilter.GaussianBlur(2.0)).convert("RGBA")

    # 嘴：直接烘进脸贴图（下巴区纵向压缩，几何贴片容易陷进皮肤）
    d = ImageDraw.Draw(im)
    cx = 0.25 * W
    cy = 0.6265 * H
    half = 0.060 * W           # 半宽（约 21.6°）
    pts = []
    for i in range(49):
        t = i / 48
        x = cx - half + 2 * half * t
        y = cy - 0.005 * H + math.sin(t * math.pi) * 0.012 * H
        pts.append((x, y))
    for i in range(48):
        t = i / 48
        w = 2 + int(9 * math.sin(math.pi * ((i + 0.5) / 48)))
        d.line([pts[i], pts[i + 1]], fill=(40, 15, 14, 255), width=w)
    # 下唇柔光
    lip = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    dl = ImageDraw.Draw(lip)
    dl.ellipse([cx - half * 1.05, cy + 0.004 * H, cx + half * 1.05, cy + 0.036 * H], fill=(190, 118, 108, 40))
    lip = lip.filter(ImageFilter.GaussianBlur(10))
    im = Image.alpha_composite(im, lip)
    im = im.filter(ImageFilter.GaussianBlur(1.2))
    im.convert("RGB").save(os.path.join(OUT, "skin_face.png"))


if __name__ == "__main__":
    wood_floor()
    plaster("wall_plaster.png", lower=(238, 232, 218), upper=(224, 214, 196))
    plaster("wall_lower.png", lower=(150, 166, 146), upper=(118, 138, 122))
    desk_wood()
    blackboard()
    cloth("cloth_white.png", (236, 238, 238))
    cloth("cloth_navy.png", (32, 46, 86))
    hair_card("hair_bang.png", 3, "bang")
    hair_card("hair_bang2.png", 9, "bang")
    hair_card("hair_side.png", 21, "side")
    hair_card("hair_back.png", 33, "back")
    eye_tex()
    mouth_tex()
    brow_tex()
    sun_cookie()
    exterior()
    bust_cutout()
    skin_face()
    blob_shadow()
    skin_palette()
    print("textures ->", OUT)
