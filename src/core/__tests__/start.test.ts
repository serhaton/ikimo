import { lineCount } from '../bingo';
import { cardProgress } from '../completion';
import { dayStartOf, notStarted, slotDay, startDay } from '../start';
import { dayOpen } from '../weekly';
import { makeBundle, punch } from './helpers';

describe('başlangıç günü', () => {
  const card = (overrides: Parameters<typeof makeBundle>[3]) => makeBundle('solo', ['u1'], [], overrides).card;

  test('kayıtlı gün geçerlidir; o günden önce kart başlamamıştır', () => {
    const c = card({ startsOn: '2027-02-08' });
    expect(startDay(c)).toBe('2027-02-08');
    expect(notStarted(c, '2027-02-07')).toBe(true);
    expect(notStarted(c, '2027-02-08')).toBe(false);
  });

  test('günü olmayan kart hemen başlar', () => {
    expect(notStarted(card({ startsOn: null }), '2026-12-19')).toBe(false);
    expect(notStarted(card({}), '2026-12-19')).toBe(false);
  });

  test('alanı olmayan eski yıl bingosu o yılın 1 Ocak’ında başlar', () => {
    const old = card({ kind: 'bingo', slots: 25, title: '2027 Bingo', centerLabel: '2027' });
    expect(startDay(old)).toBe('2027-01-01');
    expect(notStarted(old, '2026-12-31')).toBe(true);
    expect(notStarted(old, '2027-01-01')).toBe(false);
  });

  test('adı yıl taşımayan bingo ve günü açıkça boş bırakılan kart kilitlenmez', () => {
    expect(startDay(card({ kind: 'bingo', slots: 25, title: 'Bingo', centerLabel: '2027' }))).toBeNull();
    expect(startDay(card({ kind: 'bingo', slots: 25, title: '2027 Bingo', centerLabel: '2027', startsOn: null }))).toBeNull();
  });
});

describe('bingo çizgi sayısı', () => {
  test('dolu karelerden sayılır; orta kare bedavadır', () => {
    const marks = [10, 11, 13].map((slot) => punch('u1', slot));
    const before = makeBundle('solo', ['u1'], marks, { kind: 'bingo', slots: 25 });
    const after = makeBundle('solo', ['u1'], [...marks, punch('u1', 14)], { kind: 'bingo', slots: 25 });
    expect(lineCount(cardProgress(before).slots)).toBe(0);
    expect(lineCount(cardProgress(after).slots)).toBe(1);
  });

  test('ortak kartta yarım kare çizgiyi tamamlamaz', () => {
    const both = [10, 11, 13].flatMap((slot) => [punch('a', slot), punch('b', slot)]);
    const half = makeBundle('pair', ['a', 'b'], [...both, punch('a', 14)], { kind: 'bingo', slots: 25, maxMembers: 2 });
    const full = makeBundle('pair', ['a', 'b'], [...both, punch('a', 14), punch('b', 14)], { kind: 'bingo', slots: 25, maxMembers: 2 });
    expect(lineCount(cardProgress(half).slots)).toBe(0);
    expect(lineCount(cardProgress(full).slots)).toBe(1);
  });
});

describe('günleri sayan kart', () => {
  const card = (overrides: Parameters<typeof makeBundle>[3]) => makeBundle('solo', ['u1'], [], overrides).card;

  test('her delik kendi gününde açılır', () => {
    const start = dayStartOf(card({ slots: 30, startsOn: '2027-02-08' }));
    expect(start).toBe('2027-02-08');
    expect(slotDay(start!, 0)).toBe('2027-02-08');
    expect(slotDay(start!, 29)).toBe('2027-03-09');
    expect(dayOpen(slotDay(start!, 4), '2027-02-11')).toBe(false);
    expect(dayOpen(slotDay(start!, 3), '2027-02-11')).toBe(true);
  });

  test('günü olmayan eski Ramazan kartı sezonun ilk gününü kullanır; sıradan kart gün saymaz', () => {
    expect(dayStartOf(card({ theme: 'ramadan', startsOn: null }), '2027-02-08')).toBe('2027-02-08');
    expect(dayStartOf(card({ startsOn: null }), '2027-02-08')).toBeNull();
    expect(dayStartOf(card({ kind: 'bingo', slots: 25, startsOn: '2027-01-01' }))).toBeNull();
  });
});
