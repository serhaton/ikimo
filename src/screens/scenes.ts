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
  const easter = punched(make('easter.countdown', 'scene-easter', { startsOn: null }, 6), [0, 1, 2, 3, 4, 5].map((slot) => [slot, me] as const));
  return { solo, almost, pair, bingo, weekly, family, ramadan, valentine, easter };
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
  easter: (c) => `/card/${c.easter!.card.id}`,
  newcard: () => '/new',
  intro: () => '/intro',
  widget: () => '/intro?page=4',
  share: (c) => `/card/${c.bingo!.card.id}/share`,
  packs: () => '/packs',
  plus: () => '/plus',
  newyear: () => '/packs/newyear',
  welcome: () => '/welcome',
};

export const SCENES = Object.keys(TARGET);

/** Sahneyi kurar ve açılacak ekranın yolunu döner; sahne yoksa null. */
export function loadScene(name: string): string | null {
  const target = TARGET[name];
  if (!target) return null;
  const { language } = useSettings.getState();
  resetEverything();
  useSettings.getState().set({ language });
  const tr = getLanguage() === 'tr';
  useSettings.getState().set({ onboarded: name !== 'welcome', introSeen: name !== 'welcome', name: tr ? 'Serhat' : 'Sam', color: '#F6D55C', notifyAsked: true, sessions: 1 });
  const cards = build();
  // Paket kartları kendi temasıyla görünsün: satın alma yok, karta özel deneme var
  // (paket ve Plus ekranları "alınmamış" hâliyle çekilir).
  const until = Date.now() + 86_400_000;
  useSettings.getState().set({ trials: Object.values(cards).filter((b) => b.card.theme !== 'classic').map((b) => ({ cardId: b.card.id, theme: b.card.theme, until })) });
  if (name !== 'welcome') for (const bundle of Object.values(cards)) deviceRepo.put(bundle);
  startCards();
  return target(cards);
}

/**
 * Sahne turu (yalnızca ekran görüntüsü kipinde): `EXPO_PUBLIC_SHOT_TOUR="tr:home,pair;en:home"`
 * verilirse uygulama açılınca sahneleri sırayla, `EXPO_PUBLIC_SHOT_EVERY` saniyede bir açar.
 * Her sahnede `[shot] <dil> <sıra> <sahne>` yazar; betik (scripts/store-shots.py --tour) bu
 * satırı görünce ekranı çeker. Bağlantı açılmadığı için simülatörün "Open in Ikimo?" sorusu çıkmaz.
 */
export function startTour(spec: string, everySeconds: number, open: (path: string) => void): void {
  const steps = spec
    .split(';')
    .flatMap((part) => {
      const [lang, list] = part.split(':');
      if ((lang !== 'tr' && lang !== 'en') || !list) return [];
      const language: 'tr' | 'en' = lang;
      return list.split(',').filter(Boolean).map((scene, index) => ({ lang: language, scene, index: index + 1 }));
    });
  steps.forEach((step, i) => {
    setTimeout(() => {
      useSettings.getState().set({ language: step.lang });
      const path = loadScene(step.scene);
      if (!path) return;
      open(path);
      console.log(`[shot] ${step.lang} ${step.index} ${step.scene}`);
    }, 1500 + i * everySeconds * 1000);
  });
  setTimeout(() => console.log('[shot] done'), 1500 + steps.length * everySeconds * 1000);
}
