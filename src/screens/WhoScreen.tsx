/**
 * "Kim ne yaptı": denge çubuğu (yarış değil, denge), sıra önerisi, son hareketler ve
 * kilitli ödüller. Ödülünü yalnızca yazan görür; kart dolunca (ya da açılış gününde) açılır.
 */
import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { Avatar, Field, Group, Label, Notice } from '@/components/common';
import { AppText, BigButton, Header, Icon, Screen } from '@/components/ui';
import { memberShares, whoseTurn } from '@/core/balance';
import { rewardsUnlocked, visibleTitle } from '@/core/completion';
import { localDayKey } from '@/core/weekly';
import { useTranslation } from '@/i18n';
import { refreshCard, setReward } from '@/store/cards';
import { confirm } from '@/store/prompt';
import { paletteFor, radius, spacing, useTheme } from '@/theme';

import { formatDay, periodOf, useShownCard } from './actions';

function ago(at: number, t: ReturnType<typeof useTranslation>['t']): string {
  const minutes = Math.max(0, Math.round((Date.now() - at) / 60_000));
  if (minutes < 2) return t('who.now');
  if (minutes < 60) return t('who.minutes', { n: minutes });
  if (minutes < 60 * 24) return t('who.hours', { n: Math.round(minutes / 60) });
  return t('who.days', { n: Math.round(minutes / 1440) });
}

export function WhoScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t, language } = useTranslation();
  const { bundle, me } = useShownCard(id);
  const mine = bundle?.rewards.find((r) => r.authorId === me)?.text ?? '';
  // null: henüz dokunulmadı, sunucudaki değer gösterilir.
  const [edited, setRewardText] = useState<string | null>(null);
  const reward = edited ?? mine;
  const [busy, setBusy] = useState(false);
  useEffect(() => void refreshCard(id), [id]);

  if (!bundle) {
    return (
      <Screen>
        <Header title={t('who.title')} />
      </Screen>
    );
  }
  const { card, members } = bundle;
  const palette = paletteFor(card.theme, card.color);
  const period = periodOf(bundle);
  const shares = memberShares(bundle, period);
  const turn = whoseTurn(bundle, period);
  const unlocked = rewardsUnlocked(bundle, localDayKey());
  const activity = [...bundle.punches].sort((a, b) => b.at - a.at).slice(0, 20);
  const nameOf = (userId: string) => (userId === me ? t('common.you') : (members.find((m) => m.userId === userId)?.name ?? '—'));

  const save = async () => {
    setBusy(true);
    try {
      await setReward(id, reward);
    } catch {
      await confirm({ title: t('common.error.title'), body: t('common.offline'), confirm: t('common.ok') });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen scroll palette={palette}>
      <Header title={t('who.title')} />
      <WhoBody>
        <Group title={t('who.balance')}>
          <View style={{ flexDirection: 'row', height: spacing.lg, borderRadius: radius.pill, overflow: 'hidden' }} accessible accessibilityLabel={shares.map((x) => `${x.member.name} ${x.count}`).join(', ')}>
            {shares.map((x) => (
              <View key={x.member.userId} style={{ flex: Math.max(0.04, x.share), backgroundColor: x.member.color }} />
            ))}
          </View>
          {shares.map((x) => (
            <View key={x.member.userId} style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, minHeight: 36 }}>
              <Avatar name={x.member.name} color={x.member.color} />
              <AppText variant="bodyBold" style={{ flex: 1 }}>
                {x.member.userId === me ? t('common.you') : x.member.name}
              </AppText>
              <Label>{String(x.count)}</Label>
            </View>
          ))}
          <Caption text={t('who.balance.note')} />
        </Group>

        {turn ? <Notice icon="bell" text={turn.userId === me ? t('card.turn.you') : t('card.turn.other', { name: turn.name })} /> : null}

        <Group title={t('who.rewards')}>
          <Field label={t('new.myReward')} value={reward} onChangeText={setRewardText} maxLength={120} placeholder={t('new.reward.placeholder')} testID="my-reward" />
          {reward.trim() !== mine ? <BigButton label={t('common.save')} compact onPress={() => void save()} busy={busy} /> : null}
          {members
            .filter((m) => m.userId !== me)
            .map((member) => {
              const theirs = bundle.rewards.find((r) => r.authorId === member.userId);
              return (
                <View key={member.userId} style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, minHeight: 44 }}>
                  <Icon name={unlocked ? 'gift' : 'lock'} color={palette.primary} size={20} />
                  <View style={{ flex: 1 }}>
                    <Label>{member.name}</Label>
                    <AppText variant="bodyBold">{unlocked ? theirs?.text || t('card.reward.none') : theirs ? t('who.reward.locked') : t('who.reward.empty')}</AppText>
                  </View>
                </View>
              );
            })}
          <Caption text={card.opensOn ? t('who.rewards.opens', { date: formatDay(card.opensOn, language) }) : t('who.rewards.note')} />
        </Group>

        <Group title={t('who.activity')}>
          {activity.length === 0 ? <Caption text={t('who.activity.empty')} /> : null}
          {activity.map((p) => {
            const title = card.kind === 'punch' || card.kind === 'coupon' ? `#${p.slot + 1}` : (visibleTitle(bundle, p.slot, me) ?? t('item.hidden'));
            return (
              <View key={`${p.slot}|${p.userId}|${p.period}`} style={{ flexDirection: 'row', gap: spacing.sm, minHeight: 32, alignItems: 'center' }}>
                <AppText variant="bodyBold">{nameOf(p.userId)}</AppText>
                <AppText variant="body" style={{ flex: 1 }} numberOfLines={1}>
                  {title}
                </AppText>
                <Caption text={ago(p.at, t)} />
              </View>
            );
          })}
        </Group>
      </WhoBody>
    </Screen>
  );
}

function WhoBody({ children }: { children: React.ReactNode }) {
  return <View style={{ gap: spacing.lg }}>{children}</View>;
}

function Caption({ text }: { text: string }) {
  const { colors } = useTheme();
  return (
    <AppText variant="caption" color={colors.muted}>
      {text}
    </AppText>
  );
}
