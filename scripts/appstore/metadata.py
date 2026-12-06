#!/usr/bin/env python3
"""
Ikimo mağaza metinlerinin TEK kaynağı (yalnızca stdlib).

  python3 scripts/appstore/metadata.py --check   # uzunluk sınırları + belgelerle tutarlılık (CI)
  python3 scripts/appstore/metadata.py --write   # docs/store/*.md içindeki işaretli blokları yeniden yazar
  python3 scripts/appstore/metadata.py --json    # bütün metinleri JSON olarak basar (yükleme araçları için)

docs/store/app-store.md ve docs/store/google-play.md elle yazılır; mağazaya
yapıştırılan metinler ise o dosyalarda

    <!-- meta:ANAHTAR -->
    ...
    <!-- /meta -->

işaretleri arasında durur ve BURADAN üretilir. Bir metni değiştirmek için bu
dosyayı düzenle, sonra `--write` çalıştır. `--check`, belgedeki blok buradaki
metinden farklıysa hata verir.

Kurallar (önceki incelemelerden): metinlerde fiyat yok; "kids / çocuklar için"
yok; anahtar kelimelerde virgülden sonra boşluk yok ve adda/alt başlıkta geçen
kelime yinelenmez; reklam cümleleri src/game/adPolicy.ts ile aynı sayıları taşır.
"""
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
DOCS = [os.path.join(ROOT, 'docs', 'store', name) for name in ('app-store.md', 'google-play.md', 'seasonal-keywords.md')]

SITE = 'https://serhaton.com/ikimo'
BUNDLE_ID = 'com.serhatonal.ikimo'

# App Store Connect ve Play Console sınırları.
LIMITS = {
    'name': 30, 'subtitle': 30, 'keywords': 100, 'promotionalText': 170, 'description': 4000, 'whatsNew': 4000,
    'playTitle': 30, 'playShort': 80, 'playFull': 4000,
}
PRODUCT_LIMITS = {'name': 30, 'description': 45, 'playTitle': 55, 'playDescription': 200}
REVIEW_NOTES_LIMIT = 3900  # 4000 sınırından cihaz satırı için pay bırakılır
BANNED = ['kids', 'çocuklar için', 'for children', '$', '€', '₺', 'ücretsiz deneme', 'free trial']

DESCRIPTION_EN = """Ikimo turns a goal or a to-do list into a punch card. Every finished task is a punch or a stamp. Fill the card and the reward opens.

Use it alone, or share a card with someone: two phones see the same card, and the card itself shows who did what.

CARDS FOR TWO
• Every stamp is two halves. Your half is yours, the other half is theirs.
• Together tasks, one-each tasks, and secret tasks whose title stays hidden until they are done.
• Each of you writes a reward for the other. Rewards stay locked until the card is full or the date you chose arrives.
• No ranking. A balance bar and a gentle "your turn" hint. It is balance, not a race.

FIVE KINDS OF CARD
• Punch card: one goal, 3 to 30 holes. "10 workouts", reward: new running shoes.
• Bingo: a 5×5 grid of 25 goals. Complete a row, a column or a diagonal.
• List: up to 30 different tasks, one stamp each.
• Weekly: chores from Monday to Sunday. Turns rotate between housemates, past weeks are kept.
• Coupons: one gives, the other redeems. "10 breakfast coupons for mum".

FOR THE HOUSE AND THE FAMILY
• Shared cards for 3 to 8 people: a row per person, or one pool where whoever does it stamps it.
• Approval cards: one person says "I did it", the other approves. Works on a single phone too, with a simple parent gate.

WIDGETS
• Small, medium and Lock Screen widgets.
• Pick which card each widget shows. It carries the card's theme and stamp shape.
• On a shared card the widget tells you when it is your turn.

PACKS
• Classic is always included.
• Goals, New Year, Valentine's Day, Ramadan and Easter packs add a theme, a stamp shape, ready-made cards and a matching widget.
• The Ramadan pack has 30 crescents and family rows, with no streaks and no penalties. An optional iftar countdown shows its source and calculation method; always verify with your local timetable.

GOOD TO KNOW
• No account needed for solo cards, widgets, packs or purchases. Sign in with Apple or Google only when you share a card or want a backup.
• Try sharing first with a demo partner, right on your own phone.
• English and Turkish.
• The app shows ads: one small banner at the bottom of your card list and optional rewarded videos you choose to watch. Never full-screen ads, never on a card. Any purchase (a pack or Plus) removes the banner permanently.

IKIMO PLUS
Ikimo Plus is an optional auto-renewable subscription, monthly or yearly: unlimited cards, unlimited shared cards, weekly cards and groups larger than two. Payment is charged to your store account at confirmation. The subscription renews automatically unless it is cancelled at least 24 hours before the end of the current period. You can manage or cancel it in your store account settings.

Terms of use: https://serhaton.com/ikimo/en/terms.html
Privacy policy: https://serhaton.com/ikimo/en/privacy.html"""

DESCRIPTION_TR = """Ikimo, bir hedefi ya da yapılacaklar listesini delgi kartına çevirir. Biten her iş kartta bir delik ya da damga olur. Kart dolunca ödül açılır.

Tek başına kullan ya da kartı biriyle paylaş: iki telefon aynı kartı görür, kimin neyi yaptığı kartın üstünde okunur.

İKİ KİŞİLİK KARTLAR
• Her damga iki yarımdır. Bir yarısı senin, diğer yarısı onun.
• Birlikte yapılan işler, herkesin ayrı yaptığı işler ve başlığı iş bitene kadar gizli kalan sürpriz işler.
• Herkes diğerine bir ödül yazar. Ödüller kart dolana ya da seçtiğiniz tarihe kadar kilitli kalır.
• Sıralama yok. Bir denge çubuğu ve nazik bir "sıra sende" önerisi var. Yarış değil, denge.

BEŞ KART TÜRÜ
• Delgi kartı: tek hedef, 3 ile 30 arası delik. "10 spor", ödül: koşu ayakkabısı.
• Bingo: 25 hedefli 5×5 ızgara. Bir satırı, sütunu ya da çaprazı tamamla.
• Liste: 30'a kadar farklı iş, her biri bir damga.
• Haftalık: Pazartesiden Pazara ev işleri. Sıra ev arkadaşları arasında döner, geçmiş haftalar saklanır.
• Kupon: biri verir, diğeri kullanır. "Anneye 10 kahvaltı kuponu".

EV VE AİLE İÇİN
• 3 ile 8 kişilik ortak kartlar: kişi başı bir satır ya da kim yaparsa onun damgaladığı ortak havuz.
• Onay kartları: biri "yaptım" der, diğeri onaylar. Basit bir ebeveyn kapısıyla tek telefonda da çalışır.

WIDGET'LAR
• Küçük, orta ve kilit ekranı widget'ları.
• Her widget'ın hangi kartı göstereceğini sen seçersin. Widget kartın temasını ve damga şeklini taşır.
• Ortak kartta sıra sana geldiğinde widget söyler.

PAKETLER
• Klasik her zaman açık.
• Hedefler, Yılbaşı, 14 Şubat, Ramazan ve Paskalya paketleri bir tema, bir damga şekli, hazır kartlar ve uyumlu bir widget ekler.
• Ramazan paketinde 30 hilal ve aile satırları var; seri ve ceza yok. İsteğe bağlı iftar sayacı kaynağını ve hesap yöntemini gösterir; vakti her zaman yerel takviminle doğrula.

BİLMEN GEREKENLER
• Tek kişilik kartlar, widget'lar, paketler ve satın alma için hesap gerekmez. Apple ya da Google ile giriş yalnızca kart paylaşırken ya da yedek almak istediğinde istenir.
• Paylaşmayı önce demo eşle, kendi telefonunda dene.
• Türkçe ve İngilizce.
• Uygulama reklam gösterir: kart listenin en altında küçük bir banner ve izlemeyi senin seçtiğin ödüllü videolar. Tam ekran reklam yok, kartın üstünde reklam yok. Herhangi bir satın alma (bir paket ya da Plus) banner'ı kalıcı olarak kaldırır.

IKIMO PLUS
Ikimo Plus isteğe bağlı, kendiliğinden yenilenen bir aboneliktir (aylık ya da yıllık): sınırsız kart, sınırsız ortak kart, haftalık kartlar ve ikiden büyük gruplar. Ödeme, onayladığında mağaza hesabından alınır. Abonelik, dönem bitmeden en az 24 saat önce iptal edilmezse kendiliğinden yenilenir. Mağaza hesabının ayarlarından yönetebilir ya da iptal edebilirsin.

Kullanım koşulları: https://serhaton.com/ikimo/tr/terms.html
Gizlilik politikası: https://serhaton.com/ikimo/tr/privacy.html"""

TEXTS = {
    'en': {
        'name': 'Ikimo: Shared Punch Cards',
        'subtitle': 'Goals, habits & chores for two',
        'keywords': 'couple,habit,tracker,bingo,stamp,reward,roommate,family,coupon,widget,todo,partner,ramadan,list',
        'promotionalText': 'Turn any goal into a punch card and fill it with someone. Two phones, one card, half a stamp each. Works solo too, with widgets for your Home and Lock Screen.',
        'description': DESCRIPTION_EN,
        'whatsNew': 'First release.',
        'playTitle': 'Ikimo: Shared Punch Cards',
        'playShort': 'Punch cards for goals and chores. Fill them alone or half-and-half with someone.',
        'playFull': DESCRIPTION_EN,
    },
    'tr': {
        'name': 'Ikimo: Ortak Damga Kartları',
        'subtitle': 'İki kişilik hedef ve iş kartı',
        'keywords': 'çift,sevgili,alışkanlık,bingo,ödül,ev arkadaşı,aile,kupon,widget,yapılacaklar,ramazan,liste,delgi',
        'promotionalText': 'Her hedefi delgi kartına çevir ve biriyle birlikte doldur. İki telefon, tek kart, herkese yarım damga. Tek başına da çalışır; ana ekran ve kilit ekranı widget\'larıyla.',
        'description': DESCRIPTION_TR,
        'whatsNew': 'İlk sürüm.',
        'playTitle': 'Ikimo: Ortak Damga Kartları',
        'playShort': 'Hedefler ve ev işleri için delgi kartları. Tek başına ya da yarı yarıya doldur.',
        'playFull': DESCRIPTION_TR,
    },
}

# Ürünler. App Store: görünen ad 30, açıklama 45. Play: başlık 55, açıklama 200.
# Her açıklama satın almanın reklama etkisini söyler (ders E-6).
PRODUCTS = [
    {
        'id': 'pack.goals', 'type': 'Non-Consumable',
        'en': {'name': 'Goals Pack', 'description': 'Goals theme and bolt stamp. Removes ads.',
               'playTitle': 'Goals Pack', 'playDescription': 'Neon Goals theme, bolt stamp, ready-made workout, reading and water cards and a matching widget. Any purchase removes ads permanently.'},
        'tr': {'name': 'Hedefler Paketi', 'description': 'Hedefler teması. Reklamları kalıcı kaldırır.',
               'playTitle': 'Hedefler Paketi', 'playDescription': 'Neon Hedefler teması, şimşek damga, hazır spor, kitap ve su kartları ve uyumlu widget. Her satın alma reklamları kalıcı olarak kaldırır.'},
        'what': 'the neon Goals theme, the bolt stamp shape, three ready-made cards (workout, reading, water) and the matching widget look',
    },
    {
        'id': 'pack.newyear', 'type': 'Non-Consumable',
        'en': {'name': 'New Year Pack', 'description': 'New Year theme and bingo. Removes ads.',
               'playTitle': 'New Year Pack', 'playDescription': 'New Year theme, star stamp, a ready-made year bingo with 25 editable goals and a countdown widget. Any purchase removes ads permanently.'},
        'tr': {'name': 'Yılbaşı Paketi', 'description': 'Yılbaşı teması. Reklamları kalıcı kaldırır.',
               'playTitle': 'Yılbaşı Paketi', 'playDescription': 'Yılbaşı teması, yıldız damga, düzenlenebilir 25 hedefli hazır yıl bingosu ve geri sayım widget\'ı. Her satın alma reklamları kalıcı olarak kaldırır.'},
        'what': 'the New Year theme, the star stamp shape, a ready-made year bingo card with 25 editable goals and a New Year countdown widget',
    },
    {
        'id': 'pack.valentine', 'type': 'Non-Consumable',
        'en': {'name': "Valentine's Pack", 'description': 'Half-heart stamps for two. Removes ads.',
               'playTitle': "Valentine's Day Pack", 'playDescription': "Valentine's theme, half-heart stamp and a ready-made card for two with 14 editable things to do. Any purchase removes ads permanently."},
        'tr': {'name': '14 Şubat Paketi', 'description': '14 Şubat teması. Reklamları kalıcı kaldırır.',
               'playTitle': '14 Şubat Paketi', 'playDescription': '14 Şubat teması, yarım kalp damga ve düzenlenebilir 14 işli hazır iki kişilik kart. Her satın alma reklamları kalıcı olarak kaldırır.'},
        'what': "the Valentine's theme, the half-heart stamp shape, a ready-made card for two with 14 editable tasks and the matching widget look",
    },
    {
        'id': 'pack.ramadan', 'type': 'Non-Consumable',
        'en': {'name': 'Ramadan Pack', 'description': '30 crescents, family rows. Removes ads.',
               'playTitle': 'Ramadan Pack', 'playDescription': 'Ramadan theme, crescent stamp, a 30-crescent card with family rows and an optional iftar countdown. Any purchase removes ads permanently.'},
        'tr': {'name': 'Ramazan Paketi', 'description': 'Ramazan teması. Reklamları kalıcı kaldırır.',
               'playTitle': 'Ramazan Paketi', 'playDescription': 'Ramazan teması, hilal damga, aile satırlı 30 hilalli kart ve isteğe bağlı iftar sayacı. Her satın alma reklamları kalıcı olarak kaldırır.'},
        'what': 'the Ramadan theme, the crescent stamp shape, a 30-crescent card with family rows, and an optional iftar countdown (asks for location only if the user turns it on)',
    },
    {
        'id': 'pack.easter', 'type': 'Non-Consumable',
        'en': {'name': 'Easter Pack', 'description': 'Easter theme and egg stamps. Removes ads.',
               'playTitle': 'Easter Pack', 'playDescription': 'Easter theme, egg stamp, a 14-egg countdown card and a family approval card. Any purchase removes ads permanently.'},
        'tr': {'name': 'Paskalya Paketi', 'description': 'Paskalya teması. Reklamları kalıcı kaldırır.',
               'playTitle': 'Paskalya Paketi', 'playDescription': 'Paskalya teması, yumurta damga, 14 yumurtalı geri sayım kartı ve aile onay kartı. Her satın alma reklamları kalıcı olarak kaldırır.'},
        'what': 'the Easter theme, the egg stamp shape, a 14-egg countdown card and a family approval card',
    },
    {
        'id': 'pack.all', 'type': 'Non-Consumable',
        'en': {'name': 'All Packs', 'description': 'Every theme pack at once. Removes ads.',
               'playTitle': 'All Packs', 'playDescription': 'Goals, New Year, Valentine\'s Day, Ramadan and Easter packs in one purchase. Any purchase removes ads permanently.'},
        'tr': {'name': 'Hepsi Bir Arada', 'description': 'Bütün temalar. Reklamları kalıcı kaldırır.',
               'playTitle': 'Hepsi Bir Arada', 'playDescription': 'Hedefler, Yılbaşı, 14 Şubat, Ramazan ve Paskalya paketleri tek satın almada. Her satın alma reklamları kalıcı olarak kaldırır.'},
        'what': 'all five theme packs (Goals, New Year, Valentine\'s Day, Ramadan, Easter)',
    },
    {
        'id': 'plus.monthly', 'type': 'Auto-Renewable Subscription (1 month), group "Ikimo Plus"',
        'en': {'name': 'Ikimo Plus Monthly', 'description': 'Unlimited cards and groups. Removes ads.',
               'playTitle': 'Ikimo Plus (Monthly)', 'playDescription': 'Unlimited cards, unlimited shared cards, weekly cards and groups larger than two. Renews monthly. Any purchase removes ads permanently.'},
        'tr': {'name': 'Ikimo Plus Aylık', 'description': 'Sınırsız kart. Reklamları kalıcı kaldırır.',
               'playTitle': 'Ikimo Plus (Aylık)', 'playDescription': 'Sınırsız kart, sınırsız ortak kart, haftalık kartlar ve ikiden büyük gruplar. Her ay yenilenir. Her satın alma reklamları kalıcı olarak kaldırır.'},
        'what': 'Ikimo Plus for one month: unlimited cards, unlimited shared cards, weekly cards and groups larger than two',
    },
    {
        'id': 'plus.yearly', 'type': 'Auto-Renewable Subscription (1 year), group "Ikimo Plus"',
        'en': {'name': 'Ikimo Plus Yearly', 'description': 'Unlimited cards and groups. Removes ads.',
               'playTitle': 'Ikimo Plus (Yearly)', 'playDescription': 'Unlimited cards, unlimited shared cards, weekly cards and groups larger than two. Renews yearly. Any purchase removes ads permanently.'},
        'tr': {'name': 'Ikimo Plus Yıllık', 'description': 'Sınırsız kart. Reklamları kalıcı kaldırır.',
               'playTitle': 'Ikimo Plus (Yıllık)', 'playDescription': 'Sınırsız kart, sınırsız ortak kart, haftalık kartlar ve ikiden büyük gruplar. Her yıl yenilenir. Her satın alma reklamları kalıcı olarak kaldırır.'},
        'what': 'Ikimo Plus for one year: unlimited cards, unlimited shared cards, weekly cards and groups larger than two',
    },
]

# Sezonluk alt başlık ve anahtar kelime setleri (docs/store/seasonal-keywords.md). Ad değişmez.
SEASONAL = {
    'newyear': {
        'en': {'subtitle': '2027 goals bingo for two',
               'keywords': 'resolution,new year,habit,tracker,couple,stamp,reward,vision board,widget,todo,partner,list,planner',
               'playShort': 'Your 2027 goals as a bingo card. Fill it alone or together, stamp by stamp.'},
        'tr': {'subtitle': '2027 hedef bingosu, birlikte',
               'keywords': 'yılbaşı,yeni yıl,hedefler,karar,alışkanlık,çift,sevgili,ödül,liste,widget,plan,takip,delgi',
               'playShort': '2027 hedeflerin bingo kartında. Tek başına ya da birlikte, damga damga doldur.'},
    },
    'valentine': {
        'en': {'subtitle': "14 things for Valentine's Day",
               'keywords': 'couple,love,date ideas,gift,coupon,heart,partner,relationship,bucket list,stamp,widget,romantic',
               'playShort': "14 things to do before Valentine's Day. One card, two phones, half a heart each."},
        'tr': {'subtitle': "14 Şubat'a 14 şey, birlikte",
               'keywords': 'sevgililer günü,sevgili,çift,aşk,hediye,kupon,kalp,ilişki,sürpriz,romantik,ramazan,iftar,widget',
               'playShort': "14 Şubat'a kadar yapılacak 14 şey. Tek kart, iki telefon, herkese yarım kalp."},
    },
    'ramadan': {
        'en': {'subtitle': '30 crescents for Ramadan',
               'keywords': 'iftar,fasting,family,tracker,eid,suhoor,muslim,calendar,countdown,habit,stamp,widget,kareem',
               'playShort': 'A 30-crescent Ramadan card for the whole family. No streaks, no penalties.'},
        'tr': {'subtitle': 'Ramazan için 30 hilal',
               'keywords': 'iftar,oruç,sahur,aile,bayram,sayaç,takvim,çetele,alışkanlık,widget,teravih,takip,imsakiye',
               'playShort': 'Bütün aile için 30 hilalli Ramazan kartı. Seri yok, ceza yok.'},
    },
    'easter': {
        'en': {'subtitle': 'Easter egg countdown cards',
               'keywords': 'family,chores,spring,hunt,bunny,reward,chart,stamp,coupon,habit,tracker,widget,lent,couple',
               'playShort': 'Count down to Easter one egg at a time, and share chore cards with the family.'},
    },
}
SEASONAL_LIMITS = {'subtitle': 30, 'keywords': 100, 'playShort': 80}


def product_review_note(p):
    sub = p['id'].startswith('plus.')
    where = ('Packs tab > "Ikimo Plus" (also Settings > "Ikimo Plus")' if sub
             else 'Packs tab > tap the pack > the buy button on the pack screen' if p['id'] != 'pack.all'
             else 'Packs tab > "All in one" at the top')
    lines = [
        f"{'Auto-renewable subscription' if sub else 'Non-consumable, one-time purchase'}. Product ID: {p['id']}",
        '',
        f'Where to find it: launch the app, {where}. No account or sign-in is needed to buy.',
        '',
        f"What it unlocks: {p['what']}.",
        '',
        'Ads: any purchase removes the banner at the bottom of the "My cards" list permanently. Optional rewarded videos stay available; they are always started by the user and never shown automatically.',
        '',
    ]
    if sub:
        lines.append('The Plus screen shows price, period, renewal terms, links to the Terms of Use and Privacy Policy, "Restore purchases" and "Manage subscription". Monthly and yearly are in the same subscription group. People invited to a shared card never need Plus to join it.')
    else:
        lines.append('"Restore purchases" is on the Packs tab, the Plus screen and in Settings. After purchase the pack is shown as owned.')
    return '\n'.join(lines)


# İnceleme notu (rehberdeki dokuz başlık). 8. başlık src/game/adPolicy.ts ile aynı kuralları taşır.
REVIEW_NOTES = """Ikimo turns a goal or a to-do list into a punch card: each finished task is a stamp, and a full card opens a reward. Cards work alone or shared.

1. WHAT CHANGED
First release (1.0.0).

2. WHAT THE APP IS
A lifestyle app for a general audience. Not directed at children under 13; not in the Kids category.

3. ACCOUNT
No account is needed to review the app. Sign-in (Apple or Google) is optional and asked only when a card is shared, when joining a card, or from Settings > "Back up your cards"; it keeps a shared card in sync on two phones. Everything else works without it.
To try a shared card without a second account: create a shared card and tap "Try with a demo partner" on the invite screen. A simulated partner, labelled "demo" and running only on this device, fills its half of the stamps.
Account deletion: Settings > "Delete account". Web: https://serhaton.com/ikimo/en/account-deletion.html

4. HOW TO USE IT
First launch asks one question ("What brings you here?") and prepares a first card. Tap the next hole to punch it. A full card opens the reward screen.
Card for two: each stamp is two halves, one per person. "Send card" creates a link and a 6-character code; the other person opens the link or uses "Enter code".
Approval card: one person taps "I did it", the other approves. On one device, the parent approves after a simple addition question; no account is created for the child.
Packs tab: theme packs (one-time) and Ikimo Plus (monthly or yearly). "Restore purchases" and "Manage subscription" are on the Plus screen and in Settings.

5. TESTED ON
[DEVICES AND OS VERSIONS]

6. EXTERNAL SERVICES
- Supabase (database, sign-in; EU): only for signed-in users.
- Sign in with Apple, Google Sign-In, Apple push notifications.
- Apple StoreKit: 6 non-consumables, 2 subscriptions.
- Google AdMob with Google's consent form (UMP): ads.
- Official prayer times of Türkiye (Diyanet), via our server: only with the iftar countdown on.
No analytics SDK, chat, public content or AI services.

7. PERMISSIONS
Nothing is asked at first launch.
- Notifications: after the first stamp on a shared card, after a short explanation.
- Location (While Using; approximate is enough): only when the user taps "Turn on iftar countdown" in the Ramadan pack, to calculate the local iftar time. If declined, the user picks a city.
- App Tracking Transparency: right before the first ad, after Google's consent form (where required) and a short explanation. If declined, ads are non-personalized.
Not requested: camera, microphone, contacts, photos, Face ID, background location. No background modes.

8. ADS
- Rewarded video, always the user's choice: a user at the free limit can watch one to open one more card slot for 7 days; a user can watch one to try a theme they do not own on a single card for 48 hours.
- One small banner: only at the bottom of the "My cards" list, only for users who never purchased anything, not in the first 3 sessions, and only once the user has at least 2 cards.
- Never: full-screen interstitials; ads on the card, punch, reward or share screens; on the sign-in, invite, join or waiting screens; in the first session of an invited user; on Ramadan-themed screens or approval cards; in widgets.
Ad requests are limited to content rated G. Any purchase removes the banner permanently.
New ad units may return "no fill": the banner area collapses and rewarded buttons are hidden, as intended.

9. REGIONS AND CONTENT RIGHTS
English and Turkish. Seasonal packs are featured by region; Settings > "Show all packs" lists all. The iftar countdown shows its source and method with the note "Verify with your local timetable".
All art and sounds are original. Card content is visible only to people the user invites. Members can leave a card, owners can remove members; Settings has "Report a problem".

The Home Screen name is "Ikimo", the first word of the store name."""


def blocks():
    """ANAHTAR → (metin, sınır ya da None)."""
    out = {}
    for lang, m in TEXTS.items():
        for field, value in m.items():
            out[f'{lang}.{field}'] = (value, LIMITS[field])
    for p in PRODUCTS:
        for lang in ('en', 'tr'):
            for field, value in p[lang].items():
                out[f"product.{p['id']}.{lang}.{field}"] = (value, PRODUCT_LIMITS[field])
        out[f"product.{p['id']}.reviewNote"] = (product_review_note(p), 4000)
    out['review.notes'] = (REVIEW_NOTES, REVIEW_NOTES_LIMIT)
    for season, langs in SEASONAL.items():
        for lang, m in langs.items():
            for field, value in m.items():
                out[f'season.{season}.{lang}.{field}'] = (value, SEASONAL_LIMITS[field])
    return out


def render(key, value, limit):
    count = f'({len(value)}/{limit})' if limit else f'({len(value)})'
    return f'<!-- meta:{key} -->\n{count}\n\n```\n{value}\n```\n<!-- /meta -->'


PATTERN = re.compile(r'<!-- meta:([^ ]+) -->\n.*?<!-- /meta -->', re.S)


def check():
    problems = []
    for key, (value, limit) in blocks().items():
        if not value.strip():
            problems.append(f'{key}: boş')
        elif limit and len(value) > limit:
            problems.append(f'{key}: {len(value)} > {limit}')
        if not key.startswith('review') and not key.endswith('reviewNote'):
            low = value.lower()
            for word in BANNED:
                if word in low:
                    problems.append(f'{key}: yasak ifade "{word}"')
    for lang, m in TEXTS.items():
        if ', ' in m['keywords']:
            problems.append(f'{lang}.keywords: virgülden sonra boşluk var')
        used = {w.strip(':&,.').lower() for w in (m['name'] + ' ' + m['subtitle']).split()}
        repeated = [k for k in m['keywords'].lower().split(',') if k in used]
        if repeated:
            problems.append(f'{lang}.keywords: adda/alt başlıkta zaten var: ' + ','.join(repeated))
        if len(set(m['keywords'].split(','))) != len(m['keywords'].split(',')):
            problems.append(f'{lang}.keywords: yinelenen kelime')
    for season, langs in SEASONAL.items():
        for lang, m in langs.items():
            if ', ' in m['keywords']:
                problems.append(f'season.{season}.{lang}.keywords: virgülden sonra boşluk var')
            used = {w.strip(':&,.').lower() for w in (TEXTS[lang]['name'] + ' ' + m['subtitle']).split()}
            repeated = [k for k in m['keywords'].lower().split(',') if k in used]
            if repeated:
                problems.append(f'season.{season}.{lang}.keywords: adda/alt başlıkta zaten var: ' + ','.join(repeated))
    # Ürün açıklamaları reklam etkisini söylemeli (E-6).
    for p in PRODUCTS:
        for lang, needle in (('en', 'removes ads'), ('tr', 'reklamları kalıcı')):
            for field in ('description', 'playDescription'):
                if needle not in p[lang][field].lower():
                    problems.append(f"product.{p['id']}.{lang}.{field}: reklam cümlesi yok")
    # İnceleme notundaki sayılar adPolicy.ts ile aynı mı?
    policy_path = os.path.join(ROOT, 'src', 'game', 'adPolicy.ts')
    if os.path.exists(policy_path):
        policy = open(policy_path, encoding='utf-8').read()
        for name, phrase in (('bannerAfterSessions', 'first {} sessions'), ('bannerMinCards', 'at least {} cards'),
                             ('extraSlotDays', 'for {} days'), ('themeTrialHours', 'for {} hours')):
            found = re.search(name + r':\s*(\d+)', policy)
            if not found:
                problems.append(f'adPolicy.ts içinde {name} bulunamadı')
            elif phrase.format(found.group(1)) not in REVIEW_NOTES:
                problems.append(f'inceleme notu adPolicy.ts ile uyuşmuyor: "{phrase.format(found.group(1))}" yok')
    # Belgelerdeki bloklar bu dosyayla aynı mı?
    known = blocks()
    seen = set()
    for path in DOCS:
        if not os.path.exists(path):
            problems.append(f'{os.path.relpath(path, ROOT)} yok')
            continue
        text = open(path, encoding='utf-8').read()
        for match in PATTERN.finditer(text):
            key = match.group(1)
            seen.add(key)
            if key not in known:
                problems.append(f'{os.path.basename(path)}: bilinmeyen blok {key}')
            elif match.group(0) != render(key, *known[key]):
                problems.append(f'{os.path.basename(path)}: {key} güncel değil (--write çalıştır)')
    for key in known:
        if key not in seen and all(os.path.exists(p) for p in DOCS):
            problems.append(f'{key}: hiçbir mağaza belgesinde yok')
    return problems


def write():
    known = blocks()
    for path in DOCS:
        text = open(path, encoding='utf-8').read()

        def replace(match):
            key = match.group(1)
            if key not in known:
                sys.exit(f'{os.path.basename(path)}: bilinmeyen blok {key}')
            return render(key, *known[key])

        new = PATTERN.sub(replace, text)
        if new != text:
            open(path, 'w', encoding='utf-8').write(new)
            print('yazıldı:', os.path.relpath(path, ROOT))


def main():
    args = sys.argv[1:]
    if '--json' in args:
        print(json.dumps({'texts': TEXTS, 'products': PRODUCTS, 'seasonal': SEASONAL, 'reviewNotes': REVIEW_NOTES}, ensure_ascii=False, indent=2))
        return
    if '--write' in args:
        write()
    problems = check()
    for key, (value, limit) in blocks().items():
        if '--verbose' in args:
            print(f'{key:44} {len(value):5}/{limit}')
    if problems:
        print('Mağaza metinlerinde sorun var:')
        for p in problems:
            print('  -', p)
        sys.exit(1)
    print(f'mağaza metinleri: temiz ({len(blocks())} blok)')


if __name__ == '__main__':
    main()
