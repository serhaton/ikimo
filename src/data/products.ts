/**
 * Gerçek parayla satılan ürünler. Fiyat burada tutulmaz: mağazanın panelinde belirlenir ve
 * kullanıcının para birimiyle mağazadan okunur. `devPrice` yalnızca geliştirme sürümünde,
 * mağaza bağlanamadığında gösterilir.
 *
 * Mağazadaki ürün kimliği:
 *  - App Store Connect: com.serhatonal.ikimo.pack.goals   (Apple'da kimlik geliştirici hesabında tekildir)
 *  - Play Console:      pack.goals
 *
 * Herhangi bir satın alma (bir paket ya da Plus) reklamları kalıcı olarak kaldırır.
 */
import { Platform } from 'react-native';

import type { Entitlements } from '@/core/limits';
import type { ThemeId } from '@/core/types';

export const STORE_PREFIX = Platform.OS === 'android' ? '' : 'com.serhatonal.ikimo.';

export const PACK_PRODUCTS = ['pack.goals', 'pack.newyear', 'pack.valentine', 'pack.ramadan', 'pack.easter', 'pack.all'] as const;
export const PLUS_PRODUCTS = ['plus.monthly', 'plus.yearly'] as const;

export type PackProductId = (typeof PACK_PRODUCTS)[number];
export type PlusProductId = (typeof PLUS_PRODUCTS)[number];
export type ProductId = PackProductId | PlusProductId;

export interface Product {
  id: ProductId;
  type: 'in-app' | 'subs';
  devPrice: string;
  /** Geliştirme fiyatının sayısal değeri (yıllık kazanç hesabı için). */
  devAmount: number;
}

export const products: readonly Product[] = [
  { id: 'pack.goals', type: 'in-app', devPrice: '$1.99', devAmount: 1.99 },
  { id: 'pack.newyear', type: 'in-app', devPrice: '$1.99', devAmount: 1.99 },
  { id: 'pack.valentine', type: 'in-app', devPrice: '$1.99', devAmount: 1.99 },
  { id: 'pack.ramadan', type: 'in-app', devPrice: '$1.99', devAmount: 1.99 },
  { id: 'pack.easter', type: 'in-app', devPrice: '$1.99', devAmount: 1.99 },
  { id: 'pack.all', type: 'in-app', devPrice: '$5.99', devAmount: 5.99 },
  { id: 'plus.monthly', type: 'subs', devPrice: '$2.99', devAmount: 2.99 },
  { id: 'plus.yearly', type: 'subs', devPrice: '$19.99', devAmount: 19.99 },
];

export const storeId = (id: ProductId): string => STORE_PREFIX + id;

export function productForStoreId(id: string): Product | undefined {
  return products.find((product) => storeId(product.id) === id);
}

export const packProduct = (theme: Exclude<ThemeId, 'classic'>): PackProductId => `pack.${theme}`;

/** Sahip olunan ürünlerden hak durumu (paketler ve Plus). */
export function entitlementsFrom(owned: readonly ProductId[]): Pick<Entitlements, 'plus' | 'packs'> {
  return {
    plus: owned.some((id) => id.startsWith('plus.')),
    packs: owned.filter((id): id is PackProductId => id.startsWith('pack.')).map((id) => id.slice(5) as ThemeId | 'all'),
  };
}

/** Yıllık abonelik, on iki aylık ödemeye göre yüzde kaç kazandırır? Fiyatlar bilinmiyorsa null. */
export function yearlySavingPercent(monthly: number | null | undefined, yearly: number | null | undefined): number | null {
  if (!monthly || !yearly || monthly <= 0 || yearly <= 0) return null;
  const saving = Math.round((1 - yearly / (monthly * 12)) * 100);
  return saving > 0 ? saving : null;
}
