/**
 * Tek banner: yalnızca "Kartlarım" listesinin en altında. Gösterilip gösterilmeyeceğine
 * game/adPolicy.ts karar verir. Yüklenemezse yer kaplamaz, yerleşim kaymaz (ders A-6, D-10):
 * alan ancak reklam geldikten sonra açılır.
 */
import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { SCREENSHOT_MODE } from '@/config';
import { retryDelay, shouldShowBanner, type AdUser } from '@/game/adPolicy';
import { ads, useAdsStarted } from '@/services/ads';

export function AdBanner({ user }: { user: AdUser }) {
  const started = useAdsStarted();
  const [loaded, setLoaded] = useState(false);
  // Yüklenemeyen banner artan aralıklarla yeniden istenir; yoksa oturum boyunca boş kalırdı.
  const [failures, setFailures] = useState(0);
  const [round, setRound] = useState(0);
  useEffect(() => {
    if (failures === 0) return;
    const timer = setTimeout(() => setRound(failures), retryDelay(failures - 1));
    return () => clearTimeout(timer);
  }, [failures]);
  if (SCREENSHOT_MODE || !shouldShowBanner('home', user, started)) return null;
  const banner = ads.banner();
  if (!banner) return null;
  const { BannerAd, BannerAdSize } = banner.lib;
  return (
    <View style={loaded ? undefined : { height: 0, overflow: 'hidden' }}>
      <BannerAd
        key={round}
        unitId={banner.unitId}
        size={BannerAdSize.ANCHORED_ADAPTIVE_BANNER}
        onAdLoaded={() => setLoaded(true)}
        onAdFailedToLoad={() => {
          setLoaded(false);
          setFailures((n) => n + 1);
        }}
      />
    </View>
  );
}
