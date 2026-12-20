/**
 * Reklam birimleri. Sıklık ve yer kuralları burada değil, game/adPolicy.ts içindedir.
 *
 * AdMob yayıncısı pub-4475107857161348; uygulama kimlikleri app.json'dadır. Boş bırakılan
 * birim için reklam istenmez: banner çizilmez, ödüllü düğmeleri görünmez. Sınama birimleri kütüphanenin kendi `TestIds` sabitlerinden okunur.
 */
import { Platform } from 'react-native';

interface AdUnits {
  banner: string;
  rewarded: string;
}

const UNITS: Record<'ios' | 'android', AdUnits> = {
  ios: { banner: 'ca-app-pub-4475107857161348/7064259189', rewarded: 'ca-app-pub-4475107857161348/8105557313' },
  android: { banner: 'ca-app-pub-4475107857161348/1919743717', rewarded: 'ca-app-pub-4475107857161348/9606662043' },
};

export const adUnits: AdUnits = UNITS[Platform.OS === 'android' ? 'android' : 'ios'];
