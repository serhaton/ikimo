#!/usr/bin/env python3
"""
App Store ekran görüntüleri: TEK UZUN RESİM, sekiz parçaya bölünmüş.

Alttaki alçak dalga ve delik izi bir görüntüden çıkıp sonrakinde sürer; kaydırınca devamı gelir.
Bütün resim tek HTML sayfası olarak çizilir ve panel genişliğinde kesilir, bu yüzden kenarlar birebir tutar.

  python3 scripts/make-panorama.py [--shots build/shots-new] [--out build/store-panorama] [--device iphone|ipad]

Telefonların içindeki ekranlar gerçektir: scripts/store-shots.py ile çekilmiş <shots>/<cihaz>/<dil>/NN-sahne.png.
Çıktı: <out>/<cihaz>/<en-US|tr>/N-ad.png (alfasız) ve <out>/<cihaz>-<dil>-all.jpg (önizleme şeridi).
"""
import argparse
import importlib.util
import math
import subprocess
import tempfile
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
_spec = importlib.util.spec_from_file_location("hero", ROOT / "scripts/make-hero.py")
hero = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(hero)
INK, PAPER = hero.INK, hero.PAPER

# Panel sırası: (dosya adı, sahne, dalganın o paneldeki rengi, vurgu rengi)
PANELS = [
    ("home", "home", "#F6D55C", "#F6D55C"),
    ("pair", "pair", "#F7A8C4", "#F7A8C4"),
    ("bingo", "bingo", "#2F48F0", "#FFD23F"),
    ("valentine", "valentine", "#FF6F9C", "#FF8FB1"),
    ("weekly", "weekly", "#C8F03C", "#C8F03C"),
    ("family", "family", "#FF5C35", "#FF8A5C"),
    ("widget", None, "#6A48C8", "#B9A2FF"),
    ("newcard", "newcard", "#F6D55C", "#F6D55C"),
]
TEXT = {
    "tr": [
        ("Birlikte<br>doldurulan <em>kartlar</em>", "Hedefler, alışkanlıklar, ev işleri"),
        ("Yarısı senden,<br><em>yarısı ondan</em>", "İki telefon, tek kart"),
        ("<em>2027</em> için<br>24 hedef", "Yılın bingosunu doldur"),
        ("14 Şubat'a<br><em>14 küçük şey</em>", "Ödüller o gün açılır"),
        ("Ev işleri<br><em>sırayla</em>", "Bugün sıra kimde, hep belli"),
        ("O yapar,<br><em>sen onaylarsın</em>", "Çocuklu evler için, tek telefonda"),
        ("Ana ekranında,<br><em>göz önünde</em>", "Her kartın kendi widget'ı"),
        ("Bir kart seç,<br><em>hemen başla</em>", "Hazır kartlar seni bekliyor"),
    ],
    "en": [
        ("Punch cards you<br>fill <em>together</em>", "Goals, habits and chores"),
        ("Half from you,<br><em>half from them</em>", "Two phones, one card"),
        ("24 goals<br>for <em>2027</em>", "Fill your bingo of the year"),
        ("14 little things<br>for <em>Valentine's</em>", "Rewards open on the day"),
        ("Chores,<br><em>taking turns</em>", "Always clear whose turn it is"),
        ("They do it,<br><em>you approve</em>", "For families, on one phone"),
        ("Right on your<br><em>Home Screen</em>", "A widget for every card"),
        ("Pick a card,<br><em>start now</em>", "Ready-made cards to begin with"),
    ],
}
# css boyutu (çıktı bunun 2 katı), telefon genişliği, üst kenarı, köşe yarıçapı, başlık puntosu, yazı üst boşluğu
DEVICES = {
    "iphone": dict(w=660, h=1434, pw=452, py=392, r=64, bez=9, title=63, sub=27, ty=92, amp=88, mid=1312, u=1.12),
    "ipad": dict(w=1032, h=1376, pw=720, py=372, r=40, bez=13, title=84, sub=33, ty=84, amp=84, mid=1246, u=1.5),
}


def wave_y(x, d, phase=0.0, amp=1.0, lift=0.0):
    """Dalga iki panelde bir döner; ikinci, daha uzun dalga tekdüzeliği bozar."""
    k = 2 * math.pi / (2 * d["w"])
    return d["mid"] + lift + amp * d["amp"] * (math.sin(k * x + phase) + 0.35 * math.sin(k * 0.43 * x + 1.3 + phase))


def wave_line(W, fn, step=12):
    return " ".join(f"{'M' if x == 0 else 'L'}{x} {fn(x):.1f}" for x in range(0, W + step, step))


def gradient(name, W, w, alpha=1.0, shade=None):
    stops = []
    for i, (_, _, color, _) in enumerate(PANELS):
        c = f"color-mix(in srgb, {color}, {shade})" if shade else color
        for at in ((i + 0.42) * w, (i + 0.58) * w):  # panel ortasında kendi rengi, arada yumuşak geçiş
            stops.append(f'<stop offset="{at / W:.4f}" style="stop-color:{c};stop-opacity:{alpha}"/>')
    return f'<linearGradient id="{name}" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="{W}" y2="0">{"".join(stops)}</linearGradient>'


def frame(d, inner):
    ph = d["pw"] * d["h"] / d["w"]
    return (f'<div class="ph" style="width:{d["pw"]}px;height:{ph:.0f}px;border-radius:{d["r"]}px;border-width:{d["bez"]}px">'
            f'{inner}</div>')


def home_screen(lang, d, dev):
    """Widget panelindeki ana ekran: gerçek widget yerleşimi (make-hero.py), sade duvar kâğıdı."""
    u = d["u"]
    our, bingo, val, gym = hero.widgets(lang, u)
    gap = (338 - 2 * 158) * u
    icon = lambda c: f'<i style="width:{60*u:.0f}px;height:{60*u:.0f}px;border-radius:{14*u:.0f}px;background:{c};display:block"></i>'
    row = f'<div style="display:flex;justify-content:space-between;width:{338*u:.0f}px">' + "".join(icon("rgba(255,255,255,.16)") for _ in range(4)) + "</div>"
    return (f'<div style="width:100%;height:100%;background:linear-gradient(165deg,#3b2a78,#1c1636 60%,#141416);display:flex;'
            f'flex-direction:column;align-items:center;gap:{gap:.0f}px;padding-top:{74 if dev == "iphone" else 60}px">'
            f'{val}<div style="display:flex;gap:{gap:.0f}px">{our}{gym}</div>{bingo}{row}{row}{row}</div>')


def build(dev, lang, shots):
    d = DEVICES[dev]
    w, h, n = d["w"], d["h"], len(PANELS)
    W = w * n
    ph = d["pw"] * h / w
    back = lambda x: wave_y(x, d, 0.9, 0.6, -105)
    mid = lambda x: wave_y(x, d, 0.0, 0.5, -50)
    front = lambda x: wave_y(x, d, -1.0, 0.42)
    area = lambda fn: f"{wave_line(W, fn)} L{W} {h} L0 {h} Z"

    # Delik izi: ön dalganın sırtını izler; soldan sağa dolar, son panelde kesikli kalır.
    trail = []
    step = w / 9
    total = int(W / step)
    for i in range(total + 1):
        x = (i + 0.5) * step
        y = front(x) + w * 0.06
        r = w * 0.021
        if i < total * 0.93:
            trail.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{r:.1f}" fill="{INK}"/>')
        else:
            trail.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{r:.1f}" fill="none" stroke="{INK}" stroke-width="2.5" stroke-dasharray="5 4"/>')
    phones, texts = [], []
    for i, (name, scene, _, accent) in enumerate(PANELS):
        if scene:
            src = next((shots / dev / lang).glob(f"*-{scene}.png"))
            inner = f'<img src="{src.resolve().as_uri()}">'
        else:
            inner = home_screen(lang, d, dev)
        phones.append(f'<div style="position:absolute;left:{i*w + (w - d["pw"])/2:.0f}px;top:{d["py"]}px">{frame(d, inner)}</div>')
        title, sub = TEXT[lang][i]
        texts.append(f'<div class="tx" style="left:{i*w}px;width:{w}px;top:{d["ty"]}px"><div class="title" style="font-size:{d["title"]}px;--a:{accent}">{title}</div>'
                     f'<div class="sub" style="font-size:{d["sub"]}px;margin-top:20px;color:#C3C3CC">{sub}</div></div>')
    svg = lambda body, z: f'<svg style="position:absolute;left:0;top:0;z-index:{z}" width="{W}" height="{h}" viewBox="0 0 {W} {h}">{body}</svg>'
    defs = (f'<defs>{gradient("gb", W, w, 1, "#141416 72%")}{gradient("gm", W, w, 1, "#141416 42%")}{gradient("gf", W, w)}</defs>')
    body = (svg(defs + f'<path d="{area(back)}" fill="url(#gb)"/><path d="{area(mid)}" fill="url(#gm)"/>' , 1)
            + f'<div style="position:absolute;inset:0;z-index:2">{"".join(phones)}</div>'
            + svg(f'<path d="{area(front)}" fill="url(#gf)"/>' + "".join(trail), 4)
            + f'<div style="position:absolute;inset:0;z-index:5">{"".join(texts)}</div>')
    css = f'''
.stage{{background:{INK}!important}}
.tx{{position:absolute;text-align:center}}
.title em{{color:var(--a)}} .title{{line-height:1.04}}
.ph{{overflow:hidden;border-style:solid;border-color:#050506;background:#050506;box-shadow:0 0 0 2px #4a4a52,0 34px 70px rgba(0,0,0,.5)}}
.ph img{{display:block;width:100%;height:100%;border-radius:{d["r"] - d["bez"]}px}}
.ph>div{{border-radius:{d["r"] - d["bez"]}px}}
.w{{flex:none;box-shadow:none}}'''
    return W, h, hero.page(W, h, body, css)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--shots", default="build/shots-new")
    ap.add_argument("--out", default="build/store-panorama")
    ap.add_argument("--device", choices=list(DEVICES), action="append")
    ap.add_argument("--lang", choices=list(TEXT), action="append")
    a = ap.parse_args()
    out = ROOT / a.out
    for dev in a.device or DEVICES:
        for lang in a.lang or TEXT:
            W, H, html = build(dev, lang, ROOT / a.shots)
            with tempfile.TemporaryDirectory() as tmp:
                p, shot = Path(tmp) / "p.html", Path(tmp) / "p.png"
                p.write_text(html, encoding="utf-8")
                subprocess.run([hero.CHROME, "--headless=new", "--disable-gpu", "--hide-scrollbars", "--force-device-scale-factor=2",
                                "--allow-file-access-from-files", f"--window-size={W},{H}", f"--screenshot={shot}", p.as_uri()],
                               check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=90)
                im = Image.open(shot).convert("RGB")
            assert im.size == (W * 2, H * 2), im.size
            folder = out / dev / {"en": "en-US", "tr": "tr"}[lang]
            folder.mkdir(parents=True, exist_ok=True)
            pw = W * 2 // len(PANELS)
            for i, (name, *_) in enumerate(PANELS):
                im.crop((i * pw, 0, (i + 1) * pw, H * 2)).save(folder / f"{i + 1}-{name}.png")
            im.resize((im.width * 700 // im.height, 700)).save(out / f"{dev}-{lang}-all.jpg", quality=88)
            print("yazıldı", folder.relative_to(ROOT), im.size)


if __name__ == "__main__":
    main()
