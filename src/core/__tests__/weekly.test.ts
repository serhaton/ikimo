import { memberShares, whoseTurn } from '../balance';
import { slotStatus } from '../completion';
import { addDays, assigneeFor, dayOpen, inWeekOf, pastWeeks, setWeekFirstDay, weekDays, weekStart, weekdayIndex, weeksBetween } from '../weekly';
import { makeBundle, makeMember, punch } from './helpers';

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

  test('haftanın yedi günü Pazartesi’den Pazar’a sıralanır', () => {
    expect(weekDays('2027-02-08')).toEqual(['2027-02-08', '2027-02-09', '2027-02-10', '2027-02-11', '2027-02-12', '2027-02-13', '2027-02-14']);
  });

  test('gelmemiş gün kapalıdır; bugün ve geçmiş gün açıktır', () => {
    expect(dayOpen('2027-02-11', '2027-02-10')).toBe(false);
    expect(dayOpen('2027-02-10', '2027-02-10')).toBe(true);
    expect(dayOpen('2027-02-08', '2027-02-10')).toBe(true);
  });

  test('damga yapıldığı güne yazılır: aynı iş başka günde ayrı damgadır', () => {
    const b = makeBundle('pool', ['a', 'b'], [punch('a', 0, 1, '2027-02-09')], { kind: 'weekly', slots: 2 });
    expect(slotStatus(b, 0, '2027-02-09').state).toBe('full');
    expect(slotStatus(b, 0, '2027-02-10').state).toBe('empty');
  });

  test('denge bütün haftayı sayar; eski (Pazartesi dönemli) damgalar da o haftaya girer', () => {
    const punches = [punch('a', 0, 1, '2027-02-08'), punch('a', 1, 2, '2027-02-10'), punch('b', 0, 3, '2027-02-12'), punch('b', 0, 4, '2027-02-03')];
    const b = makeBundle('pool', ['a', 'b'], punches, { kind: 'weekly', slots: 2 });
    expect(memberShares(b, '2027-02-11').map((s) => s.count)).toEqual([2, 1]);
    expect(whoseTurn(b, '2027-02-11')?.userId).toBe('b');
    expect(inWeekOf('2027-02-14', '2027-02-08')).toBe(true);
    expect(inWeekOf('2027-02-15', '2027-02-08')).toBe(false);
  });

  test('geçmiş haftalar günlük damgalardan haftaya toplanır', () => {
    const punches = [punch('a', 0, 1, '2027-01-27'), punch('a', 0, 2, '2027-01-29'), punch('a', 0, 3, '2027-02-03'), punch('a', 0, 4, '2027-02-10')];
    expect(pastWeeks(punches, '2027-02-08')).toEqual(['2027-02-01', '2027-01-25']);
  });

  test('haftanın ilk günü bölgeye göre değişir (ör. Pazar)', () => {
    setWeekFirstDay(6);
    try {
      // 14 Şubat 2027 Pazar: Pazar başlangıçlı haftanın ilk günü.
      expect(weekStart('2027-02-14')).toBe('2027-02-14');
      expect(weekStart('2027-02-13')).toBe('2027-02-07');
      expect(weekDays(weekStart('2027-02-17'))).toEqual(['2027-02-14', '2027-02-15', '2027-02-16', '2027-02-17', '2027-02-18', '2027-02-19', '2027-02-20']);
    } finally {
      setWeekFirstDay(0);
    }
    expect(weekStart('2027-02-14')).toBe('2027-02-08');
  });
});
