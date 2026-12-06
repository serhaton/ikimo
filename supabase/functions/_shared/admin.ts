// Sunucu fonksiyonlarının ortak parçaları. Hizmet anahtarı yalnızca burada, ortam değişkeninden okunur.
import { createClient, type SupabaseClient } from 'jsr:@supabase/supabase-js@2';

export const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

export function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });
}

export function admin(): SupabaseClient {
  return createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

/** Veritabanı tetikleyicisinden gelen çağrı mı? Ortak sır veritabanında üretilir, depoda durmaz. */
export async function fromDatabase(req: Request, db: SupabaseClient): Promise<boolean> {
  const given = req.headers.get('x-ikimo-hook') ?? '';
  if (given.length < 32) return false;
  const { data } = await db.rpc('hook_secret');
  return typeof data === 'string' && data.length >= 32 && data === given;
}

/** İsteği yapan kullanıcı (Authorization başlığındaki oturum jetonundan). */
export async function callerId(req: Request, db: SupabaseClient): Promise<string | null> {
  const token = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '');
  if (!token) return null;
  const { data, error } = await db.auth.getUser(token);
  return error ? null : (data.user?.id ?? null);
}
