/**
 * Taklit mağaza: yalnızca geliştirme sürümünde, gerçek mağaza bağlanamadığında (simülatör,
 * App Store'da henüz tanımlanmamış ürünler) kullanılır. Para alınmaz; kısa bir beklemeden
 * sonra alım "tamamlanır" ki mağaza akışı uçtan uca denenebilsin.
 *
 * Yayın sürümünde asla kullanılmaz: mağaza bağlanamazsa satın alma kapalı görünür.
 */
import { readJson, writeJson } from '@/services/storage';

import type { BuyResult, Deliver, StoreBackend, StorePrice, StoreProductRef, StorePurchase } from './types';

const OWNED_KEY = 'store.dev.owned';
const FAKE_PURCHASE_MS = 700;

export class DevBackend implements StoreBackend {
  readonly simulated = true;
  private deliver: Deliver | null = null;

  constructor(private readonly devPrices: Record<string, StorePrice>) {}

  connect(deliver: Deliver): Promise<boolean> {
    this.deliver = deliver;
    return Promise.resolve(true);
  }

  prices(products: readonly StoreProductRef[]): Promise<Record<string, StorePrice>> {
    return Promise.resolve(Object.fromEntries(products.filter((p) => p.id in this.devPrices).map((p) => [p.id, this.devPrices[p.id]!])));
  }

  async buy(product: StoreProductRef): Promise<BuyResult> {
    await new Promise((resolve) => setTimeout(resolve, FAKE_PURCHASE_MS));
    const purchase = { productId: product.id, transactionId: `dev-${Date.now()}` };
    writeJson(OWNED_KEY, [...this.read().filter((p) => p.productId !== product.id), purchase]);
    await this.deliver?.(purchase);
    return { status: 'purchased' };
  }

  owned(): Promise<StorePurchase[] | null> {
    return Promise.resolve(this.read());
  }

  sync(): Promise<boolean> {
    return Promise.resolve(true);
  }

  private read(): StorePurchase[] {
    return readJson<StorePurchase[]>(OWNED_KEY, []);
  }
}
