// APNs ve FCM'e doğrudan gönderim. Gizli değerler `supabase secrets set` ile tanımlanır;
// tanımlı değilse gönderim sessizce atlanır (uygulama bildirimsiz de çalışır).
import type { SupabaseClient } from 'jsr:@supabase/supabase-js@2';

export interface PushMessage {
  title: string;
  body: string;
  /** Dokununca açılacak adres (ikimo://card/<id>). */
  url: string;
  /** Sessiz saatlerde: ses ve titreşim olmadan, yalnızca listeye düşer. */
  quiet: boolean;
}

interface Token { user_id: string; device_id: string; token: string; platform: 'ios' | 'android'; sandbox: boolean }

const b64url = (data: ArrayBuffer | string): string => {
  const bytes = typeof data === 'string' ? new TextEncoder().encode(data) : new Uint8Array(data);
  let s = '';
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};

const pemToDer = (pem: string): ArrayBuffer => {
  const body = pem.replace(/-----[^-]+-----/g, '').replace(/\s+/g, '');
  const raw = atob(body);
  const out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out.buffer;
};

let apnsJwt: { value: string; at: number } | null = null;
async function apnsToken(): Promise<string | null> {
  const key = Deno.env.get('APNS_KEY_P8');
  const keyId = Deno.env.get('APNS_KEY_ID');
  const team = Deno.env.get('APNS_TEAM_ID');
  if (!key || !keyId || !team) return null;
  const now = Math.floor(Date.now() / 1000);
  if (apnsJwt && now - apnsJwt.at < 1800) return apnsJwt.value;
  const head = b64url(JSON.stringify({ alg: 'ES256', kid: keyId }));
  const claims = b64url(JSON.stringify({ iss: team, iat: now }));
  const signer = await crypto.subtle.importKey('pkcs8', pemToDer(key), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, signer, new TextEncoder().encode(`${head}.${claims}`));
  apnsJwt = { value: `${head}.${claims}.${b64url(sig)}`, at: now };
  return apnsJwt.value;
}

let fcmAccess: { value: string; until: number; project: string } | null = null;
async function fcmToken(): Promise<{ value: string; project: string } | null> {
  const raw = Deno.env.get('FCM_SERVICE_ACCOUNT');
  if (!raw) return null;
  const now = Math.floor(Date.now() / 1000);
  if (fcmAccess && fcmAccess.until - 60 > now) return fcmAccess;
  const account = JSON.parse(raw) as { client_email: string; private_key: string; project_id: string };
  const head = b64url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const claims = b64url(JSON.stringify({
    iss: account.client_email,
    scope: 'https://www.googleapis.com/auth/firebase.messaging',
    aud: 'https://oauth2.googleapis.com/token',
    iat: now,
    exp: now + 3600,
  }));
  const signer = await crypto.subtle.importKey('pkcs8', pemToDer(account.private_key), { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', signer, new TextEncoder().encode(`${head}.${claims}`));
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: `${head}.${claims}.${b64url(sig)}` }),
  });
  if (!res.ok) return null;
  const data = (await res.json()) as { access_token: string; expires_in: number };
  fcmAccess = { value: data.access_token, until: now + data.expires_in, project: account.project_id };
  return fcmAccess;
}

/** Jeton artık geçersizse true döner (satır silinir). */
async function sendApns(t: Token, m: PushMessage): Promise<boolean> {
  const jwt = await apnsToken();
  if (!jwt) return false;
  const host = t.sandbox ? 'api.sandbox.push.apple.com' : 'api.push.apple.com';
  const res = await fetch(`https://${host}/3/device/${t.token}`, {
    method: 'POST',
    headers: {
      authorization: `bearer ${jwt}`,
      'apns-topic': Deno.env.get('APNS_BUNDLE_ID') ?? 'com.serhatonal.ikimo',
      'apns-push-type': 'alert',
      'apns-priority': m.quiet ? '5' : '10',
    },
    body: JSON.stringify({
      aps: {
        alert: { title: m.title, body: m.body },
        ...(m.quiet ? { 'interruption-level': 'passive' } : { sound: 'default' }),
      },
      url: m.url,
    }),
  });
  return res.status === 410 || (res.status === 400 && (await res.text()).includes('BadDeviceToken'));
}

async function sendFcm(t: Token, m: PushMessage): Promise<boolean> {
  const access = await fcmToken();
  if (!access) return false;
  const res = await fetch(`https://fcm.googleapis.com/v1/projects/${access.project}/messages:send`, {
    method: 'POST',
    headers: { authorization: `Bearer ${access.value}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      message: {
        token: t.token,
        notification: { title: m.title, body: m.body },
        data: { url: m.url },
        android: { priority: m.quiet ? 'NORMAL' : 'HIGH', notification: { channel_id: m.quiet ? 'quiet' : 'default' } },
      },
    }),
  });
  return res.status === 404 || res.status === 410;
}

/** Bir kullanıcının bütün cihazlarına gönderir. Gönderilen cihaz sayısını döner. */
export async function pushToUser(db: SupabaseClient, userId: string, message: PushMessage): Promise<number> {
  const { data } = await db.from('device_tokens').select('user_id, device_id, token, platform, sandbox').eq('user_id', userId);
  let sent = 0;
  for (const t of (data ?? []) as Token[]) {
    try {
      const dead = t.platform === 'ios' ? await sendApns(t, message) : await sendFcm(t, message);
      if (dead) await db.from('device_tokens').delete().eq('user_id', t.user_id).eq('device_id', t.device_id);
      else sent += 1;
    } catch (e) {
      console.error('push failed', t.platform, String(e));
    }
  }
  return sent;
}

/** Kullanıcının saatiyle 23:00–08:00 arası mı? */
export function inQuietHours(timeZone: string, now = new Date()): boolean {
  let hour = now.getUTCHours();
  try {
    hour = Number(new Intl.DateTimeFormat('en-GB', { timeZone, hour: '2-digit', hourCycle: 'h23' }).format(now));
  } catch {
    // Bilinmeyen saat dilimi: UTC ile devam.
  }
  return hour >= 23 || hour < 8;
}
