# Ikimo — App Store Connect metinleri (1.0.0)

Mağazaya yapıştırılan her metin `scripts/appstore/metadata.py` içinde durur; bu dosyadaki `meta:` blokları oradan üretilir (`python3 scripts/appstore/metadata.py --write`) ve CI `--check` ile uzunlukları ve tutarlılığı denetler. Bir metni değiştirmek için bloğu değil betiği düzenle. Metinlerde fiyat yoktur; fiyatlar App Store Connect'te girilir ve uygulamada mağazadan okunur.

## 1. Kimlik

| Alan | Değer |
|---|---|
| Mağaza adı | `Ikimo: Shared Punch Cards` (English U.S.) · `Ikimo: Ortak Damga Kartları` (Türkçe) |
| Cihazdaki ad | `Ikimo` (mağaza adının ilk kelimesi) |
| Bundle ID | `com.serhatonal.ikimo` |
| SKU | `ikimo` |
| Team ID | `UL2V6DD422` |
| Birincil dil | English (U.S.) |
| Diller | English (U.S.), Turkish |
| Yetkiler (capabilities) | Sign in with Apple, Push Notifications, Associated Domains (`applinks:ikimo-app.com`), App Groups (`group.com.serhatonal.ikimo`) |
| Fiyat | Ücretsiz; uygulama içi satın alma ve abonelik var |

## 2. Ad, alt başlık, tanıtım metni

### English (U.S.)

**Name**

<!-- meta:en.name -->
(25/30)

```
Ikimo: Shared Punch Cards
```
<!-- /meta -->

**Subtitle**

<!-- meta:en.subtitle -->
(30/30)

```
Goals, habits & chores for two
```
<!-- /meta -->

**Promotional Text**

<!-- meta:en.promotionalText -->
(158/170)

```
Turn any goal into a punch card and fill it with someone. Two phones, one card, half a stamp each. Works solo too, with widgets for your Home and Lock Screen.
```
<!-- /meta -->

### Türkçe

**Ad**

<!-- meta:tr.name -->
(27/30)

```
Ikimo: Ortak Damga Kartları
```
<!-- /meta -->

**Alt başlık**

<!-- meta:tr.subtitle -->
(29/30)

```
İki kişilik hedef ve iş kartı
```
<!-- /meta -->

**Tanıtım metni**

<!-- meta:tr.promotionalText -->
(167/170)

```
Her hedefi delgi kartına çevir ve biriyle birlikte doldur. İki telefon, tek kart, herkese yarım damga. Tek başına da çalışır; ana ekran ve kilit ekranı widget'larıyla.
```
<!-- /meta -->

## 3. Anahtar kelimeler

Virgülden sonra boşluk yok; adda ve alt başlıkta geçen kelimeler yinelenmez. Sezonluk setler [seasonal-keywords.md](seasonal-keywords.md) içinde.

**English (U.S.)**

<!-- meta:en.keywords -->
(97/100)

```
couples,app,relationship,tracker,chart,reward,widget,todo,list,stamp,family,roommate,routine,love
```
<!-- /meta -->

**Türkçe**

<!-- meta:tr.keywords -->
(99/100)

```
çift,sevgili,uygulama,alışkanlık,takibi,ev,işleri,yapılacaklar,listesi,rutin,aile,ilişki,widget,aşk
```
<!-- /meta -->

## 4. Açıklama

Abonelik koşulları ve iki bağlantı (kullanım koşulları, gizlilik) açıklamanın sonunda durur; kendiliğinden yenilenen abonelik satan uygulamalarda zorunludur (3.1.2).

**English (U.S.)**

<!-- meta:en.description -->
(3212/4000)

```
Ikimo turns a goal or a to-do list into a punch card. Every finished task is a punch or a stamp. Fill the card and the reward opens.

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
Privacy policy: https://ikimo-app.com/en/privacy.html
```
<!-- /meta -->

**Türkçe**

<!-- meta:tr.description -->
(3223/4000)

```
Ikimo, bir hedefi ya da yapılacaklar listesini delgi kartına çevirir. Biten her iş kartta bir delik ya da damga olur. Kart dolunca ödül açılır.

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
Gizlilik politikası: https://ikimo-app.com/tr/privacy.html
```
<!-- /meta -->

## 5. Yenilikler (What's New)

**English (U.S.)**

<!-- meta:en.whatsNew -->
(163/4000)

```
Simpler screens with less text. Fixed an error on the sharing screen. No more reminders for cards that have not started yet. Ramadan and Easter looks are now free.
```
<!-- /meta -->

**Türkçe**

<!-- meta:tr.whatsNew -->
(167/4000)

```
Daha az yazılı, daha sade ekranlar. Paylaşma ekranındaki hata düzeltildi. Henüz başlamamış kartlar için hatırlatma gelmez. Ramazan ve Paskalya temaları artık ücretsiz.
```
<!-- /meta -->

## 6. Adresler

| Alan | English (U.S.) | Türkçe |
|---|---|---|
| Support URL | `https://ikimo-app.com/en/support.html` | `https://ikimo-app.com/tr/support.html` |
| Marketing URL | `https://ikimo-app.com/en/` | `https://ikimo-app.com/tr/` |
| Privacy Policy URL | `https://ikimo-app.com/en/privacy.html` | `https://ikimo-app.com/tr/privacy.html` |
| Terms of Use (EULA) | `https://ikimo-app.com/en/terms.html` | `https://ikimo-app.com/tr/terms.html` |
| Hesap silme | `https://ikimo-app.com/en/account-deletion.html` | `https://ikimo-app.com/tr/account-deletion.html` |

Kullanım koşulları bağlantısı hem açıklamanın sonunda hem uygulamadaki Plus ekranında bulunur. App Store Connect'te "License Agreement" alanı Apple'ın standart sözleşmesinde bırakılır; sitedeki koşullar onu tamamlar.

## 7. Kategori

| Alan | Değer |
|---|---|
| Primary | **Lifestyle** |
| Secondary | **Productivity** |
| Kids / Made for Kids | **Seçilmez.** Uygulama 13 yaş altına yönelik değildir. |

## 8. Yaş derecelendirmesi

Anketi dürüstçe doldur; aşağıdaki yanıtlar uygulamanın gerçek davranışıdır.

| Soru | Yanıt |
|---|---|
| Şiddet, korku, cinsellik, kaba dil, alkol/tütün/uyuşturucu, kumar, yarışmalar | None / No |
| Tıbbi ya da sağlık bilgisi | None |
| Unrestricted web access | No (yalnızca gizlilik, koşullar ve destek sayfaları sistem tarayıcısında açılır) |
| Advertising | **Yes** (AdMob; içerik G ile sınırlı) |
| User-generated content | **Yes**: kart başlıkları, işler, ödüller ve notlar kullanıcı tarafından yazılır ve yalnızca kartın davet edilen üyelerine görünür. Herkese açık alan, arama ya da yabancılarla eşleşme yok. |
| Messaging and chat | No (serbest sohbet yok; tamamlanan işe kısa not düşülebilir, yalnızca kart üyeleri görür) |
| Dating and relationships | No. 14 Şubat paketi ve "Sevgilinle" kartları zaten birbirini tanıyan çiftler içindir; profil, arama ya da eşleştirme yok. Romantik tema bu soruyu tetiklemez. |
| Social media | No (akış, takip ya da herkese açık içerik yok; kartı yalnızca sahibinin bağlantı ya da kodla davet ettiği kişiler görür) |
| Mature or suggestive themes | None (14 Şubat maddeleri gündelik: kahvaltı, yürüyüş, film gecesi; kuponlarda imalı içerik yok) |
| In-app controls (varsa sorulur) | Üye karttan ayrılabilir, sahibi üye çıkarabilir, kart silinebilir; Ayarlar'da "Sorun bildir" e-posta bağlantısı |
| Made for Kids | No |

Beklenen sonuç: 4+ ya da kullanıcı içeriği yanıtı yüzünden bir üst basamak. Apple'ın güncel anketi sonucu kendisi hesaplar; sonuç ne çıkarsa o kabul edilir, yanıtlar derecelendirmeyi düşürmek için değiştirilmez. **Doğrulanmadı:** anketin güncel soru listesi bu belge yazılırken App Store Connect'te görülemedi.

## 9. Uygulama gizliliği (App Privacy)

Yanıtların makinece okunur hâli: [app-privacy.json](app-privacy.json). Site: [gizlilik politikası](../en/privacy.html). Play'deki veri güvenliği formu ([google-play.md](google-play.md)) aynı gerçeği anlatır; biri değişirse üçü birlikte güncellenir.

### 9.1 Başlangıç

"Do you or your third-party partners collect data from this app?" → **Yes**.

### 9.2 İşaretlenecek veri türleri

| Veri türü | Kaynak | Amaç | Kullanıcıya bağlı | İzleme |
|---|---|---|---|---|
| Contact Info › Email Address | Apple / Google ile giriş (yalnızca giriş yapanlar) | App Functionality | Evet | Hayır |
| Contact Info › Name | Girişte seçilen görünen ad | App Functionality | Evet | Hayır |
| User Content › Other User Content | Kart başlıkları, işler, ödüller, notlar (yalnızca giriş yapanlar; Supabase) | App Functionality | Evet | Hayır |
| Identifiers › User ID | Supabase kullanıcı kimliği | App Functionality | Evet | Hayır |
| Identifiers › Device ID | Bildirim jetonu (giriş yapanlar); reklam kimliği (AdMob); uygulama kurulum kimliği (Firebase Analytics) | App Functionality; Third-Party Advertising; Analytics | Evet | **Evet** (yalnızca reklam kimliği, izleme izni verilirse) |
| Purchases › Purchase History | Sahip olunan paketler ve Plus durumu, giriş yapanlarda hesaba yansıtılır | App Functionality | Evet | Hayır |
| Location › Coarse Location | AdMob (IP adresinden); iftar sayacı açıksa resmî vakit sorgusu için ilçe düzeyi | Third-Party Advertising; Analytics; App Functionality | Evet | Hayır |
| Usage Data › Product Interaction | AdMob; Firebase Analytics (adsız kullanım olayları) | Third-Party Advertising; Analytics | Evet | Hayır |
| Usage Data › Advertising Data | AdMob | Third-Party Advertising; Analytics | Evet | Hayır |
| Diagnostics › Crash Data, Performance Data, Other Diagnostic Data | AdMob | Analytics; Third-Party Advertising | Hayır | Hayır |

İşaretlenmeyecekler: Precise Location (uygulama yalnızca yaklaşık konum ister), Health & Fitness, Financial Info, Contacts, Photos or Videos, Audio, Browsing History, Search History, Sensitive Info, Phone Number, Physical Address.

### 9.3 Notlar

- **İftar sayacı konumu:** vakit cihazda hesaplanır. Yalnızca Türkiye'de resmî kaynak sorgusu için ilçe düzeyine yuvarlanmış yer sunucumuza gider ve saklanmaz. Apple, saklanmayan anlık işlemeyi "toplama" saymaz; yine de Coarse Location AdMob yüzünden zaten işaretlidir ve amaçlara App Functionality eklenmiştir (fazla beyan sorun çıkarmaz, eksik beyan çıkarır; ders A-15).
- **Firebase Analytics:** adsız kullanım olayları (ekran, kart türü, damga, davet, satın alma sonucu). Reklam kimliği toplanmaz, reklam kişiselleştirme sinyalleri kapalıdır (`firebase.json`). Kart içeriği, ad ve e-posta gönderilmez. Etikette Product Interaction ve Device ID'nin "Analytics" amacı bunu karşılar; izleme (tracking) sayılmaz.
- **Reklam SDK'sı:** AdMob'un `PrivacyInfo.xcprivacy` dosyası her SDK yükseltmesinde yeniden okunur; bu tablo onunla uyumlu kalmalıdır.
- Giriş yapmayan kullanıcıdan bize hiçbir veri ulaşmaz; kartları yalnızca cihazındadır.
- Yanıtlar girildikten sonra **Publish** edilmelidir; taslakta kalan yanıt incelemede "eksik" sayılır.

## 10. Dışa aktarım uyumu ve içerik hakları

| Soru | Yanıt |
|---|---|
| Export compliance (şifreleme) | Uygulama özel şifreleme kullanmıyor; yalnızca işletim sisteminin HTTPS'i ve anahtar zinciri. `app.json` → `ios.infoPlist.ITSAppUsesNonExemptEncryption: false`. |
| Content rights: third-party content? | **No.** Çizimler ve sesler bu uygulama için üretildi; yazı tipleri (Bricolage Grotesque, DM Mono) SIL Open Font License ile gömülü (bkz. [CREDITS.md](../CREDITS.md)). Vakit verisi için bkz. inceleme notu, başlık 6. |
| Advertising Identifier (IDFA) | Evet; AdMob reklam göstermek için kullanır, izleme izninin arkasında. |
| Sign-in required | Hayır (isteğe bağlı) |

## 11. Uygulama içi satın alımlar ve abonelikler

| Ürün kimliği | Tür | Not |
|---|---|---|
| `pack.goals` | Non-Consumable | Hedefler paketi |
| `pack.newyear` | Non-Consumable | Yılbaşı paketi |
| `pack.valentine` | Non-Consumable | 14 Şubat paketi |
| `pack.all` | Non-Consumable | Üç ücretli paketin hepsi (Ramazan ve Paskalya ücretsiz, ürünü yok) |
| `plus.monthly` | Auto-Renewable Subscription, 1 ay | Abonelik grubu: `Ikimo Plus` |
| `plus.yearly` | Auto-Renewable Subscription, 1 yıl | Aynı grup; grupta yıllık üstte (level 1), aylık altta olsun ki geçişler yükseltme sayılsın |

Kurallar:

- Ürün kimlikleri uygulamadaki yazımla aynı olmalı (`src/data/products.ts`); Apple kimliği sonradan değiştirtmez.
- **Banner'ı yalnızca Ikimo Plus kaldırır** (abonelik sürdükçe); Plus açıklamaları bunu söyler, paket açıklamaları reklamdan söz etmez (`--check` denetler, ders E-6). İsteğe bağlı ödüllü videolar kalır.
- **Paket ne verir:** temasını kalıcı açar ve paket temalarıyla her türden 1 ortak kart daha açtırır (ücretsiz sürümde toplam 1 ortak kart; hak paket sayısıyla artmaz). Ramazan ve Paskalya ücretsizdir, ürünü yoktur.
- **Fiyatlar (ABD / Türkiye):** paket 1,99 $ / 59,99 ₺; Hepsi Bir Arada 3,99 $ / 129,99 ₺; Plus aylık 2,99 $ / 99,99 ₺; Plus yıllık 19,99 $ / 599,99 ₺. Türkiye fiyatları elle girilir; diğer bölgeler Apple'ın dolar karşılığıdır.
- Abonelik grubunun görünen adı iki dilde girilir: `Ikimo Plus`.
- Her ürün için inceleme ekran görüntüsü gerekir (fiyat gösterebilir; mağaza sayfası setine girmez).
- Family Sharing açıldıktan sonra kapatılamaz; karar sahibindir.
- İlk ürünler uygulamanın sürümüyle birlikte incelemeye gider: hepsi "Ready to Submit" olmalı ve 1.0.0 sürüm sayfasında "In-App Purchases and Subscriptions" altında seçilmeli (ders B-11).
- Paid Apps sözleşmesi, vergi ve banka bilgileri "Active" olmadan ürünler yüklenmez (ders E-1).

### `pack.goals`

**Görünen ad / Display Name (English (U.S.))**

<!-- meta:product.pack.goals.en.name -->
(10/30)

```
Goals Pack
```
<!-- /meta -->

**Açıklama / Description (English (U.S.))**

<!-- meta:product.pack.goals.en.description -->
(41/45)

```
Goals look + 1 more shared card per kind.
```
<!-- /meta -->

**Görünen ad / Display Name (Türkçe)**

<!-- meta:product.pack.goals.tr.name -->
(15/30)

```
Hedefler Paketi
```
<!-- /meta -->

**Açıklama / Description (Türkçe)**

<!-- meta:product.pack.goals.tr.description -->
(44/45)

```
Hedefler teması, her türden 1 ek ortak kart.
```
<!-- /meta -->

**Ürün inceleme notu / Review Notes**

<!-- meta:product.pack.goals.reviewNote -->
(1104/4000)

```
Non-consumable, one-time purchase. Product ID: pack.goals

Where to find it: launch the app, "My cards" > gear icon (Settings) > Purchases > "Packs" > tap the pack > the buy button on the pack screen (also: "New card" > tap a locked pack chip > "Unlock the … look"). No account or sign-in is needed to buy.

What it unlocks: the neon Goals theme, the bolt stamp shape, three ready-made cards (workout, reading, water) and the matching widget look; it also lets the owner keep one more shared card of each kind open, in a pack look (the free version keeps one shared card open in total; this extra does not grow with more packs).

Ads: a pack does not remove ads; the Packs screen says so next to the buy button. Only Ikimo Plus removes the banner. Optional rewarded videos are always started by the user and never shown automatically.

"Restore purchases" is on the Packs screen, the Plus screen and in Settings. After purchase the pack is shown as owned. An active Ikimo Plus subscription also opens every pack (shown as "Plus" on the Packs screen); a pack bought separately stays owned after Plus ends.
```
<!-- /meta -->

### `pack.newyear`

**Görünen ad / Display Name (English (U.S.))**

<!-- meta:product.pack.newyear.en.name -->
(13/30)

```
New Year Pack
```
<!-- /meta -->

**Açıklama / Description (English (U.S.))**

<!-- meta:product.pack.newyear.en.description -->
(44/45)

```
New Year look + 1 more shared card per kind.
```
<!-- /meta -->

**Görünen ad / Display Name (Türkçe)**

<!-- meta:product.pack.newyear.tr.name -->
(14/30)

```
Yılbaşı Paketi
```
<!-- /meta -->

**Açıklama / Description (Türkçe)**

<!-- meta:product.pack.newyear.tr.description -->
(43/45)

```
Yılbaşı teması, her türden 1 ek ortak kart.
```
<!-- /meta -->

**Ürün inceleme notu / Review Notes**

<!-- meta:product.pack.newyear.reviewNote -->
(1110/4000)

```
Non-consumable, one-time purchase. Product ID: pack.newyear

Where to find it: launch the app, "My cards" > gear icon (Settings) > Purchases > "Packs" > tap the pack > the buy button on the pack screen (also: "New card" > tap a locked pack chip > "Unlock the … look"). No account or sign-in is needed to buy.

What it unlocks: the New Year theme, the star stamp shape, a ready-made year bingo card with 25 editable goals and a New Year countdown widget; it also lets the owner keep one more shared card of each kind open, in a pack look (the free version keeps one shared card open in total; this extra does not grow with more packs).

Ads: a pack does not remove ads; the Packs screen says so next to the buy button. Only Ikimo Plus removes the banner. Optional rewarded videos are always started by the user and never shown automatically.

"Restore purchases" is on the Packs screen, the Plus screen and in Settings. After purchase the pack is shown as owned. An active Ikimo Plus subscription also opens every pack (shown as "Plus" on the Packs screen); a pack bought separately stays owned after Plus ends.
```
<!-- /meta -->

### `pack.valentine`

**Görünen ad / Display Name (English (U.S.))**

<!-- meta:product.pack.valentine.en.name -->
(16/30)

```
Valentine's Pack
```
<!-- /meta -->

**Açıklama / Description (English (U.S.))**

<!-- meta:product.pack.valentine.en.description -->
(42/45)

```
Half hearts + 1 more shared card per kind.
```
<!-- /meta -->

**Görünen ad / Display Name (Türkçe)**

<!-- meta:product.pack.valentine.tr.name -->
(15/30)

```
14 Şubat Paketi
```
<!-- /meta -->

**Açıklama / Description (Türkçe)**

<!-- meta:product.pack.valentine.tr.description -->
(44/45)

```
14 Şubat teması, her türden 1 ek ortak kart.
```
<!-- /meta -->

**Ürün inceleme notu / Review Notes**

<!-- meta:product.pack.valentine.reviewNote -->
(1115/4000)

```
Non-consumable, one-time purchase. Product ID: pack.valentine

Where to find it: launch the app, "My cards" > gear icon (Settings) > Purchases > "Packs" > tap the pack > the buy button on the pack screen (also: "New card" > tap a locked pack chip > "Unlock the … look"). No account or sign-in is needed to buy.

What it unlocks: the Valentine's theme, the half-heart stamp shape, a ready-made card for two with 14 editable tasks and the matching widget look; it also lets the owner keep one more shared card of each kind open, in a pack look (the free version keeps one shared card open in total; this extra does not grow with more packs).

Ads: a pack does not remove ads; the Packs screen says so next to the buy button. Only Ikimo Plus removes the banner. Optional rewarded videos are always started by the user and never shown automatically.

"Restore purchases" is on the Packs screen, the Plus screen and in Settings. After purchase the pack is shown as owned. An active Ikimo Plus subscription also opens every pack (shown as "Plus" on the Packs screen); a pack bought separately stays owned after Plus ends.
```
<!-- /meta -->

### `pack.all`

**Görünen ad / Display Name (English (U.S.))**

<!-- meta:product.pack.all.en.name -->
(9/30)

```
All Packs
```
<!-- /meta -->

**Açıklama / Description (English (U.S.))**

<!-- meta:product.pack.all.en.description -->
(40/45)

```
All paid looks + 1 shared card per kind.
```
<!-- /meta -->

**Görünen ad / Display Name (Türkçe)**

<!-- meta:product.pack.all.tr.name -->
(15/30)

```
Hepsi Bir Arada
```
<!-- /meta -->

**Açıklama / Description (Türkçe)**

<!-- meta:product.pack.all.tr.description -->
(42/45)

```
Bütün temalar, her türden 1 ek ortak kart.
```
<!-- /meta -->

**Ürün inceleme notu / Review Notes**

<!-- meta:product.pack.all.reviewNote -->
(1011/4000)

```
Non-consumable, one-time purchase. Product ID: pack.all

Where to find it: launch the app, "My cards" > gear icon (Settings) > Purchases > "Packs" > "All in one" > "Get all packs". No account or sign-in is needed to buy.

What it unlocks: all three paid theme packs (Goals, New Year, Valentine's Day); the Ramadan and Easter themes are free for everyone; it also lets the owner keep one more shared card of each kind open, in a pack look (the free version keeps one shared card open in total; this extra does not grow with more packs).

Ads: a pack does not remove ads; the Packs screen says so next to the buy button. Only Ikimo Plus removes the banner. Optional rewarded videos are always started by the user and never shown automatically.

"Restore purchases" is on the Packs screen, the Plus screen and in Settings. After purchase the pack is shown as owned. An active Ikimo Plus subscription also opens every pack (shown as "Plus" on the Packs screen); a pack bought separately stays owned after Plus ends.
```
<!-- /meta -->

### `plus.monthly`

**Görünen ad / Display Name (English (U.S.))**

<!-- meta:product.plus.monthly.en.name -->
(18/30)

```
Ikimo Plus Monthly
```
<!-- /meta -->

**Açıklama / Description (English (U.S.))**

<!-- meta:product.plus.monthly.en.description -->
(40/45)

```
Unlimited cards, all packs. Removes ads.
```
<!-- /meta -->

**Görünen ad / Display Name (Türkçe)**

<!-- meta:product.plus.monthly.tr.name -->
(16/30)

```
Ikimo Plus Aylık
```
<!-- /meta -->

**Açıklama / Description (Türkçe)**

<!-- meta:product.plus.monthly.tr.description -->
(39/45)

```
Sınırsız kart, tüm paketler, reklamsız.
```
<!-- /meta -->

**Ürün inceleme notu / Review Notes**

<!-- meta:product.plus.monthly.reviewNote -->
(1009/4000)

```
Auto-renewable subscription. Product ID: plus.monthly

Where to find it: launch the app, "My cards" > gear icon (Settings) > Purchases > "Ikimo Plus". No account or sign-in is needed to buy.

What it unlocks: Ikimo Plus for one month: unlimited cards, unlimited shared and weekly cards, groups larger than two (up to 8 people on a card), every paid theme pack (Goals, New Year, Valentine's Day) and no ads while the subscription is active; packs bought separately stay owned forever.

Ads: an active Ikimo Plus subscription removes the banner at the bottom of the "My cards" list; when Plus ends the banner returns. Optional rewarded videos are always started by the user and never shown automatically.

The Plus screen shows a Free / With a pack / Plus comparison table, price, period, renewal terms, links to the Terms of Use and Privacy Policy, "Restore purchases" and "Manage subscription". Monthly and yearly are in the same subscription group. People invited to a shared card never need Plus to join it.
```
<!-- /meta -->

### `plus.yearly`

**Görünen ad / Display Name (English (U.S.))**

<!-- meta:product.plus.yearly.en.name -->
(17/30)

```
Ikimo Plus Yearly
```
<!-- /meta -->

**Açıklama / Description (English (U.S.))**

<!-- meta:product.plus.yearly.en.description -->
(40/45)

```
Unlimited cards, all packs. Removes ads.
```
<!-- /meta -->

**Görünen ad / Display Name (Türkçe)**

<!-- meta:product.plus.yearly.tr.name -->
(17/30)

```
Ikimo Plus Yıllık
```
<!-- /meta -->

**Açıklama / Description (Türkçe)**

<!-- meta:product.plus.yearly.tr.description -->
(39/45)

```
Sınırsız kart, tüm paketler, reklamsız.
```
<!-- /meta -->

**Ürün inceleme notu / Review Notes**

<!-- meta:product.plus.yearly.reviewNote -->
(1007/4000)

```
Auto-renewable subscription. Product ID: plus.yearly

Where to find it: launch the app, "My cards" > gear icon (Settings) > Purchases > "Ikimo Plus". No account or sign-in is needed to buy.

What it unlocks: Ikimo Plus for one year: unlimited cards, unlimited shared and weekly cards, groups larger than two (up to 8 people on a card), every paid theme pack (Goals, New Year, Valentine's Day) and no ads while the subscription is active; packs bought separately stay owned forever.

Ads: an active Ikimo Plus subscription removes the banner at the bottom of the "My cards" list; when Plus ends the banner returns. Optional rewarded videos are always started by the user and never shown automatically.

The Plus screen shows a Free / With a pack / Plus comparison table, price, period, renewal terms, links to the Terms of Use and Privacy Policy, "Restore purchases" and "Manage subscription". Monthly and yearly are in the same subscription group. People invited to a shared card never need Plus to join it.
```
<!-- /meta -->


## 12. App Review bilgileri

| Alan | Değer |
|---|---|
| Sign-in required | **Hayır.** Giriş isteğe bağlı; iki rollü kart, aynı telefonda onay kartıyla ("With my kid") hesapsız denenir. |
| Contact first / last name | Serhat / Önal |
| Contact email | `serhaton@gmail.com` |
| Contact phone | Kendi numaran |
| Attachment | Gerçek iPhone'da çekilmiş ekran kaydı (aşağıya bak) |

**Notes** (rehberdeki dokuz başlık sırasıyla)

<!-- meta:review.notes -->
(3984/4000)

```
Ikimo turns a goal or to-do list into a punch card; a full card opens a reward. Alone or shared.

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
All art and sounds are original.
```
<!-- /meta -->

Yapıştırmadan önce:

- Cihaz satırı dolduruldu (iPhone 16 ve iPad Air 5, iOS/iPadOS 27.2.1; Pengolo ile aynı). Yeni bir cihazda denersen satırı `scripts/appstore/metadata.py` içinde güncelle.
- **Ekran kaydı:** temiz kurulumdan başla: dokunulan örnek kart, "Who will you fill it with?" sorusu, ilk kart, delme, dolan kart ve paylaşım; ortak kart oluşturma, giriş ekranı, ikinci telefonla katılma, yarım damganın tamamlanması; bildirim açıklaması ve izin penceresi; Packs, Plus ekranı ve "Restore purchases"; Settings › "Delete account". Kayıt eklenmeyecekse nota dokunmaya gerek yok (kayıttan söz edilmiyor).
- Nottaki arayüz yazılarını uygulamanın İngilizce arayüzüyle karşılaştır (ders A-18): "Who will you fill it with?", "New card", "Send the link", "I have an invite code", "With my kid", "On the same phone (for my kid)", "I did it", "Back up your cards", "Delete account", "Restore purchases", "Manage subscription", "Turn on iftar countdown", "Verify with your local timetable", "Show all packs", "Report a problem", "My cards". Biri farklıysa notu (`scripts/appstore/metadata.py` → `REVIEW_NOTES`) düzelt.
- 8. başlıktaki sayılar (`3 sessions`, `2 cards`, `7 days`, `48 hours`) `src/game/adPolicy.ts` ile aynı olmalı; `--check` bunu denetler (ders D-8).
- Diyanet erişimi kurulmadıysa 6. başlıktaki "Official prayer times…" satırını sil.
- Güncellemelerde 1. başlığın altına değişiklik listesi ve (doğruysa) "No new permissions, SDKs, purchases or external links." cümlesi yazılır.

## Mağaza dilleri (20 Aralık 2026)

Uygulama İngilizce ve Türkçe. Mağaza sayfası 11 yerelde: en-US, tr, es-ES, es-MX, de-DE, fr-FR, it, pt-BR, ru, ja, ko.
Ek dillerin metinleri `scripts/appstore/metadata/<dil>.json`; her açıklama uygulamanın İngilizce ve Türkçe olduğunu söyler.
es-MX alanının anahtar kelimeleri bilerek İngilizce (ABD mağazası o alanı da tarar). Ek dillerde ekran görüntüsü yüklenmedi;
App Store bu dillerde en-US görüntülerini gösterir. Site: her dilde ana sayfa (`scripts/site-i18n/`) ile destek, gizlilik,
koşullar ve hesap silme sayfaları var (`scripts/site-i18n/pages/`); çevirilerde İngilizce sürümün geçerli olduğu yazar.

Yükleme (derleme ve inceleme gönderimi yapmaz):

```bash
python3 scripts/appstore/metadata.py --upload            # 11 yerelin metni + inceleme notu
python3 scripts/appstore/metadata.py --upload-products   # 6 ürünün inceleme notu ve EN/TR ad/açıklaması
```
