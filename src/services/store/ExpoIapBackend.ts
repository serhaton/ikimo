/**
 * Gerçek mağaza: expo-iap (iOS'ta StoreKit 2, Android'de Google Play Billing).
 * Kütüphaneye dokunan tek dosya.
 *
 * Akış: `requestPurchase` yalnızca satın almayı başlatır; sonuç dinleyicilere gelir.
 * Tamamlanan her alım önce teslim edilir (sahiplik listesine yazılır), sonra
 * `finishTransaction` ile bitirilir (Android'de "onaylanır"; onaylanmayan alımı Play üç gün
 * sonra iade eder). Bütün ürünler kalıcıdır ya da aboneliktir; tüketilen ürün yoktur.
 *
 * Uygulama kapalıyken tamamlanan ya da yarım kalan alımlar iOS'ta açılışta aynı dinleyiciden
 * gelir. Android'de gelmez: `owned()` her çağrıldığında Play'de bekleyen alımlar da teslim
 * edilip onaylanır.
 */
import type { Purchase } from 'expo-iap';
import { Platform } from 'react-native';

import type { BuyResult, Deliver, StoreBackend, StorePrice, StoreProductRef, StorePurchase } from './types';

type Iap = typeof import('expo-iap');

/** Kütüphanenin yerel modülü bu derlemede yoksa null. */
function loadIap(): Iap | null {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    return require('expo-iap') as Iap;
  } catch {
    return null;
  }
}

/** İşlem kimliği: iOS'ta App Store işlem kimliği, Android'de alım belirtecinin başı. */
function transactionIdOf(purchase: Purchase): string {
  if (Platform.OS !== 'android' || !purchase.purchaseToken) return purchase.id;
  return `gp.${purchase.purchaseToken.slice(0, 32)}`;
}

export class ExpoIapBackend implements StoreBackend {
  readonly simulated = false;
  private iap: Iap | null = null;
  private deliver: Deliver | null = null;
  /** Android abonelik satın alması için: ürün → teklif belirteci. */
  private readonly offerTokens = new Map<string, string>();
  /** Devam eden satın almalar: ürün → sonucu bekleyen çağrı. */
  private readonly waiting = new Map<string, (result: BuyResult) => void>();

  async connect(deliver: Deliver): Promise<boolean> {
    const iap = loadIap();
    if (!iap) return false;
    try {
      if (!(await iap.initConnection())) return false;
    } catch {
      return false;
    }
    this.iap = iap;
    this.deliver = deliver;

    iap.purchaseUpdatedListener((purchase: Purchase) => {
      void (async () => {
        // Onay bekleyen alım ("Satın Almak İçin Sor"): hak verilmez, sonuç sonra gelir.
        if (purchase.purchaseState !== 'purchased') {
          this.settle(purchase.productId, { status: 'pending' });
          return;
        }
        try {
          await deliver({ productId: purchase.productId, transactionId: transactionIdOf(purchase) });
          await iap.finishTransaction({ purchase, isConsumable: false });
          this.settle(purchase.productId, { status: 'purchased' });
        } catch {
          // Teslim edilemedi: işlem bitirilmez, bir sonraki açılışta yeniden gelir.
          this.settle(purchase.productId, { status: 'failed' });
        }
      })();
    });

    iap.purchaseErrorListener((error) => {
      const result: BuyResult = iap.isUserCancelledError(error) ? { status: 'cancelled' } : { status: 'failed' };
      const productId = (error as { productId?: string | null }).productId;
      if (productId) this.settle(productId, result);
      else for (const id of [...this.waiting.keys()]) this.settle(id, result);
    });
    return true;
  }

  async prices(products: readonly StoreProductRef[]): Promise<Record<string, StorePrice>> {
    const iap = this.iap;
    if (!iap) return {};
    const out: Record<string, StorePrice> = {};
    for (const type of ['in-app', 'subs'] as const) {
      const skus = products.filter((p) => p.type === type).map((p) => p.id);
      if (skus.length === 0) continue;
      try {
        const found = (await iap.fetchProducts({ skus, type })) ?? [];
        for (const product of found) {
          out[product.id] = { display: product.displayPrice, amount: product.price ?? null };
          if (type === 'subs' && 'subscriptionOffers' in product) {
            const token = product.subscriptionOffers?.find((offer) => offer.offerTokenAndroid)?.offerTokenAndroid;
            if (token) this.offerTokens.set(product.id, token);
          }
        }
      } catch {
        // Bu türün ürünleri okunamadı: haritada yer almazlar, düğmeleri kapalı görünür.
      }
    }
    return out;
  }

  buy(product: StoreProductRef): Promise<BuyResult> {
    const iap = this.iap;
    if (!iap) return Promise.resolve({ status: 'failed' });
    const sku = product.id;
    const offerToken = this.offerTokens.get(sku);
    return new Promise<BuyResult>((resolve) => {
      this.waiting.set(sku, resolve);
      const request =
        product.type === 'subs'
          ? { apple: { sku }, google: { skus: [sku], subscriptionOffers: offerToken ? [{ sku, offerToken }] : [] } }
          : { apple: { sku }, google: { skus: [sku] } };
      iap
        .requestPurchase({ request, type: product.type })
        // Sonuç dinleyicilerden gelir; burada yalnızca başlatılamayan istek yakalanır.
        .catch((error: unknown) => this.settle(sku, iap.isUserCancelledError(error) ? { status: 'cancelled' } : { status: 'failed' }));
    });
  }

  async owned(): Promise<StorePurchase[] | null> {
    if (!this.iap) return null;
    try {
      const purchases = await this.iap.getAvailablePurchases({ onlyIncludeActiveItemsIOS: true });
      const owned: StorePurchase[] = [];
      for (const purchase of purchases) {
        if (Platform.OS === 'android') {
          // Onay bekleyen alım (nakit ödeme vb.) henüz kullanıcının değildir.
          if (purchase.purchaseState === 'pending') continue;
          await this.acknowledgeAndroid(purchase);
        }
        owned.push({ productId: purchase.productId, transactionId: transactionIdOf(purchase) });
      }
      return owned;
    } catch {
      return null;
    }
  }

  /**
   * Mağazayla eşitleme. iOS'ta StoreKit'in cihazdaki kaydı eksik olabilir (yeni kurulum,
   * başka cihazda yapılan alım): geri yüklemeden önce App Store'dan tazelenmelidir.
   */
  async sync(): Promise<boolean> {
    if (!this.iap) return false;
    try {
      await this.iap.restorePurchases();
      return true;
    } catch {
      return false;
    }
  }

  /** Android: Play'de onaylanmamış alımı teslim edip onaylar. Hak verme yinelenebilir. */
  private async acknowledgeAndroid(purchase: Purchase): Promise<void> {
    if ('isAcknowledgedAndroid' in purchase && purchase.isAcknowledgedAndroid === true) return;
    try {
      await this.deliver?.({ productId: purchase.productId, transactionId: transactionIdOf(purchase) });
      await this.iap?.finishTransaction({ purchase, isConsumable: false });
    } catch {
      // Sonraki açılışta ya da "geri yükle"de yeniden denenir.
    }
  }

  private settle(productId: string, result: BuyResult): void {
    const resolve = this.waiting.get(productId);
    if (!resolve) return;
    this.waiting.delete(productId);
    resolve(result);
  }
}
