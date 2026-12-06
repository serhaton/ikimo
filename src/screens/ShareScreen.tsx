/**
 * Paylaşım görseli: 9:16 dikey bir kart resmi (hikâye boyutu). Görsel cihazda üretilir ve
 * sistemin paylaşım penceresiyle gönderilir. Gizli işlerin başlığı ve kilitli ödüller yazılmaz.
 * Bu ekranda reklam yoktur.
 */
import { useLocalSearchParams } from 'expo-router';
import * as Sharing from 'expo-sharing';
import { useRef, useState } from 'react';
import { useWindowDimensions, View } from 'react-native';
import { captureRef } from 'react-native-view-shot';

import { PunchCard } from '@/components/card/PunchCard';
import { Notice } from '@/components/common';
import { AppText, BigButton, Header, Screen } from '@/components/ui';
import { APP_NAME } from '@/config';
import { cardProgress } from '@/core/completion';
import { useTranslation } from '@/i18n';
import { fonts, paletteFor, radius, s, spacing } from '@/theme';

import { periodOf, useShownCard } from './actions';

export function ShareScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t } = useTranslation();
  const { bundle, me } = useShownCard(id);
  const { width, height } = useWindowDimensions();
  const shot = useRef<React.ComponentRef<typeof View>>(null);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  if (!bundle) {
    return (
      <Screen>
        <Header title={t('share.title')} />
      </Screen>
    );
  }
  const palette = paletteFor(bundle.card.theme, bundle.card.color);
  const period = periodOf(bundle);
  const progress = cardProgress(bundle, period);
  // Önizleme ekrana sığacak kadar; oran her zaman 9:16.
  const frameWidth = Math.min(width - spacing.md * 2, ((height - s(260)) * 9) / 16, s(420));
  const frameHeight = (frameWidth * 16) / 9;
  // Görselde "ben" yoktur: gizli işler ve ödüller, kartı görmeyen biri gibi çizilir.
  const outsider = bundle.card.rule === 'solo' ? me : '';
  const safe = { ...bundle, rewards: [], card: { ...bundle.card, reward: bundle.card.rule === 'solo' ? bundle.card.reward : '' } };

  const share = async () => {
    setBusy(true);
    setFailed(false);
    try {
      const uri = await captureRef(shot, { format: 'png', quality: 1, result: 'tmpfile', width: 1080, height: 1920 });
      if (!(await Sharing.isAvailableAsync())) throw new Error('unavailable');
      await Sharing.shareAsync(uri, { mimeType: 'image/png', UTI: 'public.png', dialogTitle: bundle.card.title });
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen palette={palette}>
      <Header title={t('share.title')} />
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <View ref={shot} collapsable={false} style={{ width: frameWidth, height: frameHeight, backgroundColor: palette.bg, borderRadius: radius.md, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', padding: frameWidth * 0.07, gap: frameWidth * 0.06 }} testID="share-image">
          <AppText maxFontSizeMultiplier={1} color={palette.ink} center style={{ fontFamily: fonts.black, fontSize: frameWidth * 0.085, lineHeight: frameWidth * 0.1 }}>
            {progress.complete ? t('share.complete') : t('share.progress', { done: bundle.card.kind === 'bingo' ? progress.done - 1 : progress.done, total: bundle.card.kind === 'bingo' ? progress.total - 1 : progress.total })}
          </AppText>
          <PunchCard bundle={safe} me={outsider} period={period} width={frameWidth * 0.86} compact={bundle.card.kind !== 'bingo'} />
          <AppText maxFontSizeMultiplier={1} color={palette.muted} style={{ fontFamily: fonts.monoBold, fontSize: frameWidth * 0.04, letterSpacing: 2 }}>
            {APP_NAME.toUpperCase()}
          </AppText>
        </View>
      </View>
      <View style={{ gap: spacing.sm, paddingTop: spacing.md }}>
        {failed ? <Notice text={t('share.failed')} tone={palette.danger} /> : null}
        <BigButton label={t('share.send')} icon="share" onPress={() => void share()} busy={busy} testID="share-send" />
      </View>
    </Screen>
  );
}
