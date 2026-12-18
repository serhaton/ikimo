import { coupleTemplateId, templateById, templateForIntent, TEMPLATES } from '@/data/templates';

import { daysUntil, EMBEDDED_SEASONS, featuredPack, iftarDisabledFor, packMatchesLocale, valentineDay, valentineSeason, visiblePacks, type Season } from '../seasons';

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

describe('14 Şubat dönemi', () => {
  test('1 Kasım – 14 Şubat arası dönemdir (iki uç dahil)', () => {
    expect(valentineSeason('2026-10-31')).toBe(false);
    expect(valentineSeason('2026-11-01')).toBe(true);
    expect(valentineSeason('2026-12-18')).toBe(true);
    expect(valentineSeason('2027-02-14')).toBe(true);
    expect(valentineSeason('2027-02-15')).toBe(false);
    expect(valentineSeason('2027-07-01')).toBe(false);
  });

  test('sıradaki 14 Şubat ve kalan gün', () => {
    expect(valentineDay('2026-12-18')).toBe('2027-02-14');
    expect(valentineDay('2027-02-14')).toBe('2027-02-14');
    expect(valentineDay('2027-02-15')).toBe('2028-02-14');
    expect(daysUntil('2026-12-18', '2027-02-14')).toBe(58);
    expect(daysUntil('2027-02-14', '2027-02-14')).toBe(0);
    expect(daysUntil('2027-03-01', '2027-02-14')).toBe(0);
  });

  test('çiftlere dönemde "14 şey", dönem dışında "İkimizin kartı" önerilir', () => {
    expect(coupleTemplateId('2027-01-20')).toBe('valentine.fourteen');
    expect(templateForIntent('partner', '2027-01-20')).toBe('valentine.fourteen');
    expect(templateForIntent('partner', '2027-06-01')).toBe('classic.pair');
  });

  test('her ilk kart seçeneği var olan bir şablona gider; her şablonun iki dilde açıklaması var', () => {
    for (const intent of ['partner', 'roommates', 'family', 'goals', 'ramadan', 'newyear'] as const) {
      expect(templateById(templateForIntent(intent, '2026-12-18'))).toBeDefined();
      expect(templateById(templateForIntent(intent, '2027-06-01'))).toBeDefined();
    }
    for (const template of TEMPLATES) {
      expect(template.blurb.tr.length).toBeGreaterThan(10);
      expect(template.blurb.en.length).toBeGreaterThan(10);
    }
  });
});
