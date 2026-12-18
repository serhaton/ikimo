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
| Yetkiler (capabilities) | Sign in with Apple, Push Notifications, Associated Domains (`applinks:serhaton.com`), App Groups (`group.com.serhatonal.ikimo`) |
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
(95/100)

```
couple,habit,tracker,bingo,stamp,reward,roommate,family,coupon,widget,todo,partner,ramadan,list
```
<!-- /meta -->

**Türkçe**

<!-- meta:tr.keywords -->
(97/100)

```
çift,sevgili,alışkanlık,bingo,ödül,ev arkadaşı,aile,kupon,widget,yapılacaklar,ramazan,liste,delgi
```
<!-- /meta -->

## 4. Açıklama

Abonelik koşulları ve iki bağlantı (kullanım koşulları, gizlilik) açıklamanın sonunda durur; kendiliğinden yenilenen abonelik satan uygulamalarda zorunludur (3.1.2).

**English (U.S.)**

<!-- meta:en.description -->
(2816/4000)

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
Ikimo Plus is an optional auto-renewable subscription, monthly or yearly: unlimited cards, unlimited shared and weekly cards, and groups larger than two. Payment is charged to your store account at confirmation. The subscription renews automatically unless it is cancelled at least 24 hours before the end of the current period. You can manage or cancel it in your store account settings.

Terms of use: https://serhaton.com/ikimo/en/terms.html
Privacy policy: https://serhaton.com/ikimo/en/privacy.html
```
<!-- /meta -->

**Türkçe**

<!-- meta:tr.description -->
(2819/4000)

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
Ikimo Plus isteğe bağlı, kendiliğinden yenilenen bir aboneliktir (aylık ya da yıllık): sınırsız kart, sınırsız ortak ve haftalık kart, ikiden büyük gruplar. Ödeme, onayladığında mağaza hesabından alınır. Abonelik, dönem bitmeden en az 24 saat önce iptal edilmezse kendiliğinden yenilenir. Mağaza hesabının ayarlarından yönetebilir ya da iptal edebilirsin.

Kullanım koşulları: https://serhaton.com/ikimo/tr/terms.html
Gizlilik politikası: https://serhaton.com/ikimo/tr/privacy.html
```
<!-- /meta -->

## 5. Yenilikler (What's New)

**English (U.S.)**

<!-- meta:en.whatsNew -->
(14/4000)

```
First release.
```
<!-- /meta -->

**Türkçe**

<!-- meta:tr.whatsNew -->
(10/4000)

```
İlk sürüm.
```
<!-- /meta -->

## 6. Adresler

| Alan | English (U.S.) | Türkçe |
|---|---|---|
| Support URL | `https://serhaton.com/ikimo/en/support.html` | `https://serhaton.com/ikimo/tr/support.html` |
| Marketing URL | `https://serhaton.com/ikimo/en/` | `https://serhaton.com/ikimo/tr/` |
| Privacy Policy URL | `https://serhaton.com/ikimo/en/privacy.html` | `https://serhaton.com/ikimo/tr/privacy.html` |
| Terms of Use (EULA) | `https://serhaton.com/ikimo/en/terms.html` | `https://serhaton.com/ikimo/tr/terms.html` |
| Hesap silme | `https://serhaton.com/ikimo/en/account-deletion.html` | `https://serhaton.com/ikimo/tr/account-deletion.html` |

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
| Sign-in required | Hayır (isteğe bağlı; demo eş ikinci hesap gerektirmez) |

## 11. Uygulama içi satın alımlar ve abonelikler

| Ürün kimliği | Tür | Not |
|---|---|---|
| `pack.goals` | Non-Consumable | Hedefler paketi |
| `pack.newyear` | Non-Consumable | Yılbaşı paketi |
| `pack.valentine` | Non-Consumable | 14 Şubat paketi |
| `pack.ramadan` | Non-Consumable | Ramazan paketi |
| `pack.easter` | Non-Consumable | Paskalya paketi |
| `pack.all` | Non-Consumable | Beş paketin hepsi |
| `plus.monthly` | Auto-Renewable Subscription, 1 ay | Abonelik grubu: `Ikimo Plus` |
| `plus.yearly` | Auto-Renewable Subscription, 1 yıl | Aynı grup; grupta yıllık üstte (level 1), aylık altta olsun ki geçişler yükseltme sayılsın |

Kurallar:

- Ürün kimlikleri uygulamadaki yazımla aynı olmalı (`src/data/products.ts`); Apple kimliği sonradan değiştirtmez.
- **Herhangi bir satın alma banner'ı kalıcı olarak kaldırır**; her ürün açıklaması bunu söyler (ders E-6). İsteğe bağlı ödüllü videolar kalır.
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
(40/45)

```
Goals theme and bolt stamp. Removes ads.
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
Hedefler teması. Reklamları kalıcı kaldırır.
```
<!-- /meta -->

**Ürün inceleme notu / Review Notes**

<!-- meta:product.pack.goals.reviewNote -->
(649/4000)

```
Non-consumable, one-time purchase. Product ID: pack.goals

Where to find it: launch the app, Packs tab > tap the pack > the buy button on the pack screen. No account or sign-in is needed to buy.

What it unlocks: the neon Goals theme, the bolt stamp shape, three ready-made cards (workout, reading, water) and the matching widget look.

Ads: any purchase removes the banner at the bottom of the "My cards" list permanently. Optional rewarded videos stay available; they are always started by the user and never shown automatically.

"Restore purchases" is on the Packs tab, the Plus screen and in Settings. After purchase the pack is shown as owned.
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
(38/45)

```
New Year theme and bingo. Removes ads.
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
Yılbaşı teması. Reklamları kalıcı kaldırır.
```
<!-- /meta -->

**Ürün inceleme notu / Review Notes**

<!-- meta:product.pack.newyear.reviewNote -->
(655/4000)

```
Non-consumable, one-time purchase. Product ID: pack.newyear

Where to find it: launch the app, Packs tab > tap the pack > the buy button on the pack screen. No account or sign-in is needed to buy.

What it unlocks: the New Year theme, the star stamp shape, a ready-made year bingo card with 25 editable goals and a New Year countdown widget.

Ads: any purchase removes the banner at the bottom of the "My cards" list permanently. Optional rewarded videos stay available; they are always started by the user and never shown automatically.

"Restore purchases" is on the Packs tab, the Plus screen and in Settings. After purchase the pack is shown as owned.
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
(39/45)

```
Half-heart stamps for two. Removes ads.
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
14 Şubat teması. Reklamları kalıcı kaldırır.
```
<!-- /meta -->

**Ürün inceleme notu / Review Notes**

<!-- meta:product.pack.valentine.reviewNote -->
(660/4000)

```
Non-consumable, one-time purchase. Product ID: pack.valentine

Where to find it: launch the app, Packs tab > tap the pack > the buy button on the pack screen. No account or sign-in is needed to buy.

What it unlocks: the Valentine's theme, the half-heart stamp shape, a ready-made card for two with 14 editable tasks and the matching widget look.

Ads: any purchase removes the banner at the bottom of the "My cards" list permanently. Optional rewarded videos stay available; they are always started by the user and never shown automatically.

"Restore purchases" is on the Packs tab, the Plus screen and in Settings. After purchase the pack is shown as owned.
```
<!-- /meta -->

### `pack.ramadan`

**Görünen ad / Display Name (English (U.S.))**

<!-- meta:product.pack.ramadan.en.name -->
(12/30)

```
Ramadan Pack
```
<!-- /meta -->

**Açıklama / Description (English (U.S.))**

<!-- meta:product.pack.ramadan.en.description -->
(39/45)

```
30 crescents, family rows. Removes ads.
```
<!-- /meta -->

**Görünen ad / Display Name (Türkçe)**

<!-- meta:product.pack.ramadan.tr.name -->
(14/30)

```
Ramazan Paketi
```
<!-- /meta -->

**Açıklama / Description (Türkçe)**

<!-- meta:product.pack.ramadan.tr.description -->
(43/45)

```
Ramazan teması. Reklamları kalıcı kaldırır.
```
<!-- /meta -->

**Ürün inceleme notu / Review Notes**

<!-- meta:product.pack.ramadan.reviewNote -->
(692/4000)

```
Non-consumable, one-time purchase. Product ID: pack.ramadan

Where to find it: launch the app, Packs tab > tap the pack > the buy button on the pack screen. No account or sign-in is needed to buy.

What it unlocks: the Ramadan theme, the crescent stamp shape, a 30-crescent card with family rows, and an optional iftar countdown (asks for location only if the user turns it on).

Ads: any purchase removes the banner at the bottom of the "My cards" list permanently. Optional rewarded videos stay available; they are always started by the user and never shown automatically.

"Restore purchases" is on the Packs tab, the Plus screen and in Settings. After purchase the pack is shown as owned.
```
<!-- /meta -->

### `pack.easter`

**Görünen ad / Display Name (English (U.S.))**

<!-- meta:product.pack.easter.en.name -->
(11/30)

```
Easter Pack
```
<!-- /meta -->

**Açıklama / Description (English (U.S.))**

<!-- meta:product.pack.easter.en.description -->
(41/45)

```
Easter theme and egg stamps. Removes ads.
```
<!-- /meta -->

**Görünen ad / Display Name (Türkçe)**

<!-- meta:product.pack.easter.tr.name -->
(15/30)

```
Paskalya Paketi
```
<!-- /meta -->

**Açıklama / Description (Türkçe)**

<!-- meta:product.pack.easter.tr.description -->
(44/45)

```
Paskalya teması. Reklamları kalıcı kaldırır.
```
<!-- /meta -->

**Ürün inceleme notu / Review Notes**

<!-- meta:product.pack.easter.reviewNote -->
(618/4000)

```
Non-consumable, one-time purchase. Product ID: pack.easter

Where to find it: launch the app, Packs tab > tap the pack > the buy button on the pack screen. No account or sign-in is needed to buy.

What it unlocks: the Easter theme, the egg stamp shape, a 14-egg countdown card and a family approval card.

Ads: any purchase removes the banner at the bottom of the "My cards" list permanently. Optional rewarded videos stay available; they are always started by the user and never shown automatically.

"Restore purchases" is on the Packs tab, the Plus screen and in Settings. After purchase the pack is shown as owned.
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
(38/45)

```
Every theme pack at once. Removes ads.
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
Bütün temalar. Reklamları kalıcı kaldırır.
```
<!-- /meta -->

**Ürün inceleme notu / Review Notes**

<!-- meta:product.pack.all.reviewNote -->
(573/4000)

```
Non-consumable, one-time purchase. Product ID: pack.all

Where to find it: launch the app, Packs tab > "All in one" at the top. No account or sign-in is needed to buy.

What it unlocks: all five theme packs (Goals, New Year, Valentine's Day, Ramadan, Easter).

Ads: any purchase removes the banner at the bottom of the "My cards" list permanently. Optional rewarded videos stay available; they are always started by the user and never shown automatically.

"Restore purchases" is on the Packs tab, the Plus screen and in Settings. After purchase the pack is shown as owned.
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
Unlimited cards and groups. Removes ads.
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
(42/45)

```
Sınırsız kart. Reklamları kalıcı kaldırır.
```
<!-- /meta -->

**Ürün inceleme notu / Review Notes**

<!-- meta:product.plus.monthly.reviewNote -->
(766/4000)

```
Auto-renewable subscription. Product ID: plus.monthly

Where to find it: launch the app, Packs tab > "Ikimo Plus" (also Settings > "Ikimo Plus"). No account or sign-in is needed to buy.

What it unlocks: Ikimo Plus for one month: unlimited cards, unlimited shared and weekly cards, and groups larger than two.

Ads: any purchase removes the banner at the bottom of the "My cards" list permanently. Optional rewarded videos stay available; they are always started by the user and never shown automatically.

The Plus screen shows price, period, renewal terms, links to the Terms of Use and Privacy Policy, "Restore purchases" and "Manage subscription". Monthly and yearly are in the same subscription group. People invited to a shared card never need Plus to join it.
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
Unlimited cards and groups. Removes ads.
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
(42/45)

```
Sınırsız kart. Reklamları kalıcı kaldırır.
```
<!-- /meta -->

**Ürün inceleme notu / Review Notes**

<!-- meta:product.plus.yearly.reviewNote -->
(764/4000)

```
Auto-renewable subscription. Product ID: plus.yearly

Where to find it: launch the app, Packs tab > "Ikimo Plus" (also Settings > "Ikimo Plus"). No account or sign-in is needed to buy.

What it unlocks: Ikimo Plus for one year: unlimited cards, unlimited shared and weekly cards, and groups larger than two.

Ads: any purchase removes the banner at the bottom of the "My cards" list permanently. Optional rewarded videos stay available; they are always started by the user and never shown automatically.

The Plus screen shows price, period, renewal terms, links to the Terms of Use and Privacy Policy, "Restore purchases" and "Manage subscription". Monthly and yearly are in the same subscription group. People invited to a shared card never need Plus to join it.
```
<!-- /meta -->


## 12. App Review bilgileri

| Alan | Değer |
|---|---|
| Sign-in required | **Hayır.** Giriş isteğe bağlı; ortak kart demo eşle ikinci hesap olmadan denenir. |
| Contact first / last name | Serhat / Önal |
| Contact email | `serhaton@gmail.com` |
| Contact phone | Kendi numaran |
| Attachment | Gerçek iPhone'da çekilmiş ekran kaydı (aşağıya bak) |

**Notes** (rehberdeki dokuz başlık sırasıyla)

<!-- meta:review.notes -->
(3897/3900)

```
Ikimo turns a goal or a to-do list into a punch card: each finished task is a stamp, and a full card opens a reward. Cards work alone or shared.

1. WHAT CHANGED
First release (1.0.0).

2. WHAT THE APP IS
A lifestyle app for a general audience. Not directed at children under 13; not in the Kids category.

3. ACCOUNT
No account is needed to review the app. Sign-in (Apple or Google) is optional and asked only when a card is shared, when joining a card, or from Settings > "Back up your cards"; it keeps a shared card in sync on two phones. Everything else works without it.
To try a shared card without a second account: create a shared card and tap "Try with a demo partner" on the invite screen. A simulated partner, labelled "demo" and running only on this device, fills its half of the stamps.
Account deletion: Settings > "Delete account". Web: https://serhaton.com/ikimo/en/account-deletion.html

4. HOW TO USE IT
First launch shows a sample card, asks "Who will you fill it with?" and prepares a first card. Tap a hole to punch it. A full card opens the reward.
Card for two: each stamp is two halves, one per person. "Send the link" shares a link and a 6-character code; the other person opens it or uses "I have an invite code".
Approval card: one person taps "I did it", the other approves. On one device, the parent approves after a simple addition question; no account is created for the child.
Packs tab: theme packs (one-time) and Ikimo Plus (monthly or yearly). "Restore purchases" and "Manage subscription" are on the Plus screen and in Settings.

5. TESTED ON
[DEVICES AND OS VERSIONS]

6. EXTERNAL SERVICES
- Supabase (database, sign-in; EU): only for signed-in users.
- Sign in with Apple, Google Sign-In, Apple push.
- StoreKit: 6 non-consumables, 2 subscriptions.
- Google AdMob with Google's consent form (UMP).
- Official prayer times of Türkiye (Diyanet), via our server: only with the iftar countdown on.
- Firebase Analytics: anonymous usage events.
No chat, public content or AI.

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

The Home Screen name is "Ikimo", the first word of the store name.
```
<!-- /meta -->

Yapıştırmadan önce:

- `[DEVICES AND OS VERSIONS]` satırını gerçekten denediğin cihazlarla değiştir (örnek: `Devices: iPhone 16, iOS 27.2; iPad Air (5th generation), iPadOS 27.2.`). Değiştirdikten sonra uzunluk 4000'in altında kalmalı.
- **Ekran kaydı:** temiz kurulumdan başla: dokunulan örnek kart, "Who will you fill it with?" sorusu, ilk kart, delme, dolan kart ve paylaşım; ortak kart oluşturma, giriş ekranı, "Try with a demo partner", yarım damganın tamamlanması; bildirim açıklaması ve izin penceresi; Packs, Plus ekranı ve "Restore purchases"; Settings › "Delete account". Kayıt eklenmeyecekse nota dokunmaya gerek yok (kayıttan söz edilmiyor).
- Nottaki arayüz yazılarını uygulamanın İngilizce arayüzüyle karşılaştır (ders A-18): "Who will you fill it with?", "New card", "Send the link", "I have an invite code", "Try with a demo partner", "I did it", "Back up your cards", "Delete account", "Restore purchases", "Manage subscription", "Turn on iftar countdown", "Verify with your local timetable", "Show all packs", "Report a problem", "My cards". Biri farklıysa notu (`scripts/appstore/metadata.py` → `REVIEW_NOTES`) düzelt.
- 8. başlıktaki sayılar (`3 sessions`, `2 cards`, `7 days`, `48 hours`) `src/game/adPolicy.ts` ile aynı olmalı; `--check` bunu denetler (ders D-8).
- Diyanet erişimi kurulmadıysa 6. başlıktaki "Official prayer times…" satırını sil.
- Güncellemelerde 1. başlığın altına değişiklik listesi ve (doğruysa) "No new permissions, SDKs, purchases or external links." cümlesi yazılır.
