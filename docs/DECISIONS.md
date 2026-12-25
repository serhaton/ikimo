# Kararlar

Yapım sırasında soru sorulmadan verilen kararlar. Her satır: ne karar verildi, neden, değiştirmek için nereye bakılır.

## Ürün ve sınırlar

| Karar | Neden | Değiştirmek için |
|---|---|---|
| Üç basamak. Ücretsiz: 3 tek kişilik kart, **toplam 1** ortak kart, kartta en çok 2 kişi; Klasik, Ramazan ve Paskalya temaları. Paket: teması kalıcı + paket temalarıyla her türden 1 ortak kart daha (paket sayısıyla artmaz; deneme ve Plus'la açılan tema bu hakkı vermez). Plus: sınırsız, kartta 8 kişiye kadar, bütün paketler, reklamsız | Herkes ortak kartı bir kez denesin ve davet göndersin (büyüme buradan gelir); ikinci ortak kart para istesin. Ramazan ve Paskalya dinî/mevsimlik içerik olduğu için satılmaz (20.12.2026 kararı) | `src/core/limits.ts` (`FREE_LIMITS`), `src/core/types.ts` (`MAX_MEMBERS`); sunucudaki karşılığı `supabase/migrations/…_schema.sql` içindeki `max_members` kısıtı |
| "Haftalık kartlar" Plus'ta **sınırsız**; ücretsiz sürümde de bir ortak haftalık kart açılabilir (ücretsiz tek ortak kart hakkıyla) | İlk sorudaki "ev arkadaşlarımla" yanıtı haftalık kart hazırlıyor; ilk kart ödeme duvarına çıkmamalı. Mağaza metni buna göre "sınırsız ortak ve haftalık kart" diyor | `canCreateCard` (`src/core/limits.ts`), `scripts/appstore/metadata.py` |
| Katılınan kartlar sınıra sayılmaz; davet edilen kişi hiçbir ödeme duvarı görmez ve ilk oturumunda reklam görmez | Davet eden kişinin deneyimini davet edilenin cüzdanı bozmasın | `countsTowardLimit` (`src/core/limits.ts`), `invitedFirstSession` (`src/store/settings.ts`), `src/game/adPolicy.ts` |
| Hazır kartlar (şablonlar) herkese açık; paket yalnızca görünümü ve damgayı açar. Paketi olmayan kullanıcı aynı listeyi klasik görünümle alır | "Ramazan kartı" gibi içerik para duvarı arkasında kalmasın; satılan şey görünüm | `draftFromTemplate` (`src/data/templates.ts`), `withShownTheme` (`src/screens/actions.ts`) |
| Tema denemesi (ödüllü reklam) tek kartta 48 saat; süre bitince kart klasik görünüme döner, içeriği kalır | Deneme bir şey silmemeli | `AD_RULES.themeTrialHours`, `withShownTheme` |
| Plus tema paketlerini içermez | Abonelik ile tek seferlik ürünler birbirini yemesin; Plus ekranında açıkça yazıyor | `src/data/products.ts` (`entitlementsFrom`), `plus.packsNote` metni |
| Kupon kartı = onaylı kural; kartın sahibi onaylayandır | Kuponu veren onaylar, alan "kullandım" der | `rulesFor` (`src/screens/NewCardScreen.tsx`), `classic.coupon` şablonu |
| Gizli iş, yazarı kendi yarısını basınca karşı tarafa görünür | "Sürpriz" yapılınca açılmalı; kural sunucuda da uygulanıyor (`secret_revealed`) | `visibleTitle` (`src/core/completion.ts`), `…_functions.sql` |
| "Sıra sende" önerisi en az damgası olana gider; eşitlikte en uzun süredir bir şey yapmayana | Yarış değil, denge | `whoseTurn` (`src/core/balance.ts`) |
| Haftalık kartta sıra her hafta bir kişi kayar; hafta Pazartesi başlar (cihaz saatiyle) | Aynı iş hep aynı kişide kalmasın | `src/core/weekly.ts` |
| Tek cihaz kipinde çocuk "yaptım" der; onay ve geri alma iki basamaklı toplama sorusunun arkasında. Kart cihazda durur, hesap açılmaz | Çocuğa hesap açtırmamak; mağaza kurallarındaki ebeveyn kapısı | `parentGate` (`src/screens/actions.ts`), `parentGateQuestion` (`src/core/invite.ts`) |
| İlk girişte ad ve renk bir kez sorulur (sağlayıcıdan gelen ad hazır yazılı) | Ortak kartta karşı tarafa görünen tek şey bunlar | `IDENTITY_KEY` (`src/screens/SignInScreen.tsx`) |
| Arşivlenen kart listeden kalkar; "Arşiv (n)" satırından ayarlarına ulaşılır | Silmeden kaldırmak için | `src/screens/HomeScreen.tsx` |
| Hesap silme, kullanıcının sahibi olduğu ortak kartları diğer üyeler için de siler; onay için "SİL" yazılır | Sahipsiz kart kalmasın; geri alınamaz iş yanlışlıkla yapılmasın | `supabase/functions/delete-account`, `settings.delete.*` metinleri |

## Veri ve arka uç

| Karar | Neden | Değiştirmek için |
|---|---|---|
| Karma depolama: girişsiz kartlar, demo ve tek cihaz kartları cihazda (MMKV); hesaptaki kartlar Supabase'de, cihazda önbellek ve giden kutusuyla | Giriş istemeden çalışmak ve çevrimdışı delmek | `src/services/data/*`, `src/store/cards.ts` |
| İlk girişte yalnızca tek kişilik kartlar hesaba taşınır; taşıma aynı kimlikle yazar, yarıda kesilirse kopya üretmez | Demo ve tek cihaz kartlarının sunucuda anlamı yok | `src/core/migration.ts` |
| "Dolu" bilgisi hiçbir yere yazılmaz; her damga bir satırdır, durum satırlardan türetilir. Anahtar (kart, sıra, kullanıcı, dönem) | Aynı istek iki kez gelse de tek damga; çakışma çözmek gerekmez | `src/core/completion.ts`, `punches` tablosu |
| Supabase projesi: `ikimo` (kimlik `uegammcxoqngfvvtyhos`, Frankfurt). `pati-uzat` projesine dokunulmadı | İstenen | `.env.local` (`SUPABASE_PROJECT_REF`), `supabase link` |
| Yetki sınaması hizmet anahtarı olmadan: doğrudan veritabanı bağlantısı, tek işlem içinde rol ve kimlik taklidi, sonunda geri alma (ROLLBACK) | Hizmet anahtarı hiçbir dosyaya yazılmasın; uzak veritabanında iz kalmasın | `supabase/tests/rls.mjs` |
| Veritabanı ile sunucu fonksiyonları arasındaki ortak sır veritabanının içinde üretilir (`private.config`); depoda yoktur | Depoda sır bulunmasın | `…_notify_realtime_cron.sql` |
| Sunucu fonksiyonları `verify_jwt = false` ile dağıtılır; kimlik fonksiyonun içinde doğrulanır | Veritabanı tetikleyicisi JWT taşımaz; `prayer-times` girişsiz de çağrılır | `supabase/config.jsonc`, `supabase/functions/_shared/admin.ts` |
| Bildirimler Edge Function'dan doğrudan APNs ve FCM'e gider; anahtarlar yoksa gönderim sessizce atlanır | Üçüncü bir bildirim servisi ve onun kimliği gerekmesin | `supabase/functions/_shared/push.ts` |
| Sessiz saatlerde (23:00–08:00, alıcının saat dilimi) bildirim sessiz gelir; "sıra sende" günde en çok bir; hatırlatma yerel saatle 18:00, "7 gün sonra açılıyor" 10:00 | Rahatsız etmemek | `supabase/functions/notify`, `remind`, `private.notification_log` |
| Satın almaların sunucuda makbuz doğrulaması yok; haklar mağazadan okunur ve bilgi amaçlı `entitlements` tablosuna yansıtılır | Tek kişilik proje için sunucu makbuz altyapısı ağır. **Risk:** değiştirilmiş bir istemci grup sınırını aşabilir | `src/services/store/*`; doğrulama eklenecekse yeni bir Edge Function |
| Oturum, anahtarı SecureStore'da duran şifreli MMKV'de saklanır | Jeton düz metin durmasın; SecureStore'un boyut sınırına takılmasın | `src/services/supabase.ts` |
| Apple ile giriş yalnızca iOS'ta; Android'de Google | Android'de Apple girişi web akışı ister | `src/services/auth/SupabaseAuth.ts` |
| Yerel Supabase örneği kurulmadı (Docker çalışmıyordu); göçler doğrudan uzak projeye gönderildi | Makinede Docker kapalıydı | `supabase start` |

## Reklam ve satın alma

| Karar | Neden | Değiştirmek için |
|---|---|---|
| Tam ekran geçiş reklamı yok. Tek banner yalnızca "Kartlarım"ın altında; ilk 3 oturumda ve 2 karttan azken çıkmaz. Ödüllü video her zaman kullanıcının seçimi | Ürünün tonu; kurallar tek dosyada ve inceleme notuyla aynı | `src/game/adPolicy.ts` (dört sayı `scripts/appstore/metadata.py --check` ile nota karşı denetlenir) |
| Banner'ı yalnızca etkin Ikimo Plus kaldırır; paket kaldırmaz, Plus bitince banner geri gelir. İsteğe bağlı ödüllü videolar kalır | Tek seferlik 1,99 $'lık paketin reklamı sonsuza dek kaldırması aboneliğin değerini düşürüyordu (20.12.2026 kararı) | `AdUser.plus` (`src/game/adPolicy.ts`), `adFree` (`src/services/store`) |
| Kim ne alıyor, satın alma yapılan her yerde aynı sözlerle yazar: Plus ekranında üç sütunlu tablo, Paketler ve paket ekranında "Paket sana ne verir?", Yeni kart ekranında sınıra takılacak kart için önceden uyarı, Kartlarım'da plan özeti | Kapsam satın almadan önce net olsun (ders E-6) | `src/components/common/Plans.tsx` |
| Gerçek reklam birimleri boş; `app.json` içinde Google'ın örnek uygulama kimlikleri, kodda kütüphanenin `TestIds` değerleri | Başka bir uygulamanın kimliği kalmasın; yayın öncesi sahibi doldurur | `src/services/ads.config.ts`, `app.json` |
| Reklam SDK'sı açılışta başlamaz: önce uygulamanın açıklaması, sonra rıza formu (UMP) → izleme izni (ATT) → SDK | Ders A-14, D-9 | `src/services/ads.ts` |
| Ödüllü reklam düğmesi SDK başlamadan önce görünür (ilk dokunuşta açıklama); SDK başladıktan sonra yalnızca reklam hazırsa | Tepkisiz düğme kalmasın (A-6) | `useRewardedOfferable` |
| iOS ürün kimlikleri `com.serhatonal.ikimo.` önekli, Android'de öneksiz | App Store'da ürün kimliği hesap genelinde tekil; Play'de uygulama içinde | `STORE_PREFIX` (`src/data/products.ts`) |
| Geliştirme fiyatları: paket $1.99, hepsi $3.99, Plus aylık $2.99, yıllık $19.99 | Yalnızca taklit mağazada görünür; gerçek fiyat mağazadan gelir | `src/data/products.ts` |
| Fiyatı gelmeyen ürünün düğmesi kapalıdır ve nedeni yazar | E-4: ürün yüklenemezse uygulama takılmasın | `store.unavailable` |

## İftar sayacı

| Karar | Neden | Değiştirmek için |
|---|---|---|
| Sayaç varsayılan olarak kapalı; kullanıcı açınca konum istenir ya da yer listeden seçilir | Konum izni ancak kullanıcı istediğinde | `src/screens/IftarSettingsScreen.tsx` |
| Hesap `adhan` ile cihazda; dakika yukarı yuvarlanır | Erken göstermektense geç göstermek | `src/core/iftar.ts` |
| Enlem 62°'nin üstündeyse ya da gün 3 saatten kısa / 20 saatten uzunsa sayaç gizlenir | Yanlış saat göstermektense hiç göstermemek | `RELIABILITY` (`src/core/iftar.ts`) |
| Türkiye'de resmî vakit (`prayer-times` fonksiyonu, Diyanet) hesaptan 15 dakikadan fazla saparsa resmî veri atılır **ve sayaç gizlenir** | İki kaynak çelişiyorsa hangisinin yanlış olduğu bilinemez | `src/services/iftar.ts` (`refreshOfficial`) |
| İlçe koordinatı cihazda adından bulunur; bulunamazsa ya da il merkezinden çok uzaksa ilçe ayarlanmaz | Yanlış ilçe = yanlış vakit | `chooseDistrict` |
| Sayaç ülke bazında uzaktan kapatılabilir (`seasons.iftar_disabled_countries`) | Hatalı bir vakit fark edilirse sürüm beklemeden kapatmak için | `supabase/seed.sql`, `seasons` tablosu |
| Ramazan 2027 ilk günü 8 Şubat 2027, 30 gün (gömülü yedek); `seasons` tablosundan güncellenir | Hilale göre bir gün oynayabilir | `RAMADAN_2027` (`src/core/seasons.ts`) |
| Ramazan seçeneği ve paketi yalnızca Türkçe dilde ya da listelenen bölgelerde görünür; "Bütün paketleri göster" hepsini açar | İlgisiz bölgede dinî içerik öne çıkmasın | `packMatchesLocale` |

## Görünüm ve teknik

| Karar | Neden | Değiştirmek için |
|---|---|---|
| Koyu zemin, kart kendi rengiyle; paket ekranı paketin renklerine bürünür. Koyu kartlarda (yılbaşı, Ramazan) kart üstü yazı açık renk | Kontrast | `src/theme/colors.ts` |
| Yazı tipleri Bricolage Grotesque ve DM Mono (derlemeye gömülü) | Açılışta yükleme beklenmesin | `app.json` (`expo-font`), `src/theme/tokens.ts` |
| Bütün sorular uygulamanın kendi penceresiyle sorulur (tek `PromptHost`) | Sistem pencereleriyle çakışmayı denetleyebilmek (puanlama isteği) | `src/store/prompt.ts` |
| Widget'lar iki platformda `expo-widgets` ile; düzenler `.ios.tsx` / `.android.tsx` olarak ayrı | iOS SwiftUI, Android Jetpack Compose bileşenleri kullanıyor | `src/widgets/*`, `app.json` |
| Arka plan kipi yalnızca uzak bildirim için açık: ortak kartta bir şey değişince gelen bildirim arka plandaki uygulamayı uyandırır, kartlar çekilir ve widget yenilenir. Elle kapatılmış uygulamayı iOS uyandırmaz; o zaman widget uygulama açılınca yenilenir (19 Aralık 2026'da değişti; önce kip hiç yoktu) | Karşı taraf damga vurunca widget eski kalıyordu. Kip gerçekten kullanıldığı için A-1'e aykırı değil | `src/services/background.ts`, `index.ts`, `enableBackgroundRemoteNotifications` (`app.json`) |
| Widget: zemin kartın rengi; en çok 12 kart ve 30 damga yazılır; gizli işin başlığı yazılmaz; kilit ekranı widget'ı sabitlenen kartı gösterir | Küçük alan; sürpriz bozulmasın | `src/widgets/summary.ts`, `strings.ts` |
| Widget alt satırı önceliği: kart doldu → onay bekleyen → karşı tarafın son 24 saatteki damgası → "Sıra sende" → kalan delik | Karşı tarafın yeni hareketi daha güncel bilgi | `lineFor` (`src/widgets/summary.ts`) |
| Android widget'ında damgalar Unicode karakter; dokununca kart açılmaz | Kütüphane Android'de bağlantı açmayı sunmuyor | `src/widgets/IkimoCard.android.tsx` |
| Mağaza derlemesinde geliştirme istemcisinin "yerel ağ" izin metni Info.plist'ten çıkarılır | Yalnızca kullanılan izin metinleri kalsın (A-2) | `plugins/withStorePermissions.js` |
| Paylaşım görseli 1080×1920; kilitli ödüller ve gizli işler görselde yer almaz | Hikâye boyutu; sürpriz bozulmasın | `src/screens/ShareScreen.tsx` |
| Geliştirici ekranı (`/dev`, `/shot`) yalnızca geliştirme derlemesinde; yayın derlemesinde ana ekrana döner | A-11 | `DEV_TOOLS` (`src/config.ts`) |
| `Ikimo-build-prompt.md` depoya alınmadı | Yapım talimatı ürünün parçası değil | `.gitignore` |

## İlk kullanım ve 14 Şubat (18 Aralık 2026 revizyonu)

| Karar | Neden | Değiştirmek için |
|---|---|---|
| İlk açılış iki adım: önce dokunulan örnek kart (kalbin iki yarımı), sonra "Kiminle dolduracaksın?" | Uygulama kendini anlatmıyordu; yarım kalp fikri okunarak değil denenerek anlaşılıyor | `src/screens/WelcomeScreen.tsx` |
| Karşılama ekranında "Davet kodum var" | Davetle gelen kişi bağlantı uygulamayı açmazsa kodu girecek yeri bulamıyordu | `WelcomeScreen.tsx` |
| Yeni kart formu kısa: ad ve ödül görünür; delik sayısı, kural, üye sayısı, renk "Kartı özelleştir" altında. Hazır hâli ortak olan kartta "Kiminle?" de oraya iner | İlk kart tek ekranda, kaydırmadan oluşturulabilsin | `src/screens/NewCardScreen.tsx` |
| Kart seçme ekranı "Sevgilinle / Ev ve aile / Kendin için" diye bölümlü; her kartın tek cümlelik sade açıklaması var | "Liste · İkimiz birlikte" gibi tür adları ilk kez gören birine bir şey söylemiyordu | `audience`, `blurb` (`src/data/templates.ts`) |
| 14 Şubat dönemi 1 Kasım – 14 Şubat. Bu aralıkta "Sevgilimle" seçeneği ve ana ekrandaki öneri "14 Şubat'a 14 şey" kartını açar; dönem dışında "İkimizin kartı" | 14 Şubat paketi öne çıksın; `seasons` tablosundaki öne çıkma penceresinden (15 Ocak) bağımsız, sürüm beklemeden | `valentineSeason` (`src/core/seasons.ts`), `coupleTemplateId` |
| Ana ekranda çift kartı önerisi: 14 Şubat döneminde en üstte, geri sayımla; çift kartı olan kullanıcıya gösterilmez, çarpıyla kalıcı kapatılır | Öne çıksın ama tek başına kullanan kişiyi sürekli rahatsız etmesin | `HomeScreen.tsx`, `coupleHeroHidden` |
| 14 Şubat paketine ikinci hazır kart: "10 aşk kuponu" (onaylı kupon kartı) | Paket tek kartla zayıf kalıyordu | `valentine.coupons` (`templates.ts`) |
| Paket ekranında ana düğme "Kartı hazırla" (ücretsiz); satın alma "Paketin görünümü" bölümünde ikincil. | Kullanıcı önce kartı kursun; görünüm sonra satılır. Fiyat ve kilit kuralları değişmedi | `PackScreen` (`src/screens/PacksScreen.tsx`) |
| Ortak kart gönderilirken "1 Kart · 2 Giriş · 3 Davet" adım göstergesi | Girişin neden ve ne kadar süreceği görünsün | `Steps` (`src/components/common`) |
| Boş kartta tek satırlık ipucu; karşı taraf katılmadıysa kart ekranında "Davet bağlantısını gönder" düğmesi | Kart açılınca ne yapılacağı belli olsun | `CardScreen.tsx` |
| Bingo: işaretli kare, vurgu rengi kartın rengiyle aynıysa mürekkep rengine döner; kareye basılı tutunca hedef düzenlenir | Klasik görünümde işaretlenen kare kartın içinde kayboluyordu (yılbaşı kartı hatası) | `PunchCard.tsx` |
| Listelerde bingo kartı küçük bir ızgara önizlemesiyle gösterilir | Ana ekranda tek kart bütün ekranı kaplıyordu | `PunchCard.tsx` (`compact`) |
| Karşılama tanıtım olduğunu belli eder: ilerleme çizgisi, "Tanıtımı geç" ve kartta "Örnek" etiketi | Örnek kart gerçek kart sanılıyordu | `WelcomeScreen.tsx` (`IntroBar`) |
| Numara yazan kalp tek parça çizilir (orta çizgi yok) | Yarım kalp çizgisi numaranın üstünden geçip okunmaz yapıyordu | `Stamp.tsx` (`HEART_WHOLE`) |
| Ölçüm: Google Analytics for Firebase (proje `ikimo-842cb`, ücretsiz plan). Olaylar tek dosyada ve sağlayıcıdan bağımsız; kart adı, ödül, kod ya da kimlik hiçbir olayda yok. Reklam kimliği toplanmaz, reklam sinyalleri kapalı, otomatik ekran raporu kapalı (ekran adı rota kalıbıdır). Geliştirme derlemesinde toplama kapalı | Pengolo ve Tersten'deki kurulumla aynı; insanların nerede takıldığını görmek için | `src/services/analytics.ts`, `analytics.firebase.ts`, `firebase.json` |
| Firebase ayar dosyaları `firebase/` altında ve depoya girmez; iOS dinamik çerçevelerle derlenir | Depo herkese açık; Firebase iOS'ta çerçeve ister | `.gitignore`, `app.json` (`expo-build-properties`) |
| Firebase, Google girişinin durduğu `ikimo-516915` bulut projesine eklenmedi; ayrı proje açıldı | O projede faturalandırma açık: Firebase eklenince kullandıkça öde planına geçiyor ve geri alınamıyor | Firebase konsolu |
| Widget düzenleri veri gelmese de çizilir (`props` boş olabilir) | Boş veride düzen hata veriyordu | `src/widgets/*` |

## Başlangıç günü ve bingo (19 Aralık 2026)

| Karar | Neden | Değiştirmek için |
|---|---|---|
| Kartın bir başlangıç günü olabilir (`cards.starts_on`). O güne kadar kareler yazılır, damga vurulmaz; geri alma serbesttir | Yeni yıl bingosu yıl başlamadan, Ramazan kartı Ramazan'dan önce doldurulmasın | `src/core/start.ts`, `tapSlot` (`src/screens/actions.ts`) |
| Yeni yıl bingosu 1 Ocak'ta başlar. Ramazan kartları ve "Paskalya'ya 14 yumurta" `seasons.first_day` gününde başlar (Ramazan 8 Şubat 2027, Paskalya geri sayımı 15 Mart 2027); gün kart oluşturulurken karta kopyalanır | Günler sunucuda durur, uygulama güncellemesi gerekmez | `seasons` tablosu, `Template.starts` (`src/data/templates.ts`) |
| `seasons.first_day` değişirse o güne bağlı hesap kartları da kayar (tetikleyici). Cihazda duran kartlar oluşturuldukları günde kalır | Ramazan hilale göre bir gün oynayabilir | `private.season_moved()` |
| Alanı olmayan eski yıl bingosu (ortasında yıl yazan, adı o yılı taşıyan) o yılın 1 Ocak'ında başlar; hesaptakiler göçle dolduruldu | Var olan "2027 Bingo" kartları da kapsansın | `startDay()` |
| Kilit yalnızca uygulamada uygulanır; sunucu damgayı reddetmez | Saat dilimi farkında giden kutusu sonsuza dek takılmasın | `punches_insert` kuralı |
| Başlangıç günü bildirimi: hesaptaki kartta sunucu, kullanıcının saatiyle 9'da, kart ve üye başına bir kez; cihazdaki kartta yerel bildirim. İzin "Başlayınca haber ver" düğmesiyle istenir | Tek kişilik kartta bildirim izni başka yerde istenmiyor | `due_reminders()`, `notifications.setStartReminder`, `remindOnStart` |
| Bingoda yeni bir satır, sütun ya da çapraz tamamlanınca kutlama penceresi açılır; ortak kartta karşı tarafa "Bingo!" bildirimi gider | Tamamlanan çizgi yalnızca küçük bir noktayla belli oluyordu | `lineCount` (`src/core/bingo.ts`), `supabase/functions/notify` |
| Bingonun orta karesi iş ekranında kendi sayfasını açar: bedava olduğu yazar, sahibi üstündeki yazıyı değiştirir | Orta kareye dokununca "Kart bulunamadı" çıkıyordu | `CenterSquare` (`src/screens/ItemScreen.tsx`) |
| Mağaza görüntüsündeki bingo sahnesi başlangıç günü beklemez | Görüntüde işaretli kareler var | `src/screens/scenes.ts` |
| Haftalık kartta (ev işleri) her işin altında haftanın yedi günü durur; damga işin yapıldığı günün dönemine yazılır. Gelmemiş güne damga vurulmaz, geçmiş gün sonradan işaretlenebilir | Hangi gün ne yapıldığı görünsün; ileri tarihe damga atılmasın | `weekDays`, `dayOpen` (`src/core/weekly.ts`), `PunchCard` haftalık dalı |
| Eski haftalık damgalar (dönemi haftanın Pazartesi günü) Pazartesi sayılır; veri taşınmadı. Denge ve "sıra sende" bütün haftayı sayar | Dönem biçimi aynı (tarih), göç gerekmedi | `counted` (`src/core/balance.ts`), `due_reminders()` |
| Haftalık kartın sayacı ve "Yaptım" listesi bugünü gösterir | Izgara haftayı zaten gösteriyor | `periodOf` (`src/screens/actions.ts`) |
| Haftalık kartın başlığında haftanın tarih aralığı ve her günün ayın günü yazar; hafta cihazın bölgesindeki ilk günle başlar (ör. ABD'de Pazar). Sunucudaki "sıra sende" haftayı Pazartesi'den sayar | Günlerin hangi tarih olduğu anlaşılmıyordu | `setWeekFirstDay` (`src/core/weekly.ts`), `app/_layout.tsx` |
| Başlangıç günü olan delikli kart günleri sayar (Ramazan'ın 30 günü, Paskalya'ya 14 gün): her delikte gün numarası, altında tarihi yazar; bugünün deliği vurgulanır. Günü olmayan eski Ramazan temalı kartta sezonun ilk günü kullanılır | Ramazan kartında hangi deliğin hangi gün olduğu belli değildi | `dayStart` (`PunchCard`, `CardScreen`) |
| Damga numarası şekle göre yerleşir (hilalde kucağındaki boşluğa) ve arkasına kart rengi serilir | Çizgi rakamın üstünden geçip okunmaz yapıyordu (hilal, şimşek, yıldız) | `LABEL` (`src/components/card/Stamp.tsx`) |
| Günleri sayan kartta (Ramazan, Paskalya geri sayımı) her delik kendi gününde açılır: gelmemiş günün deliğine damga vurulmaz, geçmiş gün sonradan işaretlenebilir. Kural yalnızca uygulamada | Ramazan kartı gün gelmeden doldurulmasın | `dayStartOf`, `slotDay` (`src/core/start.ts`), `tapSlot` |
| APNs ortamını sunucu bulur: kayıtlı ortam jetonu reddederse (BadDeviceToken) öteki denenir, tutarsa `device_tokens.sandbox` düzeltilir; ikisi de reddederse jeton silinir. Uygulama `sandbox` alanını yalnızca geliştirme derlemesinde yazar | Xcode'dan kurulan Release derlemesi geliştirme ortamındadır ama `__DEV__` yanlıştır: jetonlar üretime gönderilip siliniyordu, hiçbir bildirim gitmiyordu | `sendApns` (`supabase/functions/_shared/push.ts`), `registerDevice` |

## Site ve mağaza belgeleri

| Karar | Neden | Değiştirmek için |
|---|---|---|
| Site `docs/` altında, GitHub Pages ile `https://ikimo-app.com/`; sayfalar `scripts/make-site.py` ile üretilir | Tek kaynak, iki dil | `scripts/make-site.py` |
| Davet sayfası `docs/k/index.html`: uygulama yüklüyse açar, değilse mağazaya yönlendirir; mağaza bağlantıları yayına kadar kapalı | Bağlantı yayından önce ölü mağaza sayfasına gitmesin | `APP_STORE_URL`, `LIVE` (`scripts/make-site.py`) |
| Mağaza metinleri depoda ve uzunlukları betikle denetlenir; inceleme notundaki İngilizce arayüz yazıları uygulamadakiyle birebir | A-16, A-18, I-11 | `scripts/appstore/metadata.py`, `docs/store/*` |
| Sezonluk anahtar kelime takvimi: 8 Oca, 8 Şub, 22 Şub, 6 Mar, 22 Mar 2027 | Yılbaşı → 14 Şubat → Ramazan → Paskalya sırası | `docs/store/seasonal-keywords.md` |

## Sadeleştirme (25 Aralık 2026)

| Karar | Neden | Değiştirmek için |
|---|---|---|
| Ekranlarda açıklama paragrafı yok: başlık, düğme ve gerekiyorsa tek kısa satır. Kısa tanıtım kendiliğinden açılmaz, Ayarlar'dadır. Ücretsiz sınırların doluluğu ana ekrandan Ayarlar › Ikimo Plus satırına taşındı | İlk kullananlar uygulamayı yazı yüzünden karışık buldu | `src/i18n/tr.ts`, `en.ts` |
| Demo eş kaldırıldı. Daha önce açılmış demo kartlar "DEMO" etiketiyle çalışmaya devam eder | Fazladan seçenek akışı karıştırıyordu | `src/services/data/partnerBot.ts` |
| Delik açılamayacak kart için hatırlatma gelmez: başlamamış, dolmuş, arşivlenmiş, silinmiş. Başlamamış kartta yalnızca "bugün başlıyor" bildirimi gider | 2027 Bingo 1 Ocak'tan önce her gün hatırlatılıyordu | `src/core/reminders.ts`, `due_reminders()` |
| Yarım saatten uzun aradan sonra öne gelmek yeni oturum sayılır | iOS uygulamayı bellekte tuttuğu için "ilk 3 oturum" günlerce bitmiyordu | `src/core/session.ts` |
| Aynı kartı izleyen her ekran kendi canlı kanalını açar | Aynı kanala ikinci dinleyici eklemek hata fırlatıp bütün uygulamayı hata ekranına düşürüyordu | `SupabaseRepository.subscribe` |
