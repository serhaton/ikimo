/**
 * Paketler: her biri bir tema (renkler), bir damga şekli, hazır kart şablonları ve o temanın
 * widget görünümüdür. Hazır listeler herkese açıktır; temanın görünümü (renkler ve damga)
 * paketi alanlara ya da reklamla 48 saatlik denemeye açılır.
 */
import type { StampShape, ThemeId } from '@/core/types';

import type { PackProductId } from './products';

export interface Pack {
  id: ThemeId;
  stamp: StampShape;
  /** Klasik, Ramazan ve Paskalya ücretsizdir (ürünü yok). */
  product: PackProductId | null;
}

export const PACKS: Record<ThemeId, Pack> = {
  classic: { id: 'classic', stamp: 'hole', product: null },
  goals: { id: 'goals', stamp: 'bolt', product: 'pack.goals' },
  newyear: { id: 'newyear', stamp: 'star', product: 'pack.newyear' },
  valentine: { id: 'valentine', stamp: 'heart', product: 'pack.valentine' },
  ramadan: { id: 'ramadan', stamp: 'crescent', product: null },
  easter: { id: 'easter', stamp: 'egg', product: null },
};

/** Yeni yıl geri sayımı için: bir sonraki 1 Ocak (cihaz saatiyle). */
export function nextNewYear(now = new Date()): Date {
  return new Date(now.getFullYear() + 1, 0, 1, 0, 0, 0);
}

/** Bingo kartının ortasında yazan yıl: yılın son çeyreğinde bir sonraki yıl. */
export function bingoYear(now = new Date()): string {
  return String(now.getMonth() >= 9 ? now.getFullYear() + 1 : now.getFullYear());
}
