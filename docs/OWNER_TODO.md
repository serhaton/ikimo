# Sahibin yapacakları

Sırayla. Her maddede ne yapılacağı, nerede yapılacağı ve bittiğini nasıl anlayacağın yazıyor. Ayrıntılı yayın adımları için: [RELEASE_CHECKLIST.md](RELEASE_CHECKLIST.md).

## 1. GitHub deposu ve site (yapım sırasında izin verilmediği için sende)

Depo yerelde hazır, bütün commit'ler kişisel e-postayla (`serhaton@gmail.com`). Uzak depo oluşturma ve gönderme adımı yapım sırasında izin denetimine takıldı; komutlar:

```bash
cd /Users/serhatonal/Codes/games/ikimo
sh scripts/secret-scan.sh origin/main..HEAD 2>/dev/null || sh scripts/secret-scan.sh   # her push'tan önce
GH_TOKEN=$(gh auth token --user serhaton) gh repo create serhaton/ikimo --public --description "Ikimo: shared punch cards" --source . --remote origin
git push -u origin main
GH_TOKEN=$(gh auth token --user serhaton) gh api -X POST repos/serhaton/ikimo/pages -f 'source[branch]=main' -f 'source[path]=/docs'
```

- `gh auth token --user serhaton` boş dönerse önce: `gh auth login --hostname github.com` (kişisel hesapla; etkin hesabı değiştirme).
- Depo zaten varsa: `git remote add origin https://github.com/serhaton/ikimo.git && git push -u origin main`.
- Doğrulama: `git log --format='%ae' | sort -u` yalnızca `serhaton@gmail.com` göstermeli; `https://serhaton.com/ikimo/` açılmalı (Pages'in ilk yayını birkaç dakika sürer).

## 2. Alan adının kökündeki üç dosya

GitHub Pages bu depoyu `serhaton.com/ikimo/` altında yayınlar; aşağıdakiler ise alan adının **kökünde** aranır. `serhaton.com` kökünü yayınlayan depoya kopyala (başka uygulamaların kayıtları varsa Ikimo'nunkini listeye **ekle**):

1. `docs/.well-known/apple-app-site-association` → `https://serhaton.com/.well-known/apple-app-site-association` (uzantısız, `application/json`). İçindeki takım kimliği `UL2V6DD422` (bu makinedeki Xcode imza takımı); uygulamayı başka bir takımla yayınlayacaksan değiştir.
2. `docs/.well-known/assetlinks.json` → `https://serhaton.com/.well-known/assetlinks.json`. Parmak izini Play Console → Setup → App signing → SHA-256 değeriyle değiştir.
3. `docs/app-ads.txt` satırını `https://serhaton.com/app-ads.txt` dosyasına ekle; `pub-…` kimliğini kendi AdMob yayıncı kimliğinle değiştir.

Denetim komutları: `docs/.well-known/README.md`. Bu yapılmadan davet bağlantısı uygulamayı doğrudan açmaz (sayfa açılır, oradan "Uygulamada aç" çalışır).

## 3. Supabase (proje: `ikimo`, kimlik `uegammcxoqngfvvtyhos`)

Şema, yetki kuralları ve dört fonksiyon gönderildi. Kalanlar panelden:

1. **Auth → Providers → Apple:** aç; "Client IDs" alanına `com.serhatonal.ikimo` yaz (yerel giriş için gizli anahtar gerekmez).
2. **Auth → Providers → Google:** aç; Google Cloud'da oluşturacağın **web** istemci kimliğini ve gizli anahtarını gir; "Authorized Client IDs" alanına iOS ve Android istemci kimliklerini de ekle. iOS'ta giriş "nonce" hatası verirse "Skip nonce checks" seçeneğini aç.
3. **Auth → Providers → Email:** kapat (uygulamada e-posta girişi yok).
4. Bildirim anahtarları (anahtarlar depoya girmez):
   ```bash
   supabase secrets set APNS_KEY_P8="$(cat ~/keys/AuthKey_XXXX.p8)" APNS_KEY_ID=XXXX APNS_TEAM_ID=XXXX APNS_BUNDLE_ID=com.serhatonal.ikimo
   supabase secrets set FCM_SERVICE_ACCOUNT="$(cat ~/keys/ikimo-fcm.json)"
   ```
   Anahtarlar yokken uygulama çalışır, yalnızca bildirim gitmez.
5. İsteğe bağlı, Türkiye'de resmî iftar vakti: `supabase secrets set DIYANET_EMAIL=… DIYANET_PASSWORD=…` (Diyanet'in "Awqat Salah" servisine kayıt gerekir). Yoksa Türkiye'de de cihazdaki hesap kullanılır; o durumda inceleme notundaki Diyanet satırını sil (`scripts/appstore/metadata.py`).
6. Ücretsiz plan sınırlarını Supabase fiyat sayfasından doğrula; `RELEASE_CHECKLIST.md` bölüm 2'deki sayılar (200 canlı bağlantı, 500.000 fonksiyon çağrısı, 500 MB, 50.000 etkin kullanıcı) yapım sırasında **doğrulanamadı**. Ücretsiz planda proje bir hafta kullanılmazsa duraklatılır.
7. Her gönderimden önce: `supabase projects list` çıktısında bağlı projenin `uegammcxoqngfvvtyhos` olduğunu gör. `pati-uzat` projesine hiçbir komut çalıştırma.

## 4. Google ile giriş

1. Google Cloud Console → yeni proje → OAuth onay ekranı → üç istemci kimliği: **Web**, **iOS** (paket `com.serhatonal.ikimo`), **Android** (paket `com.serhatonal.ikimo` + imza SHA-1).
2. `.env` dosyasına (depoya girmez): `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID=…` ve `EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID=…`.
3. `app.json` → `@react-native-google-signin/google-signin` → `iosUrlScheme` değerindeki `IKIMO-IOS-CLIENT-ID-PLACEHOLDER` kısmını iOS istemci kimliğinin ters çevrilmiş hâliyle değiştir (`com.googleusercontent.apps.<kimlik>`).
4. Bu yapılmadan Google düğmesi görünmez; iOS'ta Apple girişi yine çalışır.

## 5. Apple Developer ve App Store Connect

1. Uygulama kimliği `com.serhatonal.ikimo`: Sign in with Apple, Push Notifications, Associated Domains, App Groups yetenekleri açık.
2. App Group: `group.com.serhatonal.ikimo` (uygulama ve widget uzantısı). Widget uzantısının paket kimliği prebuild'de `com.serhatonal.ikimo.ExpoWidgetsTarget` olarak üretiliyor; ilk `eas build` çıktısından doğrula.
3. APNs anahtarı (.p8) oluştur → madde 3.4.
4. App Store Connect'te uygulamayı oluştur (ad: "Ikimo: Shared Punch Cards" / "Ikimo: Ortak Damga Kartları"; ad alınmışsa `docs/store/app-store.md` içindeki yedek adlar).
5. Ürünler (kimlikler `com.serhatonal.ikimo.` önekli): `pack.goals`, `pack.newyear`, `pack.valentine`, `pack.ramadan`, `pack.easter`, `pack.all` (tüketilmeyen); abonelik grubu "Ikimo Plus" içinde `plus.monthly`, `plus.yearly`. İlk ürünler sürümle birlikte incelemeye eklenmeli.
6. Mağaza metinleri, gizlilik beyanı ve inceleme notu: `docs/store/app-store.md`, `docs/store/app-privacy.json`. İnceleme notundaki cihaz satırını gerçekten denediğin cihazla değiştir.
7. `src/config.ts` → `STORE_LINKS.appleId` ve `scripts/make-site.py` → `APP_STORE_URL`, yayın günü `LIVE` bayrakları; sonra `npm run site:generate`.

## 6. Google Play Console

1. Uygulamayı oluştur (paket `com.serhatonal.ikimo`), "App content" beyanları (reklam kimliği dahil): `docs/store/google-play.md`.
2. Ürünler (öneksiz): altı paket + `plus` aboneliği altında `plus.monthly` / `plus.yearly` temel planları.
3. Yükleme anahtarı: `~/.gradle/gradle.properties` içine `IKIMO_UPLOAD_*` değerleri (bkz. `plugins/withReleaseSigning.js`). Anahtar dosyası depoya girmez.
4. Firebase projesi → `google-services.json` (depo dışı; EAS dosya sırrı olarak ver) ve FCM hizmet hesabı → madde 3.4.
5. Kişisel hesapsa: 12 testçiyle 14 gün kapalı test şartı.

## 7. AdMob

1. iOS ve Android için uygulama kaydı; her biri için bir banner ve bir ödüllü birim.
2. `app.json` → `react-native-google-mobile-ads` → `iosAppId` / `androidAppId` (şu an Google'ın örnek kimlikleri).
3. `src/services/ads.config.ts` → dört birim kimliği (şu an boş: reklam çıkmaz).
4. Rıza formu (UMP) mesajını AdMob → Privacy & messaging altında yayınla; `app-ads.txt` → madde 2.3.
5. Test sürümleri (`development`, `preview` profilleri) `EXPO_PUBLIC_TEST_ADS=1` ile derlenir (`eas.json`); kapalı test için üretim profiliyle derliyorsan bu değişkeni elle ekle (gerçek reklam = geçersiz trafik).

## 8. Derleme

```bash
npx eas-cli@latest login
npx eas-cli@latest build --profile development --platform ios     # widget ve bildirim Expo Go'da çalışmaz
npx eas-cli@latest build --profile production --platform all
```

- EAS ortam değişkenleri: `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, iki Google kimliği. `EXPO_PUBLIC_DEV_BACKEND`, `EXPO_PUBLIC_DEV_TOOLS`, `EXPO_PUBLIC_SCREENSHOT_MODE` üretimde **olmamalı**.
- Yerelde prebuild: iOS ve Android'i ayrı ayrı çalıştır (`npx expo prebuild --platform ios`, sonra `--platform android`).

## 9. Cihazda denenmesi gerekenler (yapım sırasında doğrulanamadı)

- Gerçek Apple / Google girişi ve iki gerçek hesapla ortak kart (davet → katılma → yarım kalp → dolu).
- Bildirimler (APNs/FCM anahtarlarından sonra): karşı taraf damgası, "sıra sende", sessiz saatler.
- Widget'lar: iOS küçük, orta ve iki kilit ekranı boyutu; Android 4×2; kart seçimi; 30 delikli kartın sığması.
- Gerçek satın alma (sandbox) ve "Satın alımları geri yükle"; gerçek reklam (test kimlikleriyle) ve rıza formu.
- Evrensel bağlantı: `https://serhaton.com/ikimo/k/?c=KOD` uygulamayı açıyor mu (madde 2'den sonra).
- iPad'de bütün ekranlar (Apple iPad'de de inceler).
- Mağaza ekran görüntüleri: `python3 scripts/store-shots.py` (önkoşullar dosyanın başında). Yeni iOS simülatörleri her `ikimo://` bağlantısında "Open in Ikimo?" diye sorar; her sahnede bir kez "Open"a dokunman gerekir. Bu makinede simülatör penceresi olmadığı için betik yapım sırasında çalıştırılamadı.
- Android'de uygulama yapım sırasında hiç çalıştırılmadı (yalnızca prebuild ve manifest denetlendi); bir emülatörde ya da cihazda baştan sona dene.
- Sesler: simülatör günlüğünde ses dosyası yükleme uyarısı görüldü (`FigFilePlayer err=-12864`); gerçek cihazda damga sesinin çaldığını doğrula.

## 10. İftar vakti doğrulama tablosu (yayından önce zorunlu)

Sayacı açık bırakmadan önce aşağıdaki 10 şehir × 5 tarih için uygulamanın gösterdiği vakti yerel resmî takvimle karşılaştır. **Bir fark 2 dakikayı aşıyorsa** o ülkeyi `seasons.iftar_disabled_countries` listesine ekle (sayaç o ülkede gizlenir) ya da varsayılan yöntemi düzelt (`COUNTRY_METHOD`, `src/core/iftar.ts`).

Tarihler: 8 Şub, 15 Şub, 22 Şub, 1 Mar, 9 Mar 2027.

| Şehir | Resmî kaynak | 8 Şub | 15 Şub | 22 Şub | 1 Mar | 9 Mar |
|---|---|---|---|---|---|---|
| İstanbul | Diyanet | | | | | |
| Ankara | Diyanet | | | | | |
| İzmir | Diyanet | | | | | |
| Berlin | yerel cami / DITIB | | | | | |
| Londra | London Central Mosque | | | | | |
| Amsterdam | yerel cami | | | | | |
| New York | ISNA / yerel cami | | | | | |
| Dubai | Awqaf | | | | | |
| Kahire | Dar al-Ifta | | | | | |
| Cakarta | Kemenag | | | | | |

Ramazan'ın ilk günü hilale göre bir gün oynayabilir: kesinleşince `seasons` tablosundaki `first_day` değerini güncelle (uygulama açılışta okur).

## 11. Yayından sonra

- AdMob: yeni birimler ilk günlerde reklam vermeyebilir; `app-ads.txt` durumunu denetle.
- Sezonluk anahtar kelime güncellemeleri: `docs/store/seasonal-keywords.md` (8 Oca, 8 Şub, 22 Şub, 6 Mar, 22 Mar 2027).
- Supabase kota kullanımı ve proje durumu (duraklatılmamış) aylık denetim.
