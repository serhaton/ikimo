/**
 * Sahte karşı taraf. İki yerde kullanılır:
 *  - Demo eş: davet ekranındaki "önce demo eşle dene". Yalnızca o cihazda, açıkça "demo"
 *    etiketli kartta çalışır; kullanıcı damga vurunca birkaç saniye sonra kendi yarısını doldurur.
 *  - Geliştirme arka ucu: hesap olmadan ortak kart akışı baştan sona gezilebilsin diye.
 */
import { nextSlotFor } from '@/core/balance';
import { canPunch, cardProgress, slotStatus } from '@/core/completion';
import { NO_PERIOD, type CardBundle } from '@/core/types';
import { newId } from '@/services/storage';

import type { LocalRepository } from './LocalRepository';

export const BOT_ID = 'demo-partner';
/** Karşı taraf bu kadar bekleyip yanıt verir (ms). */
export const BOT_DELAY_MS = 2600;

const timers = new Map<string, ReturnType<typeof setTimeout>>();

/** Karşı tarafın sıradaki hamlesi: hangi deliğe damga vuracak? Yoksa null. */
export function botMove(bundle: CardBundle, botId: string, lastSlot: number, period: string = NO_PERIOD): number | null {
  const bot = bundle.members.find((m) => m.userId === botId);
  if (!bot || cardProgress(bundle, period).complete) return null;
  switch (bundle.card.rule) {
    case 'pair':
    case 'rows':
      // Kullanıcının az önce doldurduğu deliğin kendi yarısı (ya da kendi satırı).
      return canPunch(bundle, botId, lastSlot, period) ? lastSlot : null;
    case 'approver': {
      if (bot.role === 'approver') return slotStatus(bundle, lastSlot, period).state === 'pending' ? lastSlot : null;
      return nextSlotFor(bundle, botId, period);
    }
    case 'pool':
      return nextSlotFor(bundle, botId, period);
    case 'solo':
      return null;
  }
}

/** Kullanıcı `slot` deliğine damga vurdu: karşı taraf biraz sonra yanıt verir. */
export function scheduleBot(repo: LocalRepository, cardId: string, botId: string, slot: number, period: string = NO_PERIOD, delay = BOT_DELAY_MS): void {
  const key = `${cardId}|${slot}|${period}`;
  if (timers.has(key)) return;
  timers.set(
    key,
    setTimeout(() => {
      timers.delete(key);
      const bundle = repo.get(cardId);
      if (!bundle) return;
      const move = botMove(bundle, botId, slot, period);
      if (move === null) return;
      repo.applySync({ id: newId(), type: 'punch', punch: { cardId, slot: move, userId: botId, period, note: '', at: Date.now() } });
    }, delay),
  );
}
