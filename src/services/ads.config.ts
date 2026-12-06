/**
 * Reklam birimleri. Sıklık ve yer kuralları burada değil, game/adPolicy.ts içindedir.
 *
 * Gerçek AdMob reklam birimleri henüz açılmadı (docs/OWNER_TODO.md). Boş bırakılan birim
 * için reklam istenmez: banner çizilmez, ödüllü düğmeleri görünmez. Uygulama kimlikleri
 * app.json'dadır. Sınama birimleri kütüphanenin kendi `TestIds` sabitlerinden okunur.
 */
import { Platform } from 'react-native';

interface AdUnits {
  banner: string;
  rewarded: string;
}

const UNITS: Record<'ios' | 'android', AdUnits> = {
  ios: { banner: '', rewarded: '' },
  android: { banner: '', rewarded: '' },
};

export const adUnits: AdUnits = UNITS[Platform.OS === 'android' ? 'android' : 'ios'];
