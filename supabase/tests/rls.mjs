// Yetki kurallarının sınaması. Veritabanına doğrudan bağlanır, iki (ve bir üçüncü) sınama kullanıcısını
// TEK BİR İŞLEM içinde oluşturur, her adımı o kullanıcının oturumu gibi (`authenticated` rolü + JWT
// talepleri) çalıştırır ve sonunda ROLLBACK yapar: veritabanında hiçbir sınama verisi kalmaz.
//
//   SUPABASE_DB_PASSWORD=... node supabase/tests/rls.mjs
//   (şifre .env.local içindeyse: node --env-file=.env.local supabase/tests/rls.mjs)
import { readFileSync } from 'node:fs';
import pg from 'pg';

const password = process.env.SUPABASE_DB_PASSWORD;
const base = process.env.SUPABASE_DB_URL ?? readFileSync(new URL('../.temp/pooler-url', import.meta.url), 'utf8').trim();
if (!password) throw new Error('SUPABASE_DB_PASSWORD gerekli');
const url = new URL(base);
url.password = password;
if (url.username.endsWith('mmkayqlhgorteplisyzv')) throw new Error('Bu Pati projesi; dokunma.');

const db = new pg.Client({ connectionString: url.toString(), ssl: { rejectUnauthorized: false } });
const A = '00000000-0000-4000-8000-00000000000a';
const B = '00000000-0000-4000-8000-00000000000b';
const C = '00000000-0000-4000-8000-00000000000c';
let passed = 0;
const failures = [];

async function as(user) {
  await db.query('reset role');
  if (user === 'anon') {
    await db.query(`select set_config('request.jwt.claims', '{"role":"anon"}', true)`);
    await db.query('set local role anon');
  } else if (user) {
    await db.query(`select set_config('request.jwt.claims', $1, true)`, [JSON.stringify({ sub: user, role: 'authenticated' })]);
    await db.query('set local role authenticated');
  }
}
/** Hata beklenen adımlar işlemi bozmasın diye kayıt noktasıyla çalışır. */
async function attempt(sql, params = []) {
  await db.query('savepoint s');
  try {
    const res = await db.query(sql, params);
    await db.query('release savepoint s');
    return { rows: res.rows, count: res.rowCount, error: null };
  } catch (error) {
    await db.query('rollback to savepoint s');
    return { rows: [], count: 0, error };
  }
}
function check(name, ok, detail = '') {
  if (ok) passed += 1;
  else failures.push(`${name} ${detail}`);
  console.log(`${ok ? '✓' : '✗'} ${name}`);
}

await db.connect();
await db.query('begin');
try {
  for (const [id, mail] of [[A, 'a'], [B, 'b'], [C, 'c']]) {
    await db.query(
      `insert into auth.users (id, instance_id, aud, role, email, raw_user_meta_data)
       values ($1, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', $2, $3)`,
      [id, `rls-${mail}@ikimo.invalid`, JSON.stringify({ full_name: `Test ${mail.toUpperCase()}` })],
    );
  }
  let r = await db.query('select count(*)::int as n from public.profiles where id = any($1)', [[A, B, C]]);
  check('yeni hesap için profil satırı açılır', r.rows[0].n === 3);

  // A bir pair kart açar.
  await as(A);
  r = await attempt(
    `insert into public.cards (kind, completion_rule, title, slots, max_members, owner_id)
     values ('list', 'pair', 'RLS sınaması', 3, 2, $1) returning id`, [A]);
  check('sahibi kart açar', !r.error && r.count === 1, r.error?.message);
  const card = r.rows[0].id;
  r = await attempt('select seat, role from public.card_members where card_id = $1', [card]);
  check('sahibi birinci üye olur', r.rows.length === 1 && r.rows[0].seat === 0 && r.rows[0].role === 'owner');
  r = await attempt(`insert into public.cards (kind, completion_rule, title, slots, max_members, owner_id)
     values ('punch', 'solo', 'Başkası adına', 5, 1, $1)`, [B]);
  check('başkası adına kart açılamaz', !!r.error);

  const items = [];
  for (const [pos, kind, title] of [[0, 'together', 'Yürüyüş'], [1, 'mutual', 'Mektup'], [2, 'secret', null]]) {
    r = await attempt(`insert into public.card_items (card_id, position, title, kind, author_id) values ($1,$2,$3,$4,$5) returning id`,
      [card, pos, title, kind, A]);
    items.push(r.rows[0]?.id);
  }
  check('işler eklenir', items.every(Boolean));
  r = await attempt(`insert into public.card_items (card_id, position, title, kind, author_id) values ($1, 9, 'açık başlık', 'secret', $2)`, [card, A]);
  check('gizli işin başlığı işler tablosuna yazılamaz', !!r.error);
  r = await attempt(`insert into public.card_item_secrets (item_id, card_id, author_id, title) values ($1,$2,$3,'Sürpriz akşam yemeği')`, [items[2], card, A]);
  check('yazar gizli başlığı yazar', !r.error, r.error?.message);
  r = await attempt(`insert into public.rewards (card_id, author_id, body) values ($1,$2,'Masaj kuponu')`, [card, A]);
  check('yazar ödülünü yazar', !r.error, r.error?.message);
  r = await attempt(`insert into public.invites (code, card_id, created_by) values ('ABCD2345', $1, $2)`, [card, A]);
  check('sahibi davet üretir', !r.error, r.error?.message);
  r = await attempt(`insert into public.punches (card_id, slot, user_id) values ($1, 0, $2)`, [card, A]);
  check('sahibi kendi yarısını doldurur', !r.error, r.error?.message);

  // Girişsiz ziyaretçi geçerli daveti görür.
  await as('anon');
  r = await attempt(`select public.invite_preview('ABCD2345') as p`);
  check('girişsiz ziyaretçi davet önizlemesini görür', r.rows[0]?.p?.card?.title === 'RLS sınaması');

  // B henüz üye değil.
  await as(B);
  r = await attempt('select id from public.cards where id = $1', [card]);
  check('üye olmayan kartı okuyamaz', r.rows.length === 0);
  r = await attempt('select 1 from public.card_items where card_id = $1', [card]);
  check('üye olmayan işleri okuyamaz', r.rows.length === 0);
  r = await attempt('select 1 from public.punches where card_id = $1', [card]);
  check('üye olmayan damgaları okuyamaz', r.rows.length === 0);
  r = await attempt('select 1 from public.card_members where card_id = $1', [card]);
  check('üye olmayan üyeleri okuyamaz', r.rows.length === 0);
  r = await attempt('select 1 from public.invites where card_id = $1', [card]);
  check('üye olmayan daveti okuyamaz', r.rows.length === 0);
  r = await attempt(`insert into public.punches (card_id, slot, user_id) values ($1, 1, $2)`, [card, B]);
  check('üye olmayan damga ekleyemez', !!r.error);
  r = await attempt(`insert into public.card_members (card_id, user_id, seat) values ($1, $2, 1)`, [card, B]);
  check('üyelik doğrudan eklenemez (yalnızca join_card)', !!r.error);
  r = await attempt(`select public.invite_preview('abcd2345') as p`);
  check('davet önizlemesi kartı gösterir', r.rows[0]?.p?.status === 'ok' && r.rows[0].p.card.title === 'RLS sınaması');
  r = await attempt(`select public.join_card('XXXXXXXX')`);
  check('yanlış kodla katılınamaz', !!r.error);
  r = await attempt(`select public.join_card('abcd-2345', 'Elif', '#F7A8C4') as id`);
  check('kodla katılır', r.rows[0]?.id === card, r.error?.message);
  r = await attempt(`select public.join_card('ABCD2345') as id`);
  check('katılma yinelenebilir', r.rows[0]?.id === card);
  r = await attempt('select seat, role, display_name from public.card_members where card_id = $1 and user_id = $2', [card, B]);
  check('katılan ikinci taraf olur', r.rows[0]?.seat === 1 && r.rows[0].display_name === 'Elif');

  // Üçüncü kişi: pair kart iki üyede kilitlenir.
  await as(C);
  r = await attempt(`select public.join_card('ABCD2345')`);
  check('pair kart iki üyede kilitlenir', !!r.error);
  r = await attempt('select 1 from public.cards where id = $1', [card]);
  check('katılamayan kartı okuyamaz', r.rows.length === 0);

  // B üye: okur, yalnızca kendi adına yazar.
  await as(B);
  r = await attempt('select 1 from public.punches where card_id = $1', [card]);
  check('üye damgaları okur', r.rows.length === 1);
  r = await attempt(`insert into public.punches (card_id, slot, user_id) values ($1, 1, $2)`, [card, A]);
  check('başkası adına damga eklenemez', !!r.error);
  r = await attempt(`delete from public.punches where card_id = $1 and user_id = $2`, [card, A]);
  check('başkasının damgası silinemez', r.count === 0);
  r = await attempt(`update public.punches set note = 'ele geçirildi' where card_id = $1 and user_id = $2`, [card, A]);
  check('başkasının notu değiştirilemez', r.count === 0);
  r = await attempt('select title, kind from public.card_items where card_id = $1 and position = 2', [card]);
  check('gizli iş görünür ama başlığı yoktur', r.rows[0]?.kind === 'secret' && r.rows[0].title === null);
  r = await attempt('select title from public.card_item_secrets where card_id = $1', [card]);
  check('gizli başlık iş yapılmadan okunamaz', r.rows.length === 0);
  r = await attempt('select body from public.rewards where card_id = $1', [card]);
  check('kilitli ödül okunamaz', r.rows.length === 0);
  r = await attempt(`insert into public.rewards (card_id, author_id, body) values ($1,$2,'Kahvaltı')`, [card, B]);
  check('üye kendi ödülünü yazar', !r.error, r.error?.message);
  r = await attempt(`update public.cards set title = 'çalındı' where id = $1`, [card]);
  check('üye kartı değiştiremez', r.count === 0);
  r = await attempt(`delete from public.cards where id = $1`, [card]);
  check('üye kartı silemez', r.count === 0);
  r = await attempt(`delete from public.card_members where card_id = $1 and user_id = $2`, [card, A]);
  check('üye sahibi çıkaramaz', r.count === 0);
  r = await attempt(`update public.card_members set role = 'owner' where card_id = $1 and user_id = $2`, [card, B]);
  check('üye rolünü değiştiremez', !!r.error);
  r = await attempt('select 1 from public.profiles where id = $1', [A]);
  check('başkasının profili okunamaz', r.rows.length === 0);
  for (const slot of [0, 1, 2]) {
    await attempt(`insert into public.punches (card_id, slot, user_id) values ($1, $2, $3)`, [card, slot, B]);
  }
  r = await attempt(`insert into public.punches (card_id, slot, user_id) values ($1, 0, $2)`, [card, B]);
  check('aynı damga iki kez yazılamaz (tekil)', !!r.error);
  r = await attempt('select title from public.card_item_secrets where card_id = $1', [card]);
  check('yalnızca karşı taraf yapınca gizli başlık açılmaz', r.rows.length === 0);

  // A gizli işi yapar: başlık B'ye açılır. Kart henüz dolmadı (A'nın 1. yarısı eksik).
  await as(A);
  await attempt(`insert into public.punches (card_id, slot, user_id) values ($1, 2, $2)`, [card, A]);
  r = await attempt('select body from public.rewards where card_id = $1 and author_id = $2', [card, B]);
  check('kart dolmadan karşı tarafın ödülü okunamaz', r.rows.length === 0);
  await as(B);
  r = await attempt('select title from public.card_item_secrets where card_id = $1', [card]);
  check('iş yapılınca gizli başlık açılır', r.rows[0]?.title === 'Sürpriz akşam yemeği');
  r = await attempt('select body from public.rewards where card_id = $1 and author_id = $2', [card, A]);
  check('kart dolmadan ödül hâlâ kilitli', r.rows.length === 0);

  // Açılış tarihi: gelecekteyse kilitli, geldiyse açık.
  await as(A);
  await attempt(`update public.cards set opens_on = current_date + 30 where id = $1`, [card]);
  await as(B);
  r = await attempt('select body from public.rewards where card_id = $1 and author_id = $2', [card, A]);
  check('açılış tarihinden önce ödül kilitli', r.rows.length === 0);
  await as(A);
  await attempt(`update public.cards set opens_on = current_date - 1 where id = $1`, [card]);
  await as(B);
  r = await attempt('select body from public.rewards where card_id = $1 and author_id = $2', [card, A]);
  check('açılış günü gelince ödül açılır', r.rows[0]?.body === 'Masaj kuponu');
  await as(A);
  await attempt(`update public.cards set opens_on = null where id = $1`, [card]);
  await attempt(`insert into public.punches (card_id, slot, user_id) values ($1, 1, $2)`, [card, A]);
  await as(B);
  r = await attempt('select body from public.rewards where card_id = $1 and author_id = $2', [card, A]);
  check('kart dolunca ödül açılır', r.rows[0]?.body === 'Masaj kuponu');

  // Cihaz jetonu ve hak kaydı yalnızca sahibine.
  r = await attempt(`insert into public.device_tokens (user_id, device_id, token, platform) values ($1, 'd1', 't', 'ios')`, [B]);
  check('kendi cihaz jetonunu yazar', !r.error, r.error?.message);
  r = await attempt(`insert into public.device_tokens (user_id, device_id, token, platform) values ($1, 'd2', 't', 'ios')`, [A]);
  check('başkası adına cihaz jetonu yazılamaz', !!r.error);
  await as(A);
  r = await attempt('select 1 from public.device_tokens');
  check('başkasının cihaz jetonu okunamaz', r.rows.length === 0);
  r = await attempt(`insert into public.seasons (pack, feature_from, feature_to) values ('classic', current_date, current_date)`);
  check('sezonlar uygulamadan değiştirilemez', !!r.error);
  r = await attempt('select public.hook_secret()');
  check('ortak sır uygulamadan okunamaz', !!r.error);
  r = await attempt('select * from private.config');
  check('iç tablolar uygulamaya kapalı', !!r.error);

  // B ayrılır: damgaları da gider.
  await as(B);
  r = await attempt(`delete from public.card_members where card_id = $1 and user_id = $2`, [card, B]);
  check('üye karttan ayrılır', r.count === 1);
  await as(A);
  r = await attempt('select 1 from public.punches where card_id = $1 and user_id = $2', [card, B]);
  check('ayrılanın damgaları silinir', r.rows.length === 0);

  // Girişsiz ziyaretçi.
  await as('anon');
  r = await attempt('select 1 from public.cards');
  check('girişsiz ziyaretçi kartları okuyamaz', !!r.error || r.rows.length === 0);
  r = await attempt(`select public.invite_preview('ABCD2345') as p`);
  check('kullanılmış davet kartı göstermez', !r.error && r.rows[0]?.p?.status === 'full' && !r.rows[0].p.card);
  r = await attempt(`select public.join_card('ABCD2345')`);
  check('girişsiz ziyaretçi katılamaz', !!r.error);
  r = await attempt('select count(*)::int as n from public.seasons');
  check('sezonlar herkese açık', r.rows[0]?.n >= 4);
} finally {
  await db.query('rollback');
  const left = await db.query(`select count(*)::int as n from auth.users where email like 'rls-%@ikimo.invalid'`);
  console.log(`\nsınama verisi temizlendi: ${left.rows[0].n === 0 ? 'evet (ROLLBACK)' : 'HAYIR'}`);
  await db.end();
}
console.log(`${passed} geçti, ${failures.length} kaldı`);
if (failures.length) {
  console.log(failures.join('\n'));
  process.exit(1);
}
