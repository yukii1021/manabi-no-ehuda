#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""カード・立ち絵・背景・アイコンの画像を軽量WebPに変換する。

使い方:
  python3 tools/optimize_images.py

- assets/cards: 5:7にセンタークロップして 480x672 / WebP品質76（元ファイルは削除）
- assets/character: 最大 800x1300 / WebP品質82（背景ごと。透過があれば透過を保持）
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
        im = Image.open(src)
        if src.suffix.lower() == ".webp" and im.size == (480, 672):
            continue  # 前回の実行で軽量化済み
        im = im.convert("RGB")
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


def optimize_character():
    folder = ROOT / "assets" / "character"
    for src in files_in(folder):
        raw = Image.open(src)
        if src.suffix.lower() == ".webp" and raw.width <= 800 and raw.height <= 1300:
            continue  # 前回の実行で軽量化済み
        im = raw.convert("RGBA") if has_transparency(raw) else raw.convert("RGB")
        im.thumbnail((800, 1300), Image.Resampling.LANCZOS)
        dest = folder / (src.stem + ".webp")
        save_webp(im, dest, 82)
        if src != dest:
            src.unlink()
        print(f"char  {src.name} -> {dest.name} ({dest.stat().st_size // 1024} KB)")


def optimize_home():
    folder = ROOT / "assets" / "home"
    for src in files_in(folder):
        im = Image.open(src)
        if src.suffix.lower() == ".webp" and im.width <= 1200 and im.height <= 2000:
            continue  # 前回の実行で軽量化済み
        im = im.convert("RGB")
        im.thumbnail((1200, 2000), Image.Resampling.LANCZOS)
        dest = folder / (src.stem + ".webp")
        save_webp(im, dest, 76)
        if src != dest:
            src.unlink()
        print(f"home  {src.name} -> {dest.name} ({dest.stat().st_size // 1024} KB)")


def optimize_icons():
    folder = ROOT / "assets" / "icons"
    for src in files_in(folder):
        im = Image.open(src)
        if src.suffix.lower() == ".webp" and im.width <= 320 and im.height <= 320:
            continue  # 前回の実行で軽量化済み
        im = im.convert("RGB")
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
