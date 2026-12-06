#!/usr/bin/env python3
"""
Durağan görseller: uygulama simgesi, Android uyarlanabilir simge katmanları,
açılış görseli, bildirim simgesi, site simgesi ve sosyal kartlar.

  python3 scripts/make-assets.py

Simge: mürekkep zemin üstünde eğik sarı bir damga kartı; altı delikten beşi
delinmiş, sonuncusu iki renkli yarım kalp (ortak kart). Çizim 4x büyük yapılır
ve küçültülür (kenar yumuşatma). App Store simgesi alfasızdır (ders I-14).
Gereken: python3 + Pillow.
"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
INK, PAPER, YELLOW, PINK, RED = "#141416", "#F4F2EC", "#F6D55C", "#F7A8C4", "#B5122F"
FONT = ROOT / "node_modules/@expo-google-fonts/bricolage-grotesque/800ExtraBold/BricolageGrotesque_800ExtraBold.ttf"
MONO = ROOT / "node_modules/@expo-google-fonts/dm-mono/500Medium/DMMono_500Medium.ttf"


def heart_halves(size):
    """40x36 görünüm kutusundaki yarım kalplerin (görev tanımındaki yollar) çokgen yaklaşımı."""
    import math

    def cubic(p0, p1, p2, p3, n=24):
        return [tuple(((1 - t) ** 3) * a + 3 * ((1 - t) ** 2) * t * b + 3 * (1 - t) * t * t * c + (t ** 3) * d for a, b, c, d in zip(p0, p1, p2, p3)) for t in [i / n for i in range(n + 1)]]

    left = cubic((20, 34), (6, 24), (2, 16), (2, 10.5)) + cubic((2, 10.5), (2, 5), (6, 2), (11, 2)) + cubic((11, 2), (15, 2), (18.5, 4.5), (20, 8))
    right = [(40 - x, y) for x, y in left]
    k = size / 40
    return [(x * k, y * k) for x, y in left], [(x * k, y * k) for x, y in right]


def card(size, with_bg=True, mono=False, scale=1.0):
    """size x size tuvalde eğik kart. mono: tek renk (Android tek renkli simge)."""
    S = size * 4
    img = Image.new("RGBA", (S, S), INK if with_bg else (0, 0, 0, 0))
    w, h = int(S * 0.62 * scale), int(S * 0.44 * scale)
    layer = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    x0, y0 = (S - w) // 2, (S - h) // 2
    fill = "#FFFFFF" if mono else YELLOW
    d.rounded_rectangle([x0, y0, x0 + w, y0 + h], radius=int(h * 0.16), fill=fill)
    hole = (0, 0, 0, 0) if mono or not with_bg else INK
    r = int(h * 0.125)
    cols, rows = 3, 2
    for row in range(rows):
        for col in range(cols):
            cx = x0 + int(w * (0.2 + col * 0.3))
            cy = y0 + int(h * (0.3 + row * 0.4))
            last = row == rows - 1 and col == cols - 1
            if last:
                hs = r * 2.5
                L, R = heart_halves(hs)
                ox, oy = cx - hs / 2, cy - hs * 0.45
                if mono:
                    d.polygon([(x + ox, y + oy) for x, y in L], fill=(0, 0, 0, 0))
                    d.polygon([(x + ox, y + oy) for x, y in R], fill=(0, 0, 0, 0))
                else:
                    d.polygon([(x + ox - S * 0.004, y + oy) for x, y in L], fill=INK)
                    d.polygon([(x + ox + S * 0.004, y + oy) for x, y in R], fill=RED)
            else:
                d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=hole if not mono else (0, 0, 0, 0))
    if not with_bg and not mono:
        # Saydam zeminde delikler mürekkep kalsın (Android ön katmanı mürekkep zemine oturur).
        pass
    layer = layer.rotate(-8, resample=Image.BICUBIC)
    if mono or (not with_bg):
        # Delikleri gerçekten delmek için: döndürülmüş katmanı doğrudan kullan.
        img = Image.alpha_composite(img, layer)
    else:
        img.alpha_composite(layer)
    return img.resize((size, size), Image.LANCZOS)


def save(img, path, rgb=False):
    path.parent.mkdir(parents=True, exist_ok=True)
    (img.convert("RGB") if rgb else img).save(path)
    print("yazıldı", path.relative_to(ROOT))


def og(lang, line1, line2):
    W, H = 1200, 630
    img = Image.new("RGB", (W, H), INK)
    img.paste(card(520).convert("RGB"), (640, 55))
    d = ImageDraw.Draw(img)
    d.text((80, 150), "Ikimo", font=ImageFont.truetype(str(FONT), 120), fill=PAPER)
    d.text((80, 310), line1, font=ImageFont.truetype(str(FONT), 46), fill=YELLOW)
    d.text((80, 372), line2, font=ImageFont.truetype(str(FONT), 46), fill=YELLOW)
    d.text((80, 500), "serhaton.com/ikimo", font=ImageFont.truetype(str(MONO), 28), fill="#A9A9B2")
    save(img, ROOT / f"docs/assets/og-{lang}.png", rgb=True)


def main():
    save(card(1024, scale=1.2), ROOT / "assets/icon.png", rgb=True)
    save(card(1024, with_bg=False, scale=0.72), ROOT / "assets/android-icon-foreground.png")
    save(card(1024, with_bg=False, mono=True, scale=0.72), ROOT / "assets/android-icon-monochrome.png")
    save(card(600, with_bg=False), ROOT / "assets/splash-icon.png")
    save(card(96, with_bg=False, mono=True, scale=1.3), ROOT / "assets/notification-icon.png")
    save(card(512, scale=1.2), ROOT / "docs/assets/icon.png", rgb=True)
    save(card(1024, scale=1.2), ROOT / "docs/store/icon-1024.png", rgb=True)
    save(card(512, scale=1.2), ROOT / "docs/store/icon-512.png", rgb=True)
    og("tr", "Biriyle birlikte doldurduğun", "damga kartları.")
    og("en", "Punch cards you fill", "together with someone.")
    # Play öne çıkan görseli (1024x500, alfasız)
    for lang, text in (("tr", "Ortak damga kartları"), ("en", "Shared punch cards")):
        fg = Image.new("RGB", (1024, 500), INK)
        fg.paste(card(420).convert("RGB"), (580, 40))
        d = ImageDraw.Draw(fg)
        d.text((64, 150), "Ikimo", font=ImageFont.truetype(str(FONT), 110), fill=PAPER)
        d.text((64, 290), text, font=ImageFont.truetype(str(FONT), 40), fill=YELLOW)
        save(fg, ROOT / f"docs/store/feature-graphic-{lang}.png", rgb=True)


if __name__ == "__main__":
    main()
