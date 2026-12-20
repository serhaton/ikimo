# docs/

Ikimo'nun yazılı belgeleri, mağaza metinleri ve web sitesi. Site ve mağaza metinleri iki dilde (Türkçe, İngilizce). Bu klasör GitHub Pages ile `https://ikimo-app.com/` adresinde yayınlanır.

## İçinde ne var

| Dosya / klasör | Ne |
|---|---|
| `DECISIONS.md` | Kurulum sırasında verilen kararlar (Karar · Neden · Değiştirmek için). |
| `OWNER_TODO.md` | Sahibin yapması gereken işler, sırasıyla (hesaplar, kimlikler, mağaza kayıtları, anahtarlar). **Önce bunu oku.** |
| `REVIEW_LESSONS_APPLIED.md` | Önceki uygulamaların inceleme derslerinden Ikimo'ya uygulananlar ve denetim komutları. |
| `RELEASE_CHECKLIST.md` | Gönderim öncesi adım adım kontrol listesi: Supabase, iftar vakti denetimi, yerel iOS ve Android derleme tarifleri, cihaz denemeleri. |
| `CREDITS.md` | Yazı tipleri, sesler, çizimler, vakit hesabı, veri ve kütüphane lisansları. |
| `store/app-store.md` | App Store Connect metinleri, kategori, yaş derecelendirmesi, App Privacy, ürünler, dokuz başlıklı inceleme notu. |
| `store/google-play.md` | Play Console metinleri, ürünler, içerik derecelendirmesi, hedef kitle, reklam kimliği beyanı, veri güvenliği formu. |
| `store/app-privacy.json` | App Privacy yanıtlarının makinece okunur hâli. |
| `store/seasonal-keywords.md` | Yılbaşı, 14 Şubat, Ramazan ve Paskalya için alt başlık ve anahtar kelime setleri; gönderim takvimi. |
| `store/icon-*.png`, `store/feature-graphic-*.png` | Mağaza ikonları ve Play feature graphic (`scripts/make-assets.py` üretir). |
| `index.html` | Dil seçici: tarayıcı dili Türkçeyse `tr/`, değilse `en/`. |
| `tr/`, `en/` | Site sayfaları: `index.html` (tanıtım), `support.html`, `privacy.html`, `terms.html`, `account-deletion.html`. |
| `k/index.html` | Davet karşılama sayfası: `https://ikimo-app.com/k/?c=KOD`. Kodu büyük harflerle gösterir, uygulamayı açmayı dener, mağaza düğmelerini sunar. |
| `style.css` | Sitenin tek stil dosyası. |
| `assets/` | Site ikonu ve paylaşım görselleri (`icon.png`, `og-tr.png`, `og-en.png`). |
| `.well-known/` | Evrensel bağlantı dosyalarının **şablonları**; asılları alan adının kökünde durmalı (içindeki README'ye bak). |
| `app-ads.txt` | AdMob satırının başvuru kopyası (asıl dosya alan adının kökünde). |
| `.nojekyll` | GitHub Pages'in dosyaları Jekyll'den geçirmeden yayınlaması için. |

## Tek kaynak kuralı

- **Mağaza metinleri** `scripts/appstore/metadata.py` içinde durur. `store/*.md` dosyalarındaki `<!-- meta:… -->` blokları oradan üretilir; bloğu elle düzenleme.

  ```bash
  python3 scripts/appstore/metadata.py --write    # blokları yeniden yaz
  python3 scripts/appstore/metadata.py --check    # uzunluklar, tutarlılık, reklam kuralı sayıları (CI çalıştırır)
  ```

- **Site sayfaları** `scripts/make-site.py` tarafından üretilir; `index.html`, `tr/`, `en/`, `k/` ve `style.css` dosyalarını elle düzenleme.

  ```bash
  python3 scripts/make-site.py
  ```

- Gizlilik politikası (`tr|en/privacy.html`), App Privacy yanıtları (`store/app-privacy.json`) ve Play veri güvenliği formu (`store/google-play.md` bölüm 5.8) aynı gerçeği anlatır; biri değişirse üçü birlikte güncellenir.
- Reklam kuralları `src/game/adPolicy.ts` içindedir; inceleme notunun 8. başlığı, destek ve gizlilik sayfaları aynı sayıları taşır.

## Nasıl yayınlanır

GitHub Pages, `main` dalının `docs/` klasöründen yayınlar (depo ayarı: Pages → Source: Deploy from a branch → `main` / `docs`). Özel alan adı `ikimo-app.com` (depo ayarı: Pages → Custom domain; `CNAME` dosyası bunu tutar, silinmez). Eski `serhaton.com/ikimo/...` adresleri GitHub tarafından buraya yönlendirilir. Push'tan birkaç dakika sonra site güncellenir.

Yayın günü `scripts/make-site.py` içinde `APP_STORE_URL` yazılır ve `LIVE` bayrakları açılır; o zamana kadar mağaza düğmeleri "Çok yakında" notuyla, davet sayfasında gizli durur.

## Kök alan adında durması gerekenler

Site alan adının kökünde yayınlandığı için şu üç dosya doğrudan bu klasörden sunulur (`.nojekyll` sayesinde nokta ile başlayan klasör de yayınlanır):

| Adres | Dosya |
|---|---|
| `https://ikimo-app.com/.well-known/apple-app-site-association` | `.well-known/apple-app-site-association` |
| `https://ikimo-app.com/.well-known/assetlinks.json` | `.well-known/assetlinks.json` |
| `https://ikimo-app.com/app-ads.txt` | `app-ads.txt` |
