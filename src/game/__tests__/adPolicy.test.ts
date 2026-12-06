import { AD_RULES, bannerEligible, canOfferRewarded, isAdFreeContext, retryDelay, shouldShowBanner, shouldShowInterstitial, shouldStartAds, type AdPlace, type AdUser } from '../adPolicy';

const eligible: AdUser = { purchasedAnything: false, sessionCount: 4, cardCount: 2, invitedFirstSession: false };
const PLACES: AdPlace[] = ['welcome', 'home', 'newCard', 'limit', 'card', 'punch', 'reward', 'share', 'signIn', 'invite', 'join', 'waiting', 'who', 'item', 'packs', 'packDetail', 'plus', 'settings', 'widget'];

describe('reklam kuralları', () => {
  test('banner yalnızca "Kartlarım"da', () => {
    for (const place of PLACES) expect(shouldShowBanner(place, eligible, true)).toBe(place === 'home');
  });

  test('banner: ilk üç oturumda yok', () => {
    for (const sessionCount of [1, 2, 3]) expect(shouldShowBanner('home', { ...eligible, sessionCount }, true)).toBe(false);
    expect(shouldShowBanner('home', { ...eligible, sessionCount: 4 }, true)).toBe(true);
  });

  test('banner: en az iki kart olmalı', () => {
    expect(shouldShowBanner('home', { ...eligible, cardCount: 1 }, true)).toBe(false);
    expect(shouldShowBanner('home', { ...eligible, cardCount: 2 }, true)).toBe(true);
  });

  test('banner: herhangi bir satın alma yapana hiç gösterilmez', () => {
    expect(shouldShowBanner('home', { ...eligible, purchasedAnything: true }, true)).toBe(false);
  });

  test('banner: reklam SDK\'sı başlamadıysa yok (alan da ayrılmaz)', () => {
    expect(shouldShowBanner('home', eligible, false)).toBe(false);
  });

  test('davetle gelen kullanıcı ilk oturumunda hiç reklam görmez', () => {
    const invited = { ...eligible, invitedFirstSession: true };
    expect(shouldShowBanner('home', invited, true)).toBe(false);
    expect(canOfferRewarded('extraSlot', 'limit', invited)).toBe(false);
    expect(canOfferRewarded('themeTrial', 'packDetail', invited)).toBe(false);
    expect(shouldStartAds(invited, true, true)).toBe(false);
  });

  test('ödüllü reklam: ek yuva yalnızca sınır penceresinde, tema denemesi yalnızca paket ayrıntısında ve yeni kartta', () => {
    for (const place of PLACES) {
      expect(canOfferRewarded('extraSlot', place, eligible)).toBe(place === 'limit');
      expect(canOfferRewarded('themeTrial', place, eligible)).toBe(place === 'packDetail' || place === 'newCard');
    }
  });

  test('kart, delme, ödül, paylaşım, giriş, davet, katılma, bekleme ve widget: hiçbir reklam yok', () => {
    for (const place of ['card', 'punch', 'reward', 'share', 'signIn', 'invite', 'join', 'waiting', 'widget'] as const) {
      expect(shouldShowBanner(place, eligible, true)).toBe(false);
      expect(canOfferRewarded('extraSlot', place, eligible)).toBe(false);
      expect(canOfferRewarded('themeTrial', place, eligible)).toBe(false);
    }
  });

  test('Ramazan temalı ekranlarda ve çocuk onay kartlarında hiçbir reklam yok', () => {
    expect(isAdFreeContext({ theme: 'ramadan' })).toBe(true);
    expect(isAdFreeContext({ rule: 'approver' })).toBe(true);
    expect(isAdFreeContext({ singleDevice: true })).toBe(true);
    expect(isAdFreeContext({ theme: 'goals', rule: 'pair' })).toBe(false);
    expect(canOfferRewarded('themeTrial', 'packDetail', eligible, { theme: 'ramadan' })).toBe(false);
    expect(canOfferRewarded('extraSlot', 'limit', eligible, { rule: 'approver', singleDevice: true })).toBe(false);
    expect(canOfferRewarded('themeTrial', 'packDetail', eligible, { theme: 'goals' })).toBe(true);
  });

  test('tam ekran geçiş reklamı hiç yok', () => {
    expect(shouldShowInterstitial()).toBe(false);
  });

  test('reklam SDK\'sı ve izin soruları ilk açılışta başlamaz', () => {
    const fresh: AdUser = { purchasedAnything: false, sessionCount: 1, cardCount: 0, invitedFirstSession: false };
    expect(bannerEligible(fresh)).toBe(false);
    expect(shouldStartAds(fresh, false, false)).toBe(false);
    expect(shouldStartAds(eligible, false, false)).toBe(true);
    // Kullanıcı ödüllü reklam düğmesine basarsa başlar.
    expect(shouldStartAds(fresh, false, true)).toBe(true);
    // Satın alan kullanıcıda izin daha önce alınmadıysa kendiliğinden başlamaz.
    expect(shouldStartAds({ ...eligible, purchasedAnything: true }, false, false)).toBe(false);
  });

  test('yükleme başarısız olursa artan aralıklarla yeniden denenir', () => {
    expect(retryDelay(0)).toBe(5_000);
    expect(retryDelay(1)).toBeGreaterThan(retryDelay(0));
    expect(retryDelay(99)).toBe(AD_RULES.retryMs.at(-1));
  });

  test('inceleme notundaki sayılar', () => {
    expect(AD_RULES).toMatchObject({ bannerAfterSessions: 3, bannerMinCards: 2, extraSlotDays: 7, themeTrialHours: 48, storeWaitMs: 3000 });
  });
});
