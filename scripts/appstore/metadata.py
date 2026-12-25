#!/usr/bin/env python3
"""
Ikimo mağaza metinlerinin TEK kaynağı (yalnızca stdlib).

  python3 scripts/appstore/metadata.py --check   # uzunluk sınırları + belgelerle tutarlılık (CI)
  python3 scripts/appstore/metadata.py --write   # docs/store/*.md içindeki işaretli blokları yeniden yazar
  python3 scripts/appstore/metadata.py --json    # bütün metinleri JSON olarak basar (yükleme araçları için)
  python3 scripts/appstore/metadata.py --upload  # App Store Connect'e yükler (asc CLI): bütün diller + inceleme notu
                                                 # Derleme göndermez, incelemeye göndermez.

Uygulamanın kendisi Türkçe ve İngilizce. Mağaza sayfası ayrıca şu dillerde:
scripts/appstore/metadata/<dil>.json (name, subtitle, keywords, promotionalText,
description; isteğe bağlı keywordsByLocale). Bu dillerin açıklaması uygulamanın
İngilizce ve Türkçe olduğunu söyler (yanıltıcı olmasın diye).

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

SITE = 'https://ikimo-app.com'
BUNDLE_ID = 'com.serhatonal.ikimo'

# App Store Connect ve Play Console sınırları.
LIMITS = {
    'name': 30, 'subtitle': 30, 'keywords': 100, 'promotionalText': 170, 'description': 4000, 'whatsNew': 4000,
    'playTitle': 30, 'playShort': 80, 'playFull': 4000,
}
PRODUCT_LIMITS = {'name': 30, 'description': 45, 'playTitle': 55, 'playDescription': 200}
REVIEW_NOTES_LIMIT = 4000  # App Store Connect sınırı (cihaz satırı dolduruldu)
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
• Weekly: chores from Monday to Sunday. Turns rotate between housemates; tap any past week to see its summary.
• Coupons: one gives, the other redeems. "10 breakfast coupons for mum".

FOR THE HOUSE AND THE FAMILY
• Shared cards for 3 to 8 people: a row per person, or one pool where whoever does it stamps it.
• Approval cards: one person says "I did it", the other approves. Works on a single phone too, with a simple parent gate.

WIDGETS
• Small, medium and Lock Screen widgets.
• Pick which card each widget shows. It carries the card's theme and stamp shape.
• On a shared card the widget tells you when it is your turn.

PACKS
• Classic, Ramadan and Easter are free for everyone.
• Goals, New Year and Valentine's Day packs add a theme, a stamp shape, ready-made cards and a matching widget. Pick a pack right on the New card screen; every card shows which pack it belongs to.
• Free: 3 solo cards and 1 shared card open at a time. A pack adds one more shared card of each kind in its look. Ikimo Plus: unlimited cards, every pack, no ads.
• The Ramadan pack has 30 crescents and family rows, with no streaks and no penalties. An optional iftar countdown shows its source and calculation method; always verify with your local timetable.

GOOD TO KNOW
• No account needed for solo cards, widgets, packs or purchases. Sign in with Apple or Google only when you share a card or want a backup.
• Try a sample card on first launch. A short animated tour of cards, packs and widgets is in Settings.
• Order your cards the way you like: press and hold a card, then drag.
• English and Turkish.
• The app shows ads: one small banner at the bottom of your card list and optional rewarded videos you choose to watch. Never full-screen ads, never on a card. Ikimo Plus removes the banner.

IKIMO PLUS
Ikimo Plus is an optional auto-renewable subscription, monthly or yearly: unlimited cards, unlimited shared and weekly cards, groups larger than two, every theme pack and no ads while the subscription is active. Payment is charged to your store account at confirmation. The subscription renews automatically unless it is cancelled at least 24 hours before the end of the current period. You can manage or cancel it in your store account settings.

Terms of use: https://ikimo-app.com/en/terms.html
Privacy policy: https://ikimo-app.com/en/privacy.html"""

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
• Haftalık: Pazartesiden Pazara ev işleri. Sıra ev arkadaşları arasında döner; geçmiş bir haftaya dokununca özetini görürsün.
• Kupon: biri verir, diğeri kullanır. "Anneye 10 kahvaltı kuponu".

EV VE AİLE İÇİN
• 3 ile 8 kişilik ortak kartlar: kişi başı bir satır ya da kim yaparsa onun damgaladığı ortak havuz.
• Onay kartları: biri "yaptım" der, diğeri onaylar. Basit bir ebeveyn kapısıyla tek telefonda da çalışır.

WIDGET'LAR
• Küçük, orta ve kilit ekranı widget'ları.
• Her widget'ın hangi kartı göstereceğini sen seçersin. Widget kartın temasını ve damga şeklini taşır.
• Ortak kartta sıra sana geldiğinde widget söyler.

PAKETLER
• Klasik, Ramazan ve Paskalya herkese ücretsiz.
• Hedefler, Yılbaşı ve 14 Şubat paketleri bir tema, bir damga şekli, hazır kartlar ve uyumlu bir widget ekler. Paketi Yeni kart ekranında seç; her kart hangi pakete ait olduğunu gösterir.
• Ücretsiz: aynı anda 3 tek kişilik kart ve 1 ortak kart. Paket, kendi görünümüyle her türden bir ortak kart daha ekler. Ikimo Plus: sınırsız kart, bütün paketler, reklamsız.
• Ramazan paketinde 30 hilal ve aile satırları var; seri ve ceza yok. İsteğe bağlı iftar sayacı kaynağını ve hesap yöntemini gösterir; vakti her zaman yerel takviminle doğrula.

BİLMEN GEREKENLER
• Tek kişilik kartlar, widget'lar, paketler ve satın alma için hesap gerekmez. Apple ya da Google ile giriş yalnızca kart paylaşırken ya da yedek almak istediğinde istenir.
• İlk açılışta örnek kartta dene. Kartları, paketleri ve widget'ları gösteren kısa, hareketli tanıtım Ayarlar'da.
• Kartlarını istediğin sıraya koy: karta basılı tut ve sürükle.
• Türkçe ve İngilizce.
• Uygulama reklam gösterir: kart listenin en altında küçük bir banner ve izlemeyi senin seçtiğin ödüllü videolar. Tam ekran reklam yok, kartın üstünde reklam yok. Ikimo Plus banner'ı kaldırır.

IKIMO PLUS
Ikimo Plus isteğe bağlı, kendiliğinden yenilenen bir aboneliktir (aylık ya da yıllık): sınırsız kart, sınırsız ortak ve haftalık kart, ikiden büyük gruplar, abonelik sürdükçe bütün tema paketleri ve reklamsız kullanım. Ödeme, onayladığında mağaza hesabından alınır. Abonelik, dönem bitmeden en az 24 saat önce iptal edilmezse kendiliğinden yenilenir. Mağaza hesabının ayarlarından yönetebilir ya da iptal edebilirsin.

Kullanım koşulları: https://ikimo-app.com/tr/terms.html
Gizlilik politikası: https://ikimo-app.com/tr/privacy.html"""

TEXTS = {
    'en': {
        'name': 'Ikimo: Shared Punch Cards',
        'subtitle': 'Goals, habits & chores for two',
        'keywords': 'couples,app,relationship,tracker,chart,reward,widget,todo,list,stamp,family,roommate,routine,love',
        'promotionalText': 'Turn any goal into a punch card and fill it with someone. Two phones, one card, half a stamp each. Works solo too, with widgets for your Home and Lock Screen.',
        'description': DESCRIPTION_EN,
        'whatsNew': 'Simpler screens with less text. Fixed an error on the sharing screen. No more reminders for cards that have not started yet. Ramadan and Easter looks are now free.',
        'playTitle': 'Ikimo: Shared Punch Cards',
        'playShort': 'Punch cards for goals and chores. Fill them alone or half-and-half with someone.',
        'playFull': DESCRIPTION_EN,
    },
    'tr': {
        'name': 'Ikimo: Ortak Damga Kartları',
        'subtitle': 'İki kişilik hedef ve iş kartı',
        'keywords': 'çift,sevgili,uygulama,alışkanlık,takibi,ev,işleri,yapılacaklar,listesi,rutin,aile,ilişki,widget,aşk',
        'promotionalText': 'Her hedefi delgi kartına çevir ve biriyle birlikte doldur. İki telefon, tek kart, herkese yarım damga. Tek başına da çalışır; ana ekran ve kilit ekranı widget\'larıyla.',
        'description': DESCRIPTION_TR,
        'whatsNew': 'Daha az yazılı, daha sade ekranlar. Paylaşma ekranındaki hata düzeltildi. Henüz başlamamış kartlar için hatırlatma gelmez. Ramazan ve Paskalya temaları artık ücretsiz.',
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
        'en': {'name': 'Goals Pack', 'description': 'Goals look + 1 more shared card per kind.',
               'playTitle': 'Goals Pack', 'playDescription': 'Neon Goals theme, bolt stamp, ready-made workout, reading and water cards and a matching widget. Also lets you open one more shared card of each kind in a pack look.'},
        'tr': {'name': 'Hedefler Paketi', 'description': 'Hedefler teması, her türden 1 ek ortak kart.',
               'playTitle': 'Hedefler Paketi', 'playDescription': 'Neon Hedefler teması, şimşek damga, hazır spor, kitap ve su kartları ve uyumlu widget. Ayrıca paket görünümüyle her türden bir ortak kart daha açtırır.'},
        'what': 'the neon Goals theme, the bolt stamp shape, three ready-made cards (workout, reading, water) and the matching widget look; it also lets the owner keep one more shared card of each kind open, in a pack look (the free version keeps one shared card open in total; this extra does not grow with more packs)',
    },
    {
        'id': 'pack.newyear', 'type': 'Non-Consumable',
        'en': {'name': 'New Year Pack', 'description': 'New Year look + 1 more shared card per kind.',
               'playTitle': 'New Year Pack', 'playDescription': 'New Year theme, star stamp, a ready-made year bingo with 25 editable goals and a countdown widget. Also lets you open one more shared card of each kind in a pack look.'},
        'tr': {'name': 'Yılbaşı Paketi', 'description': 'Yılbaşı teması, her türden 1 ek ortak kart.',
               'playTitle': 'Yılbaşı Paketi', 'playDescription': 'Yılbaşı teması, yıldız damga, düzenlenebilir 25 hedefli hazır yıl bingosu ve geri sayım widget\'ı. Ayrıca paket görünümüyle her türden bir ortak kart daha açtırır.'},
        'what': 'the New Year theme, the star stamp shape, a ready-made year bingo card with 25 editable goals and a New Year countdown widget; it also lets the owner keep one more shared card of each kind open, in a pack look (the free version keeps one shared card open in total; this extra does not grow with more packs)',
    },
    {
        'id': 'pack.valentine', 'type': 'Non-Consumable',
        'en': {'name': "Valentine's Pack", 'description': 'Half hearts + 1 more shared card per kind.',
               'playTitle': "Valentine's Day Pack", 'playDescription': "Valentine's theme, half-heart stamp and a ready-made card for two with 14 editable things to do. Also lets you open one more shared card of each kind in a pack look."},
        'tr': {'name': '14 Şubat Paketi', 'description': '14 Şubat teması, her türden 1 ek ortak kart.',
               'playTitle': '14 Şubat Paketi', 'playDescription': '14 Şubat teması, yarım kalp damga ve düzenlenebilir 14 işli hazır iki kişilik kart. Ayrıca paket görünümüyle her türden bir ortak kart daha açtırır.'},
        'what': "the Valentine's theme, the half-heart stamp shape, a ready-made card for two with 14 editable tasks and the matching widget look; it also lets the owner keep one more shared card of each kind open, in a pack look (the free version keeps one shared card open in total; this extra does not grow with more packs)",
    },
    {
        'id': 'pack.all', 'type': 'Non-Consumable',
        'en': {'name': 'All Packs', 'description': 'All paid looks + 1 shared card per kind.',
               'playTitle': 'All Packs', 'playDescription': 'Goals, New Year and Valentine\'s Day packs in one purchase. Also lets you open one more shared card of each kind in a pack look.'},
        'tr': {'name': 'Hepsi Bir Arada', 'description': 'Bütün temalar, her türden 1 ek ortak kart.',
               'playTitle': 'Hepsi Bir Arada', 'playDescription': 'Hedefler, Yılbaşı ve 14 Şubat paketleri tek satın almada. Ayrıca paket görünümüyle her türden bir ortak kart daha açtırır.'},
        'what': 'all three paid theme packs (Goals, New Year, Valentine\'s Day); the Ramadan and Easter themes are free for everyone; it also lets the owner keep one more shared card of each kind open, in a pack look (the free version keeps one shared card open in total; this extra does not grow with more packs)',
    },
    {
        'id': 'plus.monthly', 'type': 'Auto-Renewable Subscription (1 month), group "Ikimo Plus"',
        'en': {'name': 'Ikimo Plus Monthly', 'description': 'Unlimited cards, all packs. Removes ads.',
               'playTitle': 'Ikimo Plus (Monthly)', 'playDescription': 'Unlimited cards, shared and weekly cards, groups larger than two, and every theme pack and no ads while subscribed. Renews monthly.'},
        'tr': {'name': 'Ikimo Plus Aylık', 'description': 'Sınırsız kart, tüm paketler, reklamsız.',
               'playTitle': 'Ikimo Plus (Aylık)', 'playDescription': 'Sınırsız kart, ortak ve haftalık kart, ikiden büyük gruplar ve abonelik sürdükçe bütün paketler ve reklamsız kullanım. Her ay yenilenir.'},
        'what': 'Ikimo Plus for one month: unlimited cards, unlimited shared and weekly cards, groups larger than two (up to 8 people on a card), every paid theme pack (Goals, New Year, Valentine\'s Day) and no ads while the subscription is active; packs bought separately stay owned forever',
    },
    {
        'id': 'plus.yearly', 'type': 'Auto-Renewable Subscription (1 year), group "Ikimo Plus"',
        'en': {'name': 'Ikimo Plus Yearly', 'description': 'Unlimited cards, all packs. Removes ads.',
               'playTitle': 'Ikimo Plus (Yearly)', 'playDescription': 'Unlimited cards, shared and weekly cards, groups larger than two, and every theme pack and no ads while subscribed. Renews yearly.'},
        'tr': {'name': 'Ikimo Plus Yıllık', 'description': 'Sınırsız kart, tüm paketler, reklamsız.',
               'playTitle': 'Ikimo Plus (Yıllık)', 'playDescription': 'Sınırsız kart, ortak ve haftalık kart, ikiden büyük gruplar ve abonelik sürdükçe bütün paketler ve reklamsız kullanım. Her yıl yenilenir.'},
        'what': 'Ikimo Plus for one year: unlimited cards, unlimited shared and weekly cards, groups larger than two (up to 8 people on a card), every paid theme pack (Goals, New Year, Valentine\'s Day) and no ads while the subscription is active; packs bought separately stay owned forever',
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
    where = ('"My cards" > gear icon (Settings) > Purchases > "Ikimo Plus"' if sub
             else '"My cards" > gear icon (Settings) > Purchases > "Packs" > tap the pack > the buy button on the pack screen (also: "New card" > tap a locked pack chip > "Unlock the … look")' if p['id'] != 'pack.all'
             else '"My cards" > gear icon (Settings) > Purchases > "Packs" > "All in one" > "Get all packs"')
    lines = [
        f"{'Auto-renewable subscription' if sub else 'Non-consumable, one-time purchase'}. Product ID: {p['id']}",
        '',
        f'Where to find it: launch the app, {where}. No account or sign-in is needed to buy.',
        '',
        f"What it unlocks: {p['what']}.",
        '',
        ('Ads: an active Ikimo Plus subscription removes the banner at the bottom of the "My cards" list; when Plus ends the banner returns.' if sub
         else 'Ads: a pack does not remove ads; the Packs screen says so next to the buy button. Only Ikimo Plus removes the banner.') + ' Optional rewarded videos are always started by the user and never shown automatically.',
        '',
    ]
    if sub:
        lines.append('The Plus screen shows a Free / With a pack / Plus comparison table, price, period, renewal terms, links to the Terms of Use and Privacy Policy, "Restore purchases" and "Manage subscription". Monthly and yearly are in the same subscription group. People invited to a shared card never need Plus to join it.')
    else:
        lines.append('"Restore purchases" is on the Packs screen, the Plus screen and in Settings. After purchase the pack is shown as owned. An active Ikimo Plus subscription also opens every pack (shown as "Plus" on the Packs screen); a pack bought separately stays owned after Plus ends.')
    return '\n'.join(lines)


# İnceleme notu (rehberdeki dokuz başlık). 8. başlık src/game/adPolicy.ts ile aynı kuralları taşır.
REVIEW_NOTES = """Ikimo turns a goal or to-do list into a punch card; a full card opens a reward. Alone or shared.

1. WHAT CHANGED
Update 1.0.1: shorter texts, share screen crash fix, no reminders before a card starts, demo partner removed; Ramadan and Easter looks are free. No new permissions or SDKs.
Store page: new screenshots, header image and search image, all showing the current app.

2. WHAT THE APP IS
A lifestyle app for a general audience. Not directed at children under 13; not in the Kids category.
Age rating: Dating No: the Valentine's pack is for existing couples; no profiles, search or matching. Social media No: no feed or public content; a card is seen only by members its owner invites by link or code. Messaging No: no chat; a member can add a short note to a task. User content Yes. Controls: Card settings > "Leave card"; owners can remove members or delete the card; Settings > "Report a problem".

3. ACCOUNT
No account is needed to review the app. Sign-in (Apple or Google) is optional: asked only when sharing or joining a card, or from Settings > "Back up your cards".
Shared card without a second account: the sample card on first launch shows both halves filling. Or choose "With my kid" and keep "On the same phone (for my kid)" on: two roles on one device, no sign-in.
Account deletion: Settings > "Delete account". Web: https://ikimo-app.com/en/account-deletion.html

4. HOW TO USE IT
"My cards": gear icon = Settings.
New card: cards from packs you do not own work in the Classic look.
Card for two: each stamp has two halves. "Send the link" shares a link and a code; the other person opens it or taps "I have an invite code".
Approval card: one taps "I did it", the other approves. On one device the parent approves after an addition question; no child account.
Free: 3 solo cards and 1 shared card open at a time; Classic, Ramadan, Easter looks. Pack (one-time): its look + one more shared card of each kind in a pack look. Ikimo Plus (monthly/yearly): unlimited cards, up to 8 people, every pack, no ads.
Settings > Purchases: "Packs", "Ikimo Plus", "Restore purchases", "Manage subscription".

5. TESTED ON
Devices: iPhone 16, iOS 27.2.1; iPad Air (5th generation), iPadOS 27.2.1.

6. EXTERNAL SERVICES
- Supabase (database, sign-in; EU): only for signed-in users.
- Sign in with Apple, Google Sign-In, Apple push.
- StoreKit: 4 non-consumables, 2 subscriptions.
- Google AdMob with Google's consent form (UMP).
- Official prayer times of Türkiye (Diyanet), via our server: only with the iftar countdown on.
- Firebase Analytics: anonymous usage events.

7. PERMISSIONS
Nothing is asked at first launch.
- Notifications: after the first stamp on a shared card, after a short explanation.
- Location (While Using; approximate is enough): only after "Turn on iftar countdown" in the free Ramadan pack. If declined, the user picks a city.
- App Tracking Transparency: right before the first ad, after Google's consent form (where required) and a short explanation. If declined, ads are non-personalized.
Not requested: camera, microphone, contacts, photos, Face ID, background location.
Background mode: remote notifications only (refreshes the card and widget).

8. ADS
- Rewarded video, user's choice: at the free limit, one opens an extra card slot for 7 days; one lets the user try a theme they do not own on one card for 48 hours.
- One small banner: only at the bottom of "My cards", without Ikimo Plus, not in the first 3 sessions, only with at least 2 cards.
- Never: interstitials; ads on card, punch, reward, share, sign-in, invite, join or waiting screens; in an invited user's first session; on Ramadan screens, approval cards or widgets.
Ads rated G only. On "no fill" the banner and rewarded buttons hide.

9. REGIONS AND CONTENT RIGHTS
English and Turkish. Seasonal packs are listed by region; Settings > "Show all packs" lists all. The iftar countdown names its source and says "Verify with your local timetable".
All art and sounds are original."""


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
    # Reklamı yalnızca Plus kaldırır: Plus açıklamaları bunu söylemeli, paket açıklamaları reklamdan söz etmemeli (E-6).
    for p in PRODUCTS:
        plus = p['id'].startswith('plus.')
        for lang, needle in (('en', 'ads'), ('tr', 'reklam')):
            for field in ('description', 'playDescription'):
                if (needle in p[lang][field].lower()) != plus:
                    problems.append(f"product.{p['id']}.{lang}.{field}: " + ('reklam cümlesi yok' if plus else 'paket reklamdan söz etmemeli'))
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


# ---------------------------------------------------------------- diğer mağaza dilleri

APP_ID = '6843742179'
HERE = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'metadata')
# Dil dosyası → App Store Connect dilleri. İspanyolca metin İspanya ve Latin Amerika'da kullanılır.
STORE_LOCALES = {
    'en': ['en-US'], 'tr': ['tr'], 'es': ['es-ES', 'es-MX'], 'de': ['de-DE'], 'fr': ['fr-FR'],
    'it': ['it'], 'pt': ['pt-BR'], 'ru': ['ru'], 'ja': ['ja'], 'ko': ['ko'],
}
EXTRA_FIELDS = ('name', 'subtitle', 'keywords', 'promotionalText', 'description', 'whatsNew')
REVIEW_CONTACT = {'first': 'Serhat', 'last': 'Onal', 'email': 'serhaton@gmail.com', 'phone': '+905304039661'}


def extra_texts():
    out = {}
    for lang in STORE_LOCALES:
        path = os.path.join(HERE, lang + '.json')
        if lang not in TEXTS and os.path.exists(path):
            with open(path, encoding='utf-8') as f:
                out[lang] = json.load(f)
    return out


def check_extra():
    problems = []
    for lang in STORE_LOCALES:
        if lang not in TEXTS and not os.path.exists(os.path.join(HERE, lang + '.json')):
            problems.append(f'metadata/{lang}.json yok')
    for lang, m in extra_texts().items():
        for field in EXTRA_FIELDS:
            value = m.get(field, '')
            if not value.strip():
                problems.append(f'{lang}.{field}: boş')
            elif len(value) > LIMITS[field]:
                problems.append(f'{lang}.{field}: {len(value)} > {LIMITS[field]}')
            if any(sym in value for sym in ('$', '€', '₺')):
                problems.append(f'{lang}.{field}: para birimi')
        words = m.get('keywords', '').split(',')
        if ', ' in m.get('keywords', '') or len(set(words)) != len(words):
            problems.append(f'{lang}.keywords: boşluk ya da yinelenen kelime')
        used = {w.strip(':&,.').lower() for w in (m.get('name', '') + ' ' + m.get('subtitle', '')).split()}
        repeated = [k for k in m.get('keywords', '').lower().split(',') if k in used]
        if repeated:
            problems.append(f'{lang}.keywords: adda/alt başlıkta zaten var: ' + ','.join(repeated))
        for locale, kw in m.get('keywordsByLocale', {}).items():
            if len(kw) > LIMITS['keywords'] or ', ' in kw:
                problems.append(f'{lang}.keywordsByLocale[{locale}]: {len(kw)} karakter ya da boşluklu')
        # Ürün adları ve açıklamaları: her ürün var, sınır içinde, reklam etkisini söylüyor (E-6).
        products = m.get('products', {})
        for p in PRODUCTS:
            item = products.get(p['id'])
            if not item:
                problems.append(f"{lang}.products[{p['id']}]: yok")
                continue
            for field in ('name', 'description'):
                if not item.get(field, '').strip() or len(item[field]) > PRODUCT_LIMITS[field]:
                    problems.append(f"{lang}.products[{p['id']}].{field}: boş ya da {len(item.get(field, ''))} > {PRODUCT_LIMITS[field]}")
            if (m.get('adsWord', '-') in item.get('description', '').lower()) != p['id'].startswith('plus.'):
                problems.append(f"{lang}.products[{p['id']}].description: reklamı yalnızca Plus açıklaması söyler")
        if not m.get('subscriptionGroup'):
            problems.append(f'{lang}.subscriptionGroup: yok')
    return problems


def asc(*args):
    import subprocess
    result = subprocess.run(['asc', *args, '--output', 'json'], capture_output=True, text=True)
    if result.returncode != 0:
        sys.exit(f'asc {" ".join(args[:6])} …\n{result.stdout}\n{result.stderr}')
    return json.loads(result.stdout) if result.stdout.strip() else {}


def upload():
    """Bütün dilleri ve inceleme notunu düzenlenebilir sürüme yazar. Derleme/inceleme gönderimi YOK."""
    texts = {**{lang: TEXTS[lang] for lang in ('en', 'tr')}, **extra_texts()}
    # Yayındaki sürüme değil, app.json'daki numarayı taşıyan sürüme yazılır.
    with open(os.path.join(ROOT, 'app.json'), encoding='utf-8') as f:
        number = json.load(f)['expo']['version']
    version = next(v['id'] for v in asc('versions', 'list', '--app', APP_ID)['data'] if v['attributes']['versionString'] == number)
    for lang, m in texts.items():
        site_lang = lang if lang in ('tr', 'en') else 'en'
        for locale in STORE_LOCALES[lang]:
            args = ['localizations', 'create', '--app', APP_ID, '--locale', locale,
                    '--if-exists', 'update', '--description', m['description'],
                    '--keywords', m.get('keywordsByLocale', {}).get(locale, m['keywords']),
                    '--promotional-text', m['promotionalText'], '--whats-new', m['whatsNew'],
                    '--marketing-url', f'{SITE}/{lang}/', '--support-url', f'{SITE}/{site_lang}/support.html',
                    '--version', version]
            asc(*args)
            asc('localizations', 'update', '--app', APP_ID, '--type', 'app-info', '--locale', locale,
                '--name', m['name'], '--subtitle', m['subtitle'], '--privacy-policy-url', f'{SITE}/{site_lang}/privacy.html')
            print(f'{locale:6} yüklendi: {m["name"]} | {m["subtitle"]}')
    detail = (asc('review', 'details-for-version', '--version-id', version) or {}).get('data') or {}
    contact = ['--contact-first-name', REVIEW_CONTACT['first'], '--contact-last-name', REVIEW_CONTACT['last'],
               '--contact-email', REVIEW_CONTACT['email'], '--contact-phone', REVIEW_CONTACT['phone'],
               '--demo-account-required=false', '--notes', REVIEW_NOTES]
    if detail.get('id'):
        asc('review', 'details-update', '--id', detail['id'], *contact)
    else:
        asc('review', 'details-create', '--version-id', version, *contact)
    print('inceleme notu yüklendi')


PRODUCT_IDS = {}  # ürün kimliği (ör. pack.all) → App Store Connect kimliği; çalışırken doldurulur


def upload_products():
    """Ürünlerin inceleme notunu, bütün mağaza dillerinde ad + açıklamasını ve abonelik grubunun
    görünen adını App Store Connect'e yazar. İncelemeye gönderim YOK."""
    texts = {'en': {'subscriptionGroup': 'Ikimo Plus', 'products': {p['id']: p['en'] for p in PRODUCTS}},
             'tr': {'subscriptionGroup': 'Ikimo Plus', 'products': {p['id']: p['tr'] for p in PRODUCTS}},
             **extra_texts()}
    iaps = {a['attributes']['productId']: a['id'] for a in asc('iap', 'list', '--app', APP_ID).get('data', [])}
    subs = {a['attributes']['productId']: a['id'] for a in asc('subscriptions', 'list', '--app', APP_ID).get('data', [])}
    for p in PRODUCTS:
        product_id = f'{BUNDLE_ID}.{p["id"]}'
        if product_id in iaps:
            kind, asc_id = 'iap', iaps[product_id]
            asc('iap', 'update', '--id', asc_id, '--review-note', product_review_note(p))
            version = asc('iap', 'versions', 'list', '--iap-id', asc_id)['data'][0]['id']
        elif product_id in subs:
            kind, asc_id = 'subscriptions', subs[product_id]
            asc('subscriptions', 'update', '--id', asc_id, '--review-note', product_review_note(p))
            version = asc('subscriptions', 'versions', 'list', '--subscription-id', asc_id)['data'][0]['id']
        else:
            sys.exit(f'{product_id} App Store Connect\'te yok')
        existing = {a['attributes']['locale']: a['id'] for a in asc(kind, 'versions', 'localizations', 'list', '--version-id', version).get('data', [])}
        for lang, locale in ((lang, locale) for lang in texts for locale in STORE_LOCALES[lang]):
            item = texts[lang]['products'][p['id']]
            fields = ['--name', item['name'], '--description', item['description']]
            if locale in existing:
                id_flag = '--localization-id' if kind == 'iap' else '--id'
                asc(kind, 'versions', 'localizations', 'update', id_flag, existing[locale], *fields)
            else:
                asc(kind, 'versions', 'localizations', 'create', '--version-id', version, '--locale', locale, *fields)
        PRODUCT_IDS[p['id']] = asc_id
        print(f'{p["id"]:14} güncellendi')
    for group in asc('subscriptions', 'groups', 'list', '--app', APP_ID).get('data', []):
        version = asc('subscriptions', 'groups', 'versions', 'list', '--group-id', group['id'])['data'][0]['id']
        existing = {a['attributes']['locale'] for a in asc('subscriptions', 'groups', 'versions', 'localizations', 'list', '--version-id', version).get('data', [])}
        for lang in texts:
            for locale in STORE_LOCALES[lang]:
                if locale not in existing:
                    asc('subscriptions', 'groups', 'versions', 'localizations', 'create', '--version-id', version,
                        '--locale', locale, '--name', texts[lang]['subscriptionGroup'])
        print(f"abonelik grubu {group['attributes']['referenceName']}: eksik diller eklendi")


def main():
    args = sys.argv[1:]
    if '--json' in args:
        print(json.dumps({'texts': TEXTS, 'products': PRODUCTS, 'seasonal': SEASONAL, 'reviewNotes': REVIEW_NOTES}, ensure_ascii=False, indent=2))
        return
    if '--write' in args:
        write()
    problems = check() + check_extra()
    for key, (value, limit) in blocks().items():
        if '--verbose' in args:
            print(f'{key:44} {len(value):5}/{limit}')
    if problems:
        print('Mağaza metinlerinde sorun var:')
        for p in problems:
            print('  -', p)
        sys.exit(1)
    print(f'mağaza metinleri: temiz ({len(blocks())} blok, {len(STORE_LOCALES)} mağaza dili)')
    if '--upload' in args:
        upload()
    if '--upload-products' in args:
        upload_products()


if __name__ == '__main__':
    main()
