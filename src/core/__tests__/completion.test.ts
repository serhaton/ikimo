import { canPunch, canUnpunch, cardProgress, memberSlotFilled, rewardsUnlocked, slotStatus } from '../completion';
import { makeBundle, punch } from './helpers';

describe('tamamlanma kuralları', () => {
  test('solo: sahibi dokununca dolar', () => {
    const b = makeBundle('solo', ['u1'], [punch('u1', 0), punch('u1', 1)], { slots: 3 });
    expect(slotStatus(b, 0).state).toBe('full');
    expect(slotStatus(b, 2).state).toBe('empty');
    const progress = cardProgress(b);
    expect(progress).toMatchObject({ done: 2, total: 3, complete: false, next: 2 });
    expect(canPunch(b, 'u1', 2)).toBe(true);
    expect(canPunch(b, 'u1', 0)).toBe(false);
    expect(canPunch(b, 'yabanci', 2)).toBe(false);
    expect(canUnpunch(b, 'u1', 0)).toBe(true);
  });

  test('pair: her damga iki yarımdır; sol birinci üyenin, sağ ikincinin', () => {
    const b = makeBundle('pair', ['a', 'b'], [punch('a', 0), punch('b', 1), punch('a', 2), punch('b', 2)], { slots: 3 });
    expect(slotStatus(b, 0)).toMatchObject({ state: 'partial', halves: [true, false] });
    expect(slotStatus(b, 1)).toMatchObject({ state: 'partial', halves: [false, true] });
    expect(slotStatus(b, 2)).toMatchObject({ state: 'full', halves: [true, true] });
    expect(cardProgress(b).done).toBe(1);
    expect(canPunch(b, 'b', 0)).toBe(true);
    expect(canPunch(b, 'a', 0)).toBe(false);
  });

  test('pair: karşı taraf katılmadan sahibi kendi yarılarını doldurur', () => {
    const b = makeBundle('pair', ['a'], [punch('a', 0)], { slots: 2, maxMembers: 2 });
    expect(slotStatus(b, 0)).toMatchObject({ state: 'partial', halves: [true, false] });
    expect(canPunch(b, 'a', 1)).toBe(true);
    expect(cardProgress(b).complete).toBe(false);
  });

  test('rows: her üyenin kendi satırı; hepsi doldurunca delik dolu', () => {
    const b = makeBundle('rows', ['a', 'b', 'c'], [punch('a', 0), punch('b', 0), punch('c', 0), punch('a', 1)], { slots: 2 });
    expect(slotStatus(b, 0).state).toBe('full');
    expect(slotStatus(b, 1).state).toBe('partial');
    expect(memberSlotFilled(b, 'a', 1)).toBe(true);
    expect(memberSlotFilled(b, 'b', 1)).toBe(false);
    expect(canPunch(b, 'b', 1)).toBe(true);
  });

  test('approver: "yaptım" bekler (soluk), onaylanınca dolar', () => {
    const b = makeBundle('approver', ['cocuk', 'ebeveyn'], [punch('cocuk', 0), punch('cocuk', 1), punch('ebeveyn', 1, 5)], { slots: 3 });
    expect(slotStatus(b, 0).state).toBe('pending');
    expect(slotStatus(b, 1)).toMatchObject({ state: 'full', completedAt: 5 });
    expect(slotStatus(b, 2).state).toBe('empty');
    // Onaylayan ancak "yaptım" dendikten sonra onaylar.
    expect(canPunch(b, 'ebeveyn', 2)).toBe(false);
    expect(canPunch(b, 'ebeveyn', 0)).toBe(true);
    expect(canPunch(b, 'cocuk', 2)).toBe(true);
    expect(canPunch(b, 'cocuk', 0)).toBe(false);
  });

  test('pool: kim önce yaparsa o doldurur, damgada onun adı yazar', () => {
    const b = makeBundle('pool', ['a', 'b', 'c'], [punch('b', 0, 10), punch('a', 0, 20)], { slots: 2 });
    expect(slotStatus(b, 0)).toMatchObject({ state: 'full', filledBy: 'b' });
    expect(canPunch(b, 'c', 0)).toBe(false);
    expect(canPunch(b, 'c', 1)).toBe(true);
  });

  test('aynı damga iki kez gelse de sonuç değişmez', () => {
    const once = makeBundle('pair', ['a', 'b'], [punch('a', 0)], { slots: 1 });
    const twice = makeBundle('pair', ['a', 'b'], [punch('a', 0), punch('a', 0)], { slots: 1 });
    expect(slotStatus(twice, 0).state).toBe(slotStatus(once, 0).state);
  });

  test('bingo: ortası bedava ve dokunulamaz', () => {
    const b = makeBundle('solo', ['u1'], [], { kind: 'bingo', slots: 25 });
    expect(slotStatus(b, 12).state).toBe('full');
    expect(canPunch(b, 'u1', 12)).toBe(false);
    expect(cardProgress(b)).toMatchObject({ total: 25, done: 1 });
  });

  test('haftalık: damgalar yalnızca kendi haftasında sayılır', () => {
    const b = makeBundle('pool', ['a', 'b'], [punch('a', 0, 1, '2027-02-01'), punch('b', 1, 2, '2027-02-08')], { kind: 'weekly', slots: 2 });
    expect(cardProgress(b, '2027-02-01').done).toBe(1);
    expect(slotStatus(b, 0, '2027-02-08').state).toBe('empty');
    expect(slotStatus(b, 1, '2027-02-08').state).toBe('full');
  });

  test('arşivlenmiş karta damga vurulmaz', () => {
    const b = makeBundle('solo', ['u1'], [], { archived: true });
    expect(canPunch(b, 'u1', 0)).toBe(false);
  });

  test('ödüller kart dolunca ya da açılış gününde açılır', () => {
    const half = makeBundle('pair', ['a', 'b'], [punch('a', 0)], { slots: 1, opensOn: '2027-02-14' });
    expect(rewardsUnlocked(half, '2027-02-13')).toBe(false);
    expect(rewardsUnlocked(half, '2027-02-14')).toBe(true);
    const full = makeBundle('pair', ['a', 'b'], [punch('a', 0), punch('b', 0)], { slots: 1, opensOn: '2027-02-14' });
    expect(rewardsUnlocked(full, '2027-01-01')).toBe(true);
  });
});
