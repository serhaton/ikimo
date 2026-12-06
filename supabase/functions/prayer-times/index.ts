// Resmî vakit sorgusu (Türkiye: Diyanet İşleri Başkanlığı). Kimlik bilgisi tanımlı değilse 501 döner
// ve uygulama cihazdaki hesaba düşer. Konum buraya yalnızca il ve ilçe adı olarak gelir; saklanmaz.
// Yanıt ilçe ve ay bazında önbelleğe alınır.
import { admin, cors, json } from '../_shared/admin.ts';

const BASE = 'https://awqatsalah.diyanet.gov.tr';
const NAME = /^[\p{L} .'-]{2,40}$/u;
const fold = (s: string) => s.toLocaleUpperCase('tr-TR').replace(/\s+/g, ' ').trim();

async function api<T>(path: string, token?: string, body?: unknown): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    method: body ? 'POST' : 'GET',
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) throw new Error(`diyanet ${path} ${res.status}`);
  const data = (await res.json()) as { data: T };
  return data.data;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  const email = Deno.env.get('DIYANET_EMAIL');
  const password = Deno.env.get('DIYANET_PASSWORD');
  if (!email || !password) return json({ error: 'not_configured' }, 501);

  const { province, district } = (await req.json().catch(() => ({}))) as { province?: string; district?: string };
  if (!province || !district || !NAME.test(province) || !NAME.test(district)) return json({ error: 'bad_request' }, 400);

  const db = admin();
  const month = new Date().toISOString().slice(0, 7);
  const key = `tr:${fold(province)}:${fold(district)}:${month}`;
  const { data: cached } = await db.rpc('prayer_cache_get', { p_key: key });
  if (cached) return json(cached);

  try {
    const { accessToken } = await api<{ accessToken: string }>('/Auth/Login', undefined, { email, password });
    const states = await api<{ id: number; name: string }[]>('/api/Place/States/2', accessToken);
    const state = states.find((s) => fold(s.name) === fold(province));
    if (!state) return json({ error: 'place_not_found' }, 404);
    const cities = await api<{ id: number; name: string }[]>(`/api/Place/Cities/${state.id}`, accessToken);
    const city = cities.find((c) => fold(c.name) === fold(district)) ?? cities.find((c) => fold(c.name) === fold(province));
    if (!city) return json({ error: 'place_not_found' }, 404);
    const days = await api<{ gregorianDateShortIso8601: string; fajr: string; maghrib: string }[]>(
      `/api/PrayerTime/Monthly/${city.id}`, accessToken);
    // Tarih "GG.AA.YYYY", saatler Türkiye saatiyle "SS:DD" gelir.
    const times = days.map((d) => {
      const [dd, mm, yyyy] = d.gregorianDateShortIso8601.split('.');
      return { date: `${yyyy}-${mm}-${dd}`, fajr: d.fajr, maghrib: d.maghrib };
    }).filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d.date) && /^\d{2}:\d{2}$/.test(d.maghrib));
    if (times.length === 0) return json({ error: 'empty' }, 502);
    const payload = { source: 'diyanet', place: city.name, utcOffset: '+03:00', times };
    await db.rpc('prayer_cache_put', { p_key: key, p_payload: payload });
    return json(payload);
  } catch (e) {
    console.error(String(e));
    return json({ error: 'upstream' }, 502);
  }
});
