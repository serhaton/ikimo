import { makeBundle, punch } from '@/core/__tests__/helpers';

import { buildWidgetProps, nextNewYear, summarize } from '../summary';

const NOW = new Date(2027, 0, 20, 12, 0, 0).getTime();
const me = () => 'u1';

describe('widget özeti', () => {
  it('tek kişilik kartta sayı, kalan ve damgalar', () => {
    const b = makeBundle('solo', ['u1'], [punch('u1', 0), punch('u1', 1), punch('u1', 2)], { slots: 10, title: '10 spor' });
    const card = summarize(b, 'u1', 'tr', NOW);
    expect(card).toMatchObject({ done: 3, total: 10, left: 7, shared: false, line: '7 delik kaldı' });
    expect(card.slots.slice(0, 4)).toEqual(['full', 'full', 'full', 'empty']);
    expect(card.slots).toHaveLength(10);
    expect(summarize(b, 'u1', 'en', NOW).line).toBe('7 punches left');
  });

  it('dolu kartta "Kart doldu"', () => {
    const b = makeBundle('solo', ['u1'], [0, 1, 2].map((s) => punch('u1', s)), { slots: 3 });
    expect(summarize(b, 'u1', 'tr', NOW).line).toBe('Kart doldu');
  });

  it('pair kartta karşı tarafın yarım damgası "az önce" satırıdır ve damga yarım görünür', () => {
    const b = makeBundle('pair', ['u1', 'Elif'], [punch('u1', 0, NOW - 5000), punch('Elif', 1, NOW - 1000)], { slots: 5 });
    const card = summarize(b, 'u1', 'tr', NOW);
    expect(card.line).toBe('Elif az önce bir yarım damga doldurdu');
    expect(card.slots.slice(0, 3)).toEqual(['half', 'half', 'empty']);
    expect(card.shared).toBe(true);
  });

  it('sıra bendeyse işin başlığıyla "Sıra sende"', () => {
    const b = makeBundle('pair', ['u1', 'Elif'], [punch('Elif', 0, NOW - 3 * 24 * 3600_000)], { slots: 3, kind: 'list' });
    b.items = ['Yürüyüş', 'Mektup', 'Film'].map((title, position) => ({ id: `i${position}`, cardId: 'c1', position, title, kind: 'together' as const, authorId: 'u1' }));
    expect(summarize(b, 'u1', 'tr', NOW).line).toBe('Sıra sende: Yürüyüş');
    expect(summarize(b, 'u1', 'en', NOW).line).toBe('Your turn: Yürüyüş');
  });

  it('gizli işin başlığı widget’a sızmaz', () => {
    const b = makeBundle('pair', ['u1', 'Elif'], [punch('Elif', 1, NOW - 3 * 24 * 3600_000)], { slots: 3, kind: 'list' });
    b.items = [
      { id: 'i0', cardId: 'c1', position: 0, title: 'Sürpriz akşam yemeği', kind: 'secret', authorId: 'Elif' },
      { id: 'i1', cardId: 'c1', position: 1, title: 'Mektup', kind: 'together', authorId: 'u1' },
      { id: 'i2', cardId: 'c1', position: 2, title: 'Film', kind: 'together', authorId: 'u1' },
    ];
    const line = summarize(b, 'u1', 'tr', NOW).line;
    expect(line).toBe('Sıra sende: gizli iş');
    expect(line).not.toContain('Sürpriz');
  });

  it('deliklerde başlık yoksa sıra numarası yazar', () => {
    const b = makeBundle('pool', ['u1', 'Elif'], [punch('Elif', 0, NOW - 3 * 24 * 3600_000)], { slots: 5 });
    expect(summarize(b, 'u1', 'tr', NOW).line).toBe('Sıra sende: 2. delik');
  });

  it('onaylayana bekleyen "yaptım" söylenir', () => {
    const b = makeBundle('approver', ['cocuk', 'u1'], [punch('cocuk', 0, NOW - 1000)], { slots: 5 });
    expect(summarize(b, 'u1', 'tr', NOW).line).toBe('cocuk onayını bekliyor');
  });

  it('bingo 25 kare, ortası dolu', () => {
    const b = makeBundle('solo', ['u1'], [], { kind: 'bingo', slots: 25 });
    const card = summarize(b, 'u1', 'tr', NOW);
    expect(card.slots).toHaveLength(25);
    expect(card.slots[12]).toBe('full');
  });

  it('temanın renklerini taşır', () => {
    const b = makeBundle('solo', ['u1'], [], { theme: 'ramadan', stamp: 'crescent' });
    expect(summarize(b, 'u1', 'tr', NOW)).toMatchObject({ bg: '#062B25', card: '#0E7A63', accent: '#F2C14E', stamp: 'crescent' });
    const classic = makeBundle('solo', ['u1'], [], { color: '#9CCBF5' });
    expect(summarize(classic, 'u1', 'tr', NOW)).toMatchObject({ card: '#9CCBF5', bg: '#141416', accent: '#141416' });
  });
});

describe('buildWidgetProps', () => {
  it('kart yokken boş durum metni', () => {
    const props = buildWidgetProps({ bundles: [], meFor: me, pinnedId: 'x', language: 'tr', now: NOW, iftar: null });
    expect(props).toMatchObject({ cards: [], pinnedId: null, emptyTitle: 'Henüz kart yok', iftar: null, newYear: null });
  });

  it('sabitlenen kart başa gelir; arşivlenen görünmez', () => {
    const a = makeBundle('solo', ['u1'], [], { id: 'a', createdAt: 1 });
    const b = makeBundle('solo', ['u1'], [], { id: 'b', createdAt: 2 });
    const c = makeBundle('solo', ['u1'], [], { id: 'c', createdAt: 3, archived: true });
    const props = buildWidgetProps({ bundles: [a, b, c], meFor: me, pinnedId: 'a', language: 'en', now: NOW, iftar: null });
    expect(props.cards.map((card) => card.id)).toEqual(['a', 'b']);
    expect(props.pinnedId).toBe('a');
    expect(buildWidgetProps({ bundles: [a, b, c], meFor: me, pinnedId: 'c', language: 'en', now: NOW, iftar: null }).pinnedId).toBeNull();
  });

  it('iftar yalnızca Ramazan kartı ve gelecekteki vakit varken yazılır', () => {
    const plain = makeBundle('solo', ['u1'], [], { id: 'a' });
    const ramadan = makeBundle('solo', ['u1'], [], { id: 'r', theme: 'ramadan' });
    const iftar = { place: 'Kadıköy', times: [{ dayKey: '2027-01-19', at: NOW - 1000 }, { dayKey: '2027-01-20', at: NOW + 3600_000, clock: '17:42' }] };
    expect(buildWidgetProps({ bundles: [plain], meFor: me, pinnedId: null, language: 'tr', now: NOW, iftar }).iftar).toBeNull();
    const props = buildWidgetProps({ bundles: [ramadan], meFor: me, pinnedId: null, language: 'tr', now: NOW, iftar });
    expect(props.iftar).toMatchObject({ place: 'Kadıköy', label: 'İftar', verify: 'Yerel takviminle doğrula' });
    expect(props.iftar?.times).toHaveLength(1);
    expect(buildWidgetProps({ bundles: [ramadan], meFor: me, pinnedId: null, language: 'tr', now: NOW, iftar: { place: 'Kadıköy', times: [] } }).iftar).toBeNull();
    expect(buildWidgetProps({ bundles: [ramadan], meFor: me, pinnedId: null, language: 'tr', now: NOW, iftar: null }).iftar).toBeNull();
  });

  it('yılbaşı kartı varsa yeni yıla geri sayım', () => {
    const ny = makeBundle('solo', ['u1'], [], { theme: 'newyear', kind: 'bingo', slots: 25 });
    const props = buildWidgetProps({ bundles: [ny], meFor: me, pinnedId: null, language: 'tr', now: NOW, iftar: null });
    expect(props.newYear).toEqual({ label: 'Yeni yıla', at: new Date(2028, 0, 1).getTime() });
    expect(nextNewYear(new Date(2026, 11, 31, 23, 59).getTime())).toBe(new Date(2027, 0, 1).getTime());
  });
});
