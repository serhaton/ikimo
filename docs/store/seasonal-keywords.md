# Ikimo — sezonluk alt başlık ve anahtar kelime setleri

Sezon paketleri uygulamada bölgeye ve tarihe göre öne çıkar (`src/core/seasons.ts`, `seasons` tablosu). Mağaza sayfası da aynı takvimi izlerse arama görünürlüğü artar. Bu dosya her sezon için alt başlık, anahtar kelime ve Play kısa açıklama setlerini ve **hangi tarihte gönderilmeleri gerektiğini** verir. Metinler `scripts/appstore/metadata.py` → `SEASONAL` içinde durur; uzunlukları `--check` denetler. Uygulamanın adı sezonla değişmez.

Varsayılan (sezon dışı) set: [app-store.md](app-store.md) bölüm 2–3 ve [google-play.md](google-play.md) bölüm 3.

## Nasıl çalışır

- **App Store:** alt başlık ve anahtar kelimeler bir sürüme bağlıdır; değiştirmek için yeni bir sürüm (en az derleme numarası artmış bir güncelleme) incelemeden geçmelidir. Bu yüzden her set, pencerenin başlangıcından **yaklaşık bir hafta önce** gönderilir ve "Manually release" ile başlangıç günü yayınlanır. **Tanıtım metni (Promotional Text) incelemesiz, her an değiştirilebilir**; sezonun ilk günü o da güncellenir.
- **Google Play:** kısa açıklama Console'dan değiştirilir ve genellikle birkaç saat ile birkaç gün içinde yayına girer; başlangıçtan 3 gün önce gönder.
- Ekran görüntülerinde ve metinlerde fiyat, "indirim" ya da süreli kampanya iddiası olmaz.
- Sezon bitince varsayılan sete dönmek de bir gönderimdir; takvime o da yazılır.

## Hangi dilde hangi set

App Store'da yalnızca iki dil kaydı var: **English (U.S.)** ve **Türkçe**. Türkçe kaydı Türkiye mağazası görür; başka her mağaza İngilizce kaydı görür. Bu yüzden İngilizce set, Ramazan'ın öne çıktığı bölgeleri (Orta Doğu, Kuzey Afrika, Endonezya, Malezya, Pakistan) Avrupa ve Amerika'dan ayıramaz.

| Dil kaydı | Kimler görür | Yılbaşı | 14 Şubat | Ramazan | Paskalya |
|---|---|---|---|---|---|
| Türkçe (`tr`) | Türkiye | Evet | Evet | **Evet** | Hayır (bölgede öne çıkmıyor; varsayılan set) |
| English (U.S.) (`en-US`) | Diğer bütün mağazalar | Evet | Evet | Hayır (aşağıdaki seçeneğe bak) | **Evet** |
| English (U.K.) (`en-GB`), isteğe bağlı | Eklenirse: ABD ve Kanada dışındaki çoğu mağaza (Orta Doğu, Güney ve Güneydoğu Asya, Avrupa'da yerel dili olmayanlar) | en-US ile aynı | en-US ile aynı | **Evet** (Ramazan seti) | Ramazan bitince |

**İsteğe bağlı üçüncü kayıt:** App Store Connect'e English (U.K.) dili eklenirse (metinler en-US'in kopyası), Ramazan'ın İngilizce seti yalnızca o kayda yazılabilir; ABD mağazası en-US'te Paskalya'ya kadar varsayılan seti görmeye devam eder. Hangi mağazanın hangi dil kaydına düştüğü Apple'ın "App Store localizations" tablosundan **yayından önce doğrulanmalı**; bu belge yazılırken tablo denetlenemedi. Eklenmezse Ramazan İngilizce seti kullanılmaz; yalnızca İngilizce tanıtım metnine Ramazan cümlesi eklenir.

Google Play'de `en-US` ve `tr-TR` kayıtları vardır; aynı mantık geçerlidir (Play'de ülkeye özel "custom store listing" ile Ramazan seti yalnızca seçilen ülkelere gösterilebilir; isteğe bağlı).

## Takvim (2026–2027)

Pencereler uygulamadaki gömülü takvimle aynıdır: Yılbaşı 1 Aralık–15 Ocak; 14 Şubat 15 Ocak–14 Şubat; Ramazan 25 Ocak–bayramın sonu (beklenen başlangıç 8 Şubat 2027, bayram yaklaşık 10–12 Mart 2027); Paskalya 1–28 Mart (Paskalya 28 Mart 2027).

14 Şubat ile Ramazan pencereleri çakışır. Türkçe kayıtta 14 Şubat seti 14 Şubat'a kadar kalır (anahtar kelimelerinde `ramazan` ve `iftar` vardır), ertesi gün Ramazan setine geçilir.

| Yayın günü | App Store'a gönder (en geç) | Play'e gönder | Türkçe | English (U.S.) | English (U.K.), eklendiyse |
|---|---|---|---|---|---|
| 1 Aralık 2026 | 24 Kasım 2026 | 28 Kasım 2026 | Yılbaşı | Yılbaşı | Yılbaşı |
| 15 Ocak 2027 | 8 Ocak 2027 | 12 Ocak 2027 | 14 Şubat | 14 Şubat | 14 Şubat |
| 15 Şubat 2027 | 8 Şubat 2027 | 12 Şubat 2027 | Ramazan | Varsayılan | Ramazan |
| 1 Mart 2027 | 22 Şubat 2027 | 26 Şubat 2027 | (Ramazan sürer) | Paskalya | (Ramazan sürer) |
| 13 Mart 2027 (bayramın ertesi) | 6 Mart 2027 | 10 Mart 2027 | Varsayılan | (Paskalya sürer) | Paskalya |
| 29 Mart 2027 | 22 Mart 2027 | 26 Mart 2027 | Varsayılan | Varsayılan | Varsayılan |

İlk sürüm 1 Aralık 2026'dan sonra yayınlanacağı için ilk satırın tarihi geçmiş olabilir: uygulama 15 Ocak'tan önce çıkarsa ilk sürüm doğrudan Yılbaşı setiyle, sonra çıkarsa o günün setiyle gönderilir.

Ramazan tarihleri hilalin görülmesine göre bir gün oynayabilir; Ramazan'dan çıkış gönderimini bayram ilan edildikten sonra kesinleştir. Sonraki yıllar için tarihleri `seasons` tablosuyla birlikte güncelle.

## Yılbaşı

### English (U.S.)

Alt başlık / Subtitle

<!-- meta:season.newyear.en.subtitle -->
(24/30)

```
2027 goals bingo for two
```
<!-- /meta -->

Anahtar kelimeler / Keywords

<!-- meta:season.newyear.en.keywords -->
(99/100)

```
resolution,new year,habit,tracker,couple,stamp,reward,vision board,widget,todo,partner,list,planner
```
<!-- /meta -->

Google Play kısa açıklama / Short description

<!-- meta:season.newyear.en.playShort -->
(75/80)

```
Your 2027 goals as a bingo card. Fill it alone or together, stamp by stamp.
```
<!-- /meta -->

### Türkçe

Alt başlık / Subtitle

<!-- meta:season.newyear.tr.subtitle -->
(28/30)

```
2027 hedef bingosu, birlikte
```
<!-- /meta -->

Anahtar kelimeler / Keywords

<!-- meta:season.newyear.tr.keywords -->
(90/100)

```
yılbaşı,yeni yıl,hedefler,karar,alışkanlık,çift,sevgili,ödül,liste,widget,plan,takip,delgi
```
<!-- /meta -->

Google Play kısa açıklama / Short description

<!-- meta:season.newyear.tr.playShort -->
(78/80)

```
2027 hedeflerin bingo kartında. Tek başına ya da birlikte, damga damga doldur.
```
<!-- /meta -->

Tanıtım metni önerisi (incelemesiz değişir) · EN: `Put your 2027 goals on a bingo card and fill it with someone. 25 squares, one year, half a stamp each.` · TR: `2027 hedeflerini bir bingo kartına yaz ve biriyle birlikte doldur. 25 kare, bir yıl, herkese yarım damga.`

## 14 Şubat

### English (U.S.)

Alt başlık / Subtitle

<!-- meta:season.valentine.en.subtitle -->
(29/30)

```
14 things for Valentine's Day
```
<!-- /meta -->

Anahtar kelimeler / Keywords

<!-- meta:season.valentine.en.keywords -->
(95/100)

```
couple,love,date ideas,gift,coupon,heart,partner,relationship,bucket list,stamp,widget,romantic
```
<!-- /meta -->

Google Play kısa açıklama / Short description

<!-- meta:season.valentine.en.playShort -->
(80/80)

```
14 things to do before Valentine's Day. One card, two phones, half a heart each.
```
<!-- /meta -->

### Türkçe

Alt başlık / Subtitle

<!-- meta:season.valentine.tr.subtitle -->
(27/30)

```
14 Şubat'a 14 şey, birlikte
```
<!-- /meta -->

Anahtar kelimeler / Keywords

<!-- meta:season.valentine.tr.keywords -->
(95/100)

```
sevgililer günü,sevgili,çift,aşk,hediye,kupon,kalp,ilişki,sürpriz,romantik,ramazan,iftar,widget
```
<!-- /meta -->

Google Play kısa açıklama / Short description

<!-- meta:season.valentine.tr.playShort -->
(77/80)

```
14 Şubat'a kadar yapılacak 14 şey. Tek kart, iki telefon, herkese yarım kalp.
```
<!-- /meta -->

Tanıtım metni önerisi · EN: `14 things to do together before Valentine's Day. Each stamp is two halves of a heart: one is yours, one is theirs.` · TR: `14 Şubat'a kadar birlikte yapılacak 14 şey. Her damga bir kalbin iki yarısı: biri senin, biri onun.`

## Ramazan

Türkçe kayıtta ve (eklendiyse) English (U.K.) kaydında kullanılır. Ramazan temalı mağaza görsellerinde reklam, fiyat ya da "seri/ceza" dili olmaz; iftar sayacı görseli kullanılırsa altında "Yerel takviminle doğrula" notu görünmelidir.

### Türkçe

Alt başlık / Subtitle

<!-- meta:season.ramadan.tr.subtitle -->
(21/30)

```
Ramazan için 30 hilal
```
<!-- /meta -->

Anahtar kelimeler / Keywords

<!-- meta:season.ramadan.tr.keywords -->
(89/100)

```
iftar,oruç,sahur,aile,bayram,sayaç,takvim,çetele,alışkanlık,widget,teravih,takip,imsakiye
```
<!-- /meta -->

Google Play kısa açıklama / Short description

<!-- meta:season.ramadan.tr.playShort -->
(61/80)

```
Bütün aile için 30 hilalli Ramazan kartı. Seri yok, ceza yok.
```
<!-- /meta -->

### English (U.K., isteğe bağlı)

Alt başlık / Subtitle

<!-- meta:season.ramadan.en.subtitle -->
(24/30)

```
30 crescents for Ramadan
```
<!-- /meta -->

Anahtar kelimeler / Keywords

<!-- meta:season.ramadan.en.keywords -->
(91/100)

```
iftar,fasting,family,tracker,eid,suhoor,muslim,calendar,countdown,habit,stamp,widget,kareem
```
<!-- /meta -->

Google Play kısa açıklama / Short description

<!-- meta:season.ramadan.en.playShort -->
(74/80)

```
A 30-crescent Ramadan card for the whole family. No streaks, no penalties.
```
<!-- /meta -->

Tanıtım metni önerisi · TR: `Ramazan için 30 hilalli kart: herkesin kendi satırı var, seri yok, ceza yok. Tutulamayan gün boş kalır.` · EN: `A 30-crescent card for Ramadan with a row for everyone in the family. No streaks, no penalties.`

## Paskalya

Yalnızca İngilizce kayıtlarda kullanılır (Avrupa ve Amerika). Türkçe kayıt varsayılan sette kalır.

### English (U.S.)

Alt başlık / Subtitle

<!-- meta:season.easter.en.subtitle -->
(26/30)

```
Easter egg countdown cards
```
<!-- /meta -->

Anahtar kelimeler / Keywords

<!-- meta:season.easter.en.keywords -->
(90/100)

```
family,chores,spring,hunt,bunny,reward,chart,stamp,coupon,habit,tracker,widget,lent,couple
```
<!-- /meta -->

Google Play kısa açıklama / Short description

<!-- meta:season.easter.en.playShort -->
(78/80)

```
Count down to Easter one egg at a time, and share chore cards with the family.
```
<!-- /meta -->

Tanıtım metni önerisi · EN: `Count down to Easter one egg at a time: 14 eggs, one card, and a chore card the whole family can stamp.`
