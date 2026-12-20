#!/usr/bin/env python3
"""
Ikimo sitesini üretir (yalnızca stdlib): docs/index.html, docs/<dil>/* (10 dil), docs/k/index.html.

  python3 scripts/make-site.py
  python3 scripts/make-site.py --shots build/shots   # ekran görüntülerini de kopyalar (Pillow)
  python3 scripts/make-site.py --export-pages        # çeviri için İngilizce destek/yasal metin (JSON)

Site GitHub Pages ile docs/ klasöründen, https://ikimo-app.com adresinde
yayınlanır. Sayfaları elle düzenleme; metni burada değiştir ve betiği yeniden
çalıştır. Gizlilik metni docs/store/app-privacy.json ve mağaza beyanlarıyla
aynı gerçeği anlatmalıdır (ders A-15).

Yayın günü: aşağıdaki APP_STORE_URL değerini yaz ve LIVE bayraklarını True yap.
"""
import html
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DOCS = os.path.join(ROOT, 'docs')
SITE = 'https://ikimo-app.com'
EMAIL = 'serhaton@gmail.com'
EFFECTIVE = {'tr': '18 Aralık 2026', 'en': 'December 18, 2026'}

# Mağaza bağlantıları. App Store kimliği uygulama kaydı açılınca belli olur (yer tutucu).
APP_STORE_URL = 'https://apps.apple.com/app/id6843742179'
PLAY_URL = 'https://play.google.com/store/apps/details?id=com.serhatonal.ikimo'
LIVE = {'ios': False, 'android': False}

FONTS = ('<link rel="preconnect" href="https://fonts.googleapis.com">\n'
         '<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n'
         '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:wght@500;700;800&family=DM+Mono:wght@400;500&display=swap">')

T = {
    'tr': {
        'locale': 'tr_TR', 'other': 'en', 'otherName': 'English', 'skip': 'İçeriğe geç', 'langLabel': 'Dil', 'navLabel': 'Site gezinmesi',
        'nav': {'index': 'Ana sayfa', 'support': 'Destek', 'privacy': 'Gizlilik', 'terms': 'Koşullar'},
        'footer': 'Ikimo, bağımsız geliştirici Serhat Önal tarafından yapılıyor.',
        'deletion': 'Hesap silme', 'soon': 'Çok yakında', 'appStore': "App Store'dan indir", 'play': "Google Play'den al",
        'updated': 'Ikimo (iPhone, iPad ve Android) · Yürürlük tarihi: ',
    },
    'en': {
        'locale': 'en_US', 'other': 'tr', 'otherName': 'Türkçe', 'skip': 'Skip to content', 'langLabel': 'Language', 'navLabel': 'Site navigation',
        'nav': {'index': 'Home', 'support': 'Support', 'privacy': 'Privacy', 'terms': 'Terms'},
        'footer': 'Ikimo is made by independent developer Serhat Önal.',
        'deletion': 'Account deletion', 'soon': 'Coming soon', 'appStore': 'Download on the App Store', 'play': 'Get it on Google Play',
        'updated': 'Ikimo (iPhone, iPad and Android) · Effective date: ',
    },
}


def store_buttons(lang):
    t = T[lang]
    out = []
    for key, url, label in (('ios', APP_STORE_URL, t['appStore']), ('android', PLAY_URL, t['play'])):
        if LIVE[key]:
            out.append(f'<a class="btn" data-store="{key}" href="{url}">{label}</a>')
        else:
            out.append(f'<span class="btn off" data-store="{key}" aria-disabled="true">{label}<small>{t["soon"]}</small></span>')
    return '<div class="stores">' + ''.join(out) + '</div>'


def page(lang, name, title, description, body):
    t = T[lang]
    file = f'{name}.html'
    url = f'{SITE}/{lang}/' + ('' if name == 'index' else file)
    alt = lambda l: f'{SITE}/{l}/' + ('' if name == 'index' else file)
    current = ' aria-current="page"'
    link = lambda k: f'{k}.html'
    nav = ''.join(f'<a href="{link(k)}"{current if k == name else ""}>{v}</a>' for k, v in t['nav'].items())
    hreflang = '\n'.join(f'<link rel="alternate" hreflang="{l}" href="{alt(l)}">' for l in ALL_LANGS)
    # Dil menüsü: aynı sayfanın diğer dili. Her sayfa her dilde vardır.
    langs = ''.join(f'<a href="../{l}/{file}" lang="{l}" hreflang="{l}"' + (' aria-current="true"' if l == lang else '') + f'>{T[l]["langName"]}</a>' for l in ALL_LANGS)
    full_title = 'Ikimo' if name == 'index' else f'{title} — Ikimo'
    return f'''<!DOCTYPE html>
<html lang="{lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{html.escape(full_title if name != 'index' else title)}</title>
<meta name="description" content="{html.escape(description)}">
<link rel="canonical" href="{url}">
{hreflang}
<link rel="alternate" hreflang="x-default" href="{alt('en')}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Ikimo">
<meta property="og:locale" content="{t['locale']}">
<meta property="og:title" content="{html.escape(full_title if name != 'index' else title)}">
<meta property="og:description" content="{html.escape(description)}">
<meta property="og:url" content="{url}">
<meta property="og:image" content="{SITE}/assets/og-{lang if lang == 'tr' else 'en'}.png">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#141416">
<link rel="icon" href="../assets/icon.png">
<link rel="apple-touch-icon" href="../assets/icon.png">
{FONTS}
<link rel="stylesheet" href="../style.css">
</head>
<body>
<a class="skip" href="#main">{t['skip']}</a>
<header class="wrap top">
  <a class="brand" href="index.html"><img src="../assets/icon.png" alt="" width="44" height="44"><span>Ikimo</span></a>
  <nav class="nav" aria-label="{t['navLabel']}">
    {nav}
    <details class="langs"><summary aria-label="{t['langLabel']}: {t['langName']}">{t['langName']}</summary><div class="langs-menu">{langs}</div></details>
  </nav>
</header>
<main id="main">
{body}
</main>
<footer class="wrap foot">
  <p>{t['footer']} <a href="mailto:{EMAIL}">{EMAIL}</a></p>
  <p><a href="{link('privacy')}">{t['nav']['privacy']}</a> · <a href="{link('terms')}">{t['nav']['terms']}</a> · <a href="{link('support')}">{t['nav']['support']}</a> · <a href="{link('account-deletion')}">{t['deletion']}</a></p>
</footer>
<script>
(function () {{
  var menu = document.querySelector('details.langs');
  if (!menu) return;
  document.addEventListener('click', function (e) {{ if (menu.open && !menu.contains(e.target)) menu.open = false; }});
  document.addEventListener('keydown', function (e) {{ if (e.key === 'Escape' && menu.open) {{ menu.open = false; menu.querySelector('summary').focus(); }} }});
}})();
</script>
</body>
</html>
'''


def translation_note(lang):
    note = T[lang].get('translationNote')
    return f'\n  <p class="updated">{html.escape(note)}</p>' if note else ''


def doc(lang, title, inner):
    return f'''<article class="wrap narrow doc">
  <h1>{title}</h1>
  <p class="updated">{T[lang]['updated']}{EFFECTIVE[lang]}</p>{translation_note(lang)}
{inner}
</article>'''


# ---------------------------------------------------------------- ana sayfa

HOME = {
    'tr': {
        'title': 'Ikimo — Ortak Damga Kartları',
        'description': 'Hedeflerini ve ev işlerini delgi kartına çevir; tek başına ya da biriyle yarı yarıya doldur. iPhone, iPad ve Android için.',
        'eyebrow': 'Yarısı sende, yarısı onda',
        'h1': 'Birlikte doldurulan delgi kartları.',
        'lead': 'Sen kalbin yarısını damgalarsın, o diğer yarısını. Telefonuna anında bildirim düşer; kart dolunca ödül açılır. Çiftler, arkadaşlar, ev arkadaşları ve aileler için.',
        'shotsTitle': 'Her şey için bir kart',
        'shots': [
            ('pair', 'Kalp ikiniz yapınca dolar', 'Her damga iki yarım: biri senin, biri onun. Sıra kimdeyse kart söyler.'),
            ('bingo', '2027 Bingo', 'Yılın 24 hedefi tek tahtada. Bir satır tamamlanınca kutla.'),
            ('weekly', 'Dönen ev işleri', 'Çöp, bulaşık, yemek: bu hafta kimin sırası, kart bilir. Geçen haftaların özeti bir dokunuşta.'),
            ('valentine', '14 Şubat\'a geri sayım', 'Birbirinize ödül yazın; ödüller günü gelene kadar kilitli kalır.'),
            ('family', 'Çocuk "yaptım" der, sen onaylarsın', 'Aile onay kartı tek cihazda çalışır; çocuk için hesap açılmaz.'),
            ('newcard', 'Paketini seç', 'Klasik, Hedefler, Yılbaşı, 14 Şubat, Ramazan, Paskalya: her pakette tema, damga ve hazır kartlar.'),
            ('easter', 'Paskalya\'ya 14 yumurta', 'Sezon kartları kendi renkleriyle gelir.'),
            ('share', 'İlerlemeni paylaş', 'Kartın görüntüsünü tek dokunuşla hikâyene at.'),
        ],
        'featuresTitle': 'Küçük ayrıntılar',
        'features': [
            ('Anında bildirim', 'O damgasını vurduğu an telefonun haber verir. Sessiz saatlerde rahatsız etmez.'),
            ('Beş kart türü', 'Delgi kartı, 5×5 bingo, liste, haftalık ev işleri ve kupon kartları. Tek başına ya da 8 kişiye kadar.'),
            ('Yarış değil, denge', 'Sıralama yok. Bir denge çubuğu ve nazik bir "sıra sende" önerisi var.'),
            ('Widget\'lar', 'Küçük, orta ve kilit ekranı widget\'ları. Hangi kartı göstereceğini sen seçersin.'),
            ('Sıralı kartlar', 'Basılı tut, sürükle: en önemli kart en üstte.'),
            ('Hesap şart değil', 'Tek kişilik kartlar hesapsız çalışır. Giriş yalnızca kart paylaşırken ya da yedek almak istediğinde gerekir.'),
        ],
        'ctaTitle': 'İlk kartın bir dakika sürer.',
        'ctaBody': 'Bir kart seç, bağlantıyı gönder, ilk yarımı damgala.',
        'have': 'Davet kodun mu var?', 'haveLink': 'Kodu buraya gir',
    },
    'en': {
        'title': 'Ikimo — Shared Punch Cards',
        'description': 'Turn goals and chores into punch cards and fill them alone or half-and-half with someone. For iPhone, iPad and Android.',
        'eyebrow': 'Half yours, half theirs',
        'h1': 'Punch cards you fill together.',
        'lead': 'You stamp half the heart, they stamp the other half. Their phone lights up the moment you do, and a full card opens the reward. For couples, friends, roommates and families.',
        'shotsTitle': 'A card for everything',
        'shots': [
            ('pair', 'A heart fills when you both do it', 'Every stamp is two halves: one yours, one theirs. The card shows whose turn it is.'),
            ('bingo', '2027 Bingo', '24 goals for the year on one board. Celebrate every line.'),
            ('weekly', 'Chores that rotate', 'Trash, dishes, cooking: the card knows whose week it is. Past weeks are one tap away.'),
            ('valentine', 'Countdown to 14 February', 'Write each other a reward; it stays locked until the day.'),
            ('family', 'Kids tap "I did it", you approve', 'The family approval card runs on one device; no account for the child.'),
            ('newcard', 'Pick a pack', 'Classic, Goals, New Year, Valentine\'s, Ramadan and Easter: each with a theme, a stamp and ready-made cards.'),
            ('easter', '14 eggs to Easter', 'Seasonal cards come in their own colours.'),
            ('share', 'Show your progress', 'Turn any card into an image for your story in one tap.'),
        ],
        'featuresTitle': 'Small things that matter',
        'features': [
            ('Instant notifications', 'Your phone tells you the moment they stamp. Quiet hours stay quiet.'),
            ('Five kinds of card', 'Punch card, 5×5 bingo, list, weekly chores and coupons. Solo or with up to 8 people.'),
            ('Balance, not a race', 'No ranking. A balance bar and a gentle "your turn" hint.'),
            ('Widgets', 'Small, medium and Lock Screen widgets. You pick the card each one shows.'),
            ('Your order', 'Press, hold and drag: the card that matters most sits on top.'),
            ('No account required', 'Solo cards work without an account. Sign-in is only needed to share a card or keep a backup.'),
        ],
        'ctaTitle': 'Your first card takes a minute.',
        'ctaBody': 'Pick a card, send the link, stamp the first half.',
        'have': 'Got an invite code?', 'haveLink': 'Enter it here',
    },
}

SHOT_DIR = 'assets/shots'

# Ek diller (uygulamanın kendisi İngilizce ve Türkçe). Ana sayfa metinleri scripts/site-i18n/<dil>.json,
# destek ve yasal sayfaların çevirileri scripts/site-i18n/pages/<dil>.json.
EXTRA_LANGS = ('es', 'pt', 'it', 'fr', 'de', 'ru', 'ja', 'ko')
# Dil menüsü düğmesinin ekran okuyucu etiketi.
LANG_LABEL = {'es': 'Idioma', 'pt': 'Idioma', 'it': 'Lingua', 'fr': 'Langue', 'de': 'Sprache', 'ru': 'Язык', 'ja': '言語', 'ko': '언어'}
for _lang in EXTRA_LANGS:
    with open(os.path.join(ROOT, 'scripts', 'site-i18n', _lang + '.json'), encoding='utf-8') as _f:
        _m = json.load(_f)
    _ui = _m.pop('ui')
    HOME[_lang] = _m
    T[_lang] = {
        'locale': _ui['locale'], 'other': 'en', 'otherName': 'English', 'skip': _ui['skip'], 'langLabel': LANG_LABEL[_lang], 'navLabel': _ui['navLabel'],
        'nav': {'index': _ui['navHome'], 'support': _ui['navSupport'], 'privacy': _ui['navPrivacy'], 'terms': _ui['navTerms']},
        'footer': _ui['footer'], 'deletion': T['en']['deletion'], 'soon': _ui['soon'], 'appStore': _ui['appStore'], 'play': _ui['play'],
        'langName': _ui['langName'], 'uiNote': _ui['uiNote'],
    }
T['tr']['langName'] = 'Türkçe'
T['en']['langName'] = 'English'
ALL_LANGS = ('en', 'tr') + EXTRA_LANGS


def shot(lang, scene, alt, cls='shot'):
    return f'<img class="{cls}" src="../{SHOT_DIR}/{'tr' if lang == 'tr' else 'en'}/{scene}.jpg" alt="{html.escape(alt)}" width="430" height="932" loading="lazy" decoding="async">'


def home(lang):
    h = HOME[lang]
    pair = h['shots'][0]
    gallery = ''.join(
        f'<li><figure>{shot(lang, scene, title)}<figcaption><strong>{html.escape(title)}</strong><span>{html.escape(body)}</span></figcaption></figure></li>'
        for scene, title, body in h['shots'][1:])
    feats = ''.join(f'<li><h3>{html.escape(a)}</h3><p>{html.escape(b)}</p></li>' for a, b in h['features'])
    body = f'''<section class="wrap hero">
  <div class="hero-text">
    <p class="eyebrow">{html.escape(h['eyebrow'])}</p>
    <h1>{h['h1']}</h1>
    <p class="lead">{html.escape(h['lead'])}</p>
    {f'<p class="hint">{html.escape(T[lang]["uiNote"])}</p>' if 'uiNote' in T[lang] else ''}
    {store_buttons(lang)}
    <p class="code-link">{h['have']} <a href="../k/">{h['haveLink']}</a></p>
  </div>
  <div class="hero-phone">{shot(lang, pair[0], pair[1], 'shot hero-shot').replace(' loading="lazy"', ' fetchpriority="high"')}</div>
</section>
<section class="wrap">
  <h2 class="section-title">{html.escape(h['shotsTitle'])}</h2>
</section>
<ul class="gallery" tabindex="0" aria-label="{html.escape(h['shotsTitle'])}">{gallery}</ul>
<section class="wrap">
  <h2 class="section-title">{html.escape(h['featuresTitle'])}</h2>
  <ul class="features">{feats}</ul>
</section>
<section class="wrap cta">
  <h2>{html.escape(h['ctaTitle'])}</h2>
  <p class="lead">{html.escape(h['ctaBody'])}</p>
  {store_buttons(lang)}
</section>'''
    return page(lang, 'index', h['title'], h['description'], body)


def copy_shots(src):
    """build/shots/<dil>/NN-sahne.png → docs/assets/shots/<dil>/sahne.jpg (430 px, Pillow gerekir)."""
    from PIL import Image
    scenes = {scene for scene, _, _ in HOME['tr']['shots']}
    for lang in ('tr', 'en'):
        out = os.path.join(DOCS, SHOT_DIR, lang)
        os.makedirs(out, exist_ok=True)
        for name in sorted(os.listdir(os.path.join(src, lang))):
            scene = os.path.splitext(name)[0].split('-', 1)[-1]
            if scene not in scenes:
                continue
            im = Image.open(os.path.join(src, lang, name)).convert('RGB')
            im = im.resize((430, round(im.height * 430 / im.width)), Image.LANCZOS)
            im.save(os.path.join(out, scene + '.jpg'), quality=82, optimize=True, progressive=True)
            print(f'görüntü: docs/{SHOT_DIR}/{lang}/{scene}.jpg')


# ---------------------------------------------------------------- gizlilik

PRIVACY = {
    'tr': ('Gizlilik Politikası', 'Ikimo neyi saklar, neyi nereye gönderir ve hangi seçeneklerin var.', f'''
  <div class="summary">
    <strong>Kısaca</strong>
    <ul>
      <li>Hesap açmadan kullanabilirsin. Giriş yapmadıysan kartların yalnızca cihazında durur ve bize hiçbir verin ulaşmaz.</li>
      <li>Giriş yaparsan (Apple ya da Google ile) e-posta adresin, seçtiğin ad ve kartlarının içeriği Avrupa Birliği'ndeki (Frankfurt) sunucumuzda saklanır; ortak kartlar böyle iki telefonda aynı kalır.</li>
      <li>İftar sayacını açarsan yaklaşık konumun vakti hesaplamak için kullanılır; saklanmaz.</li>
      <li>Uygulama Google AdMob reklamları gösterir. Google, reklam göstermek ve ölçmek için cihaz ve kullanım verisi toplayabilir. İzlemeden önce sana sorulur; hayır diyebilirsin.</li>
      <li>Uygulamanın nasıl kullanıldığını anlamak için adsız kullanım istatistikleri toplanır (Google Analytics for Firebase). Kart adların, ödüllerin ve yazdıkların bu istatistiklere girmez. Verini satmıyoruz.</li>
      <li>Hesabını ve verini uygulamanın içinden silebilirsin.</li>
    </ul>
  </div>

  <h2>Biz kimiz</h2>
  <p>Ikimo'yu bağımsız geliştirici Serhat Önal yapıyor ("biz"). Bu politika hakkındaki sorular için: <a href="mailto:{EMAIL}">{EMAIL}</a>.</p>

  <h2>Giriş yapmadan kullanırken</h2>
  <p>Tek kişilik kartlar, widget'lar, paketler ve satın alma hesap gerektirmez. Bu durumda kartların, damgaların ve ayarların yalnızca cihazında saklanır. Uygulamayı silersen bu veriler de silinir. Kartlarının içeriği bize gönderilmez; yalnızca aşağıdaki adsız kullanım istatistikleri toplanır.</p>

  <h2>Giriş yaparsan sakladıklarımız</h2>
  <p>Giriş isteğe bağlıdır ve yalnızca bir kartı biriyle paylaşmak, bir karta katılmak ya da kartlarını yedeklemek için gerekir. Giriş Apple ya da Google hesabınla yapılır; şifreni görmeyiz.</p>
  <div class="table-wrap">
  <table>
    <thead><tr><th>Veri</th><th>Ne için</th></tr></thead>
    <tbody>
      <tr><td>E-posta adresi</td><td>Hesabını tanımak için. Apple'ın "E-postamı gizle" seçeneğini kullanırsan yalnızca Apple'ın verdiği aktarma adresini görürüz. Sana tanıtım e-postası göndermeyiz.</td></tr>
      <tr><td>Görünen ad ve renk</td><td>Ortak kartta kimin neyi yaptığını göstermek için. Adı sen seçersin; gerçek adın olması gerekmez.</td></tr>
      <tr><td>Kart içerikleri</td><td>Kart başlıkları, işler, damgalar, ödüller ve notlar. Kartı yalnızca üyeleri görür. Gizli işlerin başlığı ve kilitli ödüller, açılma zamanı gelene kadar karşı taraftan sunucuda saklanır.</td></tr>
      <tr><td>Cihaz bildirim jetonu</td><td>Bildirimlere izin verirsen, karşı taraf bir damga doldurduğunda haber verebilmek için.</td></tr>
      <tr><td>Dil, saat dilimi, bildirim tercihleri</td><td>Bildirimleri doğru dilde ve sessiz saatlerin dışında göndermek için.</td></tr>
      <tr><td>Satın alma durumu</td><td>Hangi paketlere ve Plus'a sahip olduğun; haklarının hesabında görünmesi için. Ödeme bilgilerini görmeyiz.</td></tr>
    </tbody>
  </table>
  </div>
  <p>Bu veriler, hizmet sağlayıcımız Supabase'in Avrupa Birliği'ndeki (Frankfurt, Almanya) altyapısında saklanır ve aktarılırken şifrelenir. Bildirimler Apple (APNs) ve Google (FCM) üzerinden iletilir.</p>

  <h2>Kartı paylaştığın kişiler ne görür</h2>
  <p>Bir kartın üyeleri o kartın başlığını, işlerini, damgalarını, notlarını, üyelerin görünen adlarını ve renklerini görür. E-posta adresini görmezler. Davet bağlantısına ya da koduna sahip olan kişi, katılmadan önce kartın başlığını ve davet edenin görünen adını görür; kodlar 7 gün geçerlidir.</p>

  <h2>Konum (yalnızca iftar sayacı)</h2>
  <p>Konum izni yalnızca Ramazan paketinde "iftar sayacını aç" dediğinde, yalnızca uygulamayı kullanırken ve yaklaşık konum olarak istenir. Vakit cihazında hesaplanır. Türkiye'de resmî vakitler kullanılıyorsa, bulunduğun yer ilçe düzeyine yuvarlanarak sunucumuza gönderilir ve yanıt alındıktan sonra saklanmaz. İzin vermezsen listeden şehir seçebilirsin; kart konum olmadan da eksiksiz çalışır. Arka planda konum alınmaz.</p>

  <h2>Kullanım istatistikleri</h2>
  <p>Uygulamanın hangi bölümlerinin kullanıldığını ve insanların nerede takıldığını anlamak için Google Analytics for Firebase kullanıyoruz. Gönderilenler adsız olaylardır: hangi ekranın açıldığı, hazır kart türü ve kuralı, bir damganın vurulduğu, bir davetin oluşturulduğu ya da bir satın almanın sonucu gibi. Google bununla birlikte uygulama kurulumuna özgü rastgele bir kimlik, cihaz modeli, işletim sistemi sürümü, dil ve IP adresinden çıkarılan ülke/bölge bilgisini işler.</p>
  <ul>
    <li>Kart adları, işler, ödüller, notlar, davet kodları, adın ve e-posta adresin bu istatistiklere hiçbir zaman girmez.</li>
    <li>Bu istatistiklerde reklam kimliği toplanmaz ve veriler reklam kişiselleştirme için kullanılmaz.</li>
    <li>Ayrıntılar: <a href="https://firebase.google.com/support/privacy">Firebase'de gizlilik ve güvenlik</a>.</li>
  </ul>

  <h2>Reklamlar</h2>
  <p>Uygulama Google AdMob reklamları gösterir: kart listesinin altında küçük bir banner ve izlemeyi senin seçtiğin ödüllü videolar. Google bunun için reklam kimliğini, IP adresinden çıkarılan yaklaşık konumu, uygulama etkileşimlerini ve tanılama verisini toplayabilir. Ayrıntılar: <a href="https://policies.google.com/technologies/partner-sites">Google'ın ortak sitelerde veriyi nasıl kullandığı</a>.</p>
  <ul>
    <li>Avrupa Ekonomik Alanı, Birleşik Krallık ve İsviçre'de reklamdan önce Google'ın izin formu gösterilir. Seçimini Ayarlar › "Reklam gizlilik seçenekleri" ile değiştirebilirsin.</li>
    <li>iPhone ve iPad'de izleme izni ilk reklamdan hemen önce sorulur. Hayır dersen reklamlar kişiselleştirilmez.</li>
    <li>Reklam içerikleri genel izleyiciye uygun (G) olanlarla sınırlıdır.</li>
    <li>Banner'ı yalnızca Ikimo Plus kaldırır (abonelik sürdükçe); paket satın almak kaldırmaz. Ramazan temalı ekranlarda, onay kartlarında ve widget'larda hiç reklam yoktur.</li>
  </ul>

  <h2>Satın almalar</h2>
  <p>Ödemeler App Store ya da Google Play üzerinden yapılır. Kart bilgilerini görmeyiz ve saklamayız.</p>

  <h2>Paylaşım</h2>
  <p>Verini satmıyoruz. Yalnızca yukarıda adı geçen hizmet sağlayıcılarla (Supabase, Apple, Google) ve hizmeti sunmak için gerektiği kadar paylaşıyoruz. Yasal bir zorunluluk olursa yetkili makamlarla paylaşmamız gerekebilir.</p>

  <h2>Saklama ve silme</h2>
  <ul>
    <li>Hesabın durdukça verin saklanır.</li>
    <li>Hesabını Ayarlar › "Hesabı sil" ile uygulamanın içinden silebilirsin. Ayrıntılar: <a href="account-deletion.html">Hesap silme</a>.</li>
    <li>Tek tek kartları ve damgaları uygulamadan silebilirsin.</li>
    <li>Çıkış yaparsan hesabındaki kartlar cihazdan kalkar ama hesabında durur.</li>
  </ul>

  <h2>Hakların</h2>
  <p>Bulunduğun ülkenin yasalarına göre (örneğin KVKK ve GDPR) verine erişme, düzeltme, silme, taşıma ve işlenmesine itiraz etme hakların vardır. Bunlar için <a href="mailto:{EMAIL}">{EMAIL}</a> adresine yaz; 30 gün içinde yanıtlarız.</p>

  <h2>Çocuklar</h2>
  <p>Ikimo 13 yaşın altındaki çocuklara yönelik değildir ve bilerek onlardan veri toplamaz. Aile onay kartı ebeveynin kendi cihazında çalışır; çocuk için hesap açılmaz ve bu kartlarda reklam gösterilmez.</p>

  <h2>Değişiklikler</h2>
  <p>Bu politika değişirse yeni sürüm bu sayfada yayımlanır ve yürürlük tarihi güncellenir.</p>
'''),
    'en': ('Privacy Policy', 'What Ikimo stores, what it sends where, and the choices you have.', f'''
  <div class="summary">
    <strong>In short</strong>
    <ul>
      <li>You can use the app without an account. If you are not signed in, your cards stay on your device and their content never reaches us.</li>
      <li>If you sign in (with Apple or Google), your email address, the name you choose and the content of your cards are stored on our server in the European Union (Frankfurt). That is how a shared card stays the same on two phones.</li>
      <li>If you turn on the iftar countdown, your approximate location is used to calculate the time. It is not stored.</li>
      <li>The app shows Google AdMob ads. Google may collect device and usage data to show and measure ads. You are asked before any tracking and can say no.</li>
      <li>Anonymous usage statistics are collected to understand how the app is used (Google Analytics for Firebase). Your card names, rewards and anything you type are never part of them. We do not sell your data.</li>
      <li>You can delete your account and data from inside the app.</li>
    </ul>
  </div>

  <h2>Who we are</h2>
  <p>Ikimo is made by independent developer Serhat Önal ("we"). Questions about this policy: <a href="mailto:{EMAIL}">{EMAIL}</a>.</p>

  <h2>Using the app without signing in</h2>
  <p>Solo cards, widgets, packs and purchases need no account. Your cards, stamps and settings are then stored only on your device. Deleting the app deletes them. The content of your cards is not sent to us; only the anonymous usage statistics described below are collected.</p>

  <h2>What we store if you sign in</h2>
  <p>Sign-in is optional and only needed to share a card, to join a card, or to back up your cards. You sign in with your Apple or Google account; we never see your password.</p>
  <div class="table-wrap">
  <table>
    <thead><tr><th>Data</th><th>Why</th></tr></thead>
    <tbody>
      <tr><td>Email address</td><td>To identify your account. If you use Apple's "Hide My Email", we only see the relay address Apple provides. We do not send marketing email.</td></tr>
      <tr><td>Display name and colour</td><td>To show who did what on a shared card. You choose the name; it does not have to be your real name.</td></tr>
      <tr><td>Card content</td><td>Card titles, tasks, stamps, rewards and notes. Only the members of a card can see it. Secret task titles and locked rewards are withheld from the other person on the server until they unlock.</td></tr>
      <tr><td>Device push token</td><td>If you allow notifications, to tell you when the other person fills a stamp.</td></tr>
      <tr><td>Language, time zone, notification preferences</td><td>To send notifications in the right language and outside quiet hours.</td></tr>
      <tr><td>Purchase status</td><td>Which packs and Plus you own, so your account shows them. We never see payment details.</td></tr>
    </tbody>
  </table>
  </div>
  <p>This data is stored with our service provider Supabase on infrastructure in the European Union (Frankfurt, Germany) and is encrypted in transit. Notifications are delivered through Apple (APNs) and Google (FCM).</p>

  <h2>What people you share a card with can see</h2>
  <p>Members of a card see its title, tasks, stamps, notes, and the display names and colours of its members. They do not see your email address. Anyone holding an invite link or code sees the card's title and the inviter's display name before joining; codes are valid for 7 days.</p>

  <h2>Location (iftar countdown only)</h2>
  <p>Location permission is requested only when you tap "Turn on iftar countdown" in the Ramadan pack, only while using the app, and approximate location is enough. The time is calculated on your device. Where official times for Türkiye are used, your place is rounded to district level, sent to our server, and not stored after the answer is returned. If you decline, you can pick a city from a list; the card works fully without location. Location is never collected in the background.</p>

  <h2>Usage statistics</h2>
  <p>We use Google Analytics for Firebase to understand which parts of the app are used and where people get stuck. What is sent are anonymous events: which screen was opened, the type and rule of a ready-made card, that a stamp was made, that an invite was created, or the result of a purchase. Along with these, Google processes a random identifier specific to the app installation, the device model, operating system version, language, and the country/region derived from the IP address.</p>
  <ul>
    <li>Card names, tasks, rewards, notes, invite codes, your name and your email address are never part of these statistics.</li>
    <li>No advertising ID is collected for these statistics, and the data is not used for ad personalisation.</li>
    <li>Details: <a href="https://firebase.google.com/support/privacy">Privacy and security in Firebase</a>.</li>
  </ul>

  <h2>Ads</h2>
  <p>The app shows Google AdMob ads: one small banner at the bottom of the card list and rewarded videos you choose to watch. For this, Google may collect the advertising ID, approximate location derived from the IP address, app interactions and diagnostic data. Details: <a href="https://policies.google.com/technologies/partner-sites">How Google uses data from partner sites and apps</a>.</p>
  <ul>
    <li>In the European Economic Area, the United Kingdom and Switzerland, Google's consent form is shown before any ad. You can change your choice under Settings › "Ad privacy options".</li>
    <li>On iPhone and iPad the tracking permission is asked right before the first ad. If you decline, ads are not personalised.</li>
    <li>Ad content is limited to material suitable for general audiences (G).</li>
    <li>Only Ikimo Plus removes the banner, for as long as the subscription is active; buying a pack does not. There are never ads on Ramadan-themed screens, approval cards or widgets.</li>
  </ul>

  <h2>Purchases</h2>
  <p>Payments are handled by the App Store or Google Play. We do not see or store card details.</p>

  <h2>Sharing</h2>
  <p>We do not sell your data. We share it only with the service providers named above (Supabase, Apple, Google), and only as needed to provide the service. We may have to disclose data to authorities where the law requires it.</p>

  <h2>Retention and deletion</h2>
  <ul>
    <li>Your data is kept for as long as your account exists.</li>
    <li>You can delete your account inside the app under Settings › "Delete account". Details: <a href="account-deletion.html">Account deletion</a>.</li>
    <li>You can delete individual cards and stamps in the app.</li>
    <li>Signing out removes your account's cards from the device but keeps them in your account.</li>
  </ul>

  <h2>Your rights</h2>
  <p>Depending on the law where you live (for example GDPR and KVKK), you have the right to access, correct, delete and port your data and to object to its processing. Write to <a href="mailto:{EMAIL}">{EMAIL}</a>; we answer within 30 days.</p>

  <h2>Children</h2>
  <p>Ikimo is not directed at children under 13 and does not knowingly collect data from them. The family approval card runs on the parent's own device; no account is created for a child and no ads are shown on these cards.</p>

  <h2>Changes</h2>
  <p>If this policy changes, the new version is published on this page and the effective date is updated.</p>
'''),
}

# ---------------------------------------------------------------- destek

SUPPORT = {
    'tr': ('Destek', 'Ikimo ile ilgili sık sorulan sorular ve iletişim.', [
        ('Hesap açmam gerekiyor mu?', 'Hayır. Tek kişilik kartlar, widget\'lar, paketler ve satın alma hesapsız çalışır. Giriş yalnızca bir kartı biriyle paylaşırken, bir karta katılırken ya da kartlarını yedeklemek istediğinde gerekir.'),
        ('Birini karta nasıl davet ederim?', 'Ortak kartı hazırlayınca "Bağlantıyı gönder"e dokun. Bir bağlantı ve 8 karakterli bir kod oluşur; ikisi de 7 gün geçerlidir. Karşı taraf bağlantıyı açar ya da uygulamada "Davet kodum var"a dokunup kodu yazar.'),
        ('Davet bağlantısı uygulamayı açmadı.', 'Uygulamayı aç, "Davet kodum var"a dokun ve bağlantının sonundaki 8 karakterli kodu yaz. Kodda 0, O, 1 ve I bulunmaz.'),
        ('Demo eş nedir?', 'Davet ekranındaki "Demo eşle dene" seçeneği, yalnızca senin cihazında çalışan ve açıkça "demo" etiketli sahte bir karşı taraf ekler. Ortak kartın nasıl çalıştığını gerçek biri katılmadan görmeni sağlar.'),
        ('Gizli iş ve kilitli ödül nasıl çalışır?', 'Gizli işin başlığını yalnızca yazan görür; iş yapılınca karşı tarafa açılır. İki kişilik kartta herkes diğerine bir ödül yazar; ödüller kart dolunca ya da seçilen tarihte açılır.'),
        ('Bildirim gelmiyor.', 'Bildirimler yalnızca giriş yapmış kullanıcılara ve ortak kartlar için gönderilir. Telefonun ayarlarından Ikimo için bildirimlerin açık olduğuna, uygulamada Ayarlar › Bildirimler\'e bak. Sessiz saatlerde (23:00–08:00) bildirim sessiz gelir.'),
        ('Widget\'ı nasıl eklerim, hangi kartı gösterir?', 'Ana ekranda ya da kilit ekranında widget ekle ve Ikimo\'yu seç. Varsayılan olarak sabitlediğin kartı gösterir; iPhone\'da widget\'a basılı tutup "Widget\'ı Düzenle" ile, Android\'de uygulamadaki Ayarlar\'dan başka bir kart seçebilirsin.'),
        ('İftar sayacı görünmüyor ya da saat farklı.', 'Sayaç yalnızca Ramazan paketinde, sen açtığında ve konum ya da şehir seçiliyken görünür. Hesabın güvenilir olmadığı yerlerde bilerek gizlenir. Ekranda kaynak ve yöntem yazar; Ayarlar › İftar sayacı\'ndan yöntemi ve dakika düzeltmesini değiştirebilirsin. Vakti her zaman yerel takviminle doğrula.'),
        ('Satın aldığım paket görünmüyor.', 'Ayarlar › "Satın alımları geri yükle"ye dokun. Satın alırken kullandığın App Store ya da Google Play hesabıyla oturum açmış olmalısın.'),
        ('Plus paketleri de açar mı?', 'Evet. Plus sürerken bütün tema paketleri, bölgen ne olursa olsun açıktır. Plus bitince yalnızca ayrıca satın aldığın paketler açık kalır; kartların ve içerikleri silinmez, yalnızca görünümleri klasik temaya döner.'),
        ('Aboneliği nasıl iptal ederim?', 'Ayarlar › "Aboneliği yönet" seni mağazanın abonelik sayfasına götürür. Uygulamayı silmek aboneliği iptal etmez.'),
        ('Reklamlar ne zaman çıkar?', 'Yalnızca kart listesinin altında küçük bir banner ve izlemeyi senin seçtiğin ödüllü videolar vardır. Tam ekran reklam yoktur. Banner\'ı yalnızca Ikimo Plus kaldırır; paket satın almak kaldırmaz.'),
        ('Karttan nasıl ayrılırım ya da birini çıkarırım?', 'Kartın menüsünden "Karttan ayrıl"ı seç. Kartın sahibiysen aynı menüden üye çıkarabilir ya da kartı silebilirsin.'),
        ('Hesabımı nasıl silerim?', 'Ayarlar › "Hesabı sil". Ayrıntılar için <a href="account-deletion.html">hesap silme</a> sayfasına bak.'),
    ], 'Sorun bildir', 'Yanıtını bulamadıysan ya da uygunsuz bir içerik bildirmek istiyorsan bize yaz. Cihaz modelini, işletim sistemi sürümünü ve uygulama sürümünü (Ayarlar\'ın en altında) eklersen daha hızlı yardımcı oluruz.'),
    'en': ('Support', 'Frequently asked questions about Ikimo, and how to reach us.', [
        ('Do I need an account?', 'No. Solo cards, widgets, packs and purchases work without one. Sign-in is only needed to share a card, to join a card, or to back up your cards.'),
        ('How do I invite someone to a card?', 'When a shared card is ready, tap "Send the link". This creates a link and an 8-character code, both valid for 7 days. The other person opens the link, or taps "I have an invite code" in the app and types the code.'),
        ('The invite link did not open the app.', 'Open the app, tap "I have an invite code" and type the 8-character code at the end of the link. Codes never contain 0, O, 1 or I.'),
        ('What is the demo partner?', '"Try with a demo partner" on the invite screen adds a simulated partner that runs only on your device and is clearly labelled "demo". It shows how a shared card works before a real person joins.'),
        ('How do secret tasks and locked rewards work?', 'Only the writer sees the title of a secret task; it is revealed to the other person once the task is done. On a card for two, each person writes a reward for the other; rewards open when the card is full or on the date you chose.'),
        ('I am not getting notifications.', 'Notifications are sent only to signed-in users, for shared cards. Check that notifications are allowed for Ikimo in your phone\'s settings and under Settings › Notifications in the app. During quiet hours (23:00–08:00) notifications arrive silently.'),
        ('How do I add a widget, and which card does it show?', 'Add a widget on your Home Screen or Lock Screen and choose Ikimo. By default it shows your pinned card; on iPhone touch and hold the widget and choose "Edit Widget", on Android pick the card under Settings in the app.'),
        ('The iftar countdown is missing or shows a different time.', 'The countdown appears only in the Ramadan pack, when you turn it on and a location or city is set. It is deliberately hidden where the calculation is unreliable. The screen shows the source and method; you can change the method and add a minute adjustment under Settings › Iftar countdown. Always verify with your local timetable.'),
        ('A pack I bought is missing.', 'Tap Settings › "Restore purchases". You must be signed in to the same App Store or Google Play account you bought it with.'),
        ('Does Plus include the packs?', 'Yes. While Plus is active, every theme pack is open wherever you are. When it ends, only packs you bought separately stay open; your cards and their content stay, they just switch to the Classic look.'),
        ('How do I cancel the subscription?', 'Settings › "Manage subscription" takes you to the store\'s subscription page. Deleting the app does not cancel a subscription.'),
        ('When do ads appear?', 'There is only one small banner at the bottom of the card list, and rewarded videos you choose to watch. There are no full-screen ads. Only Ikimo Plus removes the banner; buying a pack does not.'),
        ('How do I leave a card or remove someone?', 'Choose "Leave card" from the card\'s menu. If you own the card you can remove a member or delete the card from the same menu.'),
        ('How do I delete my account?', 'Settings › "Delete account". See the <a href="account-deletion.html">account deletion</a> page for details.'),
    ], 'Report a problem', 'If you did not find your answer, or want to report inappropriate content, write to us. Including your device model, OS version and app version (at the bottom of Settings) helps us answer faster.'),
}


def support(lang):
    title, description, faq, contact_title, contact = SUPPORT[lang]
    items = ''.join(f'<details><summary>{html.escape(q)}</summary><p>{a}</p></details>' for q, a in faq)
    body = f'''<article class="wrap narrow doc">
  <h1>{title}</h1>{translation_note(lang)}
  <div class="faq">{items}</div>
  <h2>{contact_title}</h2>
  <p>{contact}</p>
  <p><a class="btn" href="mailto:{EMAIL}?subject=Ikimo">{EMAIL}</a></p>
</article>'''
    return page(lang, 'support', title, description, body)


# ---------------------------------------------------------------- koşullar

TERMS = {
    'tr': ('Kullanım Koşulları', 'Ikimo uygulamasının kullanım koşulları.', f'''
  <p>Ikimo'yu ("uygulama") kullanarak bu koşulları kabul etmiş olursun. Kabul etmiyorsan uygulamayı kullanma.</p>

  <h2>1. Hizmet</h2>
  <p>Ikimo, hedefleri ve yapılacak işleri delgi kartları olarak takip etmeni ve bu kartları seçtiğin kişilerle paylaşmanı sağlar. Uygulamayı bağımsız geliştirici Serhat Önal sunar.</p>

  <h2>2. Kimler kullanabilir</h2>
  <p>Uygulama 13 yaşın altındaki çocuklara yönelik değildir. Hesap açmak için en az 13 yaşında (ya da ülkendeki dijital rıza yaşında) olmalısın.</p>

  <h2>3. Hesap</h2>
  <p>Hesap isteğe bağlıdır; Apple ya da Google ile giriş yapılır. Hesabının güvenliğinden ve hesabınla yapılanlardan sen sorumlusun. Hesabını istediğin zaman uygulamanın içinden silebilirsin.</p>

  <h2>4. Senin içeriğin</h2>
  <p>Kartlara yazdıkların (başlıklar, işler, ödüller, notlar) sana aittir. Bunları yalnızca hizmeti sunmak için saklar ve davet ettiğin üyelere gösteririz. Hukuka aykırı, taciz edici, tehdit içeren ya da başkasının haklarını çiğneyen içerik yazmamayı kabul edersin. Böyle bir içerik bildirilirse içeriği kaldırabilir ve hesabı kapatabiliriz. Bildirmek için: <a href="mailto:{EMAIL}">{EMAIL}</a>.</p>

  <h2>5. Ortak kartlar</h2>
  <p>Bir kartı paylaştığında davet ettiğin kişiler kartın içeriğini görür. Davet bağlantısını ve kodunu yalnızca güvendiğin kişilerle paylaş. Bir üye karttan ayrılabilir; kartın sahibi üyeleri çıkarabilir ve kartı silebilir.</p>

  <h2>6. Satın almalar ve abonelik</h2>
  <ul>
    <li>Tema paketleri tek seferlik satın almalardır ve kalıcıdır.</li>
    <li>Ikimo Plus sürerken bütün tema paketleri, bölgeden bağımsız olarak açıktır; Plus bitince yalnızca ayrıca satın aldığın paketler açık kalır.</li>
    <li>Ikimo Plus, aylık ya da yıllık, kendiliğinden yenilenen bir aboneliktir. Ödeme, satın almayı onayladığında App Store ya da Google Play hesabından alınır.</li>
    <li>Abonelik, geçerli dönem bitmeden en az 24 saat önce iptal edilmezse aynı süre için kendiliğinden yenilenir.</li>
    <li>Aboneliği mağaza hesabının ayarlarından yönetir ve iptal edersin. İptal, geçerli dönemin sonunda yürürlüğe girer.</li>
    <li>Fiyatlar satın alma ekranında, mağazadan geldiği gibi gösterilir. İadeler App Store ve Google Play'in kurallarına göre, mağaza üzerinden yapılır.</li>
    <li>Ücretsiz sürümde aynı anda 3 tek kişilik kart ve 1 ortak kart açık olabilir; Klasik, Ramazan ve Paskalya temaları ücretsizdir. Bir karta katılmak her zaman ücretsizdir ve sınıra sayılmaz.</li>
    <li>Bir tema paketi, paket temalarıyla her türden bir ortak kart daha açmanı sağlar. Bu hak paket sayısıyla artmaz.</li>
    <li>Kart listesindeki banner reklamı yalnızca Ikimo Plus, abonelik sürdükçe kaldırır. Paket satın almak reklamı kaldırmaz.</li>
  </ul>

  <h2>7. İftar sayacı</h2>
  <p>İftar sayacı bilgi amaçlıdır. Gösterilen vakit, seçilen kaynağa ve hesap yöntemine göre birkaç dakika farklılık gösterebilir. Vakti her zaman yerel takviminle ya da bulunduğun yerin resmî kurumuyla doğrula. Sayaca dayanarak verdiğin kararlardan sorumlu değiliz.</p>

  <h2>8. Reklamlar</h2>
  <p>Uygulama üçüncü taraf reklamlar gösterebilir. Reklamların içeriğinden reklamveren sorumludur.</p>

  <h2>9. Sorumluluğun sınırı</h2>
  <p>Uygulama "olduğu gibi" sunulur. Yasaların izin verdiği ölçüde, hizmetin kesintisiz ya da hatasız olacağını garanti etmeyiz ve veri kaybından ya da dolaylı zararlardan sorumlu değiliz. Bu, yasaların tüketicilere tanıdığı ve sözleşmeyle kaldırılamayan hakları etkilemez.</p>

  <h2>10. Sona erme</h2>
  <p>Uygulamayı istediğin zaman bırakabilir ve hesabını silebilirsin. Bu koşulları ağır biçimde çiğneyen hesapları kapatabiliriz.</p>

  <h2>11. Değişiklikler ve iletişim</h2>
  <p>Bu koşullar değişirse yeni sürüm bu sayfada yayımlanır. Sorular için: <a href="mailto:{EMAIL}">{EMAIL}</a>. Ayrıca bkz. <a href="privacy.html">Gizlilik Politikası</a>.</p>
'''),
    'en': ('Terms of Use', 'Terms of use for the Ikimo app.', f'''
  <p>By using Ikimo (the "app") you agree to these terms. If you do not agree, do not use the app.</p>

  <h2>1. The service</h2>
  <p>Ikimo lets you track goals and tasks as punch cards and share those cards with people you choose. The app is provided by independent developer Serhat Önal.</p>

  <h2>2. Who can use it</h2>
  <p>The app is not directed at children under 13. To create an account you must be at least 13 (or the age of digital consent in your country).</p>

  <h2>3. Account</h2>
  <p>An account is optional; you sign in with Apple or Google. You are responsible for keeping your account secure and for what is done with it. You can delete your account at any time inside the app.</p>

  <h2>4. Your content</h2>
  <p>What you write on cards (titles, tasks, rewards, notes) belongs to you. We store it only to provide the service and show it to the members you invite. You agree not to write content that is unlawful, harassing, threatening or that infringes someone else's rights. If such content is reported we may remove it and close the account. To report: <a href="mailto:{EMAIL}">{EMAIL}</a>.</p>

  <h2>5. Shared cards</h2>
  <p>When you share a card, the people you invite can see its content. Share invite links and codes only with people you trust. A member can leave a card; the owner can remove members and delete the card.</p>

  <h2>6. Purchases and subscription</h2>
  <ul>
    <li>Theme packs are one-time purchases and are yours to keep.</li>
    <li>While Ikimo Plus is active, every theme pack is open in any region; when Plus ends, only packs you bought separately stay open.</li>
    <li>Ikimo Plus is an auto-renewable subscription, monthly or yearly. Payment is charged to your App Store or Google Play account when you confirm the purchase.</li>
    <li>The subscription renews automatically for the same period unless it is cancelled at least 24 hours before the end of the current period.</li>
    <li>You manage and cancel the subscription in your store account settings. Cancellation takes effect at the end of the current period.</li>
    <li>Prices are shown on the purchase screen as provided by the store. Refunds are handled by the App Store and Google Play under their rules.</li>
    <li>The free version keeps 3 solo cards and 1 shared card open at a time; the Classic, Ramadan and Easter themes are free. Joining a card is always free and never counts toward a limit.</li>
    <li>A theme pack also lets you keep one more shared card of each kind open, in a pack theme. This does not grow with more packs.</li>
    <li>Only Ikimo Plus removes the banner ad from the card list, for as long as the subscription is active. Buying a pack does not remove ads.</li>
  </ul>

  <h2>7. Iftar countdown</h2>
  <p>The iftar countdown is for information only. The time shown can differ by a few minutes depending on the source and calculation method. Always verify with your local timetable or the official authority where you are. We are not responsible for decisions made by relying on the countdown.</p>

  <h2>8. Ads</h2>
  <p>The app may show third-party ads. Advertisers are responsible for the content of their ads.</p>

  <h2>9. Limitation of liability</h2>
  <p>The app is provided "as is". To the extent permitted by law, we do not guarantee that the service will be uninterrupted or error-free, and we are not liable for loss of data or indirect damages. This does not affect consumer rights that cannot be waived by contract.</p>

  <h2>10. Termination</h2>
  <p>You can stop using the app and delete your account at any time. We may close accounts that seriously breach these terms.</p>

  <h2>11. Changes and contact</h2>
  <p>If these terms change, the new version is published on this page. Questions: <a href="mailto:{EMAIL}">{EMAIL}</a>. See also the <a href="privacy.html">Privacy Policy</a>.</p>
'''),
}

# ---------------------------------------------------------------- hesap silme

DELETION = {
    'tr': ('Hesap Silme', 'Ikimo hesabını ve verini nasıl silersin.', f'''
  <p>Bu sayfa, <strong>Ikimo</strong> (geliştirici: Serhat Önal) hesabını ve hesabına bağlı veriyi nasıl sileceğini anlatır.</p>

  <h2>Uygulamanın içinden (önerilen)</h2>
  <ol>
    <li>Ikimo'yu aç ve <strong>Ayarlar</strong>'a git.</li>
    <li><strong>Hesabı sil</strong>'e dokun.</li>
    <li>Onayla. Hesabın ve verin hemen silinir; oturumun kapanır.</li>
  </ol>

  <h2>Uygulamaya erişemiyorsan</h2>
  <p>Hesabında kayıtlı e-posta adresinden <a href="mailto:{EMAIL}?subject=Ikimo%20hesap%20silme">{EMAIL}</a> adresine "Ikimo hesap silme" konulu bir e-posta gönder. Kimliğini doğruladıktan sonra hesabını en geç 30 gün içinde sileriz.</p>

  <h2>Neler silinir</h2>
  <ul>
    <li>Hesabın: e-posta adresin, görünen adın, rengin ve tercihlerin.</li>
    <li>Sahibi olduğun kartlar; içlerindeki işler, damgalar, ödüller, notlar ve davet kodlarıyla birlikte. Bu kartlar diğer üyeler için de kalkar.</li>
    <li>Başkasının kartlarındaki üyeliğin, senin damgaların, yazdığın ödüller ve notlar.</li>
    <li>Cihaz bildirim jetonların ve hesabına yansıtılan satın alma durumu.</li>
  </ul>

  <h2>Neler silinmez</h2>
  <ul>
    <li>Yalnızca cihazında duran, giriş yapmadan oluşturduğun kartlar. Bunları uygulamadan ya da uygulamayı silerek kaldırabilirsin.</li>
    <li>App Store ya da Google Play'deki satın alma kayıtların; bunlar mağaza hesabına aittir. <strong>Hesabı silmek aboneliği iptal etmez</strong>; aboneliği mağaza hesabının ayarlarından iptal et.</li>
    <li>Reklam ortağının (Google) reklam kimliğine bağlı tuttuğu veri; bunu cihazının ayarlarından reklam kimliğini sıfırlayarak ya da silerek yönetirsin.</li>
  </ul>

  <h2>Saklama süresi</h2>
  <p>Silme işlemi anında yapılır. Altyapı sağlayıcımızın yedeklerinde kalabilecek kopyalar en geç 30 gün içinde silinir.</p>

  <h2>Hesabı silmeden veri silmek</h2>
  <p>Tek tek kartları ve damgaları uygulamadan silebilir, bir karttan ayrılabilirsin. Çıkış yapmak hesabını silmez.</p>
'''),
    'en': ('Account Deletion', 'How to delete your Ikimo account and data.', f'''
  <p>This page explains how to delete your <strong>Ikimo</strong> account (developer: Serhat Önal) and the data linked to it.</p>

  <h2>Inside the app (recommended)</h2>
  <ol>
    <li>Open Ikimo and go to <strong>Settings</strong>.</li>
    <li>Tap <strong>Delete account</strong>.</li>
    <li>Confirm. Your account and data are deleted immediately and you are signed out.</li>
  </ol>

  <h2>If you cannot access the app</h2>
  <p>Send an email with the subject "Ikimo account deletion" to <a href="mailto:{EMAIL}?subject=Ikimo%20account%20deletion">{EMAIL}</a> from the email address on your account. After verifying your identity we delete the account within 30 days.</p>

  <h2>What is deleted</h2>
  <ul>
    <li>Your account: email address, display name, colour and preferences.</li>
    <li>Cards you own, with their tasks, stamps, rewards, notes and invite codes. These cards are removed for their other members too.</li>
    <li>Your membership in other people's cards, your stamps, and the rewards and notes you wrote.</li>
    <li>Your device push tokens and the purchase status mirrored to your account.</li>
  </ul>

  <h2>What is not deleted</h2>
  <ul>
    <li>Cards created without signing in, which exist only on your device. Remove them in the app or by deleting the app.</li>
    <li>Your purchase records with the App Store or Google Play; these belong to your store account. <strong>Deleting the account does not cancel a subscription</strong>; cancel it in your store account settings.</li>
    <li>Data the advertising partner (Google) holds against your advertising ID; manage it by resetting or deleting the advertising ID in your device settings.</li>
  </ul>

  <h2>Retention</h2>
  <p>Deletion happens immediately. Copies that may remain in our infrastructure provider's backups are removed within 30 days.</p>

  <h2>Deleting data without deleting the account</h2>
  <p>You can delete individual cards and stamps in the app, or leave a card. Signing out does not delete your account.</p>
'''),
}


# Ek dillerin destek ve yasal sayfaları. Çeviri, İngilizce kaynakla aynı HTML iskeletini taşımalıdır;
# kaynak değişip çeviri güncellenmezse üretim burada durur.
def _tags(markup):
    return re.findall(r'</?[a-z0-9]+', markup)


def export_pages_source():
    fx = lambda text: text.replace(EMAIL, '{EMAIL}')
    title, description, faq, contact_title, contact = SUPPORT['en']
    out = {'effective': EFFECTIVE['en'], 'updated': T['en']['updated'], 'deletionLabel': T['en']['deletion'],
           'translationNote': 'This page is a translation. If it differs from the English version, the English version applies. '
                              'The app itself is in English and Turkish, so button names are shown as they appear in the app.'}
    for key, source in (('privacy', PRIVACY), ('terms', TERMS), ('deletion', DELETION)):
        t, d, inner = source['en']
        out[key] = {'title': t, 'description': d, 'html': fx(inner)}
    out['support'] = {'title': title, 'description': description, 'faq': [[q, fx(a)] for q, a in faq],
                      'contactTitle': contact_title, 'contact': contact}
    return out


for _lang in EXTRA_LANGS:
    with open(os.path.join(ROOT, 'scripts', 'site-i18n', 'pages', _lang + '.json'), encoding='utf-8') as _f:
        _p = json.load(_f)
    EFFECTIVE[_lang] = _p['effective']
    T[_lang].update(updated=_p['updated'], deletion=_p['deletionLabel'], translationNote=_p['translationNote'])
    for _key, _source in (('privacy', PRIVACY), ('terms', TERMS), ('deletion', DELETION)):
        _inner = _p[_key]['html'].replace('{EMAIL}', EMAIL)
        if _tags(_inner) != _tags(_source['en'][2]):
            sys.exit(f'site-i18n/pages/{_lang}.json: "{_key}" İngilizce kaynakla aynı HTML yapısında değil; çeviriyi güncelle.')
        _source[_lang] = (_p[_key]['title'], _p[_key]['description'], _inner)
    _s = _p['support']
    if len(_s['faq']) != len(SUPPORT['en'][2]):
        sys.exit(f'site-i18n/pages/{_lang}.json: destek soruları İngilizce kaynakla aynı sayıda değil; çeviriyi güncelle.')
    SUPPORT[_lang] = (_s['title'], _s['description'], [(q, a.replace('{EMAIL}', EMAIL)) for q, a in _s['faq']], _s['contactTitle'], _s['contact'])


def simple(lang, name, source):
    title, description, inner = source[lang]
    return page(lang, name, title, description, doc(lang, title, inner))


# ---------------------------------------------------------------- kök ve davet

ROOT_INDEX = f'''<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Ikimo</title>
<meta name="description" content="Ikimo: shared punch cards. Ortak damga kartları.">
<link rel="canonical" href="{SITE}/en/">
<link rel="alternate" hreflang="tr" href="{SITE}/tr/">
<link rel="alternate" hreflang="en" href="{SITE}/en/">
<meta property="og:title" content="Ikimo: Shared Punch Cards">
<meta property="og:image" content="{SITE}/assets/og-en.png">
<meta name="theme-color" content="#141416">
<link rel="icon" href="assets/icon.png">
<link rel="stylesheet" href="style.css">
<script>
(function () {{
  var langs = navigator.languages || [navigator.language || 'en'];
  var have = ['tr', 'en', 'es', 'pt', 'it', 'fr', 'de', 'ru', 'ja', 'ko'];
  var code = String(langs[0] || 'en').toLowerCase().slice(0, 2);
  location.replace((have.indexOf(code) >= 0 ? code : 'en') + '/' + location.search + location.hash);
}})();
</script>
</head>
<body>
<main class="wrap narrow center">
  <img src="assets/icon.png" alt="" width="96" height="96" class="app-icon">
  <h1>Ikimo</h1>
  <p><a class="btn" href="en/">English</a> <a class="btn" href="tr/">Türkçe</a></p>
</main>
</body>
</html>
'''


def invite_page():
    stores = {k: (url if LIVE[k] else '') for k, url in (('ios', APP_STORE_URL), ('android', PLAY_URL))}
    return f'''<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>Ikimo</title>
<meta name="robots" content="noindex">
<meta name="description" content="You are invited to a shared card on Ikimo. Ikimo'da ortak bir karta davet edildin.">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Ikimo">
<meta property="og:title" content="Ikimo: Shared Punch Cards">
<meta property="og:description" content="You are invited to a shared card. · Ortak bir karta davet edildin.">
<meta property="og:image" content="{SITE}/assets/og-en.png">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#141416">
<link rel="icon" href="../assets/icon.png">
<link rel="apple-touch-icon" href="../assets/icon.png">
{FONTS}
<link rel="stylesheet" href="../style.css">
</head>
<body>
<main class="wrap narrow center invite">
  <a href="../"><img src="../assets/icon.png" alt="Ikimo" width="88" height="88" class="app-icon"></a>
  <h1 id="title">You are invited to a card.</h1>
  <p class="lead" id="lead">Open Ikimo and enter this code to join.</p>
  <p class="code" id="code" aria-live="polite"></p>
  <form id="form" class="code-form" hidden>
    <label for="input" id="label">Invite code</label>
    <input id="input" inputmode="text" autocapitalize="characters" autocomplete="off" spellcheck="false" maxlength="10" placeholder="········">
    <button class="btn" type="submit" id="show">Show</button>
  </form>
  <p><a class="btn primary" id="open" href="ikimo://k" hidden>Open in Ikimo</a></p>
  <p class="hint" id="hint">Don't have the app yet? Get it, then tap the link again or type the code under "I have an invite code".</p>
  <div class="stores">
    <a class="btn" id="ios" data-store="ios" href="#">Download on the App Store</a>
    <a class="btn" id="android" data-store="android" href="#">Get it on Google Play</a>
  </div>
  <p class="hint" id="soon" hidden></p>
  <noscript><p class="hint">Open Ikimo and type the code at the end of the link under "I have an invite code". · Ikimo'yu aç, "Davet kodum var"a dokun ve bağlantının sonundaki kodu yaz.</p></noscript>
</main>
<script>
(function () {{
  // Mağaza bağlantıları scripts/make-site.py içindeki sabitlerden gelir; boşsa mağaza henüz yayında değildir.
  var STORES = {{ ios: {stores['ios']!r}, android: {stores['android']!r} }};
  var TEXT = {{
    en: {{
      title: 'You are invited to a card.', lead: 'Open Ikimo and enter this code to join.',
      noCode: 'Got an invite code?', leadNoCode: 'Type the 8-character code you were sent.',
      label: 'Invite code', show: 'Show', open: 'Open in Ikimo',
      hint: 'Don\\'t have the app yet? Get it, then tap the link again or type the code under "I have an invite code".',
      ios: 'Download on the App Store', android: 'Get it on Google Play', soon: 'The app is coming to the stores soon.'
    }},
    tr: {{
      title: 'Bir karta davet edildin.', lead: 'Katılmak için Ikimo\\'yu aç ve bu kodu gir.',
      noCode: 'Davet kodun mu var?', leadNoCode: 'Sana gönderilen 8 karakterli kodu yaz.',
      label: 'Davet kodu', show: 'Göster', open: 'Ikimo\\'da aç',
      hint: 'Uygulama henüz yok mu? Önce indir, sonra bağlantıya yeniden dokun ya da uygulamada "Davet kodum var"a dokunup kodu yaz.',
      ios: 'App Store\\'dan indir', android: 'Google Play\\'den al', soon: 'Uygulama çok yakında mağazalarda.'
    }}
  }};
  var langs = navigator.languages || [navigator.language || 'en'];
  var lang = String(langs[0] || '').toLowerCase().indexOf('tr') === 0 ? 'tr' : 'en';
  var t = TEXT[lang];
  document.documentElement.lang = lang;
  var $ = function (id) {{ return document.getElementById(id); }};

  // Kod: 8 karakter, karışmayan harfler (0/O ve 1/I yok). Başka her şey atılır.
  function clean(raw) {{
    var up = String(raw || '').toUpperCase().replace(/[^2-9A-HJ-NP-Z]/g, '');
    return up.length === 8 ? up : '';
  }}
  var params = new URLSearchParams(location.search);
  var code = clean(params.get('c') || params.get('code'));

  function render() {{
    $('title').textContent = code ? t.title : t.noCode;
    $('lead').textContent = code ? t.lead : t.leadNoCode;
    $('label').textContent = t.label;
    $('show').textContent = t.show;
    $('open').textContent = t.open;
    $('hint').textContent = t.hint;
    $('ios').textContent = t.ios;
    $('android').textContent = t.android;
    $('code').textContent = code;
    $('code').hidden = !code;
    $('form').hidden = !!code;
    $('open').hidden = !code;
    if (code) $('open').href = 'ikimo://k/' + code;
    var any = false;
    ['ios', 'android'].forEach(function (k) {{
      if (STORES[k]) {{ $(k).href = STORES[k]; any = true; }} else {{ $(k).hidden = true; }}
    }});
    if (!any) {{ $('soon').textContent = t.soon; $('soon').hidden = false; }}
  }}
  $('form').addEventListener('submit', function (e) {{
    e.preventDefault();
    var next = clean($('input').value);
    if (!next) {{ $('input').focus(); return; }}
    code = next;
    history.replaceState(null, '', '?c=' + code);
    render();
  }});
  render();

  // Android'de uygulama yüklüyse şema doğrudan açılır; yüklü değilse sessizce bir şey olmaz.
  // iOS'ta evrensel bağlantı uygulamayı zaten açar; Safari'de şemayı kendiliğinden denemek hata penceresi çıkarır.
  if (code && /Android/i.test(navigator.userAgent)) {{
    setTimeout(function () {{ location.href = 'ikimo://k/' + code; }}, 400);
  }}
}})();
</script>
</body>
</html>
'''


CSS = '''/* Ikimo sitesi. scripts/make-site.py üretir; elle düzenleme. */
:root {
  --bg: #141416; --text: #F4F2EC; --muted: #A9A9B2; --line: #3A3A40; --accent: #F6D55C; --ink: #141416; --raise: #1D1D21;
  --display: "Bricolage Grotesque", ui-rounded, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  --mono: "DM Mono", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
}
* { box-sizing: border-box; }
html { -webkit-text-size-adjust: 100%; color-scheme: dark; }
body { margin: 0; background: var(--bg); color: var(--text); font: 500 17px/1.6 var(--display); padding: env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left); }
a { color: var(--accent); text-underline-offset: 3px; }
a:focus-visible, .btn:focus-visible, summary:focus-visible, input:focus-visible { outline: 3px solid var(--accent); outline-offset: 3px; }
h1, h2, h3 { line-height: 1.15; letter-spacing: -0.01em; }
h1 { font-weight: 800; font-size: clamp(2rem, 6vw, 3.4rem); margin: 0 0 .5em; }
h2 { font-weight: 700; font-size: 1.35rem; margin: 2em 0 .5em; }
h3 { font-weight: 700; font-size: 1.1rem; margin: 0 0 .3em; }
.wrap { width: min(1080px, 100% - 40px); margin-inline: auto; }
.narrow { width: min(760px, 100% - 40px); }
.center { text-align: center; padding-block: 12vh 8vh; }
.skip { position: absolute; left: -999px; }
.skip:focus { left: 12px; top: 12px; background: var(--accent); color: var(--ink); padding: 8px 12px; border-radius: 10px; z-index: 5; }
.top { position: relative; display: flex; align-items: center; justify-content: space-between; gap: 16px; flex-wrap: wrap; padding-block: 18px; }
.brand { display: inline-flex; align-items: center; gap: 12px; color: var(--text); text-decoration: none; font-weight: 800; font-size: 1.35rem; }
.brand img, .app-icon { border-radius: 22%; }
.nav { display: flex; gap: 4px 18px; flex-wrap: wrap; align-items: center; }
.nav a { color: var(--muted); text-decoration: none; padding: 10px 2px; min-height: 44px; display: inline-flex; align-items: center; }
.nav a:hover, .nav a[aria-current="page"] { color: var(--text); }
.nav a[aria-current="page"] { box-shadow: inset 0 -2px 0 var(--accent); }
/* Dil menüsü üst şeride (.top) göre konumlanır: sağ kenara yaslanır ve şeritten taşmaz, dar ekranda kesilmez. */
.langs summary { list-style: none; cursor: pointer; display: inline-flex; align-items: center; gap: 8px; min-height: 44px; font: 500 .85rem var(--mono); color: var(--muted); border: 1px solid var(--line); border-radius: 999px; padding: 6px 14px; }
.langs summary::-webkit-details-marker { display: none; }
.langs summary::after { content: ""; width: 7px; height: 7px; border-right: 2px solid currentColor; border-bottom: 2px solid currentColor; transform: translateY(-2px) rotate(45deg); }
.langs[open] summary, .langs summary:hover { color: var(--text); border-color: var(--muted); }
.langs[open] summary::after { transform: translateY(2px) rotate(225deg); }
.langs-menu { position: absolute; right: 0; top: calc(100% - 8px); z-index: 10; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 2px 6px; width: min(340px, 100%); padding: 8px; background: var(--raise); border: 1px solid var(--line); border-radius: 16px; box-shadow: 0 18px 40px rgba(0, 0, 0, .5); }
.langs-menu a { min-height: 44px; padding: 8px 12px; border-radius: 10px; color: var(--text); }
.langs-menu a:hover { background: rgba(255, 255, 255, .06); }
.langs-menu a[aria-current="true"] { color: var(--accent); box-shadow: none; }
.hero { display: grid; grid-template-columns: 1.1fr .9fr; gap: 48px; align-items: center; padding-block: 6vh 8vh; }
.eyebrow { font: 500 .8rem var(--mono); text-transform: uppercase; letter-spacing: .12em; color: var(--accent); margin: 0 0 8px; }
.shot { display: block; width: 100%; height: auto; border-radius: 28px; border: 1px solid var(--line); background: var(--raise); }
.hero-phone { position: relative; max-width: 330px; margin-inline: auto; }
.hero-phone::before { content: ""; position: absolute; inset: 12% -18% 4%; background: radial-gradient(closest-side, rgba(246, 213, 92, .28), transparent); z-index: -1; }
.hero-shot { transform: rotate(3deg); box-shadow: 0 30px 60px rgba(0, 0, 0, .55); }
.section-title { font-size: clamp(1.6rem, 4vw, 2.3rem); margin: 4vh 0 18px; }
.gallery { list-style: none; margin: 0 0 6vh; padding: 4px max(20px, calc((100vw - 1080px) / 2)) 18px; display: flex; gap: 18px; overflow-x: auto; scroll-snap-type: x mandatory; scroll-padding-inline: max(20px, calc((100vw - 1080px) / 2)); }
.gallery li { flex: 0 0 min(250px, 68vw); scroll-snap-align: start; }
.gallery figure { margin: 0; }
.gallery figcaption { display: grid; gap: 4px; margin-top: 12px; }
.gallery figcaption span { color: var(--muted); font-size: .95rem; line-height: 1.45; }
.cta { text-align: center; padding-block: 4vh 10vh; }
.cta h2 { font-size: clamp(1.8rem, 5vw, 2.8rem); margin-bottom: 4px; }
.cta .lead { margin-inline: auto; }
.cta .stores { justify-content: center; }
.lead { color: var(--muted); font-size: 1.15rem; max-width: 34em; }
.center .lead { margin-inline: auto; }
.stores { display: flex; gap: 12px; flex-wrap: wrap; margin-block: 24px 12px; }
.center .stores { justify-content: center; }
.btn { display: inline-flex; flex-direction: column; align-items: center; justify-content: center; min-height: 48px; padding: 10px 22px; border-radius: 14px; border: 1.5px solid var(--text); color: var(--text); background: transparent; font: 700 1rem var(--display); text-decoration: none; cursor: pointer; }
.btn:hover { background: var(--text); color: var(--ink); }
.btn.primary { background: var(--accent); border-color: var(--accent); color: var(--ink); }
.btn.off { border-style: dashed; border-color: var(--line); color: var(--muted); cursor: default; }
.btn.off:hover { background: transparent; color: var(--muted); }
.btn small { font: 400 .7rem var(--mono); text-transform: uppercase; letter-spacing: .08em; }
.code-link, .hint, .updated { color: var(--muted); font-size: .95rem; }
.features { list-style: none; padding: 0; margin: 0 0 8vh; display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 16px; }
.features li { border: 1px solid var(--line); border-radius: 22px; padding: 22px; background: var(--raise); }
.features p { margin: 0; color: var(--muted); }
.doc { padding-block: 4vh 8vh; }
.doc h1 { font-size: clamp(1.9rem, 5vw, 2.6rem); }
.doc li { margin-bottom: .4em; }
.updated { font-family: var(--mono); font-size: .8rem; }
.summary { border: 1px solid var(--line); border-left: 4px solid var(--accent); border-radius: 14px; padding: 18px 22px; background: var(--raise); margin-block: 24px; }
.summary ul { margin: .5em 0 0; padding-left: 1.2em; }
.table-wrap { overflow-x: auto; }
table { border-collapse: collapse; width: 100%; font-size: .95rem; }
th, td { text-align: left; vertical-align: top; padding: 10px 12px; border-bottom: 1px solid var(--line); }
th { font: 500 .75rem var(--mono); text-transform: uppercase; letter-spacing: .08em; color: var(--muted); }
td:first-child { font-weight: 700; min-width: 9em; }
.faq details { border-bottom: 1px solid var(--line); }
.faq summary { cursor: pointer; font-weight: 700; padding: 16px 0; min-height: 44px; }
.faq p { margin: 0 0 18px; color: var(--muted); }
.foot { border-top: 1px solid var(--line); padding-block: 24px 40px; color: var(--muted); font-size: .9rem; }
.foot p { margin: .3em 0; }
.invite h1 { font-size: clamp(1.6rem, 7vw, 2.6rem); }
.invite .code { font: 500 clamp(2.6rem, 13vw, 4.5rem) var(--mono); letter-spacing: .14em; color: var(--ink); background: var(--accent); border-radius: 22px; padding: .25em .2em .25em .34em; margin: 24px auto; width: fit-content; max-width: 100%; }
.code-form { display: flex; gap: 10px; justify-content: center; align-items: end; flex-wrap: wrap; margin-block: 24px; }
.code-form label { width: 100%; color: var(--muted); font: 400 .8rem var(--mono); text-transform: uppercase; letter-spacing: .08em; }
.code-form input { font: 500 1.6rem var(--mono); letter-spacing: .2em; text-transform: uppercase; text-align: center; width: 9em; min-height: 48px; padding: 8px 12px; border-radius: 14px; border: 1.5px solid var(--line); background: var(--raise); color: var(--text); }
[hidden] { display: none !important; }
@media (max-width: 760px) {
  .hero { grid-template-columns: 1fr; gap: 28px; padding-top: 2vh; }
  .hero-phone { max-width: 240px; }
  /* Dar ekranda dil düğmesi logonun karşısına, sağ üste çıkar; menü hemen altında açılır. */
  .nav { flex-basis: 100%; }
  .langs summary { position: absolute; right: 0; top: 18px; }
  .langs-menu { top: 70px; }
}
@media (prefers-reduced-motion: no-preference) { .btn { transition: background .15s, color .15s; } }
'''


def write(rel, text):
    path = os.path.join(DOCS, rel)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, 'w', encoding='utf-8') as f:
        f.write(text)
    print('yazıldı: docs/' + rel)


def main():
    if '--export-pages' in sys.argv:
        # Çevirmen için İngilizce kaynak (destek ve yasal sayfalar), site-i18n/pages/<dil>.json ile aynı biçimde.
        json.dump(export_pages_source(), sys.stdout, ensure_ascii=False, indent=1)
        return
    if '--shots' in sys.argv:
        copy_shots(sys.argv[sys.argv.index('--shots') + 1])
    write('style.css', CSS)
    write('index.html', ROOT_INDEX)
    write('k/index.html', invite_page())
    for lang in ALL_LANGS:
        write(f'{lang}/index.html', home(lang))
        write(f'{lang}/privacy.html', simple(lang, 'privacy', PRIVACY))
        write(f'{lang}/support.html', support(lang))
        write(f'{lang}/terms.html', simple(lang, 'terms', TERMS))
        write(f'{lang}/account-deletion.html', simple(lang, 'account-deletion', DELETION))


if __name__ == '__main__':
    main()
