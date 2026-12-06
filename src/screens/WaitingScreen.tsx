/**
 * Karşı tarafı bekleme: kart hazır, davet gönderildi. Biri katılınca ekran kendiliğinden
 * güncellenir. Beklerken kart tek başına da doldurulmaya başlanabilir. Reklam yoktur.
 */
import { useLocalSearchParams } from 'expo-router';
import { useEffect } from 'react';
import { View } from 'react-native';

import { PunchCard } from '@/components/card/PunchCard';
import { Avatar } from '@/components/common';
import { AppText, BigButton, Header, Icon, Screen } from '@/components/ui';
import { useTranslation } from '@/i18n';
import { audio } from '@/services/audio';
import { refreshCard, watchCard } from '@/store/cards';
import { paletteFor, spacing, useTheme } from '@/theme';

import { go, replace, useCardWidth, useShownCard } from './actions';

export function WaitingScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t } = useTranslation();
  const { colors } = useTheme();
  const { bundle, me } = useShownCard(id);
  const width = useCardWidth();
  const others = bundle?.members.filter((m) => m.userId !== me) ?? [];
  const joined = others.length > 0;

  useEffect(() => {
    const stop = watchCard(id);
    // Canlı bağlantı kopsa da kaçırmamak için seyrek bir yoklama.
    const timer = setInterval(() => void refreshCard(id), 8000);
    return () => {
      stop();
      clearInterval(timer);
    };
  }, [id]);

  useEffect(() => {
    if (joined) audio.play('full');
  }, [joined]);

  if (!bundle) {
    return (
      <Screen>
        <Header title={t('waiting.title')} />
      </Screen>
    );
  }
  const palette = paletteFor(bundle.card.theme, bundle.card.color);
  return (
    <Screen scroll palette={palette}>
      <Header title="" onBack={() => replace(`/card/${id}`)} />
      <View style={{ gap: spacing.lg, alignItems: 'center' }}>
        <PunchCard bundle={bundle} me={me} width={width} compact />
        {joined ? (
          <View style={{ alignItems: 'center', gap: spacing.sm }}>
            <View style={{ flexDirection: 'row', gap: spacing.xs }}>
              {others.map((m) => (
                <Avatar key={m.userId} name={m.name} color={m.color} size={44} />
              ))}
            </View>
            <AppText variant="title" center accessibilityRole="header">
              {t('waiting.joined', { name: others.map((m) => m.name).join(', ') })}
            </AppText>
          </View>
        ) : (
          <View style={{ alignItems: 'center', gap: spacing.sm }}>
            <Icon name="clock" color={colors.primary} size={40} />
            <AppText variant="title" center accessibilityRole="header">
              {t('waiting.title')}
            </AppText>
            <AppText variant="body" color={colors.muted} center>
              {t('waiting.body')}
            </AppText>
          </View>
        )}
        <View style={{ alignSelf: 'stretch', gap: spacing.sm }}>
          <BigButton label={t('waiting.open')} onPress={() => replace(`/card/${id}`)} testID="waiting-open" />
          {joined ? null : <BigButton label={t('waiting.resend')} icon="share" tone="ghost" compact onPress={() => go(`/card/${id}/invite`)} />}
        </View>
      </View>
    </Screen>
  );
}
