# Ikimo — Credits / Emeği geçenler

Ikimo is designed and developed by Serhat Önal. © 2026 Serhat Önal.

Ikimo'yu Serhat Önal tasarladı ve geliştirdi. © 2026 Serhat Önal.

## Fonts

Yazı tipleri. Both families are embedded in the app through the `@expo-google-fonts` packages and are also loaded from Google Fonts on the website. İki aile de uygulamaya `@expo-google-fonts` paketleriyle gömülüdür; site aynı aileleri Google Fonts'tan yükler.

| Font | Used for / Kullanım | Authors / Tasarımcılar | Licence / Lisans | Package / Paket |
|---|---|---|---|---|
| **Bricolage Grotesque** (500, 700, 800) | Headings and body text / Başlıklar ve gövde metni | Mathieu Triay (The Bricolage Grotesque Project Authors) | SIL Open Font License 1.1 | `@expo-google-fonts/bricolage-grotesque` |
| **DM Mono** (400, 500) | Labels, counters, invite codes / Etiketler, sayaçlar, davet kodları | Colophon Foundry (The DM Mono Project Authors) | SIL Open Font License 1.1 | `@expo-google-fonts/dm-mono` |

The font files are distributed unmodified. The full licence text ships with each package (`LICENSE_FONT`) and is available at <https://openfontlicense.org>. The packages' own wrapper code is MIT-licensed.

Yazı tipi dosyaları değiştirilmeden dağıtılır. Lisans metni her paketin içindeki `LICENSE_FONT` dosyasındadır; paketlerin sarmalayıcı kodu MIT lisanslıdır.

## Sounds

Sesler.

The punch sound and every other sound effect in Ikimo are original. They are synthesised procedurally by `scripts/generate-sounds.mjs` in this repository; no third-party recordings or samples are used, so no external licence applies.

Delme sesi ve Ikimo'daki diğer bütün ses efektleri özgündür. Bu depodaki `scripts/generate-sounds.mjs` betiğiyle yordamsal olarak sentezlenir; üçüncü taraf kayıt ya da örnek (sample) kullanılmamıştır.

## Art

Çizimler.

The cards, stamp shapes (hole, bolt, star, half heart, crescent, egg), icons, the app icon and the store artwork are original work created for this app and drawn in code (vector shapes). No third-party artwork, stock images or brand logos are used; the Apple and Google sign-in buttons are the systems' own components.

Kartlar, damga şekilleri (delik, şimşek, yıldız, yarım kalp, hilal, yumurta), simgeler, uygulama ikonu ve mağaza görselleri bu uygulama için üretilmiş özgün çalışmalardır ve kodla (vektör şekillerle) çizilir. Üçüncü taraf çizim, stok görsel ya da marka logosu kullanılmamıştır; Apple ve Google giriş düğmeleri sistemlerin kendi bileşenleridir.

## Prayer times

Vakit hesabı.

| Source / Kaynak | Used for / Kullanım | Licence / Lisans |
|---|---|---|
| **adhan-js** (`adhan`, Batoul Apps) | On-device calculation of the iftar (maghrib) time, with the calculation method chosen per country / İftar (akşam) vaktinin cihazda hesaplanması; yöntem ülkeye göre seçilir | MIT |
| **Diyanet İşleri Başkanlığı** prayer times service / namaz vakitleri servisi | Official times for Türkiye, when access is configured; queried through our server and cached per district / Erişim tanımlıysa Türkiye için resmî vakitler; sunucumuz üzerinden sorgulanır ve ilçe bazında önbelleğe alınır | Diyanet'in kullanım koşulları / per Diyanet's terms of use |

The iftar countdown always shows its source and method and the note "Verify with your local timetable". İftar sayacı her zaman kaynağını ve yöntemini ve "Yerel takviminle doğrula" notunu gösterir.

## Data

Veri.

| Data / Veri | Source / Kaynak | Note / Not |
|---|---|---|
| Provinces and districts of Türkiye (`src/data/tr-places.json`) / Türkiye il ve ilçe listesi | [turkiyeapi.dev](https://turkiyeapi.dev) (open data; province coordinates and district names) | Used for manual place selection when location permission is not given / Konum izni verilmediğinde elle yer seçimi için |

## Libraries

Kütüphaneler. The app is built with open-source software; the main packages and their licences / Uygulama açık kaynak yazılımlarla yapılmıştır; başlıca paketler ve lisansları:

| Package / Paket | Licence / Lisans |
|---|---|
| Expo SDK and Expo modules (`expo`, `expo-router`, `expo-audio`, `expo-haptics`, `expo-localization`, `expo-notifications`, `expo-widgets`, `@expo/ui`, `expo-location`, `expo-sharing`, `expo-secure-store`, `expo-store-review`, `expo-apple-authentication`, `expo-tracking-transparency`, …) | MIT |
| React, React Native | MIT |
| `react-native-reanimated`, `react-native-worklets`, `react-native-gesture-handler` | MIT |
| `react-native-svg`, `react-native-safe-area-context`, `react-native-screens`, `react-native-view-shot` | MIT |
| `react-native-mmkv`, `react-native-nitro-modules` | MIT |
| `zustand` | MIT |
| `@supabase/supabase-js` | MIT |
| `expo-iap` | MIT |
| `@react-native-google-signin/google-signin` | MIT |
| `react-native-google-mobile-ads` | Apache-2.0 (the Google Mobile Ads SDK itself is distributed under Google's terms / Google Mobile Ads SDK'sı Google'ın kendi koşullarıyla dağıtılır) |
| `adhan` | MIT |

Licences were read from each package's `package.json` at the installed version; re-check when upgrading. Lisanslar kurulu sürümlerin `package.json` dosyalarından okunmuştur; yükseltmede yeniden bakılır.

## Services

Hizmetler: Supabase (database, authentication, server functions; EU region), Apple (Sign in with Apple, StoreKit, APNs), Google (Sign-In, Play Billing, Firebase Cloud Messaging, AdMob). Trademarks belong to their owners. Markalar sahiplerine aittir.
