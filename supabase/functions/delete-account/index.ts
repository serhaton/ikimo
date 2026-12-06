// Hesap silme: kullanıcının bütün verisini ve hesabını siler. Uygulamadan (Ayarlar) çağrılır.
// Bütün tablolar auth.users'a "on delete cascade" ile bağlıdır: hesap silinince profil, sahibi olduğu
// kartlar, üyelikler, damgalar, ödüller, cihaz jetonları ve hak kaydı da silinir.
import { admin, callerId, cors, json } from '../_shared/admin.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json({ error: 'method_not_allowed' }, 405);
  const db = admin();
  const userId = await callerId(req, db);
  if (!userId) return json({ error: 'not_signed_in' }, 401);
  // Üyesi olduğu (sahibi olmadığı) kartlardan ayrıl: tetikleyici damgalarını ve ödülünü de siler.
  await db.from('card_members').delete().eq('user_id', userId);
  const { error } = await db.auth.admin.deleteUser(userId);
  if (error) return json({ error: error.message }, 500);
  return json({ deleted: true });
});
