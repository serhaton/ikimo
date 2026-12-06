/**
 * Tek banner: yalnızca "Kartlarım" listesinin en altında. Gösterilip gösterilmeyeceğine
 * game/adPolicy.ts karar verir. Yüklenemezse yer kaplamaz, yerleşim kaymaz (ders A-6, D-10):
 * alan ancak reklam geldikten sonra açılır.
 */
import { useState } from 'react';
import { View } from 'react-native';

import { SCREENSHOT_MODE } from '@/config';
import { shouldShowBanner, type AdUser } from '@/game/adPolicy';
import { ads, useAdsStarted } from '@/services/ads';

export function AdBanner({ user }: { user: AdUser }) {
  const started = useAdsStarted();
  const [loaded, setLoaded] = useState(false);
  if (SCREENSHOT_MODE || !shouldShowBanner('home', user, started)) return null;
  const banner = ads.banner();
  if (!banner) return null;
  const { BannerAd, BannerAdSize } = banner.lib;
  return (
    <View style={loaded ? undefined : { height: 0, overflow: 'hidden' }}>
      <BannerAd unitId={banner.unitId} size={BannerAdSize.ANCHORED_ADAPTIVE_BANNER} onAdLoaded={() => setLoaded(true)} onAdFailedToLoad={() => setLoaded(false)} />
    </View>
  );
}
