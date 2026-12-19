/**
 * Kart ekranı: kart büyük çizilir, deliğe dokununca damga vurulur. Türe göre altında işler
 * (liste, haftalık), sıra önerisi, bekleyen onaylar ve (Ramazan kartında) iftar sayacı durur.
 * Bu ekranda reklam yoktur.
 */
import { useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo } from 'react';
import { View } from 'react-native';

import { PunchCard } from '@/components/card/PunchCard';
import { Avatar, Group, Label, Notice, Tag } from '@/components/common';
import { AppText, BigButton, Header, Icon, IconButton, PressableScale, Screen } from '@/components/ui';
import { nextSlotFor, whoseTurn } from '@/core/balance';
import { canPunch, cardProgress, memberSlotFilled, slotStatus, visibleTitle } from '@/core/completion';
import { clockIn, ramadanDay, remaining } from '@/core/iftar';
import { daysUntil } from '@/core/seasons';
import { dayStartOf, notStarted, startDay } from '@/core/start';
import type { CardBundle, Item } from '@/core/types';
import { assigneeFor, inWeekOf, localDayKey, pastWeeks, weekDays, weekStart } from '@/core/weekly';
import { nextNewYear } from '@/data/packs';
import { useTranslation } from '@/i18n';
import { seasonsData } from '@/services/account';
import { useNow } from '@/services/clock';
import { useIftar } from '@/services/iftar';
import { useCards, watchCard } from '@/store/cards';
import { useSettings } from '@/store/settings';
import { confirm } from '@/store/prompt';
import { paletteFor, radius, spacing, useTheme, type Palette } from '@/theme';

import { explainNotStarted, formatDay, go, goHome, parentGate, periodOf, remindOnStart, tapSlot, useCardWidth, useShownCard } from './actions';

/** İftar sayacı: yalnızca güvenilir bir vakit varken görünür. Kaynağı ve doğrulama notu hep yanında. */
function IftarLine({ ink }: { ink: string }) {
  const { t } = useTranslation();
  const { result, now } = useIftar();
  if (result.status !== 'ok') {
    if (result.reason !== 'notEnabled') return null;
    return (
      <PressableScale onPress={() => go('/settings/iftar')} accessibilityLabel={t('iftar.enable')} testID="iftar-enable">
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, minHeight: 44 }}>
          <Icon name="moon" color={ink} size={18} />
          <AppText variant="bodyBold" color={ink} style={{ flex: 1 }}>
            {t('iftar.enable')}
          </AppText>
          <Icon name="chevron" color={ink} size={16} />
        </View>
      </PressableScale>
    );
  }
  const left = remaining(result.at, now);
  const { ramadan } = seasonsData();
  const day = ramadanDay(ramadan.firstDay, ramadan.days, result.dayKey);
  return (
    <PressableScale onPress={() => go('/settings/iftar')} accessibilityLabel={`${t('iftar.left', { h: left.hours, m: left.minutes })}, ${result.place.name}`}>
      <View style={{ gap: 2 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
          <Icon name="moon" color={ink} size={18} />
          <AppText variant="bodyBold" color={ink} style={{ flex: 1 }}>
            {t('iftar.left', { h: left.hours, m: left.minutes })}
          </AppText>
          <AppText variant="counter" color={ink}>
            {clockIn(result.place.timeZone, result.at)}
          </AppText>
        </View>
        <AppText variant="caption" color={ink}>
          {result.place.name}
          {day ? ` · ${t('iftar.day', { n: day })}` : ''} · {result.source.kind === 'official' ? t('iftar.source.official') : t('iftar.source.calculated')} · {t('iftar.verify')}
        </AppText>
      </View>
    </PressableScale>
  );
}

function ItemRow({ bundle, item, me, period, palette, assignee }: { bundle: CardBundle; item: Item; me: string; period: string; palette: Palette; assignee?: string }) {
  const { t } = useTranslation();
  const title = visibleTitle(bundle, item.position, me);
  const status = slotStatus(bundle, item.position, period);
  const mine = memberSlotFilled(bundle, me, item.position, period);
  const can = canPunch(bundle, me, item.position, period) && !notStarted(bundle.card, localDayKey());
  const done = status.state === 'full';
  const detail = [
    assignee ? t('card.thisWeek', { name: assignee }) : null,
    item.kind === 'mutual' ? t('item.mutual') : item.kind === 'secret' ? t('item.secret') : null,
    status.state === 'partial' ? (mine ? t('card.waitingOther') : t('card.waitingYou')) : null,
    status.state === 'pending' ? t('card.a11y.pending') : null,
  ].filter(Boolean);
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
      <PressableScale onPress={() => go(`/card/${bundle.card.id}/item/${item.position}`)} accessibilityLabel={title ?? t('item.hidden')} style={{ flex: 1 }} testID={`item-${item.position}`}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, minHeight: 48 }}>
          <Icon name={done ? 'check' : title === null ? 'lock' : 'chevron'} color={done ? palette.primary : palette.muted} size={18} />
          <View style={{ flex: 1 }}>
            <AppText variant="bodyBold" color={done ? palette.muted : palette.ink} style={done ? { textDecorationLine: 'line-through' } : undefined}>
              {title ?? t('item.hidden')}
            </AppText>
            {detail.length ? (
              <AppText variant="caption" color={palette.muted}>
                {detail.join(' · ')}
              </AppText>
            ) : null}
          </View>
        </View>
      </PressableScale>
      {can ? <BigButton label={t('card.did')} compact onPress={() => void tapSlot(bundle, me, item.position)} testID={`did-${item.position}`} /> : null}
    </View>
  );
}

export function CardScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t, language } = useTranslation();
  const { colors } = useTheme();
  const { bundle, me } = useShownCard(id);
  const loaded = useCards((x) => x.loaded);
  const width = useCardWidth();
  const now = useNow();

  useEffect(() => watchCard(id), [id]);

  // Başlangıç günü bekleyen kart: bildirim izni zaten varsa "başlayınca haber ver" sessizce kurulur.
  const reminded = useSettings((x) => (bundle ? x.startReminders[id] === startDay(bundle.card) : true));
  const startsOn = bundle ? startDay(bundle.card) : null;
  useEffect(() => {
    const current = useCards.getState().bundles[id];
    if (current && !reminded) void remindOnStart(current, true);
  }, [id, startsOn, reminded]);

  const period = bundle ? periodOf(bundle) : '';
  const cardPeriod = period;
  const progress = useMemo(() => (bundle ? cardProgress(bundle, period) : null), [bundle, period]);

  if (!bundle || !progress) {
    return (
      <Screen>
        <Header title="" />
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.md }}>
          <AppText variant="heading" center>
            {loaded ? t('card.missing') : t('common.loading')}
          </AppText>
          {loaded ? <BigButton label={t('home.title')} tone="secondary" onPress={() => goHome()} /> : null}
        </View>
      </Screen>
    );
  }

  const { card, members } = bundle;
  const palette = paletteFor(card.theme, card.color);
  const shared = card.rule !== 'solo';
  const single = card.singleDevice;
  const child = single ? members.find((m) => m.role !== 'approver') : undefined;
  const myRole = members.find((m) => m.userId === me)?.role;
  const waiting = shared && !single && !card.demo && members.length < 2;
  const listed = card.kind === 'list' || card.kind === 'weekly';
  const today = localDayKey();
  const week = weekStart(today);
  const firstWeek = weekStart(localDayKey(new Date(card.createdAt)));
  const locked = notStarted(card, today) && !card.archived;
  // Günleri sayan kart: başlangıç günü olan delikli kart; eski Ramazan kartında sezonun ilk günü.
  const dayStart = dayStartOf(card, seasonsData().ramadan.firstDay) ?? undefined;
  const turn = !locked && shared && !single && members.length > 1 && (card.rule === 'pool' || card.rule === 'pair') && !progress.complete ? whoseTurn(bundle, period) : null;
  const pending = card.rule === 'approver' ? progress.slots.filter((x) => x.state === 'pending').length : 0;
  const open = bundle.items.filter((item) => slotStatus(bundle, item.position, period).state !== 'full');
  const closed = bundle.items.filter((item) => slotStatus(bundle, item.position, period).state === 'full');
  const history = card.kind === 'weekly' ? pastWeeks(bundle.punches, week) : [];
  const daysToNewYear = Math.ceil((nextNewYear(new Date(now)).getTime() - now) / 86_400_000);

  const onSlot = async (slot: number, day?: string) => {
    // Haftalık kartta dokunulan günün dönemi; diğerlerinde kartın dönemi.
    const period = card.kind === 'weekly' && day ? day : cardPeriod;
    // Boş bingo karesi ya da yazılmamış iş: önce yazılır.
    const item = bundle.items.find((i) => i.position === slot);
    if ((card.kind === 'bingo' || listed) && (!item || (item.kind !== 'secret' && !item.title))) {
      go(`/card/${card.id}/item/${slot}`);
      return;
    }
    // Henüz başlamadı: yazılı karede iş açılır (değiştirilebilsin), delikli kartta gün söylenir.
    if (locked && slotStatus(bundle, slot, period).by.length === 0) {
      if (card.kind === 'bingo' || listed) go(`/card/${card.id}/item/${slot}`);
      else await explainNotStarted(card);
      return;
    }
    if (single && child) {
      const state = slotStatus(bundle, slot, period).state;
      // Çocuk "yaptım" der; onay ve geri alma ebeveyn kapısının arkasındadır.
      if (state === 'empty') return tapSlot(bundle, me, slot, child.userId, day);
      if (!(await parentGate())) return;
      if (state === 'pending') {
        if (await confirm({ icon: 'check', title: t('card.approve.title'), body: t('card.approve.body', { name: child.name }), confirm: t('card.approve.confirm'), cancel: t('common.cancel') })) await tapSlot(bundle, me, slot, me, day);
        return;
      }
      return tapSlot(bundle, me, slot, me, day);
    }
    return tapSlot(bundle, me, slot, undefined, day);
  };

  const opensIn = card.opensOn && today < card.opensOn && !progress.complete ? daysUntil(today, card.opensOn) : 0;
  const footer =
    card.theme === 'ramadan' ? (
      <IftarLine ink={palette.onCard} />
    ) : card.theme === 'newyear' ? (
      <AppText variant="bodyBold" color={palette.onCard}>
        {t('card.newyear', { n: daysToNewYear })}
      </AppText>
    ) : opensIn > 0 ? (
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
        <Icon name="gift" color={palette.onCard} size={18} />
        <AppText variant="bodyBold" color={palette.onCard} style={{ flex: 1 }}>
          {t('card.opensIn', { n: opensIn, date: formatDay(card.opensOn ?? today, language) })}
        </AppText>
      </View>
    ) : undefined;

  // Hiç damga yokken ne yapılacağı tek satırla söylenir; ilk damgadan sonra kaybolur.
  const untouched = (card.kind === 'bingo' ? progress.done - 1 : progress.done) === 0 && bundle.punches.every((p) => (card.kind === 'weekly' ? !inWeekOf(p.period, today) : p.period !== period)) && !card.archived;
  const hint = !untouched || locked ? null : card.kind === 'bingo' ? t('card.hint.bingo') : card.kind === 'weekly' ? t('card.hint.weekly') : listed ? (card.rule === 'pair' ? t('card.hint.pair') : t('card.hint.list')) : single ? null : card.rule === 'pair' ? t('card.hint.pairPunch') : card.rule === 'approver' ? t('card.hint.approver') : t('card.hint.punch');

  return (
    <Screen scroll palette={palette}>
      <Header
        title=""
        onBack={() => goHome()}
        right={
          <View style={{ flexDirection: 'row', gap: spacing.xs }}>
            {shared && !single ? <IconButton icon="people" label={t('who.title')} onPress={() => go(`/card/${card.id}/who`)} /> : null}
            <IconButton icon="share" label={t('share.title')} onPress={() => go(`/card/${card.id}/share`)} />
            <IconButton icon="edit" label={t('edit.title')} onPress={() => go(`/card/${card.id}/edit`)} />
          </View>
        }
      />
      <View style={{ gap: spacing.md, alignItems: 'center' }}>
        <PunchCard bundle={bundle} me={me} period={period} width={width} dayStart={dayStart} onPressSlot={card.archived ? undefined : (slot, day) => void onSlot(slot, day)} onLongPressSlot={card.archived || card.kind !== 'bingo' ? undefined : (slot) => go(`/card/${card.id}/item/${slot}`)} footer={footer} testID="card" />

        <View style={{ alignSelf: 'stretch', gap: spacing.md }}>
          {card.archived ? <Notice text={t('card.archived')} /> : null}
          {card.demo ? <Notice text={t('card.demo.note')} icon="people" /> : null}
          {single && child ? <Notice text={t('card.single.note', { name: child.name })} icon="lock" /> : null}
          {waiting ? (
            <View style={{ gap: spacing.sm, padding: spacing.md, borderRadius: radius.md, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.primary }}>
              <AppText variant="heading">{t('card.waiting.title')}</AppText>
              <AppText variant="body" color={colors.muted}>
                {t('card.waiting.detail')}
              </AppText>
              <BigButton label={t('card.waiting.invite')} icon="share" onPress={() => go(`/card/${card.id}/invite`)} testID="waiting-row" />
            </View>
          ) : null}
          {locked && startsOn ? (
            <View style={{ gap: spacing.sm, padding: spacing.md, borderRadius: radius.md, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.primary }} testID="card-locked">
              <AppText variant="heading">{t('card.locked.title')}</AppText>
              <AppText variant="body" color={colors.muted}>
                {t('card.locked.body', { date: formatDay(startsOn, language), n: daysUntil(today, startsOn) })} {card.kind === 'bingo' || listed ? t('card.locked.prepare') : ''}
              </AppText>
              {reminded ? (
                <AppText variant="caption" color={colors.muted}>
                  {t('card.locked.reminded')}
                </AppText>
              ) : (
                <BigButton label={t('card.locked.remind')} icon="bell" tone="secondary" compact onPress={() => void remindOnStart(bundle)} testID="card-remind" />
              )}
            </View>
          ) : null}
          {hint ? <Notice text={hint} icon="info" tone={colors.primary} /> : null}
          {progress.complete && card.kind !== 'weekly' ? <BigButton label={t('reward.open')} icon="gift" onPress={() => go(`/card/${card.id}/reward`)} testID="open-reward" /> : null}
          {card.opensOn && !progress.complete && !untouched ? <Notice text={today >= card.opensOn ? t('card.opened') : t('card.opensOn', { date: formatDay(card.opensOn, language) })} icon="gift" /> : null}
          {turn ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
              <Avatar name={turn.name || t('common.you')} color={turn.color} />
              <AppText variant="bodyBold" style={{ flex: 1 }}>
                {turn.userId === me ? t('card.turn.you') : t('card.turn.other', { name: turn.name })}
              </AppText>
              {turn.userId === me && nextSlotFor(bundle, me, period) !== null && !listed ? <Tag text={`#${(nextSlotFor(bundle, me, period) ?? 0) + 1}`} /> : null}
            </View>
          ) : null}
          {pending > 0 && !single ? <Notice text={myRole === 'approver' ? t('card.pending.approver', { n: pending }) : t('card.pending.doer', { n: pending })} icon="clock" /> : null}

          {listed ? (
            <Group title={card.kind === 'weekly' ? t('card.today', { date: formatDay(today, language) }) : t('card.next')}>
              {open.map((item) => (
                <ItemRow key={item.id} bundle={bundle} item={item} me={me} period={period} palette={colors} assignee={card.kind === 'weekly' && members.length > 1 ? assigneeFor(members, item.position, week, firstWeek)?.name : undefined} />
              ))}
              {open.length === 0 ? <AppText variant="body" color={colors.muted}>{t('card.allDone')}</AppText> : null}
            </Group>
          ) : null}
          {listed && closed.length > 0 ? (
            <Group title={card.kind === 'weekly' ? t('card.doneToday') : t('card.done')}>
              {closed.map((item) => (
                <ItemRow key={item.id} bundle={bundle} item={item} me={me} period={period} palette={colors} />
              ))}
            </Group>
          ) : null}
          {history.length > 0 ? (
            <Group title={t('card.pastWeeks')}>
              {history.slice(0, 8).map((past) => {
                const stamps = weekDays(past).reduce((n, day) => n + cardProgress(bundle, day).done, 0);
                return (
                  <View key={past} style={{ flexDirection: 'row', alignItems: 'center', minHeight: 36 }}>
                    <AppText variant="body" style={{ flex: 1 }}>
                      {t('card.week', { date: formatDay(past, language) })}
                    </AppText>
                    <Label>{t('card.weekCount', { n: stamps })}</Label>
                  </View>
                );
              })}
            </Group>
          ) : null}
        </View>
      </View>
    </Screen>
  );
}
