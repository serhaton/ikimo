import { addDays, assigneeFor, pastWeeks, weekStart, weekdayIndex, weeksBetween } from '../weekly';
import { makeMember, punch } from './helpers';

describe('haftalık kart', () => {
  test('hafta Pazartesi başlar, Pazar biter', () => {
    expect(weekdayIndex('2027-02-08')).toBe(0); // Pazartesi
    expect(weekdayIndex('2027-02-14')).toBe(6); // Pazar
    expect(weekStart('2027-02-08')).toBe('2027-02-08');
    expect(weekStart('2027-02-14')).toBe('2027-02-08');
    expect(weekStart('2027-02-15')).toBe('2027-02-15');
  });

  test('hafta sınırı ay ve yıl sonunu doğru geçer', () => {
    expect(weekStart('2027-01-01')).toBe('2026-12-28');
    expect(weekStart('2027-03-01')).toBe('2027-03-01');
    expect(addDays('2027-02-28', 1)).toBe('2027-03-01');
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29');
    expect(weeksBetween('2026-12-28', '2027-01-11')).toBe(2);
  });

  test('sıra her hafta bir kişi döner; aynı hafta herkes farklı iş alır', () => {
    const members = [makeMember('a', 0), makeMember('b', 1), makeMember('c', 2)];
    const first = '2027-02-01';
    expect(assigneeFor(members, 0, first, first)?.userId).toBe('a');
    expect(assigneeFor(members, 1, first, first)?.userId).toBe('b');
    expect(assigneeFor(members, 2, first, first)?.userId).toBe('c');
    expect(assigneeFor(members, 0, '2027-02-08', first)?.userId).toBe('b');
    expect(assigneeFor(members, 0, '2027-02-15', first)?.userId).toBe('c');
    expect(assigneeFor(members, 0, '2027-02-22', first)?.userId).toBe('a');
    const week = '2027-02-08';
    expect(new Set([0, 1, 2].map((i) => assigneeFor(members, i, week, first)?.userId)).size).toBe(3);
  });

  test('üye yokken sıra yok; geçmiş haftaya bakınca da çökmez', () => {
    expect(assigneeFor([], 0, '2027-02-08', '2027-02-01')).toBeNull();
    const members = [makeMember('a', 0), makeMember('b', 1)];
    expect(assigneeFor(members, 0, '2027-01-25', '2027-02-01')?.userId).toBe('b');
  });

  test('geçmiş haftalar saklanır ve yeniden eskiye sıralanır', () => {
    const punches = [punch('a', 0, 1, '2027-01-25'), punch('a', 1, 2, '2027-02-01'), punch('a', 0, 3, '2027-02-08'), punch('a', 0, 4, '2027-02-01')];
    expect(pastWeeks(punches, '2027-02-08')).toEqual(['2027-02-01', '2027-01-25']);
  });
});
