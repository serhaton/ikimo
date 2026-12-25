# Sahibin yapacakları

Sırayla. Her maddede ne yapılacağı, nerede yapılacağı ve bittiğini nasıl anlayacağın yazıyor. Ayrıntılı yayın adımları için: [RELEASE_CHECKLIST.md](RELEASE_CHECKLIST.md).

## 1. GitHub deposu ve site (yapıldı)

Depo açıldı: https://github.com/serhaton/ikimo (herkese açık, `main`). GitHub Pages `main` dalının `/docs` klasöründen, özel alan adıyla yayında: https://ikimo-app.com/ (alan adı GoDaddy'de; DNS: dört A, dört AAAA, `www` → `serhaton.github.io`; hesap düzeyinde doğrulandı; HTTPS zorunlu). Eski `serhaton.com/ikimo/...` adresleri buraya yönlenir.

Bu klasördeki depo kişisel hesaba ayarlı (`.git/config`, depoya girmez): commit'ler `serhaton@gmail.com` ile atılır, düz `git push` kişisel hesabın jetonunu kullanır. Depoyu başka bir yere yeniden klonlarsan iki ayarı tekrar yap:

```bash
git config --local user.email serhaton@gmail.com
git config --local credential.https://github.com.helper ""
git config --local --add credential.https://github.com.helper '!f() { test "$1" = get && echo username=serhaton && echo "password=$(gh auth token --user serhaton)"; }; f'
```

Her push'tan önce: `sh scripts/secret-scan.sh`

## 2. Alan adının kökündeki üç dosya

Site `ikimo-app.com` kökünde yayınlandığı için üçü de bu depodan (`docs/`) sunulur; başka depoya kopyalamak gerekmez.

1. `docs/.well-known/apple-app-site-association` → https://ikimo-app.com/.well-known/apple-app-site-association yayında. Takım kimliği `UL2V6DD422`; uygulamayı başka bir takımla yayınlayacaksan bu dosyada değiştir.
2. `docs/.well-known/assetlinks.json` → https://ikimo-app.com/.well-known/assetlinks.json. Parmak izini Play Console → Setup → App signing → SHA-256 değeriyle değiştir.
3. **Yapıldı.** `docs/app-ads.txt` → https://ikimo-app.com/app-ads.txt, yayıncı `pub-4475107857161348`. Mağaza kayıtlarındaki geliştirici sitesi `https://ikimo-app.com/` olmalı; AdMob dosyayı o alan adında arar.
4. Yeni derleme mağazada yayına girdikten sonra: `serhaton/serhaton.github.io` deposundaki `.well-known/apple-app-site-association` içinde yalnızca Ikimo'nun kaydı var (eski `serhaton.com/ikimo/k` davetleri için). Eski derleme kullanılmaz olunca Ikimo kaydını çıkar; o dosyada başka uygulamanın kaydı varsa dosyayı silme.

Denetim komutları: `docs/.well-known/README.md`. Bu dosyalar yayında değilse davet bağlantısı uygulamayı doğrudan açmaz (sayfa açılır, oradan "Uygulamada aç" çalışır).

## 3. Supabase (proje: `ikimo`, kimlik `uegammcxoqngfvvtyhos`)

Şema, yetki kuralları ve dört fonksiyon gönderildi. Kalanlar panelden:

1. **Yapıldı.** Apple sağlayıcısı açık, istemci kimliği `com.serhatonal.ikimo`.
2. **Auth → Providers → Google:** madde 4.1 (gizli anahtarı senin girmen gerekiyor).
3. **Yapıldı.** E-posta sağlayıcısı kapalı. (İkisi de CLI ile, yalnızca bu ayarları içeren ayrı bir yapılandırmayla gönderildi. Depodaki `supabase/config.jsonc` ile `supabase config push` çalıştırma: yerel geliştirme varsayılanlarını uzak projeye yazar.)
4. Bildirim anahtarları (anahtarlar depoya girmez):
   ```bash
   npx supabase secrets set --remote=uegammcxoqngfvvtyhos APNS_KEY_P8="$(cat keys/AuthKey_33VNM84634.p8)" APNS_KEY_ID=33VNM84634 APNS_TEAM_ID=UL2V6DD422 APNS_BUNDLE_ID=com.serhatonal.ikimo
   npx supabase secrets set --remote=uegammcxoqngfvvtyhos FCM_SERVICE_ACCOUNT="$(cat keys/ikimo-fcm.json)"
   ```
   Anahtarlar yokken uygulama çalışır, yalnızca bildirim gitmez.
5. İsteğe bağlı, Türkiye'de resmî iftar vakti: `supabase secrets set DIYANET_EMAIL=… DIYANET_PASSWORD=…` (Diyanet'in "Awqat Salah" servisine kayıt gerekir). Yoksa Türkiye'de de cihazdaki hesap kullanılır; o durumda inceleme notundaki Diyanet satırını sil (`scripts/appstore/metadata.py`).
6. Ücretsiz plan sınırlarını Supabase fiyat sayfasından doğrula; `RELEASE_CHECKLIST.md` bölüm 2'deki sayılar (200 canlı bağlantı, 500.000 fonksiyon çağrısı, 500 MB, 50.000 etkin kullanıcı) yapım sırasında **doğrulanamadı**. Ücretsiz planda proje bir hafta kullanılmazsa duraklatılır.
7. Her gönderimden önce: `supabase projects list` çıktısında bağlı projenin `uegammcxoqngfvvtyhos` olduğunu gör. `pati-uzat` projesine hiçbir komut çalıştırma.

### 3.8 Başlangıç günleri (19 Aralık 2026)

- **Yapıldı (19 Aralık 2026).** `20261219120000_starts_on.sql` göçü uygulandı; `notify` ve `remind` yeniden yayınlandı (JWT doğrulaması kapalı, önceki gibi).
- **Yapıldı (19 Aralık 2026).** `20261219130000_weekly_days.sql` göçü uygulandı: haftalık kartta "sıra sende" hatırlatması bütün haftanın damgalarını sayar.
- Ramazan'ın ilk günü kesinleşince: `update seasons set first_day = '2027-02-0X' where pack = 'ramadan' and feature_from = '2027-01-25';` Bağlı hesap kartları kendiliğinden kayar; cihazda duran kartlar kaymaz.
- Her yıl: yeni Ramazan ve Paskalya satırlarını `first_day` ve `days` ile ekle (Paskalya'da `first_day` = Paskalya'dan 13 gün önce, `days` = 14). Gömülü yedek: `src/core/seasons.ts`.
- Cihazda dene: başlangıç günü sabah 9'da bildirim geliyor mu (hesaptaki kartta sunucudan, girişsiz kartta yerel).

### 3.9 Güvenlik sıkılaştırması (20 Aralık 2026)

- **Yapıldı.** `supabase/migrations/20261220120000_security_hardening.sql` uzak veritabanında uygulandı (uzak göç listesinde var; `invites_code_check` 8 karakter kısıtı ve gece çalışan `ikimo-invite-cleanup` işi yerinde): davet kodu 8 karakter, davet önizlemesi gerçek kullanıcı kimliklerini göstermez, kart sahibi gizli işin yazarını değiştirip erken okuyamaz, yardımcı fonksiyonlar anonim çağrıya kapalı, süresi geçmiş davetler her gece silinir.
- **Yapıldı.** `notify` (v10) ve `remind` (v9) güncel `_shared/push.ts` ile yeniden gönderildi (iOS bildiriminde `body.url`).
- **Dikkat:** telefonundaki eski derleme 6 karakterli kod ürettiği için onunla davet oluşturmak artık hata verir; 8 karakterli kod üreten yeni derlemeyi kullan.
- **Fonksiyon gönderme kuralı:** `notify` ve `remind` her zaman `--no-verify-jwt` ile gönderilir (veritabanı tetikleyicisi JWT'siz, `x-ikimo-hook` gizli başlığıyla çağırır). Bayrak unutulursa bildirimler sessizce durur:
  ```bash
  npx supabase functions deploy notify remind --remote=uegammcxoqngfvvtyhos --no-verify-jwt
  ```

## 4. Google ile giriş

Yapılanlar: Google Cloud projesi **Ikimo** (`ikimo-516915`, `serhaton@gmail.com`), OAuth onay ekranı (External, yayında) ve iki istemci:

- Web: `16585250012-nv8uhfj92l71ol3l9bnkh67est5l7g05.apps.googleusercontent.com`
- iOS: `16585250012-bqft7mokkak6ehfn5lrc1ubagt9mob8t.apps.googleusercontent.com`

İkisi `.env` dosyasına, iOS'unki `app.json` → `iosUrlScheme` alanına yazıldı. Kalanlar:

1. **Yapıldı.** Supabase'de Google sağlayıcısı açık; gizli anahtar ve "Client IDs" alanına Web ile iOS kimlikleri girildi (virgülle ayrılmış, Web başta). Android istemcisi oluşturulunca kimliğini aynı alana virgülle ekle. "Skip nonce checks" açık (2026-12-23) ve açık kalmalı: iOS'taki Google kütüphanesi jetona nonce ekliyor, uygulama bunu Supabase'e iletmiyor.
2. **Yapıldı (2026-12-23).** Onay ekranı yayında ("In production"); her Google hesabı giriş yapabilir. Branding alanları dolu (ana sayfa, gizlilik, koşullar, `ikimo-app.com`). Logo yok: yüklenirse Google doğrulaması gerekir.
3. **Android istemcisi:** paket `com.serhatonal.ikimo` + imza SHA-1 (ilk Android derlemesinden / Play App Signing'den sonra).
4. EAS derlemelerinde iki kimliği ortam değişkeni olarak ver (madde 8); `.env` depoya girmediği için bulut derlemesi onu görmez.
5. `iosUrlScheme` değiştiği için yerel iOS derlemesini yeniden üret (`npx expo prebuild -p ios --clean` ya da yeni `eas build`).

## 5. Apple Developer ve App Store Connect

Yapılanlar (takım `UL2V6DD422`):

- Uygulama kimliği `com.serhatonal.ikimo`: Sign in with Apple, Push Notifications, Associated Domains, App Groups açık. App Group `group.com.serhatonal.ikimo` kayıtlı ve hem uygulamaya hem widget kimliğine (`com.serhatonal.ikimo.ExpoWidgetsTarget`) bağlı.
- App Store Connect kaydı: "Ikimo: Shared Punch Cards", Apple ID `6843742179`, SKU `ikimo`, birincil dil English (U.S.). Sürüm `1.0.0`, elle yayın, ücretsiz, bütün bölgeler.
- Ad, alt başlık, açıklama, anahtar kelimeler, tanıtım metni ve adresler iki dilde girildi; kategori Lifestyle / Productivity.
- Ürünler (`com.serhatonal.ikimo.` önekli, iki dilde, 175 bölgede): `pack.goals`, `pack.newyear`, `pack.valentine` (1,99 $; Ramazan ve Paskalya ücretsiz, ürünü yok), `pack.all` (3,99 $); "Ikimo Plus" grubunda `plus.yearly` (19,99 $, düzey 1) ve `plus.monthly` (2,99 $, düzey 2). Family Sharing kapalı (açılırsa geri alınamaz; karar senin).
- `src/config.ts` → `STORE_LINKS.appleId` ve `scripts/make-site.py` → `APP_STORE_URL` yazıldı.

Kalanlar:

1. **APNs anahtarı:** oluşturuldu, dosya `keys/AuthKey_33VNM84634.p8` içinde (klasör depoya girmez). Supabase'e yazmak için madde 3.4'teki komutu çalıştır. Dosyanın bir yedeğini parola yöneticinde tut; Apple yeniden indirtmez.
2. **Yaş derecelendirmesi, içerik hakları, App Privacy:** `docs/store/app-store.md` bölüm 8, 9, 10 ve `docs/store/app-privacy.json`. Bunlar senin adına verilen beyanlar; panelden sen doldur.
3. **İnceleme bilgileri:** App Review → iletişim adı, e-posta, telefon; notlar için `docs/store/app-store.md` içindeki inceleme notu (cihaz satırını gerçekten denediğin cihazla değiştir).
4. **Ürünler "Missing Metadata" durumunda:** her ürüne bir inceleme ekran görüntüsü gerekiyor (gerçek derlemeden, paket ve Plus ekranları). Yüklenince "Ready to Submit" olur; ilk ürünler 1.0.0 sürüm sayfasında seçilip sürümle birlikte incelemeye gitmeli.
5. Mağaza ekran görüntüleri ve derleme yüklemesi (madde 8, 9).
6. Yayın günü: `scripts/make-site.py` → `LIVE['ios'] = True`, sonra `npm run site:generate`.
7. Paid Apps sözleşmesi, vergi ve banka bilgilerinin "Active" olduğunu Business bölümünden doğrula; değilse ürünler satışa çıkmaz.

## 6. Google Play Console

1. Uygulamayı oluştur (paket `com.serhatonal.ikimo`), "App content" beyanları (reklam kimliği dahil): `docs/store/google-play.md`.
2. Ürünler (öneksiz): altı paket + `plus` aboneliği altında `plus.monthly` / `plus.yearly` temel planları.
3. Yükleme anahtarı: `~/.gradle/gradle.properties` içine `IKIMO_UPLOAD_*` değerleri (bkz. `plugins/withReleaseSigning.js`). Anahtar dosyası depoya girmez.
4. Firebase projesi → `google-services.json` (depo dışı; EAS dosya sırrı olarak ver) ve FCM hizmet hesabı → madde 3.4.
5. Kişisel hesapsa: 12 testçiyle 14 gün kapalı test şartı.

## 7. AdMob

1. **Yapıldı.** Yayıncı `pub-4475107857161348`. iOS uygulaması `ca-app-pub-4475107857161348~3789385273`, Android uygulaması `ca-app-pub-4475107857161348~9494981400`; her birinde bir banner ve bir ödüllü birim.
2. **Yapıldı.** `app.json` → `react-native-google-mobile-ads` → `iosAppId` / `androidAppId` gerçek kimlikler.
3. **Yapıldı.** `src/services/ads.config.ts` → dört birim kimliği. Bundan sonra test bayrağı olmadan yapılan her derleme **gerçek reklam** ister: kendi cihazına kurduğun derlemeleri `EXPO_PUBLIC_TEST_ADS=1` ile derle (gerçek reklama kendin tıklamak geçersiz trafik sayılır).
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
  - Sandbox satın alması için telefonda bir **sandbox test hesabı** açık olmalı: Ayarlar → Geliştirici → Sandbox Apple Hesabı. Kendi Apple hesabınla denersen "You are not authorised to make purchases of this InApp in Sandbox" hatası çıkar. Test hesabı App Store Connect → Kullanıcılar ve Erişim → Sandbox altında (bir tane kayıtlı).
- Evrensel bağlantı: `https://ikimo-app.com/k/?c=KOD` uygulamayı açıyor mu (madde 2'den sonra).
- iPad'de bütün ekranlar (Apple iPad'de de inceler).
- Mağaza ekran görüntüleri: `python3 scripts/store-shots.py --tour` (ekran görüntüsü kipinde Release derleme; komut dosyanın başında). Uygulama sahneleri kendisi açar, "Open in Ikimo?" sorusu çıkmaz. Siteye kopyalamak için: `python3 scripts/make-site.py --shots build/shots`.
- Kart sıralama (basılı tut + sürükle; kenara gelince liste kendiliğinden kayar), ilk açılış tanıtımı ve Ayarlar → "Tanıtımı izle", Paskalya kartının koyu teması.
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

## 12. Firebase Analytics

- Proje: **Ikimo** (`ikimo-842cb`), serhaton Google hesabında, ücretsiz (Spark) planda; iOS ve Android uygulamaları kayıtlı. Ayar dosyaları `firebase/` klasöründe ve depoya girmez: yeni bir makinede Firebase konsolu → Proje ayarları'ndan yeniden indir. EAS ile derlerken bu iki dosyanın yüklenmesi gerekir (`.gitignore`'da oldukları için `.easignore` ya da EAS dosya sırrı).
- **App Store Connect → App Privacy:** `docs/store/app-store.md` bölüm 9'daki tabloya göre güncelle (Product Interaction ve Device ID kaynaklarına Firebase Analytics eklendi).
- **Play Console → Data safety:** `docs/store/google-play.md` tablosuna göre güncelle.
- Gizlilik sayfası güncellendi (yürürlük 18 Aralık 2026); siteye çıkması için push gerekir.
