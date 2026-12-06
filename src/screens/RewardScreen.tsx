/**
 * Kart doldu: kısa bir kutlama ve ödül. Ortak kartta kilitli ödüller burada açılır.
 * Bu ekranda reklam yoktur. İlk dolan karttan sonra (kural tutuyorsa) puanlama istenir.
 */
import { useLocalSearchParams } from 'expo-router';
import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, { useReducedMotion, ZoomIn } from 'react-native-reanimated';

import { PunchCard } from '@/components/card/PunchCard';
import { Label } from '@/components/common';
import { AppText, BigButton, Header, Icon, Screen } from '@/components/ui';
import { cardProgress } from '@/core/completion';
import { useTranslation } from '@/i18n';
import { review } from '@/services/review';
import { refreshCard } from '@/store/cards';
import { promptVisible } from '@/store/prompt';
import { paletteFor, radius, spacing } from '@/theme';

import { go, goHome, periodOf, replace, useCardWidth, useShownCard } from './actions';

export function RewardScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t } = useTranslation();
  const { bundle, me } = useShownCard(id);
  const width = useCardWidth();
  const reduced = useReducedMotion();
  const complete = bundle ? cardProgress(bundle, periodOf(bundle)).complete : false;
  const demo = bundle?.card.demo ?? false;

  // Kilitli ödüller sunucuda açıldı: yeniden çekilir.
  useEffect(() => void refreshCard(id), [id]);

  useEffect(() => {
    if (!complete) return;
    const timer = setTimeout(() => void review.cardCompleted(id, { demo, otherPromptVisible: promptVisible() }), 1600);
    return () => clearTimeout(timer);
  }, [complete, demo, id]);

  if (!bundle) {
    return (
      <Screen>
        <Header title="" />
      </Screen>
    );
  }
  const { card, members } = bundle;
  const palette = paletteFor(card.theme, card.color);
  const shared = card.rule !== 'solo';
  const rewards = shared
    ? members.map((m) => ({ who: m.userId === me ? t('common.you') : m.name, text: bundle.rewards.find((r) => r.authorId === m.userId)?.text ?? '' })).filter((r) => r.text !== '')
    : card.reward
      ? [{ who: '', text: card.reward }]
      : [];

  return (
    <Screen scroll palette={palette}>
      <Header title="" onBack={() => replace(`/card/${id}`)} />
      <View style={{ gap: spacing.lg, alignItems: 'center' }}>
        <Animated.View entering={reduced ? undefined : ZoomIn.duration(320)}>
          <Icon name="gift" color={palette.primary} size={56} />
        </Animated.View>
        <AppText variant="display" center accessibilityRole="header">
          {complete ? t('reward.title') : t('reward.notYet')}
        </AppText>
        <PunchCard bundle={bundle} me={me} period={periodOf(bundle)} width={width} compact />
        {complete ? (
          <View style={{ alignSelf: 'stretch', gap: spacing.sm }}>
            {rewards.length === 0 ? (
              <AppText variant="body" color={palette.muted} center>
                {t('reward.none')}
              </AppText>
            ) : null}
            {rewards.map((r, index) => (
              <View key={index} style={{ padding: spacing.md, borderRadius: radius.md, backgroundColor: palette.surface, borderWidth: 1, borderColor: palette.line, gap: spacing.xs }}>
                <Label>{r.who ? t('reward.from', { name: r.who }) : t('card.reward.label')}</Label>
                <AppText variant="heading">{r.text}</AppText>
              </View>
            ))}
          </View>
        ) : null}
        <View style={{ alignSelf: 'stretch', gap: spacing.sm }}>
          {complete ? <BigButton label={t('share.title')} icon="share" onPress={() => go(`/card/${id}/share`)} testID="reward-share" /> : null}
          <BigButton label={t('home.new')} icon="plus" tone="secondary" onPress={() => replace('/new')} />
          <BigButton label={t('home.title')} tone="ghost" compact onPress={() => goHome()} testID="reward-home" />
        </View>
      </View>
    </Screen>
  );
}
