import {
  clampAdjust, clockIn, dayKeyIn, DEFAULT_IFTAR_SETTINGS, defaultMethodFor, distanceKm, iftarSchedule, isReliable, maghribOn, movedSignificantly,
  nextIftar, ramadanDay, remaining, type IftarSettings, type Place,
} from '../iftar';

const place = (name: string, latitude: number, longitude: number, country: string, timeZone: string): Place => ({ name, latitude, longitude, country, timeZone, origin: 'manual' });

/** Yayın öncesi denetim listesindeki on şehir. */
const CITIES = [
  place('İstanbul', 41.0082, 28.9784, 'TR', 'Europe/Istanbul'),
  place('Ankara', 39.9334, 32.8597, 'TR', 'Europe/Istanbul'),
  place('İzmir', 38.4237, 27.1428, 'TR', 'Europe/Istanbul'),
  place('Diyarbakır', 37.9144, 40.2306, 'TR', 'Europe/Istanbul'),
  place('Erzurum', 39.9043, 41.2679, 'TR', 'Europe/Istanbul'),
  place('Berlin', 52.52, 13.405, 'DE', 'Europe/Berlin'),
  place('Londra', 51.5074, -0.1278, 'GB', 'Europe/London'),
  place('Cakarta', -6.2088, 106.8456, 'ID', 'Asia/Jakarta'),
  place('Riyad', 24.7136, 46.6753, 'SA', 'Asia/Riyadh'),
  place('New York', 40.7128, -74.006, 'US', 'America/New_York'),
];
const DATES = ['2027-02-08', '2027-02-15', '2027-02-22', '2027-03-01', '2027-03-09'];
const ON: IftarSettings = { enabled: true, method: null, adjustMinutes: 0 };
const istanbul = CITIES[0]!;

/** Bağımsız doğrulama: NOAA yaklaşık formülüyle güneşin batışı (UTC ms). */
function noaaSunset(latitude: number, longitude: number, dayKey: string): number {
  const [y, m, d] = dayKey.split('-').map(Number) as [number, number, number];
  const rad = Math.PI / 180;
  const start = Date.UTC(y, 0, 0);
  const dayOfYear = Math.floor((Date.UTC(y, m - 1, d) - start) / 86_400_000);
  const gamma = ((2 * Math.PI) / 365) * (dayOfYear - 1 + 0.5);
  const eqTime = 229.18 * (0.000075 + 0.001868 * Math.cos(gamma) - 0.032077 * Math.sin(gamma) - 0.014615 * Math.cos(2 * gamma) - 0.040849 * Math.sin(2 * gamma));
  const decl = 0.006918 - 0.399912 * Math.cos(gamma) + 0.070257 * Math.sin(gamma) - 0.006758 * Math.cos(2 * gamma) + 0.000907 * Math.sin(2 * gamma) - 0.002697 * Math.cos(3 * gamma) + 0.00148 * Math.sin(3 * gamma);
  const ha = Math.acos(Math.cos(90.833 * rad) / (Math.cos(latitude * rad) * Math.cos(decl)) - Math.tan(latitude * rad) * Math.tan(decl)) / rad;
  const minutesUtc = 720 - 4 * (longitude - ha) - eqTime;
  return Date.UTC(y, m - 1, d) + minutesUtc * 60_000;
}

/** Yöntemin akşam vaktine eklediği ihtiyat dakikası. */
const METHOD_OFFSET: Record<string, number> = { Turkey: 7, MoonsightingCommittee: 3, Dubai: 3 };

describe('iftar vakti', () => {
  test('ülkeye göre doğru yöntem seçilir', () => {
    expect(defaultMethodFor('TR')).toBe('Turkey');
    expect(defaultMethodFor('sa')).toBe('UmmAlQura');
    expect(defaultMethodFor('ID')).toBe('Singapore');
    expect(defaultMethodFor('US')).toBe('NorthAmerica');
    expect(defaultMethodFor('DE')).toBe('MuslimWorldLeague');
    expect(defaultMethodFor(null)).toBe('MuslimWorldLeague');
  });

  test('on şehir × beş tarih: hesap, bağımsız güneş batışı formülüyle 2 dakika içinde uyuşur', () => {
    for (const city of CITIES) {
      const method = defaultMethodFor(city.country);
      for (const day of DATES) {
        const at = maghribOn(city, day, method);
        expect(at).not.toBeNull();
        const expected = noaaSunset(city.latitude, city.longitude, day) + (METHOD_OFFSET[method] ?? 0) * 60_000;
        const diffMinutes = Math.abs(at!.getTime() - expected) / 60_000;
        expect({ city: city.name, day, ok: diffMinutes <= 2 }).toEqual({ city: city.name, day, ok: true });
        // Vakit o yerin takviminde aynı güne ve akşam saatlerine düşer.
        expect(dayKeyIn(city.timeZone, at!)).toBe(day);
        const hour = Number(clockIn(city.timeZone, at!).slice(0, 2));
        expect(hour).toBeGreaterThanOrEqual(16);
        expect(hour).toBeLessThanOrEqual(19);
      }
    }
  });

  test('saat dilimi: aynı an, yerin kendi saatiyle gösterilir (cihazın saatiyle değil)', () => {
    const at = maghribOn(istanbul, '2027-02-08', 'Turkey')!;
    const local = clockIn('Europe/Istanbul', at);
    expect(local >= '18:25' && local <= '18:50').toBe(true);
    // Berlin'deki bir telefonda aynı an iki saat geri görünür; biz yerin saatini yazarız.
    const [h, m] = local.split(':').map(Number) as [number, number];
    expect(clockIn('Europe/Berlin', at)).toBe(`${String(h - 2).padStart(2, '0')}:${String(m).padStart(2, '0')}`);
  });

  test('yaz saati: New York 14 Mart 2027, Londra 28 Mart 2027', () => {
    const ny = CITIES[9]!;
    const before = clockIn(ny.timeZone, maghribOn(ny, '2027-03-13', 'NorthAmerica')!);
    const after = clockIn(ny.timeZone, maghribOn(ny, '2027-03-14', 'NorthAmerica')!);
    const minutes = (clock: string) => Number(clock.slice(0, 2)) * 60 + Number(clock.slice(3));
    expect(minutes(after) - minutes(before)).toBeGreaterThanOrEqual(60);
    expect(minutes(after) - minutes(before)).toBeLessThanOrEqual(63);
    const london = CITIES[6]!;
    const diff = minutes(clockIn(london.timeZone, maghribOn(london, '2027-03-28', 'MoonsightingCommittee')!)) - minutes(clockIn(london.timeZone, maghribOn(london, '2027-03-27', 'MoonsightingCommittee')!));
    expect(diff).toBeGreaterThanOrEqual(60);
    expect(diff).toBeLessThanOrEqual(63);
  });

  test('gün sınırı: iftardan önce bugünün, iftardan sonra yarının vakti', () => {
    const today = maghribOn(istanbul, '2027-02-08', 'Turkey')!;
    const before = nextIftar({ settings: ON, place: istanbul, now: new Date(today.getTime() - 60_000), disabledInCountry: false });
    expect(before).toMatchObject({ status: 'ok', dayKey: '2027-02-08' });
    const after = nextIftar({ settings: ON, place: istanbul, now: new Date(today.getTime() + 1000), disabledInCountry: false });
    expect(after).toMatchObject({ status: 'ok', dayKey: '2027-02-09' });
    // Gece yarısından hemen sonra (İstanbul saatiyle) yeni günün iftarı.
    const midnight = nextIftar({ settings: ON, place: istanbul, now: new Date('2027-02-08T21:05:00Z'), disabledInCountry: false });
    expect(midnight).toMatchObject({ status: 'ok', dayKey: '2027-02-09' });
  });

  test('gün, cihazın değil yerin takvimine göre belirlenir', () => {
    // UTC 18:00 = Cakarta'da ertesi gün 01:00.
    const jakarta = CITIES[7]!;
    const now = new Date('2027-02-08T18:00:00Z');
    expect(dayKeyIn(jakarta.timeZone, now)).toBe('2027-02-09');
    expect(nextIftar({ settings: ON, place: jakarta, now, disabledInCountry: false })).toMatchObject({ status: 'ok', dayKey: '2027-02-09' });
    // UTC 02:00 = New York'ta bir önceki gün 21:00 (iftar geçmiş): sıradaki iftar yerel yarın.
    const ny = CITIES[9]!;
    expect(nextIftar({ settings: ON, place: ny, now: new Date('2027-02-09T02:00:00Z'), disabledInCountry: false })).toMatchObject({ status: 'ok', dayKey: '2027-02-09' });
  });

  test('konum da şehir de yokken sayaç gösterilmez', () => {
    expect(nextIftar({ settings: ON, place: null, now: new Date(), disabledInCountry: false })).toEqual({ status: 'hidden', reason: 'noLocation' });
  });

  test('kullanıcı açmadıysa sayaç gösterilmez', () => {
    expect(nextIftar({ settings: DEFAULT_IFTAR_SETTINGS, place: istanbul, now: new Date(), disabledInCountry: false })).toEqual({ status: 'hidden', reason: 'notEnabled' });
  });

  test('ülkede uzaktan kapatıldıysa sayaç gösterilmez', () => {
    expect(nextIftar({ settings: ON, place: istanbul, now: new Date('2027-02-08T10:00:00Z'), disabledInCountry: true })).toEqual({ status: 'hidden', reason: 'disabledInCountry' });
  });

  test('yüksek enlemde hesap güvenilmezse sayaç gösterilmez', () => {
    const tromso = place('Tromsø', 69.6492, 18.9553, 'NO', 'Europe/Oslo');
    expect(isReliable(tromso, '2027-02-08')).toBe(false);
    expect(maghribOn(tromso, '2027-02-08', 'MuslimWorldLeague')).toBeNull();
    expect(nextIftar({ settings: ON, place: tromso, now: new Date('2027-02-08T10:00:00Z'), disabledInCountry: false })).toEqual({ status: 'hidden', reason: 'highLatitude' });
    // 60° civarında yaz ortası: gün 20 saati aşmasa da sınırda; kış ortası çok kısa gün.
    const stockholm = place('Stockholm', 59.3293, 18.0686, 'SE', 'Europe/Stockholm');
    expect(isReliable(stockholm, '2027-02-08')).toBe(true);
    const reykjavik = place('Reykjavik', 64.1466, -21.9426, 'IS', 'Atlantic/Reykjavik');
    expect(isReliable(reykjavik, '2027-06-21')).toBe(false);
    expect(isReliable({ latitude: Number.NaN, longitude: 0 }, '2027-02-08')).toBe(false);
  });

  test('resmî kaynak tanımlıysa o kullanılır; kaynak ekranda ayırt edilir', () => {
    const now = new Date('2027-02-08T10:00:00Z');
    const officialAt = Date.UTC(2027, 1, 8, 15, 41);
    const official = nextIftar({ settings: ON, place: istanbul, now, disabledInCountry: false, official: { '2027-02-08': officialAt } });
    expect(official).toMatchObject({ status: 'ok', source: { kind: 'official', provider: 'Diyanet' } });
    if (official.status === 'ok') expect(official.at.getTime()).toBe(officialAt);
    const calculated = nextIftar({ settings: ON, place: istanbul, now, disabledInCountry: false });
    expect(calculated).toMatchObject({ status: 'ok', source: { kind: 'calculated', method: 'Turkey' } });
    // Hesaplanan değer resmî örnek değerle birkaç dakika içinde olmalı (kaba sağlama).
    if (calculated.status === 'ok') expect(Math.abs(calculated.at.getTime() - officialAt)).toBeLessThan(15 * 60_000);
  });

  test('dakika düzeltmesi uygulanır ve ±10 ile sınırlıdır; yöntem değiştirilebilir', () => {
    const base = maghribOn(istanbul, '2027-02-08', 'Turkey')!.getTime();
    expect(maghribOn(istanbul, '2027-02-08', 'Turkey', 2)!.getTime() - base).toBe(2 * 60_000);
    expect(maghribOn(istanbul, '2027-02-08', 'Turkey', -1)!.getTime() - base).toBe(-60_000);
    expect(clampAdjust(99)).toBe(10);
    expect(clampAdjust(-99)).toBe(-10);
    const mwl = maghribOn(istanbul, '2027-02-08', 'MuslimWorldLeague')!.getTime();
    expect(base - mwl).toBe(7 * 60_000);
  });

  test('Ramazan takvimi: kalan günlerin vakitleri; geçmiş günler yazılmaz', () => {
    const schedule = iftarSchedule(istanbul, '2027-02-08', 30, ON, new Date('2027-02-20T09:00:00Z'));
    expect(schedule).toHaveLength(18);
    expect(schedule[0]?.dayKey).toBe('2027-02-20');
    expect(schedule.at(-1)?.dayKey).toBe('2027-03-09');
    // Günler uzadıkça iftar her gün biraz daha geç.
    for (let i = 1; i < schedule.length; i++) expect(schedule[i]!.at - schedule[i - 1]!.at).toBeGreaterThan(24 * 3_600_000);
    expect(ramadanDay('2027-02-08', 30, '2027-02-08')).toBe(1);
    expect(ramadanDay('2027-02-08', 30, '2027-03-09')).toBe(30);
    expect(ramadanDay('2027-02-08', 30, '2027-03-10')).toBeNull();
  });

  test('yaklaşık 25 km yer değiştirince yeniden hesaplanır', () => {
    const kadikoy = { latitude: 40.9903, longitude: 29.0291 };
    const besiktas = { latitude: 41.0422, longitude: 29.0083 };
    const izmit = { latitude: 40.7654, longitude: 29.9408 };
    expect(distanceKm(kadikoy, besiktas)).toBeLessThan(10);
    expect(movedSignificantly(kadikoy, besiktas)).toBe(false);
    expect(movedSignificantly(kadikoy, izmit)).toBe(true);
    expect(movedSignificantly(null, kadikoy)).toBe(true);
  });

  test('kalan süre yukarı yuvarlanır', () => {
    const at = new Date('2027-02-08T14:41:00Z');
    expect(remaining(at, new Date('2027-02-08T12:10:30Z'))).toEqual({ hours: 2, minutes: 31 });
    expect(remaining(at, new Date('2027-02-08T15:00:00Z'))).toEqual({ hours: 0, minutes: 0 });
  });
});
