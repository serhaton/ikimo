import { acknowledge, applyOutbox, enqueue, mergePunches, opsForCard, type OutboxOp } from '../outbox';
import { punch } from './helpers';

const ref = (userId: string, slot: number) => ({ cardId: 'c1', slot, userId, period: '' });

describe('giden kutusu', () => {
  test('bekleyen damga ekranda hemen görünür', () => {
    const ops = enqueue([], { id: '1', type: 'punch', punch: punch('a', 0, 100) });
    expect(applyOutbox([], ops)).toHaveLength(1);
  });

  test('gönderilmemiş damganın geri alınması ikisini de siler', () => {
    let ops: OutboxOp[] = enqueue([], { id: '1', type: 'punch', punch: punch('a', 0) });
    ops = enqueue(ops, { id: '2', type: 'unpunch', ref: ref('a', 0) });
    expect(ops).toHaveLength(0);
  });

  test('sunucudaki damganın geri alınması kutuda bekler ve ekrandan kalkar', () => {
    const ops = enqueue([], { id: '1', type: 'unpunch', ref: ref('a', 0) });
    expect(ops).toHaveLength(1);
    expect(applyOutbox([punch('a', 0), punch('b', 0)], ops).map((p) => p.userId)).toEqual(['b']);
  });

  test('aynı damga iki kez kuyruğa girse de tek işlem kalır', () => {
    let ops: OutboxOp[] = enqueue([], { id: '1', type: 'punch', punch: punch('a', 0) });
    ops = enqueue(ops, { id: '2', type: 'punch', punch: punch('a', 0) });
    expect(ops).toHaveLength(1);
    expect(applyOutbox([punch('a', 0)], ops)).toHaveLength(1);
  });

  test('sunucu damgayı zaten aldıysa bekleyen kopya satır üretmez ve zamanı değiştirmez', () => {
    const ops = enqueue([], { id: '1', type: 'punch', punch: punch('a', 0, 999) });
    const view = applyOutbox([punch('a', 0, 5)], ops);
    expect(view).toHaveLength(1);
    expect(view[0]?.at).toBe(5);
  });

  test('not: bekleyen damganın içine yazılır, sunucudaki damgada ayrı işlem olur', () => {
    let ops: OutboxOp[] = enqueue([], { id: '1', type: 'punch', punch: punch('a', 0) });
    ops = enqueue(ops, { id: '2', type: 'note', ref: ref('a', 0), note: 'çok güzeldi' });
    expect(ops).toHaveLength(1);
    expect(applyOutbox([], ops)[0]?.note).toBe('çok güzeldi');
    const later = enqueue([], { id: '3', type: 'note', ref: ref('b', 1), note: 'not' });
    expect(applyOutbox([punch('b', 1)], later)[0]?.note).toBe('not');
  });

  test('onaylanan işlem kutudan çıkar; diğer kartın işlemleri karışmaz', () => {
    let ops: OutboxOp[] = enqueue([], { id: '1', type: 'punch', punch: punch('a', 0) });
    ops = enqueue(ops, { id: '2', type: 'punch', punch: punch('a', 0, 1, '', 'c2') });
    expect(opsForCard(ops, 'c2')).toHaveLength(1);
    expect(acknowledge(ops, '1').map((o) => o.id)).toEqual(['2']);
  });

  test('iki telefon aynı deliğin farklı yarılarını doldurur: ikisi de kalır', () => {
    const mine = enqueue([], { id: '1', type: 'punch', punch: punch('a', 3, 50) });
    const view = applyOutbox([punch('b', 3, 40)], mine);
    expect(view.map((p) => p.userId).sort()).toEqual(['a', 'b']);
  });
});

describe('birleştirme', () => {
  test('aynı satır tek kalır, erken zaman ve dolu not korunur', () => {
    const merged = mergePunches([{ ...punch('a', 0, 10), note: '' }], [{ ...punch('a', 0, 5), note: 'n' }, punch('b', 0, 7)]);
    expect(merged).toHaveLength(2);
    expect(merged.find((p) => p.userId === 'a')).toMatchObject({ at: 5, note: 'n' });
  });

  test('birleştirme sıradan bağımsız ve yinelenebilir', () => {
    const a = [punch('a', 0, 1), punch('a', 1, 2)];
    const b = [punch('b', 0, 3), punch('a', 1, 2)];
    expect(mergePunches(a, b)).toEqual(mergePunches(b, a));
    expect(mergePunches(mergePunches(a, b), b)).toEqual(mergePunches(a, b));
  });
});
