import { reminderPlan, START_DAYS } from '../reminders';
import { makeBundle, punch } from './helpers';

describe('günlük hatırlatma planı', () => {
  const bingo = makeBundle('solo', ['u1'], [], { kind: 'bingo', slots: 25, title: '2027 Bingo', centerLabel: '2027', startsOn: '2027-01-01' });

  test('başlamamış kartta ilk hatırlatma başlangıç günüdür', () => {
    const plan = reminderPlan(bingo, '2026-12-25');
    expect(plan.type).toBe('days');
    if (plan.type !== 'days') return;
    expect(plan.days).toHaveLength(START_DAYS);
    expect(plan.days[0]).toBe('2027-01-01');
    expect(plan.days.every((d) => d >= '2027-01-01')).toBe(true);
  });

  test('kart başlayınca her gün', () => {
    expect(reminderPlan(bingo, '2027-01-01')).toEqual({ type: 'daily' });
    expect(reminderPlan(makeBundle('solo', ['u1']), '2026-12-25')).toEqual({ type: 'daily' });
  });

  test('alanı olmayan eski yıl bingosu da 1 Ocak’ı bekler', () => {
    const old = makeBundle('solo', ['u1'], [], { kind: 'bingo', slots: 25, title: '2027 Bingo', centerLabel: '2027' });
    expect(reminderPlan(old, '2026-12-31').type).toBe('days');
  });

  test('dolan ve arşivlenen kartta hatırlatma yoktur; haftalık kart dolmuş sayılmaz', () => {
    const marks = [0, 1].map((slot) => punch('u1', slot));
    expect(reminderPlan(makeBundle('solo', ['u1'], marks, { slots: 2 }), '2026-12-25').type).toBe('none');
    expect(reminderPlan(makeBundle('solo', ['u1'], [], { archived: true }), '2026-12-25').type).toBe('none');
    expect(reminderPlan(makeBundle('solo', ['u1'], marks, { slots: 2, kind: 'weekly' }), '2026-12-25').type).toBe('daily');
  });
});
