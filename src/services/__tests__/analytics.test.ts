import { setAnalyticsBackend, track, trackScreen } from '../analytics';

describe('analytics', () => {
  afterEach(() => setAnalyticsBackend(null));

  it('sağlayıcı bağlı değilken hiçbir şey yapmaz', () => {
    expect(() => track('stamp', { rule: 'pair', theme: 'classic' })).not.toThrow();
    expect(() => trackScreen('card/[id]')).not.toThrow();
  });

  it('olayı düz değerlerle iletir; mantıksal değer 0/1 olur', () => {
    const log = jest.fn();
    setAnalyticsBackend({ log, screen: jest.fn() });
    track('card_create', { rule: 'pair', kind: 'count', theme: 'valentine', slots: 14, home: 'account', demo: false });
    expect(log).toHaveBeenCalledWith('card_create', { rule: 'pair', kind: 'count', theme: 'valentine', slots: 14, home: 'account', demo: 0 });
  });

  it('sağlayıcı hata verse de çağıran etkilenmez', () => {
    setAnalyticsBackend({
      log: () => {
        throw new Error('x');
      },
      screen: () => Promise.reject(new Error('y')),
    });
    expect(() => track('invite_join', { ok: true })).not.toThrow();
    expect(() => trackScreen('index')).not.toThrow();
  });
});
