# İnceleme derslerinin Ikimo'ya uygulanışı

Önceki oyunun mağaza incelemelerinden çıkan dersler (A: App Store retleri, B: yükleme ve imza, C: Google Play, D: reklam, E: satın alma, H: derleme, I: mağaza metinleri) burada Ikimo'daki karşılığıyla ve **denetim komutuyla** duruyor. F (Game Center) ve G (iCloud) bölümleri Ikimo'da yok: oyun servisi ve iCloud kullanılmıyor.

Komutlar depo kökünden çalışır. "Mağaza prebuild'i": `IKIMO_RELEASE=1 npx expo prebuild --platform ios --no-install --clean`.

## A. App Store ret sebepleri

| Ders | Ikimo'da | Denetim |
|---|---|---|
| A-1 Arka plan kipi | Ses, konum ve `fetch` kipi yok; yalnızca `remote-notification` (uygulama bildirimle uyanır, `src/services/background.ts`). | `/usr/libexec/PlistBuddy -c "Print :UIBackgroundModes" ios/Ikimo/Info.plist` → yalnızca `remote-notification` |
| A-2 İzin metinleri | Yalnızca iki metin: uygulama açıkken konum (iftar) ve izleme (reklam). Geliştirme istemcisinin "yerel ağ" metni mağaza derlemesinde çıkarılır. | Mağaza prebuild'i, sonra `grep UsageDescription ios/Ikimo/Info.plist` → iki satır |
| A-2 İki dilde | İzin metinleri TR ve EN. | `cat ios/Ikimo/Supporting/tr.lproj/InfoPlist.strings` |
| A-3 Ad uyumu | Cihazdaki ad "Ikimo"; mağaza adı "Ikimo: …" ile başlar. | `grep -n '"name"' app.json`; `python3 scripts/appstore/metadata.py --check` |
| A-4 Çocuk kategorisi | Kategori Yaşam Tarzı / Verimlilik; çocuk kategorisi seçilmez. Tek cihaz kipinde çocuğa hesap açılmaz, onay ebeveyn kapısının arkasında. | `docs/store/app-store.md`; `grep -n parentGate src/screens/CardScreen.tsx` |
| A-5 Bilgi talebi | İnceleme notu soruları baştan yanıtlar (giriş neden var, hesapsız deneme, satın almalar, reklam, konum). | `python3 scripts/appstore/metadata.py --check` |
| A-6 Tepkisiz düğme | Ödüllü reklam düğmesi reklam yokken gizlenir ya da "Şu an reklam yok" der; fiyatı gelmeyen ürünün düğmesi kapalıdır ve nedeni yazar. | `grep -n "ads.unavailable\|store.unavailable" -r src/screens` |
| A-7 iPad | Bütün ekranlar pencere boyutundan hesaplanır; tablette dar sütun. | `grep -n isTablet src/components/ui/Screen.tsx` · cihazda: OWNER_TODO 9 |
| A-8, I-2 Ekran görüntüleri | Çalışan uygulamadan, hazır sahnelerle. | `python3 scripts/store-shots.py --help` |
| A-9, I-1 Fiyat yok | Çekim betiği paket ve Plus ekranlarını çekmez. | `grep -n SCENES scripts/store-shots.py` |
| A-10 Gizlilik uygulamada | Ayarlar ve Plus ekranında gizlilik ve koşullar bağlantıları. | `grep -n "links.privacy" -r src/screens` |
| A-11 Geliştirici ekranı | `/dev` ve `/shot` yalnızca `DEV_TOOLS` açıkken; yayında ana ekrana döner. | `grep -n "DEV_TOOLS" app/dev.tsx src/screens/ShotScreen.tsx src/config.ts` |
| A-12 "Yakında" yok | Her düğme bir iş yapar; yapılamıyorsa nedenini söyler. | `grep -rniE "yakında|coming soon" src app` → boş |
| A-13 Reklam yaşı | AdMob içerik derecesi mağaza yaş derecesiyle aynı seçilir. | `docs/RELEASE_CHECKLIST.md` |
| A-14 İzin zamanı | Açılışta hiçbir izin istenmez. Bildirim: ortak kartta ilk damgadan sonra, önce açıklama. Konum: iftar sayacı açılınca, önce açıklama. İzleme: ilk reklamdan önce, önce açıklama. | `grep -n "notify.explain\|iftar.location.title\|ads.explain" -r src/screens` |
| A-15 Gizlilik beyanı | Beyan koddaki gerçek veri akışından yazıldı. | `cat docs/store/app-privacy.json` |
| A-16 Not 4000 karakter | Betik uzunluğu denetler. | `python3 scripts/appstore/metadata.py --check` |
| A-17, A-18 Not = uygulama | Nottaki İngilizce arayüz yazıları `src/i18n/en.ts` ile birebir. | `grep -n "Who will you fill it with\|On the same phone\|Delete account" src/i18n/en.ts` |
| A-19 Puanlama isteği | Yalnızca ilk dolan karttan sonra, ödül ekranında; reklam yok, başka pencere açıkken çıkmaz; demo kartta çıkmaz. | `npx jest src/game` |
| A-20 Ses | Yalnızca kısa efektler; sessiz kipte susar, arka planda ses yok; notta yazıyor. | `grep -n "enableBackgroundPlayback" app.json` |
| A-21, A-22 | Güncelleme notu şablonu ve dil ayrımı mağaza belgelerinde. | `docs/store/app-store.md` |

## B. Yükleme ve imza

| Ders | Ikimo'da | Denetim |
|---|---|---|
| B-1 Eksik izin metni | Kullanılan her izin kütüphanesinin metni `app.json`'da; kullanılmayanlar kapalı (`false`). | `grep -n "Permission" app.json` |
| B-2 Boş yetki | iCloud/CloudKit yetkisi yok. Yetkiler: bildirim, Apple girişi, ilişkili alan adı, uygulama grubu. | `cat ios/Ikimo/Ikimo.entitlements` |
| B-3 Ad ve imza | Hedef adı "Ikimo" (ASCII). | `ls ios` |
| B-4 Şifreleme sorusu | `ITSAppUsesNonExemptEncryption = false`. | `grep -A1 ITSAppUsesNonExemptEncryption ios/Ikimo/Info.plist` |
| B-5, C-3 Derleme numarası | `appVersionSource: local`; her yüklemede `buildNumber` / `versionCode` artırılır. | `grep -n "buildNumber\|versionCode" app.json` |
| B-6 Ad alınmış olabilir | Yedek adlar mağaza belgesinde. | `docs/store/app-store.md` |
| B-9 Derleme bayrakları | `DEV_BACKEND`, `DEV_TOOLS`, `SCREENSHOT_MODE` üretimde yok. | `env | grep EXPO_PUBLIC_` (üretim derlemesinden önce) |
| B-11, E-2 İlk ürünler | Ürünler ilk sürümle birlikte incelemeye eklenir. | OWNER_TODO 5.5 |

## C. Google Play

| Ders | Ikimo'da | Denetim |
|---|---|---|
| C-2 Reklam kimliği beyanı | `AD_ID` izni manifestte; beyan belgede. | `grep AD_ID android/app/src/main/AndroidManifest.xml` |
| C-4 R8 çökmesi | Room keep kuralı `expo-build-properties` ile. | `grep -n extraProguardRules app.json` |
| C-7 Test sürümünde gerçek reklam | `development` ve `preview` profilleri test reklamıyla derlenir. | `grep -n TEST_ADS eas.json src/services/ads.ts` |
| C-8 Kimlikler | Paket ve ürün kimlikleri küçük harf ve kalıcı. | `grep -n "pack\.\|plus\." src/data/products.ts` |
| C-13 Gereksiz izinler | Arka plan konumu, hassas konum, ses kaydı, depolama, üstte gösterme çıkarıldı. | `grep 'tools:node="remove"' android/app/src/main/AndroidManifest.xml` |
| C-15 Yerel modül hataları | Reklam, bildirim, konum ve widget modülleri `try/require` ile yüklenir; yoksa uygulama onlarsız çalışır. | `grep -n "require('expo-notifications')\|require('expo-location')" -r src/services` |
| C-16 Katlanır ekran | Kart genişliği pencere boyutundan. | `grep -n useCardWidth src/screens/actions.ts` |

## D. Reklam

| Ders | Ikimo'da | Denetim |
|---|---|---|
| D-2 Mağazayı beklememe | Reklam başlatma, "satın alma var mı" yanıtını en çok 3 sn bekler. | `grep -n storeWaitMs src/game/adPolicy.ts` |
| D-3 app-ads.txt | Şablon `docs/app-ads.txt`; alan adının köküne konur. | OWNER_TODO 2.3 |
| D-8 Kurallar tek dosyada | `src/game/adPolicy.ts`; sayılar inceleme notuna karşı denetlenir. | `npx jest src/game && python3 scripts/appstore/metadata.py --check` |
| D-9 UMP → ATT → SDK | Sıra `ads.ts` içinde; öncesinde uygulamanın açıklaması. | `grep -n "AdsConsent\|requestTrackingPermissions\|initialize" src/services/ads.ts` |
| D-10 Banner yerleşimi | Banner yalnızca "Kartlarım"ın altında; reklam gelene kadar yer kaplamaz. Kart, ödül, giriş, davet, katılma, paylaşım, Ramazan ve tek cihaz ekranlarında reklam yok. | `grep -rn "AdBanner" src/screens` → yalnızca `HomeScreen.tsx` |
| D-12, H-13 Eski kimlikler | Başka uygulamanın reklam kimliği, adı ya da yolu yok; `app.json`'daki iki kimlik Google'ın herkese açık örnek kimlikleri. | `grep -rniE "pengolo|naybor|penguen" . --exclude-dir=node_modules --exclude-dir=.git --exclude-dir=ios --exclude-dir=android --exclude=Ikimo-build-prompt.md` → boş · `grep -rn "ca-app-pub" src` → boş |
| D-13 Ödüllü reklam seçimle | Her zaman üstünde ödülü yazan bir düğme; kendiliğinden açılmaz. Geçiş reklamı yok. | `grep -n shouldShowInterstitial src/game/adPolicy.ts` |

## E. Satın alma

| Ders | Ikimo'da | Denetim |
|---|---|---|
| E-3 Geri yükleme | "Satın alımları geri yükle" önce mağazayla eşitlenir; Paketler, Plus ve Ayarlar'da var. | `grep -rn "store.restore'" src/screens` |
| E-4 Ürün yüklenemezse | Düğme kapalı, nedeni yazılı; uygulama takılmaz. | `grep -n "store.unavailable" -r src/screens` |
| E-6 Kapsam net | Paketin ne verdiği (görünüm + paket temalarıyla her türden 1 ortak kart) ve neyi vermediği (reklamı yalnızca Plus kaldırır) paket ekranında, teşekkür penceresinde, Plus ekranındaki tabloda ve mağaza metninde aynı. | `grep -n "packs.gives\|store.thanks" src/i18n/tr.ts`; `python3 scripts/appstore/metadata.py --check` |
| E-7 Kısıtlı ekranlar | Kart ekranlarında (tek cihaz kipi dahil) satın alma teklifi yok; teklif yalnızca Paketler, Plus ve yeni kart sınırında. Katılma ekranında hiç teklif yok. | `grep -n "go(./plus\|go(./packs" src/screens/CardScreen.tsx src/screens/JoinScreen.tsx` → boş |
| E-8 Fiyat | Fiyat mağazadan gelen yerel biçimle; abonelikte süre ve yenileme koşulu düğmenin yanında. | `grep -n "plus.legal" src/screens/PlusScreen.tsx` |

## H. Derleme

| Ders | Ikimo'da | Denetim |
|---|---|---|
| H-1 Prebuild sırası | iOS ve Android ayrı ayrı çalıştırılır. | OWNER_TODO 8 |
| H-3 Üretilen dosyalar | Her prebuild sonrası Info.plist ve manifest denetlenir (A-1, A-2, C-13 komutları). | yukarıdaki komutlar |
| H-4 `build/` | Depoya girmez. | `grep -n "^/build/" .gitignore` |
| H-7 Gizli anahtarlar | `.env*`, anahtar ve servis hesabı dosyaları yok sayılır; her commit ve push öncesi tarama. | `sh scripts/secret-scan.sh` |
| H-8 Kişisel hesap | Depoya özel git kimliği; genel ayara dokunulmadı. | `git log --format='%ae' | sort -u` → `serhaton@gmail.com` |
| H-9 Site yolu | Site ve davet yolu tek yerde. | `grep -n SITE_URL src/config.ts` |
| H-11 Sürüm görünür | Ayarlar'ın altında sürüm ve derleme numarası. | `grep -n appVersion src/screens/SettingsScreen.tsx` |
| H-14 Hareketi azalt, yazı boyutu | "Hareketi azalt" açıkken giriş animasyonları takılmaz; dokunma hedefleri en az 44 pt; ekran okuyucu etiketleri var. | `grep -rn useReducedMotion src | wc -l`; `grep -n "HIT" src/theme/tokens.ts` |
| H-15 İlk açılış | Tek soru; "Boş bir sayfayla başla" ile geçilir. | `grep -n "welcome.skip" src/screens/WelcomeScreen.tsx` |

## I. Mağaza metinleri

| Ders | Ikimo'da | Denetim |
|---|---|---|
| I-3, I-4 Ad | Başlıklarda uygulama adı tekrar edilmez. | `python3 scripts/appstore/metadata.py --check` |
| I-6, I-7 Anahtar kelimeler | Türkçe ekler ayrı kelime; tekrar ve boşluk yok. | aynı |
| I-9 "kids / çocuk" | Mağaza metinlerinde ve anahtar kelimelerde kullanılmaz. | `python3 scripts/appstore/metadata.py --check` |
| I-10 Tanıtım metni | Sezonluk takvim. | `cat docs/store/seasonal-keywords.md` |
| I-11 Metinler depoda | `scripts/appstore/metadata.py` tek kaynak; `docs/store/*` ondan üretilir. | `python3 scripts/appstore/metadata.py --check` |
