#!/usr/bin/env python3
"""
Mağaza "vitrin" görselleri: kartlar + widget'lar tek karede.

  - docs/store/feature-graphic-{en,tr}.png    Google Play öne çıkan görseli (1024x500)
  - docs/store/hero/{iphone,ipad}-{en,tr}.png  App Store'un ilk ekran görüntüsü (aramada ilk görünen)
  - docs/store/hero/header-{en,tr}.png         App Store ürün sayfası başlığı (PRODUCT_PAGE_HEADER_ASSET, 3840x1646)
  - docs/store/hero/search-{en,tr}.png         App Store arama sonucu görseli (APP_STORE_SEARCH_RESULTS_ASSET, 3840x2560)

Kartlar uydurma değildir: `scripts/store-shots.py` ile çekilmiş gerçek ekran görüntülerinden kırpılır
(build/shots-new/<cihaz>/<dil>/). Widget'lar src/widgets/IkimoCard.ios.tsx yerleşimiyle, sistemin
SF Rounded yazısıyla HTML'de çizilir. Sayfa başsız Chrome ile PNG'ye çevrilir; çıktı alfasızdır.

Kullanım:  python3 scripts/make-hero.py [iphone ipad feature search header]
"""
import subprocess
import sys
import tempfile
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SHOTS = ROOT / "build/shots-new"
OUT = ROOT / "docs/store"
CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
FONTS = ROOT / "node_modules/@expo-google-fonts"
BRICOLAGE = FONTS / "bricolage-grotesque/800ExtraBold/BricolageGrotesque_800ExtraBold.ttf"
BRICOLAGE_MED = FONTS / "bricolage-grotesque/600SemiBold/BricolageGrotesque_600SemiBold.ttf"
MONO = FONTS / "dm-mono/500Medium/DMMono_500Medium.ttf"
SF_ROUNDED = Path("/System/Library/Fonts/SFNSRounded.ttf")

INK = "#141416"
PAPER = "#F4F2EC"
YELLOW = "#F6D55C"

TEXT = {
    "en": {
        "kicker": "IKIMO",
        "title": "Punch cards<br>you fill <em>together</em>",
        "header": "Punch<br>cards you<br>fill <em>together</em>", "header_px": 74,
        "header_sub": "Two phones, one card",
        "sub": "Goals, habits, chores and dates.<br>Two phones, one card, half a stamp each.",
        "home": "Right on your home screen",
        "fg_title": "Shared punch cards",
        "fg_sub": "Goals, habits & chores for two",
        "w_our": ("Our card", "Your turn: Movie night"),
        "w_val": ("14 things for Valentine's", "Elif just filled half a stamp"),
        "w_bingo": ("2027 Bingo", "18 punches left"),
        "w_gym": ("10 workouts", "3 punches left"),
    },
    "tr": {
        "kicker": "IKIMO",
        "title": "Birlikte doldurulan<br><em>kartlar</em>",
        "title_px": 120,
        "header": "Birlikte<br>doldurulan<br><em>kartlar</em>", "header_px": 74,
        "header_sub": "İki telefon, tek kart",
        "sub": "Hedef, alışkanlık, ev işi, randevu.<br>İki telefon, tek kart, herkese yarım damga.",
        "home": "Ana ekranında, gözünün önünde",
        "fg_title": "Ortak damga kartları",
        "fg_sub": "İki kişilik hedef ve iş kartı",
        "w_our": ("Kartımız", "Sıra sende: Film gecesi"),
        "w_val": ("Sevgililer Günü'ne 14 şey", "Elif az önce bir yarım damga doldurdu"),
        "w_bingo": ("2027 Bingo", "18 delik kaldı"),
        "w_gym": ("10 antrenman", "3 delik kaldı"),
    },
}

# Kırpılacak kartlar: dosya adı → kartın üst kenarı (1320 genişlikte iPhone görüntüsünde).
CARDS = ["03-bingo", "02-pair", "05-valentine", "07-family", "08-easter", "06-weekly"]


def crop_card(lang, name):
    """Ekran görüntüsünden kartı keser: kart, sol kenarda zeminden ayrılan renkli dikdörtgendir."""
    im = Image.open(next((SHOTS / "iphone" / lang).glob(f"*-{name.split('-', 1)[1]}.png"))).convert("RGB")
    w, h = im.size
    x = 80  # kartın sol iç kenarı (kenar boşluğu 48px, köşe yuvarlaklığından içeride)
    bg = im.getpixel((20, 300))
    def is_card(y):
        p = im.getpixel((x, y))
        return sum(abs(a - b) for a, b in zip(p, bg)) > 60
    # Üst kenar ekranın ortasından aranır (sol üstteki geri düğmesi karta benzer renkte olabilir).
    top = next(y for y in range(250, h) if sum(abs(a - b) for a, b in zip(im.getpixel((w // 2, y)), bg)) > 60)
    y = top + 40
    miss = 0
    while y < h and miss < 12:
        miss = 0 if is_card(y) else miss + 1
        y += 1
    bottom = y - 12
    left = next(xx for xx in range(0, w // 2) if sum(abs(a - b) for a, b in zip(im.getpixel((xx, top + 200)), bg)) > 60)
    right = w - left
    path = TMP / f"card-{lang}-{name}.png"
    im.crop((left, top, right, bottom)).save(path)
    return path, (right - left) / (bottom - top)


# ---- widget çizimi (IkimoCard.ios.tsx'teki düzenin HTML karşılığı) ----

def stamps(kind, slots, size, accent, on_card):
    out = []
    for s in slots:
        if kind == "heart":
            path = "M12 21s-7.5-4.6-9.6-9.3C.9 8.2 3 4.5 6.6 4.5c2.2 0 3.9 1.3 5.4 3.2 1.5-1.9 3.2-3.2 5.4-3.2 3.6 0 5.7 3.7 4.2 7.2C19.5 16.4 12 21 12 21z"
            if s == "empty":
                out.append(f'<svg width="{size}" height="{size}" viewBox="0 0 24 24" style="opacity:.35"><path d="{path}" fill="none" stroke="{on_card}" stroke-width="2"/></svg>')
            else:
                out.append(f'<svg width="{size}" height="{size}" viewBox="0 0 24 24"><path d="{path}" fill="{accent}"/></svg>')
        elif kind == "star":
            path = "M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6L2.5 9.4l6.6-.8z"
            if s == "empty":
                out.append(f'<svg width="{size}" height="{size}" viewBox="0 0 24 24" style="opacity:.35"><path d="{path}" fill="none" stroke="{on_card}" stroke-width="1.8" stroke-linejoin="round"/></svg>')
            else:
                out.append(f'<svg width="{size}" height="{size}" viewBox="0 0 24 24"><path d="{path}" fill="{accent}"/></svg>')
        else:  # hole
            if s == "full":
                out.append(f'<svg width="{size}" height="{size}" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="{accent}"/></svg>')
            elif s == "half":
                out.append(f'<svg width="{size}" height="{size}" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" fill="none" stroke="{accent}" stroke-width="2"/><path d="M12 2a10 10 0 0 0 0 20z" fill="{accent}"/></svg>')
            else:
                out.append(f'<svg width="{size}" height="{size}" viewBox="0 0 24 24" style="opacity:.35"><circle cx="12" cy="12" r="9" fill="none" stroke="{on_card}" stroke-width="2"/></svg>')
    return "".join(out)


def widget_medium(u, title, done, total, kind, slots, line, card, on_card, accent, per_row=10):
    """u = 1 pt'nin piksel karşılığı (iOS orta widget 338x158 pt)."""
    rows = [slots[i:i + per_row] for i in range(0, len(slots), per_row)]
    size = 16 if len(rows) == 1 else 14 if len(rows) == 2 else 12
    rows_html = "".join(f'<div style="display:flex;gap:{4*u}px">{stamps(kind, r, size*u, accent, on_card)}</div>' for r in rows)
    return f'''<div class="w" style="width:{338*u}px;height:{158*u}px;border-radius:{22*u}px;background:{card};color:{on_card};padding:{16*u}px;">
      <div style="display:flex;align-items:baseline;justify-content:space-between">
        <span style="font-size:{16*u}px;font-weight:700">{title}</span>
        <span><b style="font-size:{24*u}px;font-weight:900">{done}</b><span style="font-size:{13*u}px;font-weight:600;opacity:.7">/{total}</span></span>
      </div>
      <div style="display:flex;flex-direction:column;gap:{4*u}px;margin-top:{6*u}px">{rows_html}</div>
      <div style="position:absolute;left:{16*u}px;right:{16*u}px;bottom:{14*u}px;font-size:{12*u}px;font-weight:500;opacity:.85;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">{line}</div>
    </div>'''


def widget_small(u, title, done, total, left, kind, line, card, on_card, accent):
    icon = stamps(kind, ["empty"], 12 * u, accent, on_card)
    return f'''<div class="w" style="width:{158*u}px;height:{158*u}px;border-radius:{22*u}px;background:{card};color:{on_card};padding:{14*u}px {15*u}px;">
      <div style="font-size:{13*u}px;font-weight:700;white-space:nowrap;overflow:hidden">{title}</div>
      <div style="position:absolute;left:{15*u}px;right:{15*u}px;bottom:{13*u}px">
        <div><b style="font-size:{38*u}px;font-weight:900;line-height:1">{done}</b><span style="font-size:{16*u}px;font-weight:600;opacity:.7">/{total}</span></div>
        <div style="display:flex;align-items:center;gap:{4*u}px;font-size:{13*u}px;font-weight:600;margin:{2*u}px 0">{icon}<span>{left}</span></div>
        <div style="font-size:{11*u}px;opacity:.8;line-height:1.2;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden">{line}</div>
      </div>
    </div>'''


def widgets(lang, u):
    t = TEXT[lang]
    # Renkler summary.ts'teki gibi: accent = temanın ilk damga dolgusu, yoksa temanın zemini.
    val = widget_medium(u, t["w_val"][0], 5, 14, "heart", ["full"] * 5 + ["empty"] * 9, t["w_val"][1],
                        "#FF8FB1", INK, "#2A0914", per_row=7)
    bingo = widget_medium(u, t["w_bingo"][0], 6, 24, "star", ["full"] * 6 + ["empty"] * 18, t["w_bingo"][1],
                          "#2438D6", "#FFFFFF", "#FFD23F", per_row=12)
    our = widget_small(u, t["w_our"][0], 2, 6, 4, "hole", t["w_our"][1], "#F7A8C4", INK, INK)
    gym = widget_small(u, t["w_gym"][0], 7, 10, 3, "hole", t["w_gym"][1], YELLOW, INK, INK)
    return our, bingo, val, gym


def page(w, h, body, extra_css=""):
    return f'''<!doctype html><html><head><meta charset="utf-8"><style>
@font-face{{font-family:Brico;src:url("{BRICOLAGE.as_uri()}");font-weight:800}}
@font-face{{font-family:Brico;src:url("{BRICOLAGE_MED.as_uri()}");font-weight:600}}
@font-face{{font-family:Mono;src:url("{MONO.as_uri()}")}}
@font-face{{font-family:SFR;src:url("{SF_ROUNDED.as_uri()}");font-weight:100 900}}
html,body{{margin:0;padding:0;width:{w}px;height:{h}px;overflow:hidden;background:{INK}}}
*{{box-sizing:border-box}}
.stage{{position:relative;width:{w}px;height:{h}px;overflow:hidden;
  background:radial-gradient(circle at 15% 40%, rgba(36,56,214,.35), transparent 45%),
             radial-gradient(circle at 90% 30%, rgba(247,168,196,.22), transparent 40%),
             radial-gradient(circle at 60% 95%, rgba(246,213,92,.18), transparent 45%), {INK};}}
.title{{font-family:Brico;font-weight:800;color:{PAPER};letter-spacing:-.02em;line-height:1.0}}
.title em{{font-style:normal;color:{YELLOW}}}
.sub{{font-family:Brico;font-weight:600;color:#A9A9B2;line-height:1.3}}
.kick{{font-family:Mono;color:{YELLOW};letter-spacing:.3em}}
.card{{position:absolute;overflow:hidden;box-shadow:0 30px 60px rgba(0,0,0,.55),0 0 0 1px rgba(255,255,255,.06)}}
.card img{{display:block;width:100%;height:100%}}
.w{{position:relative;font-family:SFR,-apple-system,sans-serif;box-shadow:0 24px 50px rgba(0,0,0,.5)}}
.home{{position:absolute;border-radius:60px;background:linear-gradient(160deg,rgba(255,255,255,.10),rgba(255,255,255,.03));
  border:1px solid rgba(255,255,255,.10);}}
.app{{border-radius:22%;background:rgba(255,255,255,.12)}}
{extra_css}
</style></head><body><div class="stage">{body}</div></body></html>'''


def card_img(lang, name, x, y, width, rot, z=1):
    path, ratio = CROPS[(lang, name)]
    return (f'<div class="card" style="left:{x}px;top:{y}px;width:{width}px;height:{width/ratio:.0f}px;'
            f'border-radius:{width*0.04:.0f}px;transform:rotate({rot}deg);z-index:{z}"><img src="{path.as_uri()}"></div>')


def hero_iphone(lang):
    W, H = 1320, 2868
    t = TEXT[lang]
    our, bingo, val, gym = widgets(lang, 2.0)
    body = f'''
    <div style="position:absolute;left:96px;top:150px;right:96px">
      <div class="kick" style="font-size:34px">{t["kicker"]}</div>
      <div class="title" style="font-size:{t.get("title_px", 132)}px;margin-top:26px">{t["title"]}</div>
      <div class="sub" style="font-size:46px;margin-top:34px">{t["sub"]}</div>
    </div>
    {card_img(lang, "08-easter", 640, 820, 600, 9, 1)}
    {card_img(lang, "05-valentine", 70, 830, 600, -8, 1)}
    {card_img(lang, "03-bingo", 330, 960, 660, 1, 2)}
    {card_img(lang, "02-pair", 60, 1330, 640, -6, 4)}
    {card_img(lang, "07-family", 690, 1420, 560, 7, 4)}
    <div class="home" style="left:60px;right:60px;top:1990px;bottom:60px"></div>
    <div class="sub" style="position:absolute;left:0;right:0;top:2030px;text-align:center;font-size:44px;color:{PAPER}">{t["home"]}</div>
    <div style="position:absolute;left:{(W-338*2.0)/2:.0f}px;top:2110px;display:flex;flex-direction:column;gap:{(338-2*158)*2.0:.0f}px">
      {val}
      <div style="display:flex;gap:{(338-2*158)*2.0:.0f}px">{our}{gym}</div>
    </div>
    '''
    return W, H, page(W, H, body)


def hero_ipad(lang):
    W, H = 2064, 2752
    t = TEXT[lang]
    our, bingo, val, gym = widgets(lang, 2.3)
    body = f'''
    <div style="position:absolute;left:130px;top:220px;right:130px">
      <div class="kick" style="font-size:36px">{t["kicker"]}</div>
      <div class="title" style="font-size:150px;margin-top:26px">{t["title"].replace("<br>", " ")}</div>
      <div class="sub" style="font-size:50px;margin-top:36px">{t["sub"]}</div>
    </div>
    {card_img(lang, "05-valentine", 70, 1010, 700, -9, 1)}
    {card_img(lang, "03-bingo", 230, 1150, 880, -2, 3)}
    {card_img(lang, "02-pair", 60, 1930, 620, -6, 4)}
    {card_img(lang, "07-family", 600, 2050, 560, 6, 4)}
    <div class="home" style="left:1170px;right:60px;top:1010px;bottom:310px"></div>
    <div class="sub" style="position:absolute;left:1170px;right:60px;top:1070px;text-align:center;font-size:46px;color:{PAPER}">{t["home"]}</div>
    <div style="position:absolute;left:{1170 + (834 - 338*2.3)/2:.0f}px;top:1180px;display:flex;flex-direction:column;gap:{(338-2*158)*2.3:.0f}px">
      {val}
      <div style="display:flex;gap:{(338-2*158)*2.3:.0f}px">{our}{gym}</div>
      {bingo}
    </div>'''
    return W, H, page(W, H, body)


def feature_graphic(lang):
    W, H = 1024, 500
    t = TEXT[lang]
    our, bingo, val, gym = widgets(lang, 0.78)
    body = f'''
    <div style="position:absolute;left:60px;top:118px;width:430px">
      <div class="title" style="font-size:104px">Ikimo</div>
      <div class="title" style="font-size:40px;color:{YELLOW};margin-top:18px;line-height:1.1">{t["fg_title"]}</div>
      <div class="sub" style="font-size:24px;margin-top:14px">{t["fg_sub"]}</div>
    </div>
    {card_img(lang, "05-valentine", 470, 34, 270, -10, 1)}
    {card_img(lang, "03-bingo", 600, 40, 300, 5, 2)}
    <div style="position:absolute;left:520px;top:300px;z-index:5;display:flex;gap:18px;align-items:flex-end">
      {val}{gym}
    </div>'''
    return W, H, page(W, H, body)


# Başlığın güvenli alanı (1920x823 karede): telefon görselin iki yanını keser, App Store üst köşelere
# düğme koyar. Yazı ve kartların tamamı bu genişliğin içindedir; iki yan bilerek boştur.
HEADER_SAFE = (549, 247, 823, 330)


def header(lang):
    """21:9 başlık. Ortada (güvenli alan): büyük başlık ve kart yığını; telefonda görünen kısım budur.
    İki yandaki kartlar geniş ekranlar içindir ve güvenli alana girmez."""
    W, H = 1920, 823
    t = TEXT[lang]
    x, w = HEADER_SAFE[0] + 14, HEADER_SAFE[2] - 28
    _, _, _, gym = widgets(lang, 1.2)
    right = x + w
    body = f'''
    {card_img(lang, "02-pair", 60, 95, 400, -7, 1)}
    {card_img(lang, "08-easter", 95, 455, 370, 6, 2)}
    {card_img(lang, "06-weekly", 1470, 70, 365, 6, 1)}
    {card_img(lang, "07-family", 1450, 530, 380, -5, 2)}
    <div style="position:absolute;z-index:7;left:{x}px;top:0;height:{H}px;display:flex;flex-direction:column;justify-content:center">
      <div class="title" style="font-size:{t["header_px"]}px;white-space:nowrap">{t["header"]}</div>
      <div class="sub" style="font-size:31px;margin-top:22px;white-space:nowrap;color:#D2D2DA">{t["header_sub"]}</div>
    </div>
    {card_img(lang, "03-bingo", right - 366, 146, 354, 3, 4)}
    <div style="position:absolute;z-index:6;left:{right - 372}px;top:490px;transform:rotate(-5deg)">{gym}</div>'''
    return W, H, page(W, H, body)


def search(lang):
    """3:2 arama sonucu görseli: başlık üstte, kartlar solda, widget'lar sağda."""
    W, H = 1920, 1280
    t = TEXT[lang]
    our, bingo, val, gym = widgets(lang, 1.6)
    body = f'''
    <div style="position:absolute;left:110px;top:90px;right:110px">
      <div class="title" style="font-size:{int(t.get("title_px", 132) * 0.82)}px">{t["title"].replace("<br>", " ")}</div>
    </div>
    {card_img(lang, "05-valentine", 90, 400, 470, -9, 1)}
    {card_img(lang, "03-bingo", 400, 380, 520, 3, 2)}
    {card_img(lang, "02-pair", 110, 820, 450, -5, 3)}
    <div style="position:absolute;left:1130px;top:500px;display:flex;flex-direction:column;gap:{(338-2*158)*1.6:.0f}px;z-index:5">
      {val}
      <div style="display:flex;gap:{(338-2*158)*1.6:.0f}px">{our}{gym}</div>
    </div>'''
    return W, H, page(W, H, body)


def render(w, h, html, out, scale=1):
    page_path = TMP / "p.html"
    page_path.write_text(html, encoding="utf-8")
    shot = TMP / "p.png"
    subprocess.run([CHROME, "--headless=new", "--disable-gpu", "--hide-scrollbars", f"--force-device-scale-factor={scale}",
                    "--allow-file-access-from-files", f"--window-size={w},{h}", f"--screenshot={shot}", page_path.as_uri()],
                   check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=90)
    out.parent.mkdir(parents=True, exist_ok=True)
    # Mağazalar saydamlık kabul etmez: RGB.
    Image.open(shot).convert("RGB").crop((0, 0, w * scale, h * scale)).save(out)
    print("yazıldı", out.relative_to(ROOT))


if __name__ == "__main__":
    with tempfile.TemporaryDirectory() as tmp:
        TMP = Path(tmp)
        CROPS = {(lang, n): crop_card(lang, n) for lang in TEXT for n in CARDS}
        only = sys.argv[1:]  # ör. "header": yalnızca o görseller
        jobs = {
            "iphone": (hero_iphone, "hero/iphone-{}.png", 1), "ipad": (hero_ipad, "hero/ipad-{}.png", 1),
            "feature": (feature_graphic, "feature-graphic-{}.png", 1),
            "search": (search, "hero/search-{}.png", 2), "header": (header, "hero/header-{}.png", 2),
        }
        for lang in TEXT:
            for name, (draw, out, scale) in jobs.items():
                if not only or name in only:
                    render(*draw(lang), OUT / out.format(lang), scale=scale)
