import type { Item } from '../types';
import { historyWeeks } from '../weekly';
import { weekSummary } from '../weekSummary';
import { makeBundle, punch } from './helpers';

const items = (n: number): Item[] => Array.from({ length: n }, (_, position) => ({ id: `i${position}`, cardId: 'c1', position, title: `İş ${position + 1}`, kind: 'together' }) as Item);

describe('geçen haftalar', () => {
  test('damgasız haftalar da listelenir (kartın ilk haftasından geçen haftaya)', () => {
    expect(historyWeeks([], '2027-01-18', '2027-02-08')).toEqual(['2027-02-01', '2027-01-25', '2027-01-18']);
  });

  test('bu hafta listede yok; ilk hafta bu haftaysa liste boş', () => {
    expect(historyWeeks([], '2027-02-08', '2027-02-08')).toEqual([]);
  });

  test('ilk haftadan önce damgalı hafta da listelenir', () => {
    expect(historyWeeks([punch('u1', 0, 1, '2027-01-12')], '2027-01-25', '2027-02-08')).toEqual(['2027-02-01', '2027-01-25', '2027-01-11']);
  });

  test('en çok `max` hafta, yeniden eskiye', () => {
    const list = historyWeeks([], '2026-01-05', '2027-02-08', 4);
    expect(list).toEqual(['2027-02-01', '2027-01-25', '2027-01-18', '2027-01-11']);
  });
});

describe('hafta özeti', () => {
  test('dolu gün×iş, üye başına damga ve en çok dolan iş', () => {
    const bundle = {
      ...makeBundle('pool', ['u1', 'u2'], [
        punch('u1', 0, 1, '2027-02-01'),
        punch('u2', 0, 2, '2027-02-02'),
        punch('u1', 1, 3, '2027-02-03'),
        punch('u1', 0, 4, '2027-02-08'), // sonraki hafta: sayılmaz
      ], { kind: 'weekly' }),
      items: items(2),
    };
    const summary = weekSummary(bundle, '2027-02-01');
    expect(summary.done).toBe(3);
    expect(summary.total).toBe(14);
    expect(summary.byMember).toEqual([{ userId: 'u1', count: 2 }, { userId: 'u2', count: 1 }]);
    expect(summary.bestItem).toEqual({ position: 0, count: 2 });
  });

  test('boş hafta: sıfır, en çok dolan iş yok', () => {
    const bundle = { ...makeBundle('solo', ['u1'], [], { kind: 'weekly' }), items: items(3) };
    const summary = weekSummary(bundle, '2027-02-01');
    expect(summary).toEqual({ week: '2027-02-01', done: 0, total: 21, byMember: [{ userId: 'u1', count: 0 }], bestItem: null });
  });
});
