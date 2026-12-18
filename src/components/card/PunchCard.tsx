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
import { cardProgress, memberSlotFilled, visibleTitle, type SlotStatus } from '@/core/completion';
import { BINGO_FREE_SLOT, NO_PERIOD, type CardBundle, type Member } from '@/core/types';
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
  onPressSlot?: (slot: number) => void;
  /** Basılı tutma (bingo karesinin yazısını düzenleme). */
  onLongPressSlot?: (slot: number) => void;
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

export const PunchCard = memo(function PunchCard({ bundle, me, period = NO_PERIOD, width, compact = false, onPressSlot, onLongPressSlot, footer, style, testID }: PunchCardProps) {
  const { t } = useTranslation();
  const { card, members } = bundle;
  const palette = paletteFor(card.theme, card.color);
  const progress = cardProgress(bundle, period);
  const pad = compact ? spacing.md : s(20);
  const inner = width - pad * 2;
  const ink = palette.onCard;
  const halfColors = halfColorsFor(palette, members);
  const shown = card.kind === 'bingo' ? progress.done - 1 : progress.done;
  const total = card.kind === 'bingo' ? progress.total - 1 : progress.total;

  const stampFor = (status: SlotStatus, size: number) => {
    const isNext = status.slot === progress.next;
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

  const cell = (status: SlotStatus, size: number) =>
    onPressSlot ? (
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
                const stamp = <Stamp shape={card.stamp} size={size} state={mine ? 'full' : status.slot === firstEmpty && member.userId === me ? 'next' : 'empty'} fill={fillFor(palette, status.slot)} ink={ink} number={status.slot + 1} />;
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
    body = <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap, justifyContent: compact ? 'flex-start' : 'center' }}>{slots.map((status) => cell(status, size))}</View>;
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
