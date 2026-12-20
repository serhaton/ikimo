# Ikimo — gönderim öncesi kontrol listesi

App Store ve Google Play'e gönderimden önce adım adım yapılacaklar. Her maddenin yanındaki kod (A-1, C-4…) önceki uygulamaların inceleme derslerini gösterir; Ikimo'da nasıl uygulandıkları [REVIEW_LESSONS_APPLIED.md](REVIEW_LESSONS_APPLIED.md) içindedir. Komutlar depo kökünden çalıştırılır. Sahibin hesap ve kimlik işleri sırasıyla [OWNER_TODO.md](OWNER_TODO.md) içindedir.

Yerel derleme tarifleri önceki uygulamalarda çalışan tariflerin Ikimo'ya uyarlanmış hâlidir. iOS bölümü (4) ilk mağaza derlemesinde (20 Aralık 2026, 1.0.0 (1)) çalıştırıldı ve buna göre düzeltildi; Android bölümü henüz çalıştırılmadı. Bir adım farklı davranırsa bu belge düzeltilir.

## 0. Bir kez yapılacaklar (hesap ve kimlikler)

- [ ] **Ad:** App Store Connect'te "Ikimo: Shared Punch Cards" (English U.S.) ve "Ikimo: Ortak Damga Kartları" (Turkish) adlarıyla kayıt açıldı; Play Console'da aynı adlar denendi. (B-6)
- [ ] **Kimlik:** bundle kimliği ve Android paket adı `com.serhatonal.ikimo`. İlk AAB'den sonra değiştirilemez. (C-8)
- [ ] **Apple yetkileri:** App ID'de Sign in with Apple, Push Notifications, Associated Domains ve App Groups (`group.com.serhatonal.ikimo`) açık; widget hedefinin App ID'sinde de aynı App Group var.
- [ ] **Supabase:** proje `ikimo` (Frankfurt); göçler gönderildi, fonksiyonlar dağıtıldı; Auth → Providers altında Apple (Client IDs: `com.serhatonal.ikimo`) ve Google (web ve iOS istemci kimlikleri) açık. E-posta/şifre girişi kapalı.
- [ ] **Google istemci kimlikleri:** Google Cloud'da Web, iOS ve Android (paket adı + imza SHA-1; hem yükleme anahtarı hem Play imzalama anahtarı) OAuth istemcileri oluşturuldu; `.env` içinde `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` ve `EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID`; `app.json` → Google giriş eklentisindeki `iosUrlScheme` gerçek değerle değişti.
- [ ] **Bildirim:** APNs anahtarı (.p8) ve FCM hizmet hesabı Supabase gizli değerlerine yazıldı (`supabase secrets set`); `google-services.json` depo dışında ve derlemede yerinde. Anahtarlar depoda yok. (H-7)
- [ ] **Evrensel bağlantı:** `https://ikimo-app.com/.well-known/apple-app-site-association` ve `assetlinks.json` yayında ([.well-known/README.md](.well-known/README.md)).
- [ ] **AdMob:** iki uygulama (iOS, Android) ve her biri için iki birim (banner, rewarded) oluşturuldu. Uygulama kimlikleri `app.json` → reklam eklentisi → `iosAppId` / `androidAppId`; birimler `src/services/ads.config.ts`. `app.json` içindeki Google örnek kimlikleri gerçekleriyle değişti; başka uygulamaya ait kimlik yok. (D-12)
- [ ] **AdMob içerik sınırı:** iki uygulamada da Ad content rating = G. (A-13)
- [ ] **AdMob izin mesajı:** Privacy & messaging → European regulations mesajı iki uygulama için oluşturuldu ve yayınlandı. (D-9)
- [ ] **Satın alma:** altı tek seferlik ürün ve `Ikimo Plus` abonelik grubu (aylık, yıllık) iki mağazada oluşturuldu; fiyat, iki dilde ad ve açıklama, inceleme görseli ve notu girildi ([store/app-store.md](store/app-store.md) bölüm 11). (E-1)
- [ ] **Android yükleme anahtarı:** `~/.android-keys/ikimo-upload.jks` üretildi ve yedeklendi; `~/.gradle/gradle.properties` içinde dört satır var (aşağıda). (H-7)
- [ ] **Play testçileri:** 12 testçi kapalı test listesinde ve License testing listesinde; 14 günün başlangıcı takvimde. (C-1, C-6)
- [ ] **Site:** `https://ikimo-app.com/` açılıyor; `https://ikimo-app.com/app-ads.txt` içinde gerçek AdMob yayıncı satırı var. (D-3)
- [ ] **Diyanet erişimi** (isteğe bağlı): kimlik bilgileri Supabase gizli değerlerinde; yoksa Türkiye'de de cihazda hesap kullanılır ve inceleme notundan Diyanet satırı silinir.
- [ ] **Git:** `git config user.email` → `serhaton@gmail.com`; `git log --format=%ae | sort -u` tek satır. (H-8)

`~/.gradle/gradle.properties` (depo dışı):

```properties
IKIMO_UPLOAD_STORE_FILE=/Users/serhatonal/.android-keys/ikimo-upload.jks
IKIMO_UPLOAD_KEY_ALIAS=ikimo-upload
IKIMO_UPLOAD_STORE_PASSWORD=...
IKIMO_UPLOAD_KEY_PASSWORD=...
```

Anahtarı üretmek için (bir kez):

```bash
keytool -genkeypair -v -storetype JKS -keystore ~/.android-keys/ikimo-upload.jks \
  -alias ikimo-upload -keyalg RSA -keysize 2048 -validity 10000
```

## 1. Her sürümde: kod ve yapılandırma

- [ ] `npx tsc --noEmit`, `npx expo lint` ve `npx jest` temiz. (`build/` altındaki satırlar yok sayılır; H-4)
- [ ] `npx expo-doctor` temiz.
- [ ] `python3 scripts/appstore/metadata.py --check` temiz (mağaza metinlerinin uzunlukları, belgelerle tutarlılık, reklam kuralı sayıları).
- [ ] Sürüm numaraları artırıldı: `app.json` → `version`, `ios.buildNumber` (metin) ve `android.versionCode` (tam sayı). Aynı numara ikinci kez yüklenemez. (B-5, C-3)
- [ ] `app.json` denetimi:
  - `name: "Ikimo"`, `orientation: "portrait"`, `userInterfaceStyle: "dark"`, `ios.supportsTablet: true`
  - `ios.bundleIdentifier` ve `android.package`: `com.serhatonal.ikimo`; `ios.appleTeamId: "UL2V6DD422"`
  - `ios.infoPlist.ITSAppUsesNonExemptEncryption: false` (B-4), `CFBundleAllowMixedLocalizations: true`
  - `ios.usesAppleSignIn: true`, `ios.associatedDomains: ["applinks:ikimo-app.com"]`
  - `["expo-audio", { "microphonePermission": false, "enableBackgroundPlayback": false }]` (A-1, A-2)
  - `expo-location`: yalnızca "kullanırken" metni; arka plan konumu kapalı (A-1, A-2)
  - `expo-notifications`: arka plan uzak bildirimi kapalı (A-1)
  - `expo-secure-store`: Face ID metni kapalı (A-2)
  - `expo-widgets`: `groupIdentifier: group.com.serhatonal.ikimo`
  - `["expo-build-properties", { "android": { "extraProguardRules": "-keep class * extends androidx.room.RoomDatabase { <init>(); }" } }]` (C-4)
  - `"./plugins/withReleaseSigning"` (H-7)
  - `android.blockedPermissions` (RECORD_AUDIO, depolama, SYSTEM_ALERT_WINDOW, ACCESS_FINE_LOCATION, ACCESS_BACKGROUND_LOCATION, FOREGROUND_SERVICE_LOCATION, ACTIVITY_RECOGNITION), `android.allowBackup: false` (C-13)
  - reklam eklentisi: Ikimo'nun uygulama kimlikleri, `delayAppMeasurementInit: true`, `userTrackingUsageDescription`, `skAdNetworkItems` (A-14, D-7)
- [ ] `locales/en.json` ve `locales/tr.json` `{ "ios": {…}, "android": {…} }` biçiminde; izin metinleri iki dilde ve amaca özel. (C-5, A-14)
- [ ] Başka uygulamalardan iz yok (köşeli parantezler komutun kendi satırını eşleştirmemesi içindir): (H-13, D-12)

```bash
grep -rniE "p[e]ngolo|n[a]ybor|p[e]nguen|sliding-p[e]nguens" src app plugins locales scripts supabase docs app.json
grep -rn "c[a]-app-pub-" src app.json    # src: boş; app.json: yalnızca Ikimo'nun AdMob kimlikleri
```

- [ ] "Yakında" ekranı, işlevsiz düğme, geliştirici rotası yok. (A-11, A-12)

```bash
grep -rniE "yakında|coming soon" src app locales
```

- [ ] `src/services/links.ts` → `https://ikimo-app.com/<dil>/privacy.html`, `terms.html`, `support.html`. (A-10, H-9)
- [ ] Reklam kuralı sayıları (`src/game/adPolicy.ts`) inceleme notu, destek ve gizlilik sayfalarıyla aynı: banner yalnızca "Kartlarım"ın altında, ilk 3 oturumda yok, en az 2 kart; ek yuva 7 gün; tema denemesi 48 saat; tam ekran reklam yok. (D-8)
- [ ] Hizmet anahtarı (service role) uygulamada ve depoda yok: (H-7)

```bash
grep -rniE "service_role|SUPABASE_SERVICE" src app app.json eas.json | grep -v "^docs/"   # boş
scripts/secret-scan.sh
```

## 2. Supabase

- [ ] Bağlı proje Ikimo'nunki: `cat supabase/.temp/project-ref` → `.env.local` içindeki `SUPABASE_PROJECT_REF` ile aynı ve başka bir uygulamanın projesi değil. Her `db push` öncesinde yeniden bakılır.
- [ ] `npx supabase migration list` → yerel ve uzak sütunlar aynı. Uzak veritabanına karşı `db reset` **çalıştırılmaz**.
- [ ] `npx supabase functions list` → bildirim, hatırlatma, hesap silme ve vakit fonksiyonları dağıtılmış.
- [ ] Yetki sınamaları geçti: üyesi olmadığı kartı okuyamıyor; başkası adına damga ekleyemiyor; gizli iş başlığını ve kilitli ödülü zamanından önce göremiyor. Sınama verisi temizlendi.
- [ ] `seasons` tablosundaki tarih pencereleri ve ülke bazında iftar sayacı bayrağı güncel.
- [ ] **Ücretsiz plan notları** (yayından önce `supabase.com/pricing` sayfasından yeniden oku; aşağıdakiler bu belge yazılırken bilinen sınırlardır):
  - Bir hafta kullanılmayan proje **duraklatılır**; duraklayan projede giriş, ortak kartlar ve bildirimler çalışmaz. Yayından önce ücretli plana geçmek ya da projeyi düzenli kullanımda tutmak gerekir.
  - Eşzamanlı canlı (Realtime) bağlantı sayısı sınırlıdır (ücretsiz planda 200). Açık her ortak kart bir bağlantıdır.
  - Sunucu fonksiyonu çağrıları aylık kotaya tabidir (ücretsiz planda 500.000). Her damga bildirimi bir çağrıdır.
  - Veritabanı boyutu (500 MB) ve aylık etkin kullanıcı (50.000) sınırları; ücretsiz planda otomatik yedek yoktur.
  - Hesapta ücretsiz planda en çok iki etkin proje olabilir; diğeri başka bir uygulamaya aittir ve ona dokunulmaz.

## 3. İftar vakti: zorunlu denetim

İnsanlar bu saate bakarak oruç açabilir. **Yanlış bir saat göstermektense hiç göstermemek gerekir.** Bu bölüm tamamlanmadan Ramazan paketinin iftar sayacı hiçbir ülkede açılmaz.

- [ ] En az **on şehir** (İstanbul, Ankara, İzmir, Diyarbakır, Erzurum, Berlin, Londra, Cakarta, Riyad, New York) ve en az **beş tarih** (Ramazan'ın ilk günü, ortası, son günü; bir yaz saati geçiş haftası; bir yaz günü) için uygulamanın gösterdiği vakit o yerin **resmî takvimiyle** karşılaştırıldı. Tablo [OWNER_TODO.md](OWNER_TODO.md) içinde doldurulur.
- [ ] Türkiye şehirleri Diyanet'in yayımladığı vakitlerle, diğerleri o ülkenin yaygın kurumunun takvimiyle karşılaştırıldı.
- [ ] **Bir dakikadan fazla fark çıkan ülkede sayaç kapalı kalır:** `seasons` tablosundaki ülke bayrağı kapatılır (sürüm göndermek gerekmez).
- [ ] Yüksek enlemde (örneğin Tromsø, Reykjavik) sayaç gösterilmiyor; yerinde açıklama var.
- [ ] Konum izni reddedilince şehir seçimi çalışıyor; konum da şehir de yokken sayaç yerine "İftar vakti için konum gerekli" yazıyor.
- [ ] Ekranda kaynak ve yöntem ("Diyanet" ya da "Hesaplanan · yöntem adı") ve "Yerel takviminle doğrula" notu görünüyor.
- [ ] Ayarlar'da yöntem değişikliği ve dakika düzeltmesi sayacı ve widget'ı hemen güncelliyor.
- [ ] Widget eski konumun vaktini gösterirken konum adını da gösteriyor; 25 km'den fazla yer değiştirince uygulama açıldığında yeniden hesaplanıyor.
- [ ] Saat dilimi değiştirilmiş cihazda (ör. cihaz New York saatinde, konum İstanbul) vakit bulunulan yerin saatine göre doğru.
- [ ] Uzaktan kapatma denendi: bayrak kapatılınca uygulama yeniden açıldığında sayaç kayboluyor.

## 4. iOS: arşiv ve IPA

### 4.1 Hazırlık

```bash
env | grep EXPO_PUBLIC_          # yalnızca .env içindeki Supabase ve Google değerleri; DEV_BACKEND, DEV_TOOLS, SCREENSHOT_MODE, TEST_ADS YOK (B-9)
ls -a | grep -E '^\.env'         # içine bak
export IKIMO_RELEASE=1           # mağaza derlemesi: dev-client'ın "yerel ağ" metni ve Bonjour çıkarılır (plugins/withStorePermissions.js)
npx expo prebuild --platform ios --clean
git diff --stat package.json     # prebuild betikleri değiştirdiyse geri al (H-2)
```

`IKIMO_RELEASE=1` aynı kabukta arşiv bitene kadar açık kalır. Unutulursa Info.plist'te `NSLocalNetworkUsageDescription` kalır.

iOS ve Android `prebuild` aynı anda çalıştırılmaz; biri bitince diğeri başlar. (H-1)

### 4.2 `prebuild` sonrası denetim (her seferinde)

```bash
PL=ios/Ikimo/Info.plist
/usr/libexec/PlistBuddy -c "Print :UIBackgroundModes" "$PL"      # yalnızca remote-notification (A-1; src/services/background.ts)
grep -c -E "NSLocalNetworkUsageDescription|NSBonjourServices" "$PL"   # 0 (IKIMO_RELEASE=1)
grep -E "NSMicrophone|NSFaceID|NSCamera|NSPhotoLibrary|NSContacts|NSMotion|NSBluetooth|NSLocationAlways" "$PL"   # boş (A-2)
/usr/libexec/PlistBuddy -c "Print :NSLocationWhenInUseUsageDescription" "$PL"   # iftar vaktine özel metin
/usr/libexec/PlistBuddy -c "Print :NSUserTrackingUsageDescription" "$PL"        # amaca özel metin
/usr/libexec/PlistBuddy -c "Print :ITSAppUsesNonExemptEncryption" "$PL"         # false (B-4)
/usr/libexec/PlistBuddy -c "Print :CFBundleDisplayName" "$PL"                   # Ikimo (A-3)
/usr/libexec/PlistBuddy -c "Print :CFBundleShortVersionString" "$PL"
/usr/libexec/PlistBuddy -c "Print :CFBundleVersion" "$PL"
/usr/libexec/PlistBuddy -c "Print :GADApplicationIdentifier" "$PL"              # Ikimo'nun iOS AdMob kimliği
cat ios/Ikimo/Ikimo.entitlements     # applesignin, associated-domains, aps-environment, application-groups; başka bir şey yok
ls ios/Ikimo/Supporting/*.lproj 2>/dev/null                        # en ve tr InfoPlist.strings
find ios -name "*.entitlements" -not -path "*/Pods/*"              # widget hedefinde de aynı application-groups
```

İzin metni olarak yalnızca **konum (kullanırken)** ve **izleme** bulunmalı; ikisi de iki dilde.

### 4.3 Arşiv

```bash
xcodebuild -workspace ios/Ikimo.xcworkspace -scheme Ikimo -configuration Release \
  -destination "generic/platform=iOS" -archivePath build/Ikimo.xcarchive \
  -allowProvisioningUpdates DEVELOPMENT_TEAM=UL2V6DD422 CODE_SIGN_STYLE=Automatic archive
```

"Scanning for @ExpoModule classes didn't complete" hatası geçicidir; yeniden çalıştır. (H-5)

### 4.4 Dışa aktarım (yerel sertifika, elle profil; bulut imzası kullanılmaz)

Komut satırındaki `xcodebuild` Xcode hesabını görmez ("No Accounts"); `asc` API anahtarı da bulut imzasına yetkili değil ("Cloud signing permission error"). Bu yüzden iki App Store profili `asc` ile bir kez oluşturulur ve elle imzalanır. Profiller dağıtım sertifikasıyla birlikte (2027-08-10) sona erer.

Bir kez (20 Aralık 2026'da yapıldı; profiller "Ikimo App Store" ve "Ikimo Widgets App Store"):

```bash
asc bundle-ids list --output table | grep -i ikimo        # uygulama ve widget kimlikleri
asc certificates list --output table                      # IOS_DISTRIBUTION kimliği
asc profiles create --name "Ikimo App Store" --profile-type IOS_APP_STORE --bundle <uygulama-id> --certificate <sertifika-id>
asc profiles create --name "Ikimo Widgets App Store" --profile-type IOS_APP_STORE --bundle <widget-id> --certificate <sertifika-id>
asc profiles download --id <profil-id> --output build/profiles/app.mobileprovision      # widget için de
security cms -D -i build/profiles/app.mobileprovision | plutil -extract UUID raw -      # UUID
cp build/profiles/app.mobileprovision ~/Library/MobileDevice/Provisioning\ Profiles/<UUID>.mobileprovision
```

`build/exportOptions-manual.plist` (`build/` git dışında):

```xml
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>method</key><string>app-store-connect</string>
  <key>destination</key><string>export</string>
  <key>teamID</key><string>UL2V6DD422</string>
  <key>signingStyle</key><string>manual</string>
  <key>signingCertificate</key><string><!-- security find-identity -v -p codesigning: iPhone Distribution SHA-1 --></string>
  <key>provisioningProfiles</key>
  <dict>
    <key>com.serhatonal.ikimo</key><string><!-- uygulama profili UUID --></string>
    <key>com.serhatonal.ikimo.ExpoWidgetsTarget</key><string><!-- widget profili UUID --></string>
  </dict>
  <key>uploadSymbols</key><true/>
  <key>manageAppVersionAndBuildNumber</key><false/>
</dict>
</plist>
```

```bash
xcodebuild -exportArchive -archivePath build/Ikimo.xcarchive -exportPath build/export \
  -exportOptionsPlist build/exportOptions-manual.plist
```

- Bulut imzası addaki "Ö" harfi yüzünden 409 "Invalid Signature" verebilir; yerel "iPhone Distribution" sertifikası kullanılır. (B-3)
- İlk çalıştırmada anahtar zinciri onayı gerekebilir: komutu kendi Terminal'inde çalıştır, "Always Allow" de. (B-7)
- Xcode'dan yeni dağıtım sertifikası üretme; hesap sınırda. (B-8)

### 4.5 IPA doğrulama ve yükleme

```bash
rm -rf build/ipa-check && mkdir -p build/ipa-check
unzip -q build/export/Ikimo.ipa -d build/ipa-check
APP=build/ipa-check/Payload/Ikimo.app

codesign -d --entitlements - "$APP"
# OLMALI: com.apple.developer.applesignin, com.apple.developer.associated-domains (applinks:ikimo-app.com),
#         aps-environment = production, com.apple.security.application-groups
# OLMAMALI: icloud, healthkit, başka bir yetki

codesign --verify --deep --strict --verbose=2 "$APP"
ls "$APP/PlugIns"                                   # widget uzantısı
plutil -p "$APP/Info.plist" | grep -E "UIBackgroundModes|NSMicrophone|NSFaceID|NSCamera|NSLocationAlways"   # boş
plutil -p "$APP/Info.plist" | grep -E "CFBundleShortVersionString|CFBundleVersion|CFBundleDisplayName|ITSAppUsesNonExemptEncryption|NSUserTrackingUsageDescription|NSLocationWhenInUseUsageDescription|GADApplicationIdentifier"
```

- [ ] Yetkiler beklenen dört kalemden ibaret; `aps-environment` üretimde. 
- [ ] İmza doğrulandı. (B-3)
- [ ] `UIBackgroundModes`, mikrofon, kamera, Face ID, "her zaman" konum metni yok. (A-1, A-2)
- [ ] Sürüm ve derleme numarası beklenen değerde; görünen ad "Ikimo".
- [ ] JS paketinde gerçek iOS reklam birimleri var: `strings -n 8 "$APP/main.jsbundle" | grep -o "ca-app-pub-4475107857161348/[0-9]*" | sort -u`. (Google'ın test kimlikleri de görünür; kütüphanenin sabit tablosudur, `testAds` kapalıyken kullanılmaz.)
- [ ] Yüklendi; "Missing Compliance" çıkmadı; ITMS e-postası gelmedi. (B-1, B-4)

```bash
ASC_UPLOAD_TIMEOUT=45m asc builds upload --app 6843742179 --ipa build/export/Ikimo.ipa   # varsayılan süre yetmiyor
asc builds wait --app 6843742179 --latest
```

### 4.6 Simülatör için Release derlemesi (iPad denemesi ve ekran görüntüleri)

```bash
xcodebuild -workspace ios/Ikimo.xcworkspace -scheme Ikimo -configuration Release \
  -sdk iphonesimulator -derivedDataPath build/sim
```

`build/sim` varken `tsc` ve lint oradaki kaynakları da tarayabilir. (H-4, H-6)

## 5. Android: AAB

### 5.1 Hazırlık

```bash
export JAVA_HOME=/opt/homebrew/opt/openjdk@17/libexec/openjdk.jdk/Contents/Home
export ANDROID_HOME=~/Library/Android/sdk
env | grep EXPO_PUBLIC_          # üretim: yalnızca Supabase ve Google değerleri; kapalı test için ayrıca EXPO_PUBLIC_TEST_ADS=1 (C-7)
grep IKIMO_UPLOAD_ ~/.gradle/gradle.properties | cut -d= -f1     # dört satır
npx expo prebuild --platform android --clean      # iOS prebuild bittikten sonra (H-1)
```

### 5.2 `prebuild` sonrası denetim

```bash
M=android/app/src/main/AndroidManifest.xml
grep -c 'android:allowBackup="false"' "$M"                # 1 (C-13)
grep -E "RECORD_AUDIO|EXTERNAL_STORAGE|SYSTEM_ALERT_WINDOW|ACCESS_FINE_LOCATION|ACCESS_BACKGROUND_LOCATION|FOREGROUND_SERVICE|ACTIVITY_RECOGNITION" "$M"   # yalnızca tools:node="remove" satırları
grep -n "ACCESS_COARSE_LOCATION\|POST_NOTIFICATIONS" "$M"  # ikisi de var (yaklaşık konum, bildirim)
grep -n "com.google.android.gms.ads.APPLICATION_ID" -A1 "$M"       # Ikimo'nun Android AdMob kimliği
grep -n 'android:autoVerify="true"' -A8 "$M"               # https ikimo-app.com /k
grep -n "ikimo-release-signing" android/app/build.gradle   # imza eklentisi çalıştı (H-7)
grep -n "RoomDatabase" android/app/proguard-rules.pro      # keep kuralı (C-4)
grep -n "versionCode\|versionName" android/app/build.gradle
```

### 5.3 Derleme

```bash
cd android
./gradlew :app:bundleRelease                                      # Play'e gidecek AAB
./gradlew :app:assembleRelease -PreactNativeArchitectures=arm64-v8a   # cihazda denemek için APK
cd ..
ls -lh android/app/build/outputs/bundle/release/app-release.aab
```

Release'e özgü lint hatası derlemeyi durdurursa önce `locales/*.json` biçimine bak. (C-5)

### 5.4 Doğrulama

```bash
keytool -printcert -jarfile android/app/build/outputs/bundle/release/app-release.aab | grep -E "Owner|SHA256"
keytool -list -v -keystore ~/.android-keys/ikimo-upload.jks -alias ikimo-upload | grep SHA256
# iki SHA256 aynı olmalı; "CN=Android Debug" görünüyorsa gradle.properties eksik

~/Library/Android/sdk/platform-tools/adb install -r android/app/build/outputs/apk/release/app-release.apk
~/Library/Android/sdk/platform-tools/adb logcat -s AndroidRuntime ReactNativeJS
~/Library/Android/sdk/platform-tools/adb shell pm get-app-links com.serhatonal.ikimo    # ikimo-app.com: verified
```

- [ ] Release APK gerçek cihazda açıldı, çökme yok; bir kart delindi. (C-4, C-10)
- [ ] AAB yükleme anahtarıyla imzalı.
- [ ] `versionCode` Play'deki son yüklemeden büyük. (C-3)
- [ ] Play Console → App bundle explorer → Permissions: beklenmeyen izin yok (arka plan konumu, hassas konum, mikrofon, depolama yok). (C-13)
- [ ] Kapalı teste giden derleme gerçek reklam göstermiyor. (C-7)
- [ ] Google ile giriş Release derlemesinde çalışıyor (Android OAuth istemcisinde hem yükleme hem Play imzalama anahtarının SHA-1'i kayıtlı).

## 6. Gerçek cihaz denemeleri (Release derlemesiyle, iki platformda)

- [ ] **Temiz kurulum, girişsiz akış:** örnek kartta kalbe dokun → "Kiminle dolduracaksın?" → hazır kart → del → kart dolsun → ödül ekranı → paylaş. Hiçbir giriş ekranı, hiçbir izin penceresi çıkmadı. (A-14)
- [ ] **Ortak kart akışı:** ortak kart oluştur → gönderme adımında giriş ekranı (neden gerektiği tek cümleyle) → Apple / Google ile giriş → ad ve renk → davet ekranı. Cihazdaki tek kişilik kartlar hesaba taşındı, kopya oluşmadı.
- [ ] **Demo eş:** "demo eşle dene" → birkaç saniye sonra karşı yarım doluyor; kart açıkça "demo" etiketli; yalnızca bu cihazda.
- [ ] **İki telefon:** davet bağlantısı uygulamayı doğrudan katılma ekranında açıyor (iOS evrensel bağlantı, Android App Link); uygulama yokken site kodu gösteriyor; "Davet kodum var" çalışıyor; süresi geçmiş ve dolu kart için anlaşılır mesaj.
- [ ] **Canlı eşitleme:** bir telefonda damga → diğerinde anında; uçak modunda damga → bağlantı gelince gidiyor, kopya yok; uygulama öne gelince yeniden çekiyor.
- [ ] **Gizli iş ve kilitli ödül:** karşı taraf başlığı iş yapılana, ödülü kart dolana ya da açılış tarihine kadar göremiyor.
- [ ] **Onay kartı, tek cihaz kipi:** "yaptım" → ebeveyn kapısı (iki basamaklı toplama) → onay. Bu kartta hiç reklam yok.
- [ ] **Haftalık kart:** Pazartesi sıfırlanıyor, sıra dönüyor, geçmiş haftalar duruyor (cihaz tarihini ilerleterek dene).
- [ ] **Bildirimler:** izin ilk açılışta sorulmuyor; ortak kartta ilk damgadan sonra açıklama, ardından sistem penceresi. Karşı taraf katıldı, yarım damga, tamamlandı, gizli iş bildirimleri geliyor; dokununca ilgili kart açılıyor. Sessiz saatlerde (23:00–08:00) sessiz geliyor; "sıra sende" günde en fazla bir kez. Üç ayar çalışıyor. (A-14)
- [ ] **Widget'lar:** küçük, orta, kilit ekranı (dairesel, dikdörtgen); kart seçimi; tema ve damga şekli; damgadan sonra yenileniyor; dokununca o kart açılıyor; Android'de küçük ve orta. Widget'ta reklam yok.
- [ ] **Reklam yokken:** uçak modunda kart listesi; boş kutu yok, yerleşim kaymıyor; ödüllü düğmeler gizli. (A-6, D-10)
- [ ] **Reklam varken** (test birimleriyle): banner yalnızca "Kartlarım"ın altında, 4. oturumdan itibaren ve en az 2 kart varken; kart, delme, ödül, paylaşım, giriş, davet, katılma, bekleme ekranlarında yok; Ramazan temalı ekranlarda ve onay kartlarında yok; davetle gelen kullanıcının ilk oturumunda yok. Tam ekran reklam hiç yok. (D-8, D-10)
- [ ] **Ödüllü videolar:** sınırda "7 günlük ek yuva", pakette "48 saat dene"; yarıda kapatınca ödül yok; izin sırası UMP → izleme penceresi → reklam. (D-9, D-13)
- [ ] **Satın alma** (sandbox / License testing): bir paket al → tema açılır, banner KALIR, paket temasıyla ikinci bir ortak kart açılabilir (klasik temayla açılamaz); Plus al → sınırlar ve banner kalkar; Plus bitince banner geri gelir; sil-kur → "Satın alımları geri yükle" → geri gelir. Hesapta ürün yokken ayrı mesaj. Uçak modunda anlaşılır mesaj; ürünler yüklenemezse düğme durumu açıklıyor. Plus ekranında fiyat, dönem, yenilenme koşulu, koşullar ve gizlilik bağlantıları, "aboneliği yönet". Yıllık seçeneğin kazancı mağaza fiyatlarından hesaplanıyor. (E-3, E-4, E-6)
- [ ] **Davet edilen kişi** ücretsiz sınırdayken karta katılabiliyor; ödeme duvarı görmüyor.
- [ ] **Hesap:** çıkış → cihaz girişsiz kipte boş başlıyor, hesaptaki kartlar tekrar girişte geri geliyor. Ayarlar › "Hesabı sil" → hesap ve veri siliniyor, yeniden girişte boş hesap.
- [ ] **Ses ve titreşim:** delme sesi sessiz anahtarına uyuyor; başka uygulamanın müziğini kesmiyor; arka planda ses yok. (A-20)
- [ ] **Ayarlar:** gizlilik, koşullar ve destek doğru dilde açılıyor; "Reklam gizlilik seçenekleri" formu yeniden açıyor (AB test coğrafyasında); dil değişimi; "tüm paketleri göster"; sürüm numarası. (A-10, H-11)
- [ ] **Bölgeye göre paketler:** cihaz bölgesi TR → Ramazan görünür, Paskalya görünmez; bölge DE → tersi; anahtar açıkken hepsi.
- [ ] **iPad:** 11" ve 13"; kart, ızgaralar, sayfalar, satın alma ekranı. (A-7)
- [ ] **En büyük ve en küçük telefon; katlanır profil; sistem yazı boyutu en büyük; "hareketi azalt" açık; ekran okuyucu etiketleri.** (C-16, H-14)
- [ ] **Derin bağlantı:** `ikimo://dev/...` yayın derlemesinde ana ekrana dönüyor; `ikimo://k/KOD` katılma ekranını açıyor. (A-11)
- [ ] **Puanlama isteği:** ilk dolan karttan sonra, başka bir pencereyle (bildirim açıklaması, paylaşım) aynı anda değil. (A-19)

## 7. App Store Connect

- [ ] Metinler girildi: ad, alt başlık, tanıtım metni, açıklama, anahtar kelimeler, yenilikler, adresler; iki dilde. ([store/app-store.md](store/app-store.md)) Sezon içindeyse o sezonun seti ([store/seasonal-keywords.md](store/seasonal-keywords.md)).
- [ ] Kategori: Lifestyle, ikincil Productivity. **Kids / Made for Kids seçilmedi.** (A-4)
- [ ] Yaş derecelendirmesi anketi dürüstçe dolduruldu.
- [ ] **App Privacy** yanıtları girildi ve **Publish** edildi ([store/app-privacy.json](store/app-privacy.json)); Privacy Policy URL iki dilde. (A-15)
- [ ] Ekran görüntüleri: iPhone 6.9", iPhone 6.3", iPad 13"; iki dilde; uygulama içi, fiyatsız, reklamsız, alfasız. (A-8, A-9)
- [ ] Sekiz ürün "Ready to Submit" ve sürüm sayfasında "In-App Purchases and Subscriptions" altında seçili; abonelik grubunun iki dilde adı var. (B-11)
- [ ] App Review Information: iletişim bilgileri; "Sign-in required" işaretsiz; not yapıştırıldı, cihaz satırı dolu, uzunluk ≤ 4000; ekran kaydı eklendi. (A-5, A-16, A-17)
- [ ] Nottaki arayüz yazıları ve sayılar uygulamayla karşılaştırıldı. (A-18)
- [ ] Derleme seçildi; "Manually release this version" tercih edildi.
- [ ] Paid Apps sözleşmesi, vergi ve banka "Active". (E-1)

## 8. Google Play Console

- [ ] Mağaza girişi: başlık, kısa ve tam açıklama, ikon (512), feature graphic (1024 × 500), telefon / 7" / 10" görüntüleri; `en-US` ve `tr-TR`. ([store/google-play.md](store/google-play.md))
- [ ] Kategori: Lifestyle; iletişim e-postası ve web sitesi.
- [ ] **App content** beyanlarının hepsi dolu: Privacy policy, App access, Ads (Yes), Content rating, Target audience (13+; Families yok), Data safety (hesap silme adresiyle), Advertising ID (Yes), diğerleri No/None. (C-2)
- [ ] Reklam kimliği beyanındaki amaçlar veri güvenliği formundaki "Device or other IDs" satırıyla aynı. (C-2)
- [ ] Ürünler ve abonelik etkin; fiyatlar App Store ile aynı kademede.
- [ ] Konum izni beyanı: yalnızca yaklaşık, yalnızca ön planda; arka plan konumu beyanı istenmiyor (istenirse pakette yanlış bir izin vardır; 5.2'ye dön).
- [ ] **Kapalı test:** 12 testçi katıldı ve 14 gün doldu → "Apply for production access". (C-1)
- [ ] Console uyarıları okundu (edge-to-edge, yön kısıtı): engelleyici değil. (C-11)

## 9. Yayın günü ve sonrası

- [ ] AdMob: iki uygulama mağaza kayıtlarına bağlandı. (D-4)
- [ ] AdMob: app-ads.txt → "Check for updates"; 24 saat içinde "Authorized". (D-3)
- [ ] Site: `scripts/make-site.py` içinde `APP_STORE_URL` yazıldı, `LIVE` bayrakları `True` yapıldı, betik çalıştırıldı ve push edildi ("Çok yakında" notları kalktı; davet sayfasında mağaza düğmeleri göründü).
- [ ] `assetlinks.json` içindeki parmak izi Play'in imzalama anahtarınınki; mağazadan kurulan sürümde davet bağlantısı uygulamayı açıyor.
- [ ] Gerçek reklam birimleriyle reklam geldiği mağaza sürümünde görüldü. (D-5)
- [ ] Supabase: plan, kota kullanımı ve proje durumu (duraklatılmamış) denetlendi.
- [ ] Sezon takvimi: sıradaki setin gönderim tarihi takvime yazıldı ([store/seasonal-keywords.md](store/seasonal-keywords.md)).
- [ ] İncelemeden bir dönüş geldiyse [REVIEW_LESSONS_APPLIED.md](REVIEW_LESSONS_APPLIED.md) içine yeni satır olarak yazıldı.

## 10. Güncelleme gönderirken ek olarak

- [ ] İnceleme notunun 1. başlığına değişiklik listesi ve "No new permissions, SDKs, purchases or external links." (doğruysa). (A-21)
- [ ] Yeni eklenti ya da SDK eklendiyse: bölüm 4.2 ve 5.2 denetimleri, App Privacy ve Data safety yeniden gözden geçirildi. (A-2, A-15)
- [ ] Reklam SDK'sı yükseldiyse `PrivacyInfo.xcprivacy` dosyaları yeniden okundu. (A-15)
- [ ] Yeni görsel ya da metin "kids / çocuklar için", fiyat ya da iddia içermiyor. (I-9)
- [ ] Yeni göç varsa: bağlı proje kimliği denetlendi, `db push` yapıldı, göç listeleri karşılaştırıldı; türler yeniden üretildi.
- [ ] Ramazan'dan önceki sürümde bölüm 3 yeniden yapıldı (yeni yılın tarihleriyle).
