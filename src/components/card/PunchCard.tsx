/**
 * Kart: gerçek bir sadakat kartı gibi duran renkli yüzey. Köşe yarıçapı 22; üstte başlık (800)
 * ve sağda sayaç (mono, "7/10"); ortada damga ızgarası; altta kesik çizgili ayraç ve ödül satırı.
 * Türüne göre ortası değişir: delikler, 5×5 bingo ızgarası ya da kişi başı satırlar.
 */
import { memo, type ReactNode } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';

import { initialOf, Label, Tag } from '@/components/common';
import { AppText, Icon, PressableScale } from '@/components/ui';
import { bingoLines } from '@/core/bingo';
import { cardProgress, memberSlotFilled, slotStatus, visibleTitle, type SlotStatus } from '@/core/completion';
import { BINGO_FREE_SLOT, NO_PERIOD, type CardBundle, type Member } from '@/core/types';
import { addDays, dayKeyToUtc, dayOpen, localDayKey, weekDays, weekdayIndex, weekStart } from '@/core/weekly';
import { useTranslation } from '@/i18n';
import { fonts, paletteFor, radius, s, spacing, type Palette } from '@/theme';

import { Stamp, type StampState } from './Stamp';

export interface PunchCardProps {
  bundle: CardBundle;
  me: string;
  period?: string;
  width: number;
  /** Küçük görünüm (liste, önizleme): ödül satırı ve iş başlıkları yok. */
  compact?: boolean;
  /** Haftalık kartta ikinci değer dokunulan gündür (YYYY-AA-GG). */
  onPressSlot?: (slot: number, day?: string) => void;
  /** Basılı tutma (bingo karesinin yazısını düzenleme). */
  onLongPressSlot?: (slot: number) => void;
  /**
   * Günleri sayan kart (Ramazan'ın 30 günü, Paskalya geri sayımı): ilk deliğin günü (YYYY-AA-GG).
   * Verilirse her delikte gün numarası ve altında tarihi yazar; bugünün deliği vurgulanır.
   */
  dayStart?: string;
  /** Kartın altına eklenen içerik (ör. iftar sayacı). */
  footer?: ReactNode;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

/** Dolu damganın rengi: temanın damga renkleri varsa sırayla onlar, yoksa ekranın zemin rengi. */
function fillFor(palette: Palette, slot: number): string {
  return palette.stampFills ? palette.stampFills[slot % palette.stampFills.length]! : palette.bg;
}

/** Ortak kartta yarım damga renkleri: tema belirliyorsa o, yoksa üyelerin kendi renkleri. */
function halfColorsFor(palette: Palette, members: readonly Member[]): [string, string] {
  if (palette.halves) return [palette.halves[0], palette.halves[1]];
  const sorted = [...members].sort((a, b) => a.seat - b.seat);
  const first = sorted[0]?.color ?? palette.bg;
  const second = sorted[1]?.color ?? palette.bg;
  // Kartla aynı renkteki yarım görünmez: mürekkebe düş.
  const visible = (color: string) => (color.toLowerCase() === palette.card.toLowerCase() ? palette.bg : color);
  return [visible(first), visible(second) === visible(first) ? palette.onCard : visible(second)];
}

function columnsFor(total: number): number {
  if (total <= 5) return total;
  if (total <= 10) return 5;
  if (total <= 12) return 6;
  if (total <= 21) return 7;
  return total <= 24 ? 6 : total === 25 ? 5 : 6;
}

/** Kısa tarih: "8 Şub" / "8 Feb". */
function shortDay(day: string, language: string): string {
  return new Date(dayKeyToUtc(day)).toLocaleDateString(language === 'tr' ? 'tr-TR' : 'en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
}

export const PunchCard = memo(function PunchCard({ bundle, me, period = NO_PERIOD, width, compact = false, onPressSlot, onLongPressSlot, dayStart, footer, style, testID }: PunchCardProps) {
  const { t, language } = useTranslation();
  const { card, members } = bundle;
  const palette = paletteFor(card.theme, card.color);
  const progress = cardProgress(bundle, period);
  const pad = compact ? spacing.md : s(20);
  const inner = width - pad * 2;
  const ink = palette.onCard;
  const halfColors = halfColorsFor(palette, members);
  const shown = card.kind === 'bingo' ? progress.done - 1 : progress.done;
  const total = card.kind === 'bingo' ? progress.total - 1 : progress.total;

  // Günleri sayan kartta vurgulanan delik bugünün deliğidir (boşsa); değilse sıradaki boş delik.
  const daily = !!dayStart && card.kind === 'punch';
  const todayKey = daily ? localDayKey() : '';
  const todaySlot = daily ? progress.slots.find((x) => addDays(dayStart!, x.slot) === todayKey && x.state !== 'full')?.slot : undefined;
  const nextSlot = todaySlot ?? progress.next;

  const stampFor = (status: SlotStatus, size: number) => {
    const isNext = status.slot === nextSlot;
    const state: StampState = status.state === 'full' ? 'full' : status.state === 'pending' ? 'pending' : isNext ? 'next' : 'empty';
    const filler = card.rule === 'pool' && status.filledBy ? members.find((m) => m.userId === status.filledBy) : undefined;
    return (
      <Stamp
        shape={card.stamp}
        size={size}
        state={state}
        fill={fillFor(palette, status.slot)}
        ink={ink}
        number={status.slot + 1}
        numbered={daily}
        paper={palette.card}
        halves={card.rule === 'pair' ? status.halves : undefined}
        halfColors={halfColors}
        initial={filler ? initialOf(filler.name) : undefined}
        initialColor={palette.card}
      />
    );
  };

  const slotLabel = (status: SlotStatus): string => {
    const title = card.kind === 'punch' || card.kind === 'coupon' ? null : visibleTitle(bundle, status.slot, me);
    const name = title || t('card.a11y.slot', { n: status.slot + 1 });
    const state = status.state === 'full' ? t('card.a11y.full') : status.state === 'pending' ? t('card.a11y.pending') : status.state === 'partial' ? t('card.a11y.partial') : t('card.a11y.empty');
    return `${name}, ${state}`;
  };

  // Günleri sayan kart başladıysa gelmemiş günlerin deliği soluktur (kapalı).
  const closed = (slot: number) => daily && todayKey >= dayStart! && addDays(dayStart!, slot) > todayKey;

  const cell = (status: SlotStatus, size: number) =>
    closed(status.slot) ? (
      <PressableScale key={status.slot} onPress={onPressSlot ? () => onPressSlot(status.slot) : undefined} feedback={false} accessibilityLabel={`${t('card.a11y.slot', { n: status.slot + 1 })}, ${t('card.a11y.closed')}`} style={{ opacity: 0.4 }} testID={`slot-${status.slot}`}>
        {stampFor(status, size)}
      </PressableScale>
    ) : onPressSlot ? (
      <PressableScale key={status.slot} onPress={() => onPressSlot(status.slot)} feedback={false} accessibilityLabel={slotLabel(status)} testID={`slot-${status.slot}`}>
        {stampFor(status, size)}
      </PressableScale>
    ) : (
      <View key={status.slot} accessible accessibilityLabel={slotLabel(status)}>
        {stampFor(status, size)}
      </View>
    );

  let body: ReactNode;
  if (card.kind === 'bingo') {
    const gap = s(compact ? 3 : 5);
    // Küçük görünümde (liste) ızgara küçük bir önizlemedir; kart ekranı kaplamaz.
    const size = compact ? s(20) : (inner - gap * 4) / 5;
    const marked = new Set(progress.slots.filter((x) => x.state === 'full').map((x) => x.slot));
    const inLine = new Set(bingoLines(marked).flat());
    // İşaretli kare kartın renginden ayrışmalı: klasik görünümde vurgu rengi kartın kendi rengidir,
    // o zaman kare mürekkep rengine döner (yoksa işaretlenen kare kartın içinde kaybolur).
    const sameAsCard = palette.primary.toLowerCase() === palette.card.toLowerCase();
    const doneBg = sameAsCard ? ink : palette.primary;
    const doneInk = sameAsCard ? palette.card : palette.onPrimary;
    body = (
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap, width: size * 5 + gap * 4 }}>
        {progress.slots.map((status) => {
          const free = status.slot === BINGO_FREE_SLOT;
          const done = status.state === 'full';
          const title = free ? card.centerLabel : (visibleTitle(bundle, status.slot, me) ?? '');
          const box = (
            <View
              style={{
                width: size,
                height: size,
                borderRadius: s(compact ? 4 : 8),
                backgroundColor: done ? doneBg : 'transparent',
                borderWidth: done ? 0 : 1.2,
                borderStyle: done ? 'solid' : 'dashed',
                borderColor: ink,
                alignItems: 'center',
                justifyContent: 'center',
                padding: s(2),
                opacity: done || free ? 1 : 0.85,
              }}
            >
              {compact ? null : (
                <AppText maxFontSizeMultiplier={1} numberOfLines={free ? 1 : 4} adjustsFontSizeToFit minimumFontScale={0.75} center color={done ? doneInk : ink} style={{ fontFamily: free ? fonts.monoBold : fonts.bold, fontSize: s(free ? 13 : 9), lineHeight: s(free ? 16 : 11) }}>
                  {title}
                </AppText>
              )}
              {done && !free && inLine.has(status.slot) && !compact ? <View style={{ position: 'absolute', right: s(3), top: s(3), width: s(5), height: s(5), borderRadius: s(5), backgroundColor: doneInk }} /> : null}
            </View>
          );
          return onPressSlot && !free ? (
            <PressableScale key={status.slot} onPress={() => onPressSlot(status.slot)} onLongPress={onLongPressSlot ? () => onLongPressSlot(status.slot) : undefined} feedback={false} accessibilityLabel={`${title || t('card.a11y.slot', { n: status.slot + 1 })}, ${done ? t('card.a11y.full') : t('card.a11y.empty')}`} testID={`slot-${status.slot}`}>
              {box}
            </PressableScale>
          ) : (
            <View key={status.slot}>{box}</View>
          );
        })}
      </View>
    );
  } else if (card.kind === 'weekly' && !compact) {
    // Haftalık kart: her işin altında haftanın yedi günü. Bugün vurgulu, gelmemiş günler soluk ve kapalı.
    const today = localDayKey();
    const days = weekDays(weekStart(period || today));
    const names = t('week.days').split(',');
    const gap = s(6);
    const size = Math.min(s(46), (inner - gap * 6 - 0.5) / 7);
    body = (
      <View style={{ gap: s(12) }}>
        <AppText maxFontSizeMultiplier={1.2} color={ink} style={{ fontFamily: fonts.monoBold, fontSize: s(12), letterSpacing: 0.5 }}>
          {shortDay(days[0]!, language)} – {shortDay(days[6]!, language)}
        </AppText>
        <View style={{ flexDirection: 'row', gap }}>
          {days.map((day) => {
            const isToday = day === today;
            return (
              <View key={day} style={{ width: size, alignItems: 'center', paddingVertical: s(3), borderRadius: s(8), backgroundColor: isToday ? ink : 'transparent', opacity: dayOpen(day, today) ? 1 : 0.4 }}>
                <AppText maxFontSizeMultiplier={1} center color={isToday ? palette.card : ink} style={{ fontFamily: fonts.mono, fontSize: s(11), lineHeight: s(14) }}>
                  {names[weekdayIndex(day)] ?? ''}
                </AppText>
                <AppText maxFontSizeMultiplier={1} center color={isToday ? palette.card : ink} style={{ fontFamily: fonts.monoBold, fontSize: s(14), lineHeight: s(17) }}>
                  {Number(day.slice(8))}
                </AppText>
              </View>
            );
          })}
        </View>
        {bundle.items.map((item) => {
          const title = visibleTitle(bundle, item.position, me) ?? t('item.hidden');
          return (
            <View key={item.id} style={{ gap: s(4) }}>
              <AppText variant="bodyBold" color={ink} numberOfLines={1}>
                {title || t('card.a11y.slot', { n: item.position + 1 })}
              </AppText>
              <View style={{ flexDirection: 'row', gap }}>
                {days.map((day, i) => {
                  const dayName = names[weekdayIndex(day)] ?? '';
                  const status = slotStatus(bundle, item.position, day);
                  const open = dayOpen(day, today);
                  const state: StampState = status.state === 'full' ? 'full' : status.state === 'pending' ? 'pending' : day === today ? 'next' : 'empty';
                  const filler = card.rule === 'pool' && status.filledBy ? members.find((m) => m.userId === status.filledBy) : undefined;
                  const stamp = (
                    <View style={{ opacity: open ? 1 : 0.35 }}>
                      <Stamp shape={card.stamp} size={size} state={state} fill={fillFor(palette, item.position)} ink={ink} number={Number(day.slice(8))} paper={palette.card} halves={card.rule === 'pair' ? status.halves : undefined} halfColors={halfColors} initial={filler ? initialOf(filler.name) : undefined} initialColor={palette.card} />
                    </View>
                  );
                  const label = `${title}, ${dayName} ${Number(day.slice(8))}, ${status.state === 'full' ? t('card.a11y.full') : !open ? t('card.a11y.closed') : t('card.a11y.empty')}`;
                  return onPressSlot ? (
                    <PressableScale key={day} onPress={() => onPressSlot(item.position, day)} feedback={false} accessibilityLabel={label} testID={`slot-${item.position}-${i}`}>
                      {stamp}
                    </PressableScale>
                  ) : (
                    <View key={day} accessible accessibilityLabel={label}>
                      {stamp}
                    </View>
                  );
                })}
              </View>
            </View>
          );
        })}
      </View>
    );
  } else if (card.rule === 'rows') {
    // Aynı kart, her üyenin kendi satırı.
    const sorted = [...members].sort((a, b) => a.seat - b.seat);
    const perRow = Math.min(progress.total, compact ? 10 : 10);
    const gap = s(4);
    const nameWidth = compact ? 0 : s(26);
    const size = Math.min(s(30), (inner - nameWidth - gap * perRow) / perRow);
    body = (
      <View style={{ gap: s(compact ? 4 : 10) }}>
        {sorted.map((member) => (
          <View key={member.userId} style={{ flexDirection: 'row', gap, alignItems: 'flex-start' }}>
            {compact ? null : (
              <AppText maxFontSizeMultiplier={1} color={ink} style={{ width: nameWidth, fontFamily: fonts.monoBold, fontSize: s(13), lineHeight: size }}>
                {initialOf(member.name)}
              </AppText>
            )}
            <View style={{ flex: 1, flexDirection: 'row', flexWrap: 'wrap', gap }}>
              {progress.slots.slice(0, compact ? perRow : undefined).map((status) => {
                const mine = memberSlotFilled(bundle, member.userId, status.slot, period);
                const canTap = onPressSlot && member.userId === me;
                const firstEmpty = progress.slots.find((x) => !memberSlotFilled(bundle, member.userId, x.slot, period))?.slot;
                const stamp = <Stamp shape={card.stamp} size={size} state={mine ? 'full' : status.slot === firstEmpty && member.userId === me ? 'next' : 'empty'} fill={fillFor(palette, status.slot)} ink={ink} number={status.slot + 1} numbered={daily} paper={palette.card} />;
                return canTap ? (
                  <PressableScale key={status.slot} onPress={() => onPressSlot(status.slot)} feedback={false} accessibilityLabel={`${member.name}, ${t('card.a11y.slot', { n: status.slot + 1 })}, ${mine ? t('card.a11y.full') : t('card.a11y.empty')}`} testID={`slot-${status.slot}`}>
                    {stamp}
                  </PressableScale>
                ) : (
                  <View key={status.slot}>{stamp}</View>
                );
              })}
            </View>
          </View>
        ))}
      </View>
    );
  } else {
    const slots = compact ? progress.slots.slice(0, 15) : progress.slots;
    const columns = compact ? Math.min(slots.length, 15) : columnsFor(slots.length);
    const gap = s(compact ? 4 : 8);
    // Yarım piksel pay: kayan nokta yuvarlaması son damgayı alt satıra düşürmesin.
    const size = Math.min(s(compact ? 22 : 56), (inner - gap * (columns - 1) - 0.5) / columns);
    body = (
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap, rowGap: daily && !compact ? s(10) : gap, justifyContent: compact ? 'flex-start' : 'center' }}>
        {slots.map((status) =>
          daily && !compact ? (
            // Günleri sayan kart: her deliğin altında o günün tarihi.
            <View key={status.slot} style={{ width: size, alignItems: 'center', gap: s(2) }}>
              {cell(status, size)}
              <AppText maxFontSizeMultiplier={1} center numberOfLines={1} color={ink} style={{ fontFamily: addDays(dayStart!, status.slot) === todayKey ? fonts.monoBold : fonts.mono, fontSize: s(9), lineHeight: s(11), opacity: addDays(dayStart!, status.slot) === todayKey ? 1 : 0.7 }}>
                {shortDay(addDays(dayStart!, status.slot), language)}
              </AppText>
            </View>
          ) : (
            cell(status, size)
          ),
        )}
      </View>
    );
  }

  const shared = card.rule !== 'solo';
  const myReward = bundle.rewards.find((r) => r.authorId === me)?.text ?? '';
  const reward = shared ? myReward : card.reward;
  return (
    <View style={[{ width, backgroundColor: palette.card, borderRadius: radius.card, padding: pad, gap: compact ? spacing.sm : spacing.md }, style]} testID={testID}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm }}>
        <View style={{ flex: 1, gap: s(4) }}>
          <AppText variant={compact ? 'heading' : 'title'} color={ink} numberOfLines={2} style={{ fontFamily: fonts.black }}>
            {card.title}
          </AppText>
          {card.demo ? <Tag text={t('card.demo')} color={ink} /> : null}
        </View>
        <AppText variant="counter" color={ink} accessibilityLabel={t('card.a11y.count', { done: shown, total })}>
          {shown}/{total}
        </AppText>
      </View>
      {body}
      {footer}
      {compact ? null : (
        <View style={{ gap: s(6) }}>
          <View style={{ borderTopWidth: 1.5, borderStyle: 'dashed', borderColor: ink, opacity: 0.5 }} />
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
            <View style={{ flex: 1 }}>
              <Label color={ink}>{shared ? t('card.reward.shared') : t('card.reward.label')}</Label>
              <AppText variant="bodyBold" color={ink} numberOfLines={2}>
                {reward || t('card.reward.none')}
              </AppText>
            </View>
            {shared ? <Icon name="lock" color={ink} size={18} /> : null}
          </View>
        </View>
      )}
    </View>
  );
});
