/**
 * Uygulamanın adı ve kimlikleri: tek yer. Ad mağazada alınmışsa yalnızca burası,
 * app.json ("name") ve locales/*.json değişir.
 */
export const APP_NAME = 'Ikimo';

/** Mağazada görünen tam adlar (yalnızca belgelerde ve paylaşım metninde kullanılır). */
export const STORE_NAME = { tr: 'Ikimo: Ortak Damga Kartları', en: 'Ikimo: Shared Punch Cards' } as const;

export const BUNDLE_ID = 'com.serhatonal.ikimo';
export const APP_SCHEME = 'ikimo';

/** Sitenin kökü (GitHub Pages, docs/ klasörü). */
export const SITE_URL = 'https://serhaton.com/ikimo';

export const SUPPORT_EMAIL = 'serhaton@gmail.com';

/**
 * Mağaza sayfaları. Uygulama yayınlanınca doldurulur; boşken "Bizi puanla"
 * yalnızca sistemin puanlama penceresini dener.
 */
export const STORE_LINKS = {
  /** App Store Connect → App Information → Apple ID (yalnızca rakam). */
  appleId: '6843742179',
  androidPackage: BUNDLE_ID,
} as const;

/**
 * Ekran görüntüsü modu: mağaza görselleri alınırken açılır
 * (EXPO_PUBLIC_SCREENSHOT_MODE=1). Reklamlar, izin pencereleri ve hata ayıklama
 * katmanları gizlenir; hazır sahneler yüklenir. Yayın derlemesinde tanımsız olmalıdır.
 */
export const SCREENSHOT_MODE = process.env.EXPO_PUBLIC_SCREENSHOT_MODE === '1';

/**
 * Sınama araçları (/dev rotası, hazır sahneler). Geliştirme sürümünde hep açık;
 * mağaza derlemesinde (eas.json) bu değişken tanımlı değildir, araçlar kapalı kalır.
 */
export const DEV_TOOLS = __DEV__ || process.env.EXPO_PUBLIC_DEV_TOOLS === '1';

/**
 * Geliştirme arka ucu (EXPO_PUBLIC_DEV_BACKEND=1): sahte kullanıcı, cihazda duran "hesap"
 * verisi ve sahte bir karşı taraf. Hiçbir hesap ya da anahtar olmadan uygulama baştan sona
 * gezilebilir. Ekran görüntüsü kipi de bunu kullanır. Yayın derlemesinde tanımsızdır.
 */
export const DEV_BACKEND = process.env.EXPO_PUBLIC_DEV_BACKEND === '1' || SCREENSHOT_MODE;

/** Supabase projesi (herkese açık değerler; hizmet anahtarı uygulamaya hiç girmez). */
export const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';
export const SUPABASE_KEY = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? '';
/** Gerçek arka uç yapılandırılmış mı? Değilse giriş gerektiren özellikler kendini açıklar. */
export const BACKEND_CONFIGURED = SUPABASE_URL !== '' && SUPABASE_KEY !== '';

/** Google ile giriş istemci kimlikleri (Google Cloud → Credentials). */
export const GOOGLE_WEB_CLIENT_ID = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID ?? '';
export const GOOGLE_IOS_CLIENT_ID = process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID ?? '';
