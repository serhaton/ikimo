import { isMigratable, migrateLocalCards, remapBundle, type MigrationSource, type MigrationTarget } from '../migration';
import type { CardBundle } from '../types';
import { makeBundle, punch } from './helpers';

function localStore(bundles: CardBundle[]): MigrationSource & { all: CardBundle[] } {
  const store = {
    all: [...bundles],
    list: () => [...store.all],
    remove: (id: string) => {
      store.all = store.all.filter((b) => b.card.id !== id);
    },
  };
  return store;
}

function remoteStore(failOn?: string): MigrationTarget & { cards: Map<string, CardBundle>; writes: number; failOn: string | undefined } {
  const remote = {
    cards: new Map<string, CardBundle>(),
    writes: 0,
    failOn,
    async upsertBundle(bundle: CardBundle) {
      remote.writes++;
      if (remote.failOn === bundle.card.id) throw new Error('bağlantı koptu');
      remote.cards.set(bundle.card.id, bundle);
    },
  };
  return remote;
}

const solo = (id: string) => makeBundle('solo', ['local'], [punch('local', 0, 1, '', id)], { id, ownerId: 'local' });

describe('girişsiz kartların hesaba taşınması', () => {
  test('tek kişilik kartlar taşınır; demo ve tek cihaz kartları cihazda kalır', () => {
    expect(isMigratable(solo('a'))).toBe(true);
    expect(isMigratable(makeBundle('pair', ['local', 'demo'], [], { demo: true }))).toBe(false);
    expect(isMigratable(makeBundle('approver', ['local', 'child'], [], { singleDevice: true }))).toBe(false);
  });

  test('cihaz kullanıcısı hesap kullanıcısına çevrilir', () => {
    const moved = remapBundle(solo('a'), 'local', 'acc');
    expect(moved.card.ownerId).toBe('acc');
    expect(moved.members[0]?.userId).toBe('acc');
    expect(moved.punches[0]?.userId).toBe('acc');
  });

  test('hepsi taşınır ve cihazdan silinir', async () => {
    const local = localStore([solo('a'), solo('b')]);
    const remote = remoteStore();
    const result = await migrateLocalCards(local, remote, 'local', 'acc');
    expect(result).toEqual({ moved: ['a', 'b'], failed: null });
    expect(local.all).toHaveLength(0);
    expect(remote.cards.size).toBe(2);
  });

  test('yarıda kesilirse tekrar çalışınca kopya üretmez', async () => {
    const local = localStore([solo('a'), solo('b'), solo('c')]);
    const remote = remoteStore('b');
    const first = await migrateLocalCards(local, remote, 'local', 'acc');
    expect(first).toEqual({ moved: ['a'], failed: 'b' });
    expect(local.all.map((b) => b.card.id)).toEqual(['b', 'c']);

    remote.failOn = undefined;
    const second = await migrateLocalCards(local, remote, 'local', 'acc');
    expect(second).toEqual({ moved: ['b', 'c'], failed: null });
    expect([...remote.cards.keys()].sort()).toEqual(['a', 'b', 'c']);
    expect(local.all).toHaveLength(0);
  });

  test('sunucuya yazıldı ama cihazdan silinemeden kesildiyse yine kopya olmaz', async () => {
    const remote = remoteStore();
    await migrateLocalCards(localStore([solo('a')]), remote, 'local', 'acc');
    // Aynı kart cihazda hâlâ duruyormuş gibi yeniden çalıştır.
    await migrateLocalCards(localStore([solo('a')]), remote, 'local', 'acc');
    expect(remote.cards.size).toBe(1);
    expect(remote.cards.get('a')?.punches).toHaveLength(1);
  });

  test('üçüncü kez çalıştırmak hiçbir şey yapmaz', async () => {
    const local = localStore([solo('a')]);
    const remote = remoteStore();
    await migrateLocalCards(local, remote, 'local', 'acc');
    const again = await migrateLocalCards(local, remote, 'local', 'acc');
    expect(again.moved).toEqual([]);
    expect(remote.writes).toBe(1);
  });
});
