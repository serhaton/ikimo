/**
 * Yerel anahtar-değer deposu (MMKV): senkron ve çok hızlı. Ayarlar, girişsiz kartlar ve
 * giden kutusu burada durur; uygulama açılışında beklemeden okunur.
 */
import { createMMKV } from 'react-native-mmkv';
import type { StateStorage } from 'zustand/middleware';

export const kv = createMMKV({ id: 'ikimo' });

/** zustand `persist` ara katmanının beklediği arayüze uyarlama. */
export const zustandKvStorage: StateStorage = {
  getItem: (name) => kv.getString(name) ?? null,
  setItem: (name, value) => kv.set(name, value),
  removeItem: (name) => {
    kv.remove(name);
  },
};

export function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = kv.getString(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function writeJson(key: string, value: unknown): void {
  kv.set(key, JSON.stringify(value));
}

/** Çakışma olasılığı yok sayılabilecek rastgele kimlik (UUID v4 biçiminde). */
export function newId(): string {
  const hex = (n: number) => Array.from({ length: n }, () => Math.floor(Math.random() * 16).toString(16)).join('');
  return `${hex(8)}-${hex(4)}-4${hex(3)}-${'89ab'[Math.floor(Math.random() * 4)]}${hex(3)}-${hex(12)}`;
}
