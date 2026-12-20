#!/usr/bin/env python3
"""Satın alma tanıtım görselleri (App Store "promotional image", 1024x1024).

Bu görseller ürün sayfasında ve arama sonuçlarında, öne çıkarılan satın almanın yanında görünür.
Yazı yok (dilden bağımsız, Apple önerisi); fiyat ya da "indirim" yok. Renkler src/theme/colors.ts,
damga biçimleri src/components/card/Stamp.tsx ile aynıdır; biri değişirse burası da güncellenir.

    python3 scripts/make-promo.py          # docs/store/promo/<ürün>.png

Çizim SVG ile yapılır, başsız Chrome ile PNG'ye çevrilir (Pillow SVG okumaz).
"""
import math
import subprocess
import tempfile
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "docs/store/promo"
CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
INK, PAPER = "#141416", "#F4F2EC"

SHAPES = {
    "hole": "M20 4a16 16 0 100 32 16 16 0 000-32z",
    "bolt": "M23.5 2.5L7 22.5h9.5l-3 15L32 16.5h-9.5l1-14z",
    "star": "M20 2.5l5.3 11.2 12.2 1.5-9 8.4 2.4 12.1L20 29.6 9.1 35.7l2.4-12.1-9-8.4 12.2-1.5z",
    "crescent": "M27.5 3.5a16.5 16.5 0 109 27.5A13.5 13.5 0 0127.5 3.5z",
    "egg": "M20 3c7 0 13 10.5 13 19.5a13 13 0 01-26 0C7 13.5 13 3 20 3z",
    "heart": "M20 34C6 24 2 16 2 10.5 2 5 6 2 11 2c4 0 7.5 2.5 9 6 1.5-3.5 5-6 9-6 5 0 9 3 9 8.5 0 5.5-4 13.5-18 23.5z",
}
HEART_LEFT = "M20 34C6 24 2 16 2 10.5 2 5 6 2 11 2c4 0 7.5 2.5 9 6z"
HEART_RIGHT = "M20 34c14-10 18-18 18-23.5C38 5 34 2 29 2c-4 0-7.5 2.5-9 6z"

# tema → (zemin, kart, kart üstü, damga, dolgu renkleri)
THEMES = {
    "classic": ("#141416", "#F6D55C", INK, "hole", [INK]),
    "goals": ("#141416", "#FF5A36", INK, "bolt", ["#C8F03C"]),
    "newyear": ("#0B1030", "#2438D6", "#FFFFFF", "star", ["#FFD23F", "#FF5C8A", "#3DE0C2"]),
    "valentine": ("#2A0914", "#FF8FB1", INK, "heart", [INK, "#B5122F"]),
    "ramadan": ("#062B25", "#0E7A63", "#FFF6DC", "crescent", ["#F2C14E"]),
    "easter": ("#1C1236", "#5B3FA8", "#FFF3C4", "egg", ["#FF7A59", "#FFD23F", "#6EDDB4", "#FF9EC4", "#5BB8F5"]),
}


def stamp(theme, x, y, size, state, i):
    """state: full | half | empty. (x, y) merkez."""
    _, _, on, shape, fills = THEMES[theme]
    k = size / 40
    tf = f'transform="translate({x - size / 2:.1f},{y - size / 2:.1f}) scale({k:.3f})"'
    if shape == "heart":
        if state == "empty":
            return f'<path {tf} d="{SHAPES["heart"]}" fill="none" stroke="{on}" stroke-opacity=".35" stroke-width="2.2" stroke-dasharray="3 3"/>'
        right = fills[1] if state == "full" else "none"
        stroke = "" if state == "full" else f'stroke="{on}" stroke-opacity=".35" stroke-width="2.2" stroke-dasharray="3 3"'
        return (f'<g {tf}><path d="{HEART_LEFT}" fill="{fills[0]}" transform="translate(-.6 0)"/>'
                f'<path d="{HEART_RIGHT}" fill="{right}" {stroke} transform="translate(.6 0)"/></g>')
    if state == "empty":
        return f'<path {tf} d="{SHAPES[shape]}" fill="none" stroke="{on}" stroke-opacity=".35" stroke-width="2.2" stroke-dasharray="3 3"/>'
    color = fills[i % len(fills)]
    if theme == "classic":  # klasik kartta damga bir delik: zemin rengi görünür
        color = THEMES["classic"][0]
    return f'<path {tf} d="{SHAPES[shape]}" fill="{color}" fill-opacity="{1 if state == "full" else .55}"/>'


def card(theme, cx, cy, w, h, angle, cols, rows, filled, shadow=True):
    bg, color, on, _, _ = THEMES[theme]
    x0, y0 = cx - w / 2, cy - h / 2
    parts = [f'<g transform="rotate({angle} {cx} {cy})">']
    if shadow:
        parts.append(f'<rect x="{x0 + w * .02:.1f}" y="{y0 + h * .05:.1f}" width="{w}" height="{h}" rx="{h * .13:.1f}" fill="#000" opacity=".35"/>')
    parts.append(f'<rect x="{x0}" y="{y0}" width="{w}" height="{h}" rx="{h * .13:.1f}" fill="{color}"/>')
    size = min(w / (cols + .9), h / (rows + .9)) * .82
    n = 0
    for r in range(rows):
        for c in range(cols):
            x = x0 + w * (c + .5) / cols
            y = y0 + h * (.12 + .82 * (r + .5) / rows)
            state = "full" if n < filled else ("half" if n == filled else "empty")
            parts.append(stamp(theme, x, y, size, state, n))
            n += 1
    parts.append("</g>")
    return "".join(parts)


def glow(color, opacity=.35):
    return (f'<defs><radialGradient id="g" cx="50%" cy="46%" r="60%"><stop offset="0" stop-color="{color}" stop-opacity="{opacity}"/>'
            f'<stop offset="1" stop-color="{color}" stop-opacity="0"/></radialGradient></defs><rect width="1024" height="1024" fill="url(#g)"/>')


def pack(theme):
    bg, color, *_ = THEMES[theme]
    extra = ""
    if theme == "ramadan":  # gece gökyüzünde birkaç yıldız
        pts = [(150, 170), (870, 210), (210, 860), (840, 830), (520, 120), (110, 520), (930, 560)]
        extra = "".join(f'<circle cx="{x}" cy="{y}" r="{5 + (i % 3) * 2}" fill="#F2C14E" opacity=".7"/>' for i, (x, y) in enumerate(pts))
    if theme == "newyear":
        rng = [(140, 160), (880, 190), (170, 870), (860, 860), (90, 520), (950, 520), (520, 90)]
        extra = "".join(f'<path transform="translate({x - 14},{y - 14}) scale(.7)" d="{SHAPES["star"]}" fill="{THEMES["newyear"][4][i % 3]}" opacity=".8"/>' for i, (x, y) in enumerate(rng))
    return (f'<rect width="1024" height="1024" fill="{bg}"/>{glow(color)}{extra}'
            + card(theme, 512, 520, 780, 560, -8, 4, 3, 9))


def fan(themes, spread, badge=None):
    parts = [f'<rect width="1024" height="1024" fill="{INK}"/>', glow("#F6D55C", .22)]
    n = len(themes)
    # Kartlar (512, 1110) merkezli bir yay üstünde; en dıştakiler de çerçevenin içinde kalır.
    px, py, radius = 512, 1110, 560
    w, h = (480, 330) if n > 3 else (520, 350)
    for i, theme in enumerate(themes):
        t = i - (n - 1) / 2
        a = math.radians(t * spread)
        cx, cy = px + radius * math.sin(a), py - radius * math.cos(a) - 20
        parts.append(card(theme, cx, cy, w, h, t * spread, 3, 2, 4))
    if badge:
        bx, by, r = 790, 230, 125
        parts.append(f'<circle cx="{bx + 6}" cy="{by + 10}" r="{r}" fill="#000" opacity=".35"/>')
        parts.append(f'<circle cx="{bx}" cy="{by}" r="{r}" fill="#F6D55C"/>')
        parts.append(f'<rect x="{bx - 16}" y="{by - 66}" width="32" height="132" rx="16" fill="{INK}"/>')
        parts.append(f'<rect x="{bx - 66}" y="{by - 16}" width="132" height="32" rx="16" fill="{INK}"/>')
        dots = 12 if badge == "yearly" else 1
        for k in range(dots):  # yıllık: on iki ay; aylık: tek nokta
            a = -math.pi / 2 + 2 * math.pi * k / 12
            parts.append(f'<circle cx="{bx + math.cos(a) * (r + 34):.1f}" cy="{by + math.sin(a) * (r + 34):.1f}" r="11" fill="#F6D55C"/>')
    return "".join(parts)


PRODUCTS = {
    "pack.goals": lambda: pack("goals"),
    "pack.newyear": lambda: pack("newyear"),
    "pack.valentine": lambda: pack("valentine"),
    "pack.ramadan": lambda: pack("ramadan"),
    "pack.easter": lambda: pack("easter"),
    "pack.all": lambda: fan(["goals", "newyear", "valentine", "ramadan", "easter"], 9),
    "plus.monthly": lambda: fan(["valentine", "classic", "goals"], 13, "monthly"),
    "plus.yearly": lambda: fan(["easter", "newyear", "classic", "ramadan", "goals"], 9, "yearly"),
}


def render(name, svg_body):
    html = ('<!doctype html><html><head><style>html,body{margin:0;padding:0;background:#000}svg{display:block}</style></head><body>'
            f'<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">{svg_body}</svg></body></html>')
    OUT.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory() as tmp:
        page = Path(tmp) / "p.html"
        page.write_text(html, encoding="utf-8")
        shot = Path(tmp) / "p.png"
        subprocess.run([CHROME, "--headless=new", "--disable-gpu", "--hide-scrollbars", "--force-device-scale-factor=1",
                        "--window-size=1024,1024", f"--screenshot={shot}", page.as_uri()], check=True, capture_output=True)
        # App Store saydamlık kabul etmez: RGB olarak kaydet.
        Image.open(shot).convert("RGB").crop((0, 0, 1024, 1024)).save(OUT / f"{name}.png")
    print("yazıldı", (OUT / f"{name}.png").relative_to(ROOT))


if __name__ == "__main__":
    for name, build in PRODUCTS.items():
        render(name, build())
