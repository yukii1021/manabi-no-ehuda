#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""カード・立ち絵・背景・アイコンの画像を軽量WebPに変換する。

使い方:
  python3 tools/optimize_images.py

- assets/cards: 5:7にセンタークロップして 480x672 / WebP品質76（元ファイルは削除）
- assets/character: 最大 800x1300 / WebP品質82（透過を保持）
  背景が塗りつぶしの画像（透過なし）は、OpenCVのGrabCutで背景を切り抜いてから軽量化します
- assets/home: 最大 1200x2000 / WebP品質80
- assets/icons: 最大 320x320 / WebP品質82
"""
import pathlib
import sys

from PIL import Image, ImageOps

ROOT = pathlib.Path(__file__).resolve().parent.parent
EXTS = {".png", ".jpg", ".jpeg", ".webp"}


def files_in(folder):
    if not folder.exists():
        return []
    return [p for p in folder.iterdir() if p.is_file() and p.suffix.lower() in EXTS]


def save_webp(im, dest, quality=80):
    im.save(dest, "WEBP", quality=quality, method=6)


def optimize_cards():
    folder = ROOT / "assets" / "cards"
    total = 0
    for src in files_in(folder):
        im = Image.open(src).convert("RGB")
        im = ImageOps.fit(im, (480, 672), method=Image.Resampling.LANCZOS, centering=(0.5, 0.35))
        dest = folder / (src.stem + ".webp")
        save_webp(im, dest, 76)
        if src != dest:
            src.unlink()
        total += 1
        print(f"card  {src.name} -> {dest.name} ({dest.stat().st_size // 1024} KB)")
    return total


def has_transparency(im):
    """すでに透過（アルファ）がある画像か。"""
    if im.mode not in ("RGBA", "LA", "PA"):
        return False
    alpha = im.getchannel("A")
    lo, _ = alpha.getextrema()
    return lo < 250


def cutout_plain_bg(im):
    """背景が単色〜グラデーションの全身立ち絵を切り抜いて透過RGBAにする。

    OpenCV（cv2）と numpy があるときだけ実行。無い場合は透過なしのまま返す。
    """
    try:
        import cv2
        import numpy as np
    except ImportError:
        return im.convert("RGBA")
    arr = cv2.cvtColor(np.asarray(im.convert("RGB")), cv2.COLOR_RGB2BGR)
    h, w = arr.shape[:2]
    mask = np.full((h, w), cv2.GC_PR_FGD, np.uint8)
    b = max(4, int(min(h, w) * 0.008))
    mask[:b, :] = 0; mask[-b:, :] = 0; mask[:, :b] = 0; mask[:, -b:] = 0
    bg_model = np.zeros((1, 65), np.float64)
    fg_model = np.zeros((1, 65), np.float64)
    cv2.grabCut(arr, mask, None, bg_model, fg_model, 6, cv2.GC_INIT_WITH_MASK)
    fg = np.where((mask == 1) | (mask == 3), 255, 0).astype(np.uint8)
    alpha = cv2.GaussianBlur(fg, (5, 5), 0)
    rgb = cv2.cvtColor(arr, cv2.COLOR_BGR2RGB)
    return Image.fromarray(np.dstack([rgb, alpha]), "RGBA")


def optimize_character():
    folder = ROOT / "assets" / "character"
    for src in files_in(folder):
        raw = Image.open(src)
        if has_transparency(raw):
            im = raw.convert("RGBA")
        else:
            im = cutout_plain_bg(raw)
            print(f"char  {src.name}: 背景を切り抜きました（GrabCut）")
        im.thumbnail((800, 1300), Image.Resampling.LANCZOS)
        dest = folder / (src.stem + ".webp")
        save_webp(im, dest, 82)
        if src != dest:
            src.unlink()
        print(f"char  {src.name} -> {dest.name} ({dest.stat().st_size // 1024} KB)")


def optimize_home():
    folder = ROOT / "assets" / "home"
    for src in files_in(folder):
        im = Image.open(src).convert("RGB")
        im.thumbnail((1200, 2000), Image.Resampling.LANCZOS)
        dest = folder / (src.stem + ".webp")
        save_webp(im, dest, 76)
        if src != dest:
            src.unlink()
        print(f"home  {src.name} -> {dest.name} ({dest.stat().st_size // 1024} KB)")


def optimize_icons():
    folder = ROOT / "assets" / "icons"
    for src in files_in(folder):
        im = Image.open(src).convert("RGB")
        im.thumbnail((320, 320), Image.Resampling.LANCZOS)
        dest = folder / (src.stem + ".webp")
        save_webp(im, dest, 82)
        if src != dest:
            src.unlink()
        print(f"icon  {src.name} -> {dest.name} ({dest.stat().st_size // 1024} KB)")


if __name__ == "__main__":
    if not (ROOT / "assets").exists():
        print("assets/ not found", file=sys.stderr)
        sys.exit(1)
    n = optimize_cards()
    optimize_character()
    optimize_home()
    optimize_icons()
    print(f"optimized {n} card image(s)")
