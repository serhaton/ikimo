/**
 * Hazır sahneler: geliştirme ekranı (/dev) ve mağaza ekran görüntüleri (/shot) için örnek
 * kartlar. Yalnızca geliştirme araçları açıkken çağrılır; yayın derlemesinde ulaşılamaz.
 */
import { BINGO_FREE_SLOT, type CardBundle } from '@/core/types';
import { localDayKey, weekStart } from '@/core/weekly';
import { draftFromTemplate, templateById } from '@/data/templates';
import { getLanguage } from '@/i18n';
import { bundleFromDraft } from '@/services/data/LocalRepository';
import type { CardDraft, DraftGuest } from '@/services/data/types';
import { kv } from '@/services/storage';
import { deviceRepo, devAccountRepo, startCards } from '@/store/cards';
import { useSettings } from '@/store/settings';

const PARTNER: DraftGuest = { id: 'scene-partner', name: 'Elif', color: '#F7A8C4', role: 'member' };

/** Bütün yerel veriyi siler (kartlar, ayarlar, önbellekler). */
export function resetEverything(): void {
  deviceRepo.clear();
  devAccountRepo?.clear();
  kv.clearAll();
  useSettings.setState({ ...useSettings.getInitialState(), onboarded: false });
  startCards();
}

function make(templateId: string, id: string, change: Partial<CardDraft> = {}, ageDays = 0): CardBundle {
  const template = templateById(templateId);
  if (!template) throw new Error(`unknown template ${templateId}`);
  const { deviceUserId, name, color } = useSettings.getState();
  const draft = { ...draftFromTemplate(template, getLanguage(), true), id, ...change };
  return bundleFromDraft(draft, { id: deviceUserId, name, color }, Date.now() - ageDays * 86_400_000);
}

function punched(bundle: CardBundle, marks: readonly (readonly [slot: number, userId: string])[], period = ''): CardBundle {
  const base = Date.now() - marks.length * 3_600_000;
  return { ...bundle, punches: [...bundle.punches, ...marks.map(([slot, userId], i) => ({ cardId: bundle.card.id, slot, userId, period, note: '', at: base + i * 3_600_000 }))] };
}

function build(): Record<string, CardBundle> {
  const me = useSettings.getState().deviceUserId;
  const tr = getLanguage() === 'tr';
  const week = weekStart(localDayKey());
  const solo = punched(make('classic.punch', 'scene-solo', {}, 9), [0, 1, 2, 3, 4, 5, 6].map((slot) => [slot, me] as const));
  const almost = punched(make('classic.punch', 'scene-almost', { title: tr ? '10 kitap' : '10 books', color: '#9CCBF5', reward: tr ? 'Yeni kulaklık' : 'New headphones' }, 20), [0, 1, 2, 3, 4, 5, 6, 7, 8].map((slot) => [slot, me] as const));
  const pair = punched(make('classic.pair', 'scene-pair', { demo: true, guest: PARTNER, reward: tr ? 'Hafta sonu kaçamağı' : 'A weekend away' }, 5), [
    [0, me], [0, PARTNER.id], [1, me], [1, PARTNER.id], [2, me], [3, PARTNER.id],
  ]);
  const bingo = punched(make('newyear.bingo', 'scene-bingo', { startsOn: null }, 30), [0, 6, 18, 24, 3, 9].filter((slot) => slot !== BINGO_FREE_SLOT).map((slot) => [slot, me] as const));
  const weekly = punched(make('classic.chores', 'scene-weekly', { demo: true, guest: PARTNER }, 15), [[0, me], [1, PARTNER.id]], week);
  const family = punched(make('classic.family', 'scene-family', { guest: { id: 'scene-child', name: tr ? 'Deniz' : 'Robin', color: '#9CCBF5', role: 'member' } }, 6), [
    [0, 'scene-child'], [0, me], [1, 'scene-child'], [1, me], [2, 'scene-child'], [2, me], [3, 'scene-child'],
  ]);
  const ramadan = punched(make('ramadan.thirty', 'scene-ramadan', {}, 12), Array.from({ length: 12 }, (_, slot) => [slot, me] as const));
  const valentine = punched(make('valentine.fourteen', 'scene-valentine', { demo: true, guest: PARTNER }, 7), [
    [0, me], [0, PARTNER.id], [1, me], [1, PARTNER.id], [2, me], [2, PARTNER.id], [3, me], [4, PARTNER.id],
  ]);
  return { solo, almost, pair, bingo, weekly, family, ramadan, valentine };
}

const TARGET: Record<string, (cards: Record<string, CardBundle>) => string> = {
  home: () => '/',
  solo: (c) => `/card/${c.solo!.card.id}`,
  almost: (c) => `/card/${c.almost!.card.id}`,
  pair: (c) => `/card/${c.pair!.card.id}`,
  who: (c) => `/card/${c.pair!.card.id}/who`,
  bingo: (c) => `/card/${c.bingo!.card.id}`,
  weekly: (c) => `/card/${c.weekly!.card.id}`,
  family: (c) => `/card/${c.family!.card.id}`,
  ramadan: (c) => `/card/${c.ramadan!.card.id}`,
  valentine: (c) => `/card/${c.valentine!.card.id}`,
  share: (c) => `/card/${c.bingo!.card.id}/share`,
  packs: () => '/packs',
  newyear: () => '/packs/newyear',
  welcome: () => '/welcome',
};

export const SCENES = Object.keys(TARGET);

/** Sahneyi kurar ve açılacak ekranın yolunu döner; sahne yoksa null. */
export function loadScene(name: string): string | null {
  const target = TARGET[name];
  if (!target) return null;
  resetEverything();
  const tr = getLanguage() === 'tr';
  useSettings.getState().set({ onboarded: name !== 'welcome', name: tr ? 'Serhat' : 'Sam', color: '#F6D55C', notifyAsked: true, sessions: 1 });
  const cards = build();
  if (name !== 'welcome') for (const bundle of Object.values(cards)) deviceRepo.put(bundle);
  startCards();
  return target(cards);
}
