import { canCreateCard, canUseTheme, countsTowardLimit, NO_ENTITLEMENTS, ownsTheme, ownsThemeForever, planUsage, soloSlots, usesPackSlot, type Entitlements } from '../limits';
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

  test('ücretsiz: türden bağımsız toplam 1 ortak kart', () => {
    const list = makeBundle('pair', [me], [], { id: 'p1', kind: 'list', maxMembers: 2 });
    expect(canCreateCard(pair, [], me, NO_ENTITLEMENTS, NOW)).toEqual({ ok: true });
    expect(canCreateCard(pair, [list], me, NO_ENTITLEMENTS, NOW)).toEqual({ ok: false, reason: 'sharedLimit', rewardable: false });
    expect(canCreateCard({ ...pair, kind: 'bingo' }, [list], me, NO_ENTITLEMENTS, NOW)).toEqual({ ok: false, reason: 'sharedLimit', rewardable: false });
    // Ücretsiz temalar (Ramazan, Paskalya) da aynı tek haktan düşer.
    expect(canCreateCard({ ...pair, theme: 'ramadan' }, [list], me, NO_ENTITLEMENTS, NOW)).toEqual({ ok: false, reason: 'sharedLimit', rewardable: false });
  });

  test('paket: paket temalarıyla her türden 1 ortak kart daha; paket sayısı hakkı artırmaz', () => {
    const owner: Entitlements = { ...NO_ENTITLEMENTS, packs: ['goals', 'valentine'] };
    const freeShared = makeBundle('pair', [me], [], { id: 'f1', kind: 'list', maxMembers: 2 });
    const goalsList = makeBundle('pair', [me], [], { id: 'g1', kind: 'list', maxMembers: 2, theme: 'goals' });
    // Ücretsiz hak doluyken paket temasıyla açılır.
    expect(canCreateCard({ ...pair, theme: 'goals' }, [freeShared], me, owner, NOW)).toEqual({ ok: true });
    // Aynı türden ikinci paket temalı kart açılmaz; başka paketin teması da aynı haktan düşer.
    expect(canCreateCard({ ...pair, theme: 'goals' }, [goalsList], me, owner, NOW)).toEqual({ ok: false, reason: 'packSharedLimit', rewardable: false });
    expect(canCreateCard({ ...pair, theme: 'valentine' }, [goalsList], me, owner, NOW)).toEqual({ ok: false, reason: 'packSharedLimit', rewardable: false });
    // Başka türden paket temalı kart açılır.
    expect(canCreateCard({ ...pair, theme: 'valentine', kind: 'bingo' }, [goalsList], me, owner, NOW)).toEqual({ ok: true });
    // Paket hakkı ücretsiz temaya taşınmaz: klasik ortak kart yine toplam 1.
    expect(canCreateCard(pair, [freeShared, goalsList], me, owner, NOW)).toEqual({ ok: false, reason: 'sharedLimit', rewardable: false });
    expect(canCreateCard(pair, [goalsList], me, owner, NOW)).toEqual({ ok: true });
    expect(canCreateCard({ ...pair, theme: 'newyear' }, [], me, { ...NO_ENTITLEMENTS, packs: ['all'] }, NOW)).toEqual({ ok: true });
  });

  test('paket hakkı yalnızca satın alınan temayla gelir: deneme ve biten Plus ücretsiz haktan düşer', () => {
    expect(usesPackSlot(NO_ENTITLEMENTS, 'goals')).toBe(false);
    expect(usesPackSlot({ packs: ['goals'] }, 'goals')).toBe(true);
    expect(usesPackSlot({ packs: ['goals'] }, 'classic')).toBe(false);
    expect(usesPackSlot({ packs: ['all'] }, 'easter')).toBe(false);
    // Denemeyle açılmış paket temalı ortak kart, paketi olmayan kullanıcıda ücretsiz hakkı doldurur.
    const trialCard = makeBundle('pair', [me], [], { id: 't1', kind: 'list', maxMembers: 2, theme: 'goals' });
    expect(canCreateCard(pair, [trialCard], me, NO_ENTITLEMENTS, NOW)).toEqual({ ok: false, reason: 'sharedLimit', rewardable: false });
  });

  test('özet: tek kişilik, ücretsiz ortak ve paket ortak kartlar ayrı sayılır', () => {
    const owner: Entitlements = { ...NO_ENTITLEMENTS, packs: ['goals'] };
    const cards = [...soloCards(2), makeBundle('pair', [me], [], { id: 'f1', kind: 'list', maxMembers: 2 }), makeBundle('pair', [me], [], { id: 'g1', kind: 'bingo', maxMembers: 2, theme: 'goals' })];
    expect(planUsage(cards, me, owner, NOW)).toEqual({ solo: 2, soloMax: 3, shared: 1, sharedMax: 1, packShared: 1, ownsPack: true });
    expect(planUsage(cards, me, NO_ENTITLEMENTS, NOW)).toEqual({ solo: 2, soloMax: 3, shared: 2, sharedMax: 1, packShared: 0, ownsPack: false });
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

  test('tema: Klasik, Ramazan ve Paskalya herkese açık; diğerleri paketle, "hepsi"yle ya da 48 saatlik denemeyle', () => {
    for (const theme of ['classic', 'ramadan', 'easter'] as const) {
      expect(ownsTheme(NO_ENTITLEMENTS, theme)).toBe(true);
      expect(ownsThemeForever(NO_ENTITLEMENTS, theme)).toBe(true);
      expect(canCreateCard({ ...solo, theme }, [], me, NO_ENTITLEMENTS, NOW)).toEqual({ ok: true });
    }
    expect(ownsTheme(NO_ENTITLEMENTS, 'goals')).toBe(false);
    expect(ownsTheme({ ...NO_ENTITLEMENTS, packs: ['goals'] }, 'goals')).toBe(true);
    expect(ownsTheme({ ...NO_ENTITLEMENTS, packs: ['all'] }, 'valentine')).toBe(true);
    const trial: Entitlements = { ...NO_ENTITLEMENTS, trials: [{ cardId: 'c9', theme: 'goals', until: NOW + 10 }] };
    expect(canUseTheme(trial, 'goals', 'c9', NOW)).toBe(true);
    expect(canUseTheme(trial, 'goals', 'baska', NOW)).toBe(false);
    expect(canUseTheme(trial, 'goals', 'c9', NOW + 11)).toBe(false);
    expect(canCreateCard({ ...solo, theme: 'goals' }, [], me, NO_ENTITLEMENTS, NOW)).toEqual({ ok: false, reason: 'theme', rewardable: true });
  });

  test('Plus: abonelik sürdükçe bütün paketler açık; bitince yalnızca satın alınanlar kalır', () => {
    const plus: Entitlements = { ...NO_ENTITLEMENTS, plus: true };
    for (const theme of ['goals', 'newyear', 'valentine'] as const) {
      expect(ownsTheme(plus, theme)).toBe(true);
      expect(canUseTheme(plus, theme, null, NOW)).toBe(true);
      expect(ownsThemeForever(plus, theme)).toBe(false);
    }
    expect(canCreateCard({ ...solo, theme: 'newyear' }, [], me, plus, NOW)).toEqual({ ok: true });
    // Plus bitti: kalıcı alınan paket açık kalır, diğerleri kilitlenir.
    const after: Entitlements = { ...NO_ENTITLEMENTS, packs: ['valentine'] };
    expect(ownsTheme(after, 'valentine')).toBe(true);
    expect(ownsTheme(after, 'goals')).toBe(false);
    expect(ownsTheme(after, 'easter')).toBe(true);
  });

});
