/**
 * Mağaza ekran görüntüleri için: `ikimo://shot/<sahne>?lang=tr` hazır sahneyi kurar ve o
 * ekrana geçer. Yalnızca geliştirme araçları açıkken çalışır; yayın derlemesinde ana ekrana döner.
 */
import { Redirect, router, useLocalSearchParams, type Href } from 'expo-router';
import { useEffect } from 'react';

import { DEV_TOOLS } from '@/config';
import { useSettings } from '@/store/settings';

import { loadScene } from './scenes';

export function ShotScreen() {
  const { scene, lang } = useLocalSearchParams<{ scene: string; lang?: string }>();
  useEffect(() => {
    if (!DEV_TOOLS) return;
    const path = loadScene(scene) ?? '/';
    if (lang === 'tr' || lang === 'en') useSettings.getState().set({ language: lang });
    router.replace(path as Href);
  }, [scene, lang]);
  if (!DEV_TOOLS) return <Redirect href="/" />;
  return null;
}
