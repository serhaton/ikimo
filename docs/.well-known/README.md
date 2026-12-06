# Evrensel bağlantı dosyaları (şablon)

Bu iki dosya **burada işe yaramaz**: GitHub Pages bu depoyu `serhaton.com/ikimo/` altında yayınlar, oysa Apple ve Google dosyaları alan adının **kökünde** arar:

- `https://serhaton.com/.well-known/apple-app-site-association` (uzantısız, `Content-Type: application/json`, yönlendirmesiz)
- `https://serhaton.com/.well-known/assetlinks.json`

Yapılacak: ikisini `serhaton.com` kökünü yayınlayan depoya (`.well-known/` klasörüne) kopyala. O depo GitHub Pages ise kökünde `.nojekyll` dosyası olmalı; yoksa Jekyll nokta ile başlayan klasörü yayınlamaz. Kökte başka uygulamaların kayıtları varsa dosyaları değiştirme, Ikimo'nun kaydını mevcut listeye **ekle**.

`assetlinks.json` içindeki parmak izleri yer tutucudur: Play Console → Setup → App signing → "App signing key certificate" SHA-256 değerini yaz (isteğe bağlı ikinci satır: yükleme anahtarının SHA-256'sı, yerel Release denemeleri için). Kullanılmayan yer tutucu satırı sil.

Denetim:

```bash
curl -sI https://serhaton.com/.well-known/apple-app-site-association | grep -i -E "HTTP|content-type"
curl -s https://app-site-association.cdn-apple.com/a/v1/serhaton.com
curl -s "https://digitalassetlinks.googleapis.com/v1/statements:list?source.web.site=https://serhaton.com&relation=delegate_permission/common.handle_all_urls"
```
