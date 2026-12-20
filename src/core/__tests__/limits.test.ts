import { canCreateCard, canUseTheme, countsTowardLimit, hasPurchasedAnything, NO_ENTITLEMENTS, ownsTheme, ownsThemeForever, soloSlots, type Entitlements } from '../limits';
import type { CardBundle } from '../types';
import { makeBundle, punch } from './helpers';

const NOW = 1_000_000;
const me = 'u1';
const soloCards = (n: number): CardBundle[] => Array.from({ length: n }, (_, i) => makeBundle('solo', [me], [], { id: `s${i}` }));
const solo = { kind: 'punch', shared: false, maxMembers: 1, theme: 'classic' } as const;
const pair = { kind: 'list', shared: true, maxMembers: 2, theme: 'classic' } as const;

describe('ücretsiz sınırlar', () => {
  test('3 etkin tek kişilik kart; dördüncüsü reklamla açılabilir', () => {
    expect(canCreateCard(solo, soloCards(2), me, NO_ENTITLEMENTS, NOW)).toEqual({ ok: true });
    expect(canCreateCard(solo, soloCards(3), me, NO_ENTITLEMENTS, NOW)).toEqual({ ok: false, reason: 'soloLimit', rewardable: true });
  });

  test('reklamla açılan yuva 7 gün sürer ve ikinci kez üst üste açılmaz', () => {
    const withSlot: Entitlements = { ...NO_ENTITLEMENTS, adSlotUntil: NOW + 1000 };
    expect(soloSlots(withSlot, NOW)).toBe(4);
    expect(canCreateCard(solo, soloCards(3), me, withSlot, NOW)).toEqual({ ok: true });
    expect(canCreateCard(solo, soloCards(4), me, withSlot, NOW)).toEqual({ ok: false, reason: 'soloLimit', rewardable: false });
    expect(soloSlots(withSlot, NOW + 2000)).toBe(3);
  });

  test('dolan, arşivlenen, demo ve başkasının kartı sınıra sayılmaz', () => {
    const full = makeBundle('solo', [me], [punch(me, 0)], { id: 'full', slots: 1 });
    const archived = makeBundle('solo', [me], [], { id: 'arch', archived: true });
    const demo = makeBundle('pair', [me, 'demo'], [], { id: 'demo', demo: true });
    const joined = makeBundle('pair', ['other', me], [], { id: 'joined', ownerId: 'other' });
    for (const b of [full, archived, demo, joined]) expect(countsTowardLimit(b, me)).toBe(false);
    expect(canCreateCard(solo, [...soloCards(2), full, archived, demo, joined], me, NO_ENTITLEMENTS, NOW)).toEqual({ ok: true });
  });

  test('her türden 1 ortak kart', () => {
    const list = makeBundle('pair', [me], [], { id: 'p1', kind: 'list', maxMembers: 2 });
    expect(canCreateCard(pair, [], me, NO_ENTITLEMENTS, NOW)).toEqual({ ok: true });
    expect(canCreateCard(pair, [list], me, NO_ENTITLEMENTS, NOW)).toEqual({ ok: false, reason: 'sharedLimit', rewardable: false });
    expect(canCreateCard({ ...pair, kind: 'bingo' }, [list], me, NO_ENTITLEMENTS, NOW)).toEqual({ ok: true });
  });

  test("katılınan ortak kart, kendi ortak kartını açmayı engellemez (davetli duvara takılmaz)", () => {
    const joined = makeBundle('pair', ['other', me], [], { id: 'j', kind: 'list', ownerId: 'other' });
    expect(canCreateCard(pair, [joined], me, NO_ENTITLEMENTS, NOW)).toEqual({ ok: true });
  });

  test("2'den büyük gruplar Plus ister", () => {
    expect(canCreateCard({ ...pair, maxMembers: 4 }, [], me, NO_ENTITLEMENTS, NOW)).toEqual({ ok: false, reason: 'groupSize', rewardable: false });
    expect(canCreateCard({ ...pair, maxMembers: 4 }, [], me, { ...NO_ENTITLEMENTS, plus: true }, NOW)).toEqual({ ok: true });
    expect(canCreateCard({ ...pair, maxMembers: 9 }, [], me, { ...NO_ENTITLEMENTS, plus: true }, NOW)).toMatchObject({ ok: false, reason: 'groupSize' });
  });

  test('Plus: sınırsız kart', () => {
    const plus: Entitlements = { ...NO_ENTITLEMENTS, plus: true };
    expect(canCreateCard(solo, soloCards(40), me, plus, NOW)).toEqual({ ok: true });
  });

  test('tema: Klasik herkese açık; diğerleri paketle, "hepsi"yle ya da 48 saatlik denemeyle', () => {
    expect(ownsTheme(NO_ENTITLEMENTS, 'classic')).toBe(true);
    expect(ownsTheme(NO_ENTITLEMENTS, 'goals')).toBe(false);
    expect(ownsTheme({ ...NO_ENTITLEMENTS, packs: ['goals'] }, 'goals')).toBe(true);
    expect(ownsTheme({ ...NO_ENTITLEMENTS, packs: ['all'] }, 'easter')).toBe(true);
    const trial: Entitlements = { ...NO_ENTITLEMENTS, trials: [{ cardId: 'c9', theme: 'goals', until: NOW + 10 }] };
    expect(canUseTheme(trial, 'goals', 'c9', NOW)).toBe(true);
    expect(canUseTheme(trial, 'goals', 'baska', NOW)).toBe(false);
    expect(canUseTheme(trial, 'goals', 'c9', NOW + 11)).toBe(false);
    expect(canCreateCard({ ...solo, theme: 'goals' }, [], me, NO_ENTITLEMENTS, NOW)).toEqual({ ok: false, reason: 'theme', rewardable: true });
  });

  test('Plus: abonelik sürdükçe bütün paketler açık; bitince yalnızca satın alınanlar kalır', () => {
    const plus: Entitlements = { ...NO_ENTITLEMENTS, plus: true };
    for (const theme of ['goals', 'newyear', 'valentine', 'ramadan', 'easter'] as const) {
      expect(ownsTheme(plus, theme)).toBe(true);
      expect(canUseTheme(plus, theme, null, NOW)).toBe(true);
      expect(ownsThemeForever(plus, theme)).toBe(false);
    }
    expect(canCreateCard({ ...solo, theme: 'easter' }, [], me, plus, NOW)).toEqual({ ok: true });
    // Plus bitti: kalıcı alınan paket açık kalır, diğerleri kilitlenir.
    const after: Entitlements = { ...NO_ENTITLEMENTS, packs: ['valentine'] };
    expect(ownsTheme(after, 'valentine')).toBe(true);
    expect(ownsTheme(after, 'easter')).toBe(false);
  });

  test('herhangi bir satın alma reklamları kaldırır', () => {
    expect(hasPurchasedAnything(NO_ENTITLEMENTS)).toBe(false);
    expect(hasPurchasedAnything({ plus: false, packs: ['easter'] })).toBe(true);
    expect(hasPurchasedAnything({ plus: true, packs: [] })).toBe(true);
    expect(hasPurchasedAnything(NO_ENTITLEMENTS, true)).toBe(true);
  });
});
