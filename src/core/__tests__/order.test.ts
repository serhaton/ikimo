import { applyOrder, dropIndex, EDGE_MAX_SPEED, EDGE_ZONE, edgeSpeed, moveItem } from '../order';

const key = (x: string) => x;

describe('applyOrder', () => {
  it('sıradaki kartları kaydedilen sıraya dizer', () => {
    expect(applyOrder(['a', 'b', 'c'], key, ['c', 'a', 'b'])).toEqual(['c', 'a', 'b']);
  });

  it('sıraya girmemiş yeni kartlar en üstte, geldikleri sırayla durur', () => {
    expect(applyOrder(['new2', 'new1', 'a', 'b'], key, ['b', 'a'])).toEqual(['new2', 'new1', 'b', 'a']);
  });

  it('artık olmayan kimlikleri yok sayar', () => {
    expect(applyOrder(['a', 'b'], key, ['gone', 'b', 'a'])).toEqual(['b', 'a']);
  });

  it('sıra yokken gelen sıra korunur', () => {
    expect(applyOrder(['x', 'y'], key, [])).toEqual(['x', 'y']);
  });
});

describe('moveItem', () => {
  it('öğeyi aşağı taşır', () => {
    expect(moveItem(['a', 'b', 'c', 'd'], 0, 2)).toEqual(['b', 'c', 'a', 'd']);
  });

  it('öğeyi yukarı taşır', () => {
    expect(moveItem(['a', 'b', 'c', 'd'], 3, 1)).toEqual(['a', 'd', 'b', 'c']);
  });

  it('aynı yere bırakınca değişmez', () => {
    expect(moveItem(['a', 'b'], 1, 1)).toEqual(['a', 'b']);
  });
});

describe('dropIndex', () => {
  const heights = [100, 100, 100, 100];
  const gap = 10;

  it('az kaydırınca yerinde kalır', () => {
    expect(dropIndex(heights, gap, 1, 20)).toBe(1);
  });

  it('bir kart boyu aşağı kaydırınca bir alta geçer', () => {
    expect(dropIndex(heights, gap, 1, 110)).toBe(2);
  });

  it('yukarı kaydırınca üste geçer', () => {
    expect(dropIndex(heights, gap, 2, -220)).toBe(0);
  });

  it('listenin dışına taşınca uçta kalır', () => {
    expect(dropIndex(heights, gap, 0, 5000)).toBe(3);
    expect(dropIndex(heights, gap, 3, -5000)).toBe(0);
  });

  it('farklı yüksekliklerde ortaya göre karar verir', () => {
    expect(dropIndex([200, 80, 80], gap, 1, -60)).toBe(1);
    expect(dropIndex([200, 80, 80], gap, 1, -150)).toBe(0);
  });
});

describe('edgeSpeed', () => {
  test('ortada kaydırmaz', () => {
    expect(edgeSpeed(400, 50, 800)).toBe(0);
  });
  test('alt kenara yaklaştıkça aşağı hızlanır', () => {
    expect(edgeSpeed(800 - EDGE_ZONE / 2, 50, 800)).toBeCloseTo(EDGE_MAX_SPEED / 2);
    expect(edgeSpeed(800, 50, 800)).toBe(EDGE_MAX_SPEED);
    expect(edgeSpeed(900, 50, 800)).toBe(EDGE_MAX_SPEED);
  });
  test('üst kenara yaklaştıkça yukarı hızlanır', () => {
    expect(edgeSpeed(50 + EDGE_ZONE / 2, 50, 800)).toBeCloseTo(-EDGE_MAX_SPEED / 2);
    expect(edgeSpeed(0, 50, 800)).toBe(-EDGE_MAX_SPEED);
  });
});
