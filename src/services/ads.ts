/**
 * Reklam servisi (AdMob). Ekranlar reklam kütüphanesini doğrudan çağırmaz; yalnızca buradaki
 * `ads` nesnesini ve <AdBanner> bileşenini kullanır. Kurallar game/adPolicy.ts içindedir.
 *
 *   ads.start()                 // açıklamadan sonra: rıza formu → izleme izni → SDK (bir kez)
 *   await ads.showRewarded()    // 'earned' | 'closed' | 'unavailable'
 *
 * Yalnızca iki reklam vardır: kullanıcının kendi seçtiği ödüllü video ve "Kartlarım"
 * listesinin en altındaki tek banner. Tam ekran geçiş reklamı yoktur.
 *
 * Sıra: önce Google'ın rıza formu (UMP; yalnızca gereken bölgelerde çıkar), sonra iOS izleme
 * izni (ATT), en son SDK başlatılır (ders D-9). İzin verilmese de reklam gösterilir; yalnızca
 * kişiselleştirilmez. İlk açılışta hiçbir soru sorulmaz: SDK ilk reklamdan hemen önce,
 * uygulamanın kendi kısa açıklamasından sonra başlar (ders A-14).
 *
 * Geliştirme ve sınama derlemelerinde yalnızca sınama birimleri kullanılır (ders C-7).
 * Yerel modülü olmayan bir geliştirme derlemesinde kısa bir bekleme reklamı taklit eder.
 */
import { Platform, TurboModuleRegistry } from 'react-native';
import { create } from 'zustand';

import { DEV_BACKEND, SCREENSHOT_MODE } from '@/config';
import { AD_RULES, retryDelay } from '@/game/adPolicy';
import { useSettings } from '@/store/settings';

import { adUnits } from './ads.config';
import { adFree, startStore } from './store';

type Gma = typeof import('react-native-google-mobile-ads');
type Rewarded = ReturnType<Gma['RewardedAd']['createForAdRequest']>;

export type RewardedResult = 'earned' | 'closed' | 'unavailable';

/** Taklit reklamın süresi (ms). */
const FAKE_AD_MS = 900;
/** Ödüllü reklamın yüklenmesi için en çok bu kadar beklenir (ms). */
const REWARDED_WAIT_MS = 8000;

interface AdsState {
  /** SDK başlatıldı: banner çizilebilir. */
  started: boolean;
  rewardedReady: boolean;
  /** Kullanıcının bölgesinde reklam rızası sonradan değiştirilebilmeli mi (ör. AB)? */
  privacyOptions: boolean;
}
const useAds = create<AdsState>(() => ({ started: false, rewardedReady: false, privacyOptions: false }));

let gma: Gma | null = null;
/** Yerel modül yok ya da geliştirme arka ucu: reklamlar taklit edilir. */
let fake = false;
let warming: Promise<void> | null = null;
let rewarded: Rewarded | null = null;
let attempt = 0;

/**
 * Geliştirme sürümünde her zaman sınama birimleri kullanılır. Cihaza elle kurulan deneme
 * derlemesi EXPO_PUBLIC_TEST_ADS=1 ile yapılır (eas.json: development ve preview).
 */
const testAds = __DEV__ || process.env.EXPO_PUBLIC_TEST_ADS === '1';
const unit = (kind: 'banner' | 'rewarded'): string => {
  if (!gma) return '';
  if (testAds) return kind === 'banner' ? gma.TestIds.ADAPTIVE_BANNER : gma.TestIds.REWARDED;
  return adUnits[kind];
};

function loadRewarded(): void {
  const unitId = unit('rewarded');
  if (!gma || !unitId) return;
  const { RewardedAd, RewardedAdEventType, AdEventType } = gma;
  const ad = RewardedAd.createForAdRequest(unitId);
  ad.addAdEventListener(RewardedAdEventType.LOADED, () => {
    attempt = 0;
    rewarded = ad;
    useAds.setState({ rewardedReady: true });
  });
  ad.addAdEventListener(AdEventType.ERROR, () => {
    // Yükleme başarısız: artan aralıklarla yeniden dene (ders D-2).
    if (rewarded === ad || rewarded === null) setTimeout(loadRewarded, retryDelay(attempt++));
  });
  ad.load();
}

async function prepare(): Promise<void> {
  // Reklam başlatma mağaza yanıtını en çok 3 saniye bekler: satın almış kullanıcıya soru sorulmasın.
  await Promise.race([startStore(), new Promise((resolve) => setTimeout(resolve, AD_RULES.storeWaitMs))]);
  // Yerel modül bu derlemede var mı? Yoksa kütüphaneyi yüklemeye çalışmak bile hata ekranı açar.
  if (DEV_BACKEND || !TurboModuleRegistry.get('RNGoogleMobileAdsModule')) {
    fake = __DEV__ || DEV_BACKEND;
    useAds.setState({ rewardedReady: fake });
    // Sahte reklamda da açıklama bir kez gösterilir; gerçek akışla aynı davranış.
    if (fake) useSettings.getState().set({ adConsentDone: true });
    return;
  }
  let lib: Gma;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    lib = require('react-native-google-mobile-ads') as Gma;
    // 1) Rıza formu: yalnızca gereken bölgelerde (ör. AB) görünür.
    const consent = await lib.AdsConsent.gatherConsent().catch(() => undefined);
    useAds.setState({ privacyOptions: consent?.privacyOptionsRequirementStatus === lib.AdsConsentPrivacyOptionsRequirementStatus.REQUIRED });
    // 2) iOS izleme izni. Reddedilirse reklamlar kişiselleştirilmeden gösterilir.
    if (Platform.OS === 'ios') {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const tracking = require('expo-tracking-transparency') as typeof import('expo-tracking-transparency');
      await tracking.requestTrackingPermissionsAsync().catch(() => undefined);
    }
    // 3) SDK. Uygulamanın yaş derecesiyle uyumlu: yalnızca herkese uygun (G) reklam istenir (ders A-13).
    await lib
      .default()
      .setRequestConfiguration({ maxAdContentRating: lib.MaxAdContentRating.G })
      .catch(() => undefined);
    await lib.default().initialize();
  } catch {
    // SDK başlatılamadı: şimdilik reklam yok, sonraki istek yeniden dener.
    warming = null;
    return;
  }
  gma = lib;
  useSettings.getState().set({ adConsentDone: true });
  useAds.setState({ started: true });
  loadRewarded();
}

export const ads = {
  /**
   * İzinleri sorar, SDK'yı başlatır ve ilk ödüllü reklamı yükler. Bir kez çalışır; tekrar
   * çağırmak zararsızdır. Çağıran, bundan önce uygulamanın kendi açıklamasını göstermiş olmalıdır.
   */
  start(): Promise<void> {
    if (SCREENSHOT_MODE) return Promise.resolve();
    warming ??= prepare();
    return warming;
  },

  /** Önceki oturumda rıza akışı tamamlandıysa SDK açıklama gerekmeden yeniden başlar. */
  resume(): void {
    if (useSettings.getState().adConsentDone && !adFree()) void ads.start();
  },

  /**
   * Ödüllü videoyu gösterir. Gerekirse SDK'yı başlatır ve reklamın yüklenmesini kısa süre bekler.
   *  - 'earned': sonuna kadar izlendi, ödül verilir.
   *  - 'closed': kullanıcı erken kapattı, ödül yok.
   *  - 'unavailable': gösterilecek reklam yok (çağıran dürüstçe söyler).
   * Asla hata fırlatmaz.
   */
  async showRewarded(): Promise<RewardedResult> {
    await ads.start();
    if (fake) return new Promise((resolve) => setTimeout(() => resolve('earned'), FAKE_AD_MS));
    if (!gma) return 'unavailable';
    const deadline = Date.now() + REWARDED_WAIT_MS;
    while (!rewarded && Date.now() < deadline) await new Promise((resolve) => setTimeout(resolve, 250));
    const ad = rewarded;
    if (!ad) return 'unavailable';
    const { RewardedAdEventType, AdEventType } = gma;
    rewarded = null;
    useAds.setState({ rewardedReady: false });

    return new Promise<RewardedResult>((resolve) => {
      let earned = false;
      let settled = false;
      const done = (result: RewardedResult) => {
        if (settled) return;
        settled = true;
        resolve(result);
        loadRewarded();
      };
      ad.addAdEventListener(RewardedAdEventType.EARNED_REWARD, () => {
        earned = true;
      });
      ad.addAdEventListener(AdEventType.CLOSED, () => done(earned ? 'earned' : 'closed'));
      ad.addAdEventListener(AdEventType.ERROR, () => done('unavailable'));
      ad.show().catch(() => done('unavailable'));
    });
  },

  /** Banner bileşeni için: kütüphane ve birim kimliği (yoksa null). */
  banner(): { lib: Gma; unitId: string } | null {
    const unitId = unit('banner');
    return gma && unitId ? { lib: gma, unitId } : null;
  },
};

/** Reklam rızası formunu yeniden açar (Ayarlar → Reklam gizlilik seçenekleri). Asla hata fırlatmaz. */
export function showAdPrivacyOptions(): Promise<void> {
  if (!gma) return Promise.resolve();
  return gma.AdsConsent.showPrivacyOptionsForm().then(
    () => undefined,
    () => undefined,
  );
}

/** "Reklam gizlilik seçenekleri" satırı gösterilsin mi? Yalnızca rıza formunun gerektiği bölgelerde. */
export function useAdPrivacyOptions(): boolean {
  return useAds((s) => s.privacyOptions);
}

/**
 * Ödüllü reklam teklif edilebilir mi? SDK henüz başlamadıysa evet (ilk dokunuşta açıklama
 * gösterilip başlatılır); başladıysa yalnızca reklam hazırken (hazır değilse düğme gizlenir).
 */
export function useRewardedOfferable(): boolean {
  const started = useAds((s) => s.started);
  const ready = useAds((s) => s.rewardedReady);
  const explained = useSettings((s) => s.adConsentDone);
  return ready || (!started && !explained);
}

/** SDK başladı mı (banner çizilebilir mi)? */
export function useAdsStarted(): boolean {
  return useAds((s) => s.started);
}
