/**
 * Mağaza servisi: tema paketleri (tek seferlik) ve Plus aboneliği (iki platformda expo-iap).
 *
 *   startStore()                      // uygulama açılışında bir kez
 *   const { prices, owned } = useStore();
 *   await buy('pack.goals');          // 'purchased' | 'cancelled' | 'pending' | 'failed'
 *   await restore();                  // 'restored' | 'nothing' | 'failed'
 *
 * Sahiplik her açılışta mağazadan yenilenir: ürün iade edildiyse ya da abonelik bittiyse
 * listeden düşer, yeni cihazda kendiliğinden geri gelir. Çevrimdışı açılışta son bilinen
 * sahiplik kullanılır. Satın alma giriş gerektirmez; giriş yapılmışsa hak durumu hesaba da
 * yansıtılır (bkz. services/account.ts).
 */
import { track } from '@/services/analytics';
import { useNow } from '@/services/clock';
import { useMemo } from 'react';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { DEV_BACKEND, SCREENSHOT_MODE } from '@/config';
import { activeTrials, hasPurchasedAnything, type Entitlements } from '@/core/limits';
import { entitlementsFrom, productForStoreId, products, storeId, type ProductId } from '@/data/products';
import { zustandKvStorage } from '@/services/storage';
import { useSettings } from '@/store/settings';

import { DevBackend } from './DevBackend';
import { ExpoIapBackend } from './ExpoIapBackend';
import type { BuyResult, StoreBackend, StorePrice, StorePurchase } from './types';

export interface StoreState {
  /** Mağaza bağlı ve satın alma yapılabilir. */
  ready: boolean;
  /** Bağlantı denemesi bitti (başarılı ya da değil). */
  settled: boolean;
  /** Taklit mağaza (geliştirme): para alınmaz. */
  simulated: boolean;
  /** Ürün → fiyat. Fiyatı olmayan ürün satılamaz. */
  prices: Partial<Record<ProductId, StorePrice>>;
  /** Sahip olunan paketler ve etkin abonelik. */
  owned: ProductId[];
}

export const useStore = create<StoreState>()(
  persist((): StoreState => ({ ready: false, settled: false, simulated: false, prices: {}, owned: [] }), {
    name: 'store.v1',
    storage: createJSONStorage(() => zustandKvStorage),
    partialize: ({ owned }) => ({ owned }),
  }),
);

let backend: StoreBackend | null = null;
let starting: Promise<void> | null = null;
const listeners = new Set<() => void>();

/** Sahiplik değişince çağrılır (hak durumunu hesaba yansıtmak için). */
export function onOwnedChange(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function setOwned(owned: ProductId[]): void {
  useStore.setState({ owned });
  // Herhangi bir satın alma reklamları kalıcı olarak kaldırır: abonelik bitse de bu işaret kalır.
  if (owned.length > 0 && !useSettings.getState().everPurchased) useSettings.getState().set({ everPurchased: true });
  listeners.forEach((listener) => listener());
}

async function deliver(purchase: StorePurchase): Promise<void> {
  const product = productForStoreId(purchase.productId);
  if (!product) return;
  const { owned } = useStore.getState();
  if (!owned.includes(product.id)) setOwned([...owned, product.id]);
}

/** Sahipliği mağazadan yeniler; okunamazsa eldeki liste korunur. */
async function refreshOwned(): Promise<boolean> {
  const owned = await backend?.owned();
  if (!owned) return false;
  const ids = owned.map((p) => productForStoreId(p.productId)?.id).filter((id): id is ProductId => !!id);
  setOwned([...new Set(ids)]);
  return true;
}

async function connect(): Promise<void> {
  const refs = products.map((product) => ({ id: storeId(product.id), type: product.type }));
  const unprefix = (found: Record<string, StorePrice>) =>
    Object.fromEntries(
      Object.entries(found).flatMap(([id, price]) => {
        const product = productForStoreId(id);
        return product ? [[product.id, price]] : [];
      }),
    ) as Partial<Record<ProductId, StorePrice>>;

  let candidate: StoreBackend = new ExpoIapBackend();
  let connected = DEV_BACKEND ? false : await candidate.connect(deliver);
  let prices = connected ? unprefix(await candidate.prices(refs)) : {};

  // Geliştirme: gerçek mağaza yoksa ya da ürünler henüz tanımlı değilse taklit mağaza.
  if ((__DEV__ || DEV_BACKEND) && Object.keys(prices).length === 0) {
    candidate = new DevBackend(Object.fromEntries(products.map((p) => [storeId(p.id), { display: p.devPrice, amount: p.devAmount }])));
    connected = await candidate.connect(deliver);
    prices = unprefix(await candidate.prices(refs));
  }

  backend = candidate;
  useStore.setState({ ready: connected, simulated: candidate.simulated, prices });
  if (connected) await refreshOwned();
}

/** Uygulama açılışında bir kez çağrılır (kök yerleşimden). */
export function startStore(): Promise<void> {
  if (SCREENSHOT_MODE) {
    useStore.setState({ settled: true });
    return Promise.resolve();
  }
  starting ??= connect()
    .catch(() => undefined)
    .then(() => {
      useStore.setState({ settled: true });
    });
  return starting;
}

/** Ürünü satın alır. Sahiplik, sonuç dönmeden önce işlenmiştir. */
export async function buy(id: ProductId): Promise<BuyResult> {
  await startStore();
  const product = products.find((p) => p.id === id);
  if (!backend || !product || !useStore.getState().prices[id]) return { status: 'failed' };
  const result = await backend.buy({ id: storeId(id), type: product.type });
  track('purchase', { product: id, status: result.status });
  return result;
}

/**
 * "Satın alımları geri yükle": önce mağazayla eşitlenir, sonra sahiplik yenilenir.
 *  - 'restored': ürün bulundu.
 *  - 'nothing': mağazaya ulaşıldı ama bu hesapta geri yüklenecek ürün yok.
 *  - 'failed': mağazaya ulaşılamadı.
 */
export async function restore(): Promise<'restored' | 'nothing' | 'failed'> {
  await startStore();
  await backend?.sync();
  if (!(await refreshOwned())) return 'failed';
  return useStore.getState().owned.length > 0 ? 'restored' : 'nothing';
}

/** Şu anki hak durumu (React dışı kod için). */
export function getEntitlements(now = Date.now()): Entitlements {
  const { adSlotUntil, trials } = useSettings.getState();
  return { ...entitlementsFrom(useStore.getState().owned), adSlotUntil, trials: activeTrials(trials, now) };
}

/** Hak durumu: paketler, Plus, reklamla açılan yuva ve tema denemeleri. */
export function useEntitlements(): Entitlements {
  const owned = useStore((s) => s.owned);
  const adSlotUntil = useSettings((s) => s.adSlotUntil);
  const trials = useSettings((s) => s.trials);
  const now = useNow();
  return useMemo(() => ({ ...entitlementsFrom(owned), adSlotUntil, trials: activeTrials(trials, now) }), [owned, adSlotUntil, trials, now]);
}

/** Bu cihazda bir satın alma yapıldı mı (reklamlar kalıcı olarak kapalı)? */
export function purchasedAnything(): boolean {
  return hasPurchasedAnything(entitlementsFrom(useStore.getState().owned), useSettings.getState().everPurchased);
}

export function usePurchasedAnything(): boolean {
  const owned = useStore((s) => s.owned);
  const ever = useSettings((s) => s.everPurchased);
  return owned.length > 0 || ever;
}

export type { BuyResult, StorePrice } from './types';
