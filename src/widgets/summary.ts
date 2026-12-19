/**
 * Widget özeti (saf hesap; React ve yerel modül yok). Uygulama her değişiklikte kartların
 * özetini paylaşılan alana yazar; widget yalnızca bu veriyi çizer (kendi başına hesap,
 * konum ya da ağ isteği yapamaz).
 */
import { nextSlotFor, whoseTurn } from '@/core/balance';
import { cardProgress, slotStatus, visibleTitle } from '@/core/completion';
import { NO_PERIOD, type CardBundle, type StampShape, type ThemeId } from '@/core/types';
import { localDayKey } from '@/core/weekly';
import { paletteFor } from '@/theme/colors';

import { widgetStrings, type WidgetLanguage } from './strings';

export type WidgetSlot = 'full' | 'half' | 'empty';

export interface WidgetCard {
  id: string;
  title: string;
  theme: ThemeId;
  stamp: StampShape;
  /** Widget'ın zemini (temanın zemin rengi). */
  bg: string;
  /** Kartın rengi. */
  card: string;
  /** Kart üstündeki metin. */
  onCard: string;
  /** Vurgu (dolu damga, sayaç). */
  accent: string;
  done: number;
  total: number;
  left: number;
  /** Damgalar, sırayla (en çok 30; bingo'da 25). */
  slots: WidgetSlot[];
  /** Alt satır: "Sıra sende: …", "Elif az önce bir yarım damga doldurdu", "3 delik kaldı". */
  line: string;
  shared: boolean;
}

export interface WidgetIftarTime {
  dayKey: string;
  /** İftar anı (ms). */
  at: number;
  /** Konumun saat dilimiyle saat ("17:42"); widget kendi başına saat dilimi çeviremez. */
  clock?: string;
}

export interface WidgetIftar {
  /** Vakitlerin hesaplandığı yer; widget eski konumun vaktini gösterebileceği için hep yazılır. */
  place: string;
  label: string;
  verify: string;
  times: WidgetIftarTime[];
}

export interface WidgetProps {
  cards: WidgetCard[];
  pinnedId: string | null;
  emptyTitle: string;
  emptyBody: string;
  /** Ramazan kartı ve açık iftar sayacı varsa: kalan günlerin vakitleri. */
  iftar: WidgetIftar | null;
  /** Yılbaşı paketi kartı varsa: yeni yıla geri sayım. */
  newYear: { label: string; at: number } | null;
}

export interface WidgetInput {
  bundles: readonly CardBundle[];
  /** Bu kartta "ben" kimim? (hesap ya da cihaz kimliği) */
  meFor: (cardId: string) => string;
  pinnedId: string | null;
  language: WidgetLanguage;
  now: number;
  iftar: { place: string; times: WidgetIftarTime[] } | null;
}

export const WIDGET_MAX_CARDS = 12;
export const WIDGET_MAX_SLOTS = 30;
/** Karşı tarafın damgası bu süre boyunca "az önce" satırında görünür (ms). */
export const RECENT_MS = 24 * 60 * 60 * 1000;

const cut = (text: string, max: number): string => (text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text);

function lineFor(bundle: CardBundle, me: string, period: string, language: WidgetLanguage, now: number): string {
  const s = widgetStrings[language];
  const progress = cardProgress(bundle, period);
  if (progress.complete) return s.complete;
  const left = progress.total - progress.done;
  if (bundle.members.length < 2) return s.left(left);

  const nameOf = (userId: string) => bundle.members.find((m) => m.userId === userId)?.name.trim() || s.someone;
  const mine = bundle.members.find((m) => m.userId === me);

  // Onay kartında bekleyen bir "yaptım" varsa onaylayana o söylenir.
  if (bundle.card.rule === 'approver' && mine?.role === 'approver') {
    const pending = progress.slots.find((slot) => slot.state === 'pending');
    if (pending) return s.pending(nameOf(pending.by[0] ?? ''));
  }

  // Karşı taraf az önce bir şey yaptıysa o satır öne geçer.
  const latest = [...bundle.punches].filter((p) => p.period === period && p.userId !== me && now - p.at >= 0 && now - p.at < RECENT_MS).sort((a, b) => b.at - a.at)[0];
  const myLast = Math.max(0, ...bundle.punches.filter((p) => p.period === period && p.userId === me).map((p) => p.at));
  if (latest && latest.at > myLast) {
    const half = bundle.card.rule === 'pair' && slotStatus(bundle, latest.slot, period).state === 'partial';
    return half ? s.half(nameOf(latest.userId)) : s.punched(nameOf(latest.userId));
  }

  if (whoseTurn(bundle, period)?.userId === me) {
    const slot = nextSlotFor(bundle, me, period);
    if (slot !== null) {
      const item = bundle.items.find((i) => i.position === slot);
      const title = item ? (visibleTitle(bundle, slot, me) ?? s.secret) : s.slot(slot + 1);
      return s.turn(cut(title || s.slot(slot + 1), 40));
    }
  }
  return s.left(left);
}

export function summarize(bundle: CardBundle, me: string, language: WidgetLanguage, now: number): WidgetCard {
  const { card } = bundle;
  // Haftalık kartta damganın dönemi gündür: widget bugünün işlerini gösterir (sıra hesabı haftayı sayar).
  const period = card.kind === 'weekly' ? localDayKey(new Date(now)) : NO_PERIOD;
  const progress = cardProgress(bundle, period);
  const palette = paletteFor(card.theme, card.color);
  return {
    id: card.id,
    title: cut(card.title, 60),
    theme: card.theme,
    stamp: card.stamp,
    bg: palette.bg,
    card: palette.card,
    onCard: palette.onCard,
    accent: palette.stampFills?.[0] ?? palette.bg,
    done: progress.done,
    total: progress.total,
    left: progress.total - progress.done,
    slots: progress.slots.slice(0, WIDGET_MAX_SLOTS).map((slot) => (slot.state === 'full' ? 'full' : slot.state === 'empty' ? 'empty' : 'half')),
    line: lineFor(bundle, me, period, language, now),
    shared: card.rule !== 'solo',
  };
}

/** Bir sonraki 1 Ocak, cihazın saatiyle gece yarısı. */
export function nextNewYear(now: number): number {
  return new Date(new Date(now).getFullYear() + 1, 0, 1, 0, 0, 0, 0).getTime();
}

export function buildWidgetProps(input: WidgetInput): WidgetProps {
  const s = widgetStrings[input.language];
  const active = input.bundles.filter((b) => !b.card.archived);
  const pinnedId = active.some((b) => b.card.id === input.pinnedId) ? input.pinnedId : null;
  const ordered = [...active].sort((a, b) => Number(b.card.id === pinnedId) - Number(a.card.id === pinnedId) || b.card.createdAt - a.card.createdAt);
  const cards = ordered.slice(0, WIDGET_MAX_CARDS).map((b) => summarize(b, input.meFor(b.card.id), input.language, input.now));
  const hasRamadan = active.some((b) => b.card.theme === 'ramadan');
  const times = (input.iftar?.times ?? []).filter((t) => t.at > input.now);
  return {
    cards,
    pinnedId,
    emptyTitle: s.emptyTitle,
    emptyBody: s.emptyBody,
    // Yanlış bir saat göstermektense hiç göstermemek: vakit yoksa bölüm hiç yazılmaz.
    iftar: hasRamadan && input.iftar && times.length > 0 ? { place: input.iftar.place, label: s.iftar, verify: s.verify, times } : null,
    newYear: active.some((b) => b.card.theme === 'newyear') ? { label: s.newYear, at: nextNewYear(input.now) } : null,
  };
}

export const EMPTY_WIDGET_PROPS: WidgetProps = { cards: [], pinnedId: null, emptyTitle: 'Ikimo', emptyBody: '', iftar: null, newYear: null };
