// Zamanlanmış hatırlatmalar: "sıra sende" (günde en çok bir kez), "açılışa 7 gün kaldı" ve "bugün başlıyor".
// pg_cron her saat çağırır; kimin ne alacağını veritabanındaki due_reminders() belirler ve kayda geçirir.
import { admin, fromDatabase, json } from '../_shared/admin.ts';
import { inQuietHours, pushToUser } from '../_shared/push.ts';
import { text } from '../_shared/texts.ts';

Deno.serve(async (req) => {
  const db = admin();
  if (!(await fromDatabase(req, db))) return json({ error: 'forbidden' }, 403);
  const { data: due, error } = await db.rpc('due_reminders');
  if (error) return json({ error: error.message }, 500);
  const rows = (due ?? []) as { user_id: string; kind: string; card_id: string; title: string }[];
  if (rows.length === 0) return json({ sent: 0 });

  const { data: profiles } = await db.from('profiles').select('id, locale, timezone').in('id', rows.map((r) => r.user_id));
  const byId = new Map((profiles ?? []).map((p) => [p.id, p]));
  let sent = 0;
  for (const r of rows) {
    const p = byId.get(r.user_id);
    // Hatırlatma sessiz saatlerde hiç gitmez (saat 18 ve 10'da üretilir; yine de denetle).
    if (!p || inQuietHours(p.timezone)) continue;
    sent += await pushToUser(db, r.user_id, { ...text(r.kind, p.locale, { card: r.title }), url: `ikimo://card/${r.card_id}`, quiet: false });
  }
  return json({ sent, due: rows.length });
});
