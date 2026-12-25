/**
 * Ekranların ortak eylemleri: delme (ses, titreşim, kart dolunca ödül ekranı), ödüllü reklam
 * akışı, bildirim açıklaması ve kart sınırı denetimi.
 */
import { router, type Href } from 'expo-router';
import { useMemo } from 'react';
import { useWindowDimensions } from 'react-native';

import { lineCount } from '@/core/bingo';
import { canPunch, canUnpunch, cardProgress, slotStatus } from '@/core/completion';
import { parentGateQuestion } from '@/core/invite';
import { daysUntil } from '@/core/seasons';
import { dayStartOf, notStarted, slotDay, startDay } from '@/core/start';
import { canCreateCard, canUseTheme, planUsage, type Entitlements, type LimitCheck, type NewCardRequest, type PlanUsage } from '@/core/limits';
import { NO_PERIOD, type Card, type CardBundle } from '@/core/types';
import { dayOpen, localDayKey } from '@/core/weekly';
import { AD_RULES } from '@/game/adPolicy';
import { getLanguage, t } from '@/i18n';
import { seasonsData } from '@/services/account';
import { ads, type RewardedResult } from '@/services/ads';
import { useAuth } from '@/services/auth';
import { audio } from '@/services/audio';
import { useNow } from '@/services/clock';
import { haptics } from '@/services/haptics';
import { notifications } from '@/services/notifications';
import { PACKS } from '@/data/packs';
import { getEntitlements, useEntitlements } from '@/services/store';
import { allCards, punch, unpunch, useCard, useCardList, useCards, useMe } from '@/store/cards';
import { ask, confirm } from '@/store/prompt';
import { useSettings } from '@/store/settings';
import { isTablet, s, spacing } from '@/theme';

export const go = (path: string) => router.push(path as Href);
export const replace = (path: string) => router.replace(path as Href);
/** Ana ekrana döner: yığında varsa oraya kadar geri sarar, üstüne yeni bir ana ekran yığmaz. */
export const goHome = () => router.dismissTo('/' as Href);
/** Önce ana ekrana döner, sonra hedefe gider: geride yarım kalmış bir form bırakmamak için. */
export const resetTo = (path: string) => {
  router.dismissTo('/' as Href);
  router.push(path as Href);
};

/** Kartın ekrandaki genişliği: pencere boyutundan hesaplanır (tablet ve katlanır ekranlar). */
export function useCardWidth(): number {
  const { width } = useWindowDimensions();
  return Math.min(width - spacing.md * 2, isTablet ? s(520) : s(440));
}

/** Kartın dönemi: haftalık kartta bugün (damga yapıldığı güne yazılır), diğerlerinde ''. */
export function periodOf(bundle: CardBundle): string {
  return bundle.card.kind === 'weekly' ? localDayKey() : NO_PERIOD;
}

/**
 * Bir deliğe dokunuldu. Vurulabiliyorsa damga vurur (ses + titreşim); kullanıcının kendi
 * damgasıysa geri almayı sorar; değilse "olmaz" sesi. Kart dolduysa ödül ekranı açılır.
 * `day`: haftalık kartta dokunulan gün (verilmezse bugün).
 */
export async function tapSlot(bundle: CardBundle, me: string, slot: number, actorId?: string, day?: string): Promise<void> {
  const cardId = bundle.card.id;
  const period = bundle.card.kind === 'weekly' && day ? day : periodOf(bundle);
  const actor = actorId ?? me;
  if (canPunch(bundle, actor, slot, period)) {
    // Haftalık kartta gelmemiş güne damga vurulmaz.
    if (bundle.card.kind === 'weekly' && !dayOpen(period, localDayKey())) {
      haptics.nope();
      await confirm({ icon: 'calendar', title: t('card.day.future.title'), body: t('card.day.future.body', { date: formatDay(period, getLanguage()) }), confirm: t('common.ok') });
      return;
    }
    // Başlangıç günü gelmeden damga vurulmaz (geri alma serbesttir).
    if (notStarted(bundle.card, localDayKey())) {
      haptics.nope();
      await explainNotStarted(bundle.card);
      return;
    }
    // Günleri sayan kartta (Ramazan, Paskalya geri sayımı) her delik kendi gününde açılır.
    const dayStart = dayStartOf(bundle.card, seasonsData().ramadan.firstDay);
    if (dayStart && !dayOpen(slotDay(dayStart, slot), localDayKey())) {
      haptics.nope();
      await confirm({ icon: 'calendar', title: t('card.day.future.title'), body: t('card.day.future.body', { date: formatDay(slotDay(dayStart, slot), getLanguage()) }), confirm: t('common.ok') });
      return;
    }
    punch(cardId, slot, period, actor);
    const after = useCards.getState().bundles[cardId] ?? bundle;
    const status = slotStatus(after, slot, period);
    const progress = cardProgress(after, period);
    const complete = progress.complete;
    const lines = bundle.card.kind === 'bingo' ? lineCount(progress.slots) : 0;
    const bingo = lines > (bundle.card.kind === 'bingo' ? lineCount(cardProgress(bundle, period).slots) : 0);
    haptics.punch();
    audio.play(complete || bingo ? 'win' : status.state === 'full' ? (bundle.card.rule === 'solo' || bundle.card.rule === 'pool' ? 'punch' : 'full') : 'half');
    if (complete) {
      haptics.success();
      if (bundle.card.kind !== 'weekly') setTimeout(() => go(`/card/${cardId}/reward`), 700);
      return;
    }
    if (bingo) {
      // Yeni bir satır, sütun ya da çapraz tamamlandı: kutlama penceresi.
      haptics.success();
      await confirm({ icon: 'star', title: t('bingo.title'), body: lines === 1 ? t('bingo.first') : t('bingo.more', { n: lines }), confirm: t('bingo.ok') });
    }
    void maybeExplainNotifications(after);
    return;
  }
  if (canUnpunch(bundle, actor, slot, period)) {
    haptics.select();
    if (await confirm({ title: t('card.undo.title'), body: t('card.undo.body'), confirm: t('card.undo.confirm'), cancel: t('common.cancel') })) unpunch(cardId, slot, period, actor);
    return;
  }
  audio.play('nope');
  haptics.nope();
}

/** "Henüz başlamadı" penceresi: hangi gün başladığını ve kaç gün kaldığını söyler. */
export function explainNotStarted(card: Card): Promise<boolean> {
  const day = startDay(card) ?? localDayKey();
  return confirm({ icon: 'calendar', title: t('card.locked.title'), body: t('card.locked.body', { date: formatDay(day, getLanguage()), n: daysUntil(localDayKey(), day) }), confirm: t('common.ok') });
}

/**
 * "Başlayınca haber ver": izin yoksa önce açıklama, sonra sistem penceresi. Cihazdaki kartta
 * o günün sabahına yerel bildirim kurulur; hesaptaki kartta bildirimi sunucu gönderir (jetonun
 * kayıtlı olması yeter). `quiet`: izin zaten varsa sessizce kurar, yoksa hiçbir şey sormaz.
 */
export async function remindOnStart(bundle: CardBundle, quiet = false): Promise<boolean> {
  const { card } = bundle;
  const day = startDay(card);
  if (!day || !notStarted(card, localDayKey())) return false;
  if (!(await notifications.granted())) {
    if (quiet) return false;
    const ok = await confirm({ icon: 'bell', title: t('notify.explain.title'), body: t('card.locked.explain'), confirm: t('notify.explain.confirm'), cancel: t('common.notNow') });
    if (!ok || !(await notifications.request())) return false;
  }
  const account = useCards.getState().home[card.id] === 'account';
  if (account) await notifications.registerToken();
  else if (!(await notifications.setStartReminder(card.id, card.title, day))) return false;
  const { startReminders, set } = useSettings.getState();
  set({ startReminders: { ...startReminders, [card.id]: day } });
  return true;
}

/**
 * Bildirim izni ilk açılışta istenmez: ortak kartta ilk damgadan sonra kısa bir açıklama
 * gösterilir, sonra sistem penceresi açılır (ders A-14).
 */
export async function maybeExplainNotifications(bundle: CardBundle): Promise<void> {
  const { notifyAsked, set } = useSettings.getState();
  const { card } = bundle;
  if (notifyAsked || card.rule === 'solo' || card.demo || card.singleDevice) return;
  if (await notifications.granted()) {
    set({ notifyAsked: true });
    return;
  }
  set({ notifyAsked: true });
  const ok = await confirm({ icon: 'bell', title: t('notify.explain.title'), body: t('notify.explain.body'), confirm: t('notify.explain.confirm'), cancel: t('common.notNow') });
  if (ok) await notifications.request();
}

/**
 * Ödüllü reklam: her zaman kullanıcının seçimi. İlk reklamdan hemen önce kısa bir açıklama
 * gösterilir (izleme izni penceresi ondan sonra gelir). Reklam yoksa dürüstçe söylenir.
 */
export async function watchRewarded(): Promise<RewardedResult | 'declined'> {
  if (!useSettings.getState().adConsentDone) {
    const ok = await confirm({ icon: 'play', title: t('ads.explain.title'), body: t('ads.explain.body'), confirm: t('ads.explain.confirm'), cancel: t('common.notNow') });
    if (!ok) return 'declined';
  }
  const result = await ads.showRewarded();
  if (result === 'unavailable') await confirm({ title: t('ads.unavailable.title'), body: t('ads.unavailable.body'), confirm: t('common.ok') });
  return result;
}

/** Yeni kart sınırı: ücretsiz kullanıcı için kaç kart açılabileceği. Katılınan kartlar sayılmaz. */
export function checkLimit(request: NewCardRequest, userId: string): LimitCheck {
  return canCreateCard(request, allCards(), userId, getEntitlements(), Date.now());
}

/** Reklam izlendi: 7 günlüğüne bir kart yuvası daha. */
export function grantExtraSlot(): void {
  useSettings.getState().set({ adSlotUntil: Date.now() + AD_RULES.extraSlotDays * 24 * 60 * 60 * 1000 });
}

/** Reklam izlendi: sahip olunmayan tema tek bir kartta 48 saat denenir. */
export function grantThemeTrial(cardId: string, theme: CardBundle['card']['theme']): void {
  const { trials, set } = useSettings.getState();
  set({ trials: [...trials.filter((x) => x.cardId !== cardId), { cardId, theme, until: Date.now() + AD_RULES.themeTrialHours * 60 * 60 * 1000 }] });
}

/**
 * Kartın ekranda görünen teması. Sahibi paketi almadıysa ve denemesi bittiyse kart klasik
 * görünüme döner (içeriği aynen kalır). Başkasının kartına katılan üye temayı her zaman görür:
 * davet edilen kişi hiçbir zaman ödeme duvarına takılmaz.
 */
export function withShownTheme(bundle: CardBundle, me: string, e: Entitlements, now: number): CardBundle {
  const { card } = bundle;
  if (card.theme === 'classic' || card.ownerId !== me || canUseTheme(e, card.theme, card.id, now)) return bundle;
  return { ...bundle, card: { ...card, theme: 'classic', stamp: card.rule === 'pair' ? 'heart' : PACKS.classic.stamp } };
}

export function useShownCard(cardId: string): { bundle: CardBundle | null; me: string } {
  const bundle = useCard(cardId);
  const me = useMe(cardId);
  const e = useEntitlements();
  const now = useNow();
  const shown = useMemo(() => (bundle ? withShownTheme(bundle, me, e, now) : null), [bundle, me, e, now]);
  return { bundle: shown, me };
}

export function useShownCards(): CardBundle[] {
  const list = useCardList();
  const e = useEntitlements();
  const home = useCards((s) => s.home);
  const deviceUserId = useSettings((s) => s.deviceUserId);
  const userId = useAuth((s) => s.user?.id);
  const now = useNow();
  return useMemo(() => {
    return list.map((b) => withShownTheme(b, home[b.card.id] === 'account' && userId ? userId : deviceUserId, e, now));
  }, [list, e, home, deviceUserId, userId, now]);
}

/** Ücretsiz sınırların doluluğu; Plus'ta sınır yok (null). Cihazdaki ve hesaptaki kartlar birlikte sayılır. */
export function usePlanUsage(): PlanUsage | null {
  const bundles = useCards((s) => s.bundles);
  const e = useEntitlements();
  const deviceUserId = useSettings((s) => s.deviceUserId);
  const userId = useAuth((s) => s.user?.id);
  const now = useNow();
  return useMemo(() => {
    if (e.plus) return null;
    const all = Object.values(bundles);
    const device = planUsage(all, deviceUserId, e, now);
    if (!userId || userId === deviceUserId) return device;
    const account = planUsage(all, userId, e, now);
    return { ...device, solo: device.solo + account.solo, shared: device.shared + account.shared, packShared: device.packShared + account.packShared };
  }, [bundles, e, deviceUserId, userId, now]);
}

/** Reklam kuralları için kullanıcının durumu (React dışı). */
export function adUserNow(): { plus: boolean; sessionCount: number; cardCount: number; invitedFirstSession: boolean } {
  const { sessions, invitedSession } = useSettings.getState();
  const e = getEntitlements();
  return { plus: e.plus, sessionCount: sessions, cardCount: allCards().filter((b) => !b.card.archived).length, invitedFirstSession: invitedSession !== null && invitedSession === sessions };
}

/** Ebeveyn kapısı: iki basamaklı toplama. Doğru yanıtta `true`. */
export async function parentGate(): Promise<boolean> {
  const q = parentGateQuestion();
  const answer = await ask({ icon: 'lock', title: t('gate.title'), body: t('gate.body', { a: q.a, b: q.b }), confirm: t('common.continue'), cancel: t('common.cancel'), input: { numeric: true, placeholder: '?' } });
  if (!answer.ok) return false;
  if (Number(answer.text.trim()) === q.answer) return true;
  audio.play('nope');
  haptics.nope();
  return false;
}

/** Kısa tarih (ör. "14 Şubat" / "14 February"). */
export function formatDay(dayKey: string, language: string): string {
  const [y, m, d] = dayKey.split('-').map(Number);
  return new Date(y ?? 2000, (m ?? 1) - 1, d ?? 1).toLocaleDateString(language === 'tr' ? 'tr-TR' : 'en-GB', { day: 'numeric', month: 'long' });
}
