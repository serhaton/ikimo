/**
 * Geliştirici girişi (yalnızca geliştirme sürümü; yayın derlemesinde ana ekrana döner).
 *   ikimo://dev?lang=tr&reset=1&go=settings     dili ayarla, veriyi sıfırla, bir ekrana git
 *   ikimo://dev?scene=pair                      hazır sahneyi yükle (bkz. screens/scenes.ts)
 */
import { Redirect, router, useLocalSearchParams, type Href } from 'expo-router';
import { useEffect } from 'react';

import { DEV_TOOLS } from '@/config';
import { loadScene, resetEverything } from '@/screens/scenes';
import { useSettings } from '@/store/settings';

export default function DevRoute() {
  const params = useLocalSearchParams<{ lang?: string; go?: string; reset?: string; scene?: string; onboarded?: string }>();

  useEffect(() => {
    if (!DEV_TOOLS) return;
    if (params.reset === '1') resetEverything();
    if (params.lang === 'tr' || params.lang === 'en') useSettings.getState().set({ language: params.lang });
    if (params.onboarded === '1') useSettings.getState().set({ onboarded: true });
    const scene = params.scene ? loadScene(params.scene) : null;
    router.replace((scene ?? (params.go ? `/${params.go}` : '/')) as Href);
  }, [params.go, params.lang, params.onboarded, params.reset, params.scene]);

  if (!DEV_TOOLS) return <Redirect href="/" />;
  return null;
}
