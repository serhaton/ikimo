// Bildirim gönderme. Veritabanı tetikleyicisi çağırır (punches, card_members, card_items eklemeleri).
import { admin, fromDatabase, json } from '../_shared/admin.ts';
import { inQuietHours, pushToUser } from '../_shared/push.ts';
import { text } from '../_shared/texts.ts';

interface Hook {
  table: 'punches' | 'card_members' | 'card_items';
  record: Record<string, unknown>;
}

Deno.serve(async (req) => {
  const db = admin();
  if (!(await fromDatabase(req, db))) return json({ error: 'forbidden' }, 403);
  const { table, record } = (await req.json()) as Hook;
  const cardId = String(record.card_id ?? '');
  const actor = String(record.user_id ?? record.author_id ?? '');
  if (!cardId || !actor) return json({ sent: 0 });

  const [{ data: card }, { data: members }] = await Promise.all([
    db.from('cards').select('id, title, kind, completion_rule, archived').eq('id', cardId).maybeSingle(),
    db.from('card_members').select('user_id, role, display_name').eq('card_id', cardId),
  ]);
  if (!card || card.archived || !members || members.length < 2) return json({ sent: 0 });

  let kind = 'punched';
  let key = '';
  if (table === 'card_members') {
    kind = 'joined';
    key = `joined:${cardId}:${actor}`;
  } else if (table === 'card_items') {
    kind = 'secret';
    key = `secret:${record.id}`;
  } else {
    const slot = Number(record.slot);
    const period = String(record.period ?? '');
    key = `punch:${cardId}:${slot}:${actor}:${period}`;
    const { data: here } = await db.from('punches').select('user_id').eq('card_id', cardId).eq('slot', slot).eq('period', period);
    const count = new Set((here ?? []).map((p) => p.user_id)).size;
    const actorRole = members.find((m) => m.user_id === actor)?.role;
    if (card.completion_rule === 'pair') kind = count >= 2 ? 'done' : 'half';
    else if (card.completion_rule === 'approver') kind = actorRole === 'approver' ? 'done' : 'claimed';
    else if (card.completion_rule === 'rows') kind = count >= members.length ? 'done' : 'punched';
    else kind = 'punched';
  }

  const { data: fresh } = await db.rpc('claim_notification', { p_key: key });
  if (!fresh) return json({ sent: 0, duplicate: true });

  const name = members.find((m) => m.user_id === actor)?.display_name ?? '';
  const others = members.filter((m) => m.user_id !== actor).map((m) => m.user_id);
  const { data: profiles } = await db.from('profiles').select('id, locale, timezone, notify_partner, quiet_hours').in('id', others);
  let sent = 0;
  for (const p of profiles ?? []) {
    if (!p.notify_partner) continue;
    const t = text(kind, p.locale, { name, card: card.title });
    sent += await pushToUser(db, p.id, {
      ...t,
      url: `ikimo://card/${cardId}`,
      quiet: p.quiet_hours && inQuietHours(p.timezone),
    });
  }
  return json({ sent, kind });
});
