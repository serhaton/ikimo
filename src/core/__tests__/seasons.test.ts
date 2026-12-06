import { EMBEDDED_SEASONS, featuredPack, iftarDisabledFor, packMatchesLocale, visiblePacks, type Season } from '../seasons';

const TR = { region: 'TR', language: 'tr' };
const DE = { region: 'DE', language: 'de' };
const US = { region: 'US', language: 'en' };
const ID = { region: 'ID', language: 'id' };

describe('bölgeye ve tarihe göre öne çıkan paket', () => {
  test('Aralık–15 Ocak: herkes için Yılbaşı', () => {
    expect(featuredPack(EMBEDDED_SEASONS, TR, '2026-12-06')).toBe('newyear');
    expect(featuredPack(EMBEDDED_SEASONS, US, '2027-01-10')).toBe('newyear');
  });

  test('15 Ocak–14 Şubat: 14 Şubat; Ramazan bölgesinde 25 Ocak sonrası Ramazan öne geçer', () => {
    expect(featuredPack(EMBEDDED_SEASONS, US, '2027-01-20')).toBe('valentine');
    expect(featuredPack(EMBEDDED_SEASONS, TR, '2027-01-20')).toBe('valentine');
    expect(featuredPack(EMBEDDED_SEASONS, TR, '2027-02-01')).toBe('ramadan');
    expect(featuredPack(EMBEDDED_SEASONS, ID, '2027-02-10')).toBe('ramadan');
    expect(featuredPack(EMBEDDED_SEASONS, US, '2027-02-10')).toBe('valentine');
  });

  test('Mart: Avrupa ve Amerika için Paskalya; Türkiye için bayramın sonuna kadar Ramazan', () => {
    expect(featuredPack(EMBEDDED_SEASONS, DE, '2027-03-05')).toBe('easter');
    expect(featuredPack(EMBEDDED_SEASONS, US, '2027-03-28')).toBe('easter');
    expect(featuredPack(EMBEDDED_SEASONS, TR, '2027-03-05')).toBe('ramadan');
    expect(featuredPack(EMBEDDED_SEASONS, TR, '2027-03-13')).toBeNull();
  });

  test('sezon dışında öne çıkan paket yok', () => {
    expect(featuredPack(EMBEDDED_SEASONS, DE, '2027-06-01')).toBeNull();
  });

  test('bölgesine uymayan paket listede görünmez; "tüm paketleri göster" hepsini açar', () => {
    expect(visiblePacks(TR, false)).toEqual(['classic', 'goals', 'newyear', 'valentine', 'ramadan']);
    expect(visiblePacks(US, false)).toEqual(['classic', 'goals', 'newyear', 'valentine', 'easter']);
    expect(visiblePacks(US, true)).toHaveLength(6);
    expect(visiblePacks({ region: null, language: 'en' }, false)).toEqual(['classic', 'goals', 'newyear', 'valentine']);
  });

  test('Türkçe kullanan kişi yurt dışında da Ramazan paketini görür', () => {
    expect(packMatchesLocale('ramadan', { region: 'DE', language: 'tr' })).toBe(true);
    expect(packMatchesLocale('ramadan', DE)).toBe(false);
    expect(visiblePacks({ region: 'DE', language: 'tr' }, false)).toEqual(['classic', 'goals', 'newyear', 'valentine', 'ramadan', 'easter']);
  });

  test('iftar sayacı ülke bazında uzaktan kapatılır', () => {
    const seasons: Season[] = [{ pack: 'ramadan', regions: ['TR', 'ID'], featureFrom: '2027-01-25', featureTo: '2027-03-12', iftarDisabledIn: ['ID'] }];
    expect(iftarDisabledFor(seasons, 'id')).toBe(true);
    expect(iftarDisabledFor(seasons, 'TR')).toBe(false);
    expect(iftarDisabledFor(seasons, null)).toBe(false);
    expect(iftarDisabledFor([{ ...seasons[0]!, iftarDisabledIn: ['*'] }], 'TR')).toBe(true);
  });
});
