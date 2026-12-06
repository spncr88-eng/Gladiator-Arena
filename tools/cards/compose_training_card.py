#!/usr/bin/env python3
"""Compose a training card using Felix chrome as an exact frame template.

Training layout differs from gladiator cards (title at top, TRAINING plaque,
plain +1, no bottom stats) but the gold frame / Greek-key corners / parchment
tone / title-band treatment are taken from Felix so the set style matches.

Usage:
  python tools/cards/compose_training_card.py \\
    --felix public/models/props/player-board-lab/hero/components/gladiator-felix-compact.png \\
    --art public/approved/training/sword-mastery-gladiator-style-v2.png \\
    --title "SWORD MASTERY" \\
    --rules "Add 1 Sword Mastery die to your character." \\
    --out public/approved/training/sword-mastery-gladiator-style-v3.png
"""

from __future__ import annotations

import argparse
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageOps, ImageStat


TCG = (1000, 1400)
# Keep Felix Greek-key corners + full gold rail untouched (~75–85px deep).
INSET = 78
RADIUS = 28


def _font(path_candidates: list[str], size: int) -> ImageFont.FreeTypeFont:
    for p in path_candidates:
        if Path(p).exists():
            return ImageFont.truetype(p, size)
    return ImageFont.load_default()


def interior_mask(size: tuple[int, int], inset: int, radius: int) -> Image.Image:
    m = Image.new("L", size, 0)
    ImageDraw.Draw(m).rounded_rectangle(
        [inset, inset, size[0] - 1 - inset, size[1] - 1 - inset],
        radius=radius,
        fill=255,
    )
    return m


def scrub_glyphs(band: Image.Image, mode: str) -> Image.Image:
    """Replace light (title) or dark (plaque) glyphs with local fill."""
    arr = np.asarray(band.convert("RGBA")).astype(np.float32)
    r, g, b = arr[:, :, 0], arr[:, :, 1], arr[:, :, 2]
    if mode == "light":
        glyphs = ((r > 200) & (g > 180) & (b > 150)) | (
            (r > 180) & (g > 160) & (b > 140) & (r + g + b > 520)
        )
        red_m = (r > 90) & (r > g + 20) & (r > b + 20) & (r < 210) & (g < 130) & ~glyphs
        fill = (
            np.median(arr[:, :, :3][red_m], axis=0)
            if red_m.sum() > 50
            else np.array([128, 28, 18], dtype=np.float32)
        )
    else:
        glyphs = (r + g + b < 420) & (r < 180)
        cream_m = ~glyphs & (r > 150)
        fill = (
            np.median(arr[:, :, :3][cream_m], axis=0)
            if cream_m.sum() > 20
            else np.array([232, 205, 165], dtype=np.float32)
        )
    soft = np.asarray(
        Image.fromarray((glyphs * 255).astype(np.uint8))
        .filter(ImageFilter.MaxFilter(5 if mode == "light" else 3))
        .filter(ImageFilter.GaussianBlur(0.8 if mode == "light" else 0.7))
    ).astype(np.float32) / 255.0
    for c in range(3):
        arr[:, :, c] = arr[:, :, c] * (1 - soft) + fill[c] * soft
    arr[:, :, 3] = 255
    return Image.fromarray(arr.astype(np.uint8), "RGBA")


def compose(
    felix_path: Path,
    art_path: Path,
    title: str,
    rules: str,
    out_path: Path,
) -> Image.Image:
    W, H = TCG
    felix = ImageOps.fit(
        Image.open(felix_path).convert("RGBA"), TCG, Image.Resampling.LANCZOS
    )
    art_src = ImageOps.fit(
        Image.open(art_path).convert("RGBA"), TCG, Image.Resampling.LANCZOS
    )

    mask = interior_mask(TCG, INSET, RADIUS)
    parch_crop = felix.crop((220, 1080, 780, 1185)).convert("RGB")
    parch_mean = tuple(int(x) for x in ImageStat.Stat(parch_crop).mean)
    rng = np.random.default_rng(3)
    parch = np.clip(
        np.array(parch_mean, dtype=np.int16)
        + rng.integers(-6, 7, (H, W, 3), dtype=np.int16),
        0,
        255,
    ).astype(np.uint8)
    tex = parch_crop.resize(TCG, Image.Resampling.BICUBIC).filter(
        ImageFilter.GaussianBlur(20)
    )
    parch = np.clip(
        parch.astype(np.int16) * 0.55 + np.asarray(tex).astype(np.int16) * 0.45,
        0,
        255,
    ).astype(np.uint8)

    card = felix.copy()
    card.paste(Image.fromarray(parch).convert("RGBA"), (0, 0), mask)

    # Felix geometry mapped from 1102x1427 source
    sx, sy = W / 1102, H / 1427

    def Sx(x: float) -> int:
        return int(round(x * sx))

    def Sy(y: float) -> int:
        return int(round(y * sy))

    # Title band: Felix oxblood + gold trim + extracted laurels (training places it at top).
    nb = np.asarray(felix.crop((Sx(200), Sy(708), Sx(900), Sy(748))).convert("RGB"))
    r, g, b = nb[:, :, 0], nb[:, :, 1], nb[:, :, 2]
    red_m = (r > 90) & (r > g + 25) & (r > b + 25) & (r < 200) & (g < 120)
    # Prefer deeper oxblood (Felix nameplates read warm-brown in compression; bias toward stat-bar red).
    measured = tuple(int(x) for x in np.median(nb[red_m], axis=0)) if red_m.any() else (128, 28, 18)
    deep = (121, 12, 4)
    oxblood = tuple(int(round(m * 0.35 + d * 0.65)) for m, d in zip(measured, deep))

    def extract_laurel(crop: Image.Image) -> Image.Image:
        a = np.asarray(crop.convert("RGBA")).astype(np.float32)
        rr, gg, bb = a[:, :, 0], a[:, :, 1], a[:, :, 2]
        keep = ((rr > 100) & (gg > 80) & (rr + gg > bb + 50) & ~((rr > gg + 40) & (rr > bb + 40) & (gg < 110))) | (
            (rr > 150) & (gg > 110) & (bb < 100)
        )
        alpha = np.asarray(
            Image.fromarray(np.where(keep, 255, 0).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.8))
        )
        out = a.copy()
        out[:, :, 3] = alpha
        return Image.fromarray(out.astype(np.uint8), "RGBA")

    laurel_l = extract_laurel(felix.crop((Sx(245), Sy(702), Sx(335), Sy(758)))).resize((58, 44), Image.Resampling.LANCZOS)
    laurel_r = extract_laurel(felix.crop((Sx(765), Sy(702), Sx(855), Sy(758)))).resize((58, 44), Image.Resampling.LANCZOS)

    inner = INSET + 8
    title_w = W - 2 * inner
    title_h = 70
    title_band = Image.new("RGBA", (title_w, title_h), (*oxblood, 255))
    tarr = np.asarray(title_band).astype(np.int16)
    tarr[:, :, :3] = np.clip(
        tarr[:, :, :3] + np.random.default_rng(4).integers(-5, 6, tarr[:, :, :3].shape, dtype=np.int16),
        0,
        255,
    )
    title_band = Image.fromarray(tarr.astype(np.uint8), "RGBA")
    td = ImageDraw.Draw(title_band)
    td.rectangle([0, 0, title_w - 1, title_h - 1], outline=(186, 145, 70, 255), width=3)
    td.rectangle([3, 3, title_w - 4, title_h - 4], outline=(90, 40, 20, 140), width=1)

    font_title = _font(
        [
            "/usr/share/fonts/truetype/noto/NotoSerif-Bold.ttf",
            "/usr/share/fonts/truetype/liberation/LiberationSerif-Bold.ttf",
        ],
        40,
    )
    font_plaque = _font(
        ["/usr/share/fonts/truetype/liberation/LiberationSerif-Regular.ttf"], 17
    )
    font_body = _font(
        ["/usr/share/fonts/truetype/liberation/LiberationSerif-Regular.ttf"], 26
    )
    font_plus = _font(
        [
            "/usr/share/fonts/truetype/noto/NotoSerif-Bold.ttf",
            "/usr/share/fonts/truetype/liberation/LiberationSerif-Bold.ttf",
        ],
        72,
    )

    bbox = td.textbbox((0, 0), title, font=font_title)
    tw, th = bbox[2] - bbox[0], bbox[3] - bbox[1]
    tx, ty = (title_w - tw) // 2, (title_h - th) // 2 - 2
    td.text((tx + 2, ty + 2), title, font=font_title, fill=(30, 12, 8, 180))
    td.text((tx, ty), title, font=font_title, fill=(255, 250, 240, 255))
    title_band.alpha_composite(laurel_l, (max(4, tx - 70), (title_h - 44) // 2))
    title_band.alpha_composite(laurel_r, (min(title_w - 62, tx + tw + 10), (title_h - 44) // 2))
    card.alpha_composite(title_band, (inner, inner + 8))

    art_top = inner + 8 + title_h + 10
    art_bot = int(H * 0.53)
    aw, ah = W - 2 * inner, art_bot - art_top
    # Prefer mid-card illustration region from source art when present
    art_crop = art_src.crop((70, 95, 930, 620))
    art = ImageOps.fit(art_crop.convert("RGB"), (aw, ah), Image.Resampling.LANCZOS).convert(
        "RGBA"
    )
    rim = Image.new("RGBA", (aw + 6, ah + 6), (0, 0, 0, 0))
    ImageDraw.Draw(rim).rectangle(
        [0, 0, rim.width - 1, rim.height - 1], outline=(175, 130, 55, 255), width=3
    )
    rim.alpha_composite(art, (3, 3))
    card.alpha_composite(rim, (inner - 3, art_top - 3))

    plaque_src = scrub_glyphs(
        felix.crop((Sx(360), Sy(780), Sx(740), Sy(825))), "dark"
    )
    pw, ph = 360, 34
    plaque = plaque_src.resize((pw, ph), Image.Resampling.LANCZOS)
    pd = ImageDraw.Draw(plaque)
    pb = pd.textbbox((0, 0), "TRAINING", font=font_plaque)
    lw, lh = pb[2] - pb[0], pb[3] - pb[1]
    pd.text(((pw - lw) // 2, (ph - lh) // 2 - 1), "TRAINING", font=font_plaque, fill=(28, 20, 14, 255))
    plaque_y = art_bot + 16
    card.alpha_composite(plaque, ((W - pw) // 2, plaque_y))

    body_y = plaque_y + ph + 40
    bd = ImageDraw.Draw(card)
    pb = bd.textbbox((0, 0), "+1", font=font_plus)
    pw_ = pb[2] - pb[0]
    diamond = Image.new("RGBA", (72, 72), (0, 0, 0, 0))
    dd = ImageDraw.Draw(diamond)
    dd.polygon([(36, 2), (70, 36), (36, 70), (2, 36)], fill=(42, 118, 52, 255), outline=(25, 70, 30, 255))
    dd.rectangle([33, 12, 39, 46], fill=(250, 250, 245, 255))
    dd.rectangle([26, 22, 46, 26], fill=(250, 250, 245, 255))
    dd.polygon([(28, 46), (44, 46), (36, 56)], fill=(250, 250, 245, 255))
    gx = (W - (pw_ + 14 + 72)) // 2
    bd.text((gx, body_y), "+1", font=font_plus, fill=(22, 14, 10, 255))
    card.alpha_composite(diamond, (gx + pw_ + 12, body_y + 4))
    rb = bd.textbbox((0, 0), rules, font=font_body)
    bd.text(((W - (rb[2] - rb[0])) // 2, body_y + 96), rules, font=font_body, fill=(30, 22, 16, 255))

    final = card.convert("RGB")
    out_path.parent.mkdir(parents=True, exist_ok=True)
    final.save(out_path)
    return final


def main() -> None:
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--felix", type=Path, required=True)
    p.add_argument("--art", type=Path, required=True)
    p.add_argument("--title", required=True)
    p.add_argument("--rules", required=True)
    p.add_argument("--out", type=Path, required=True)
    args = p.parse_args()
    img = compose(args.felix, args.art, args.title, args.rules, args.out)
    print(f"wrote {args.out} ({img.size[0]}x{img.size[1]})")


if __name__ == "__main__":
    main()
