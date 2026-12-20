# Evrensel bağlantı dosyaları (şablon)

Bu iki dosya site alan adının kökünden, olduğu gibi sunulur; Apple ve Google onları orada arar:

- `https://ikimo-app.com/.well-known/apple-app-site-association` (uzantısız, yönlendirmesiz)
- `https://ikimo-app.com/.well-known/assetlinks.json`

Davet yolu `/k` ve `/k/*`; `app.json` içindeki `applinks:ikimo-app.com` ve Android `intentFilters` (`host: ikimo-app.com`, `pathPrefix: /k`) bununla aynı olmalı. Klasör kökündeki `.nojekyll` silinirse GitHub Pages `.well-known/` klasörünü yayınlamaz.

`assetlinks.json` içindeki parmak izleri yer tutucudur: Play Console → Setup → App signing → "App signing key certificate" SHA-256 değerini yaz (isteğe bağlı ikinci satır: yükleme anahtarının SHA-256'sı, yerel Release denemeleri için). Kullanılmayan yer tutucu satırı sil.

Denetim:

```bash
curl -sI https://ikimo-app.com/.well-known/apple-app-site-association | grep -i -E "HTTP|content-type"
curl -s https://app-site-association.cdn-apple.com/a/v1/ikimo-app.com
curl -s "https://digitalassetlinks.googleapis.com/v1/statements:list?source.web.site=https://ikimo-app.com&relation=delegate_permission/common.handle_all_urls"
```
