/** Davet kodu: 6 karakter, karışmayan harflerle (0/O ve 1/I yok), 7 gün geçerli. */
export const INVITE_ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
export const INVITE_LENGTH = 6;
export const INVITE_TTL_MS = 7 * 24 * 60 * 60 * 1000;

/** Kodu üretir. `random` 0–1 arası sayı döndürür (testte sabitlenir). */
export function generateInviteCode(random: () => number = Math.random): string {
  let code = '';
  for (let i = 0; i < INVITE_LENGTH; i++) code += INVITE_ALPHABET[Math.floor(random() * INVITE_ALPHABET.length) % INVITE_ALPHABET.length];
  return code;
}

/** Kullanıcının yazdığını koda çevirir: boşluk ve tire atılır, büyük harfe çevrilir. Geçersizse null. */
export function normalizeInviteCode(input: string): string | null {
  // Türkçe klavyede "i" → "İ" olmasın diye yerel ayardan bağımsız büyütülür.
  const code = input.replace(/[\s-]/g, '').replace(/ı/g, 'I').replace(/İ/g, 'I').toUpperCase();
  if (code.length !== INVITE_LENGTH) return null;
  for (const ch of code) if (!INVITE_ALPHABET.includes(ch)) return null;
  return code;
}

export function inviteUrl(siteUrl: string, code: string): string {
  return `${siteUrl}/k/?c=${code}`;
}

/** `https://serhaton.com/ikimo/k/?c=KOD`, `ikimo://k/KOD` ya da `/k?c=KOD` → kod. */
export function parseInviteUrl(url: string): string | null {
  const query = /[?&]c=([^&#]+)/.exec(url);
  if (query?.[1]) return normalizeInviteCode(decodeURIComponent(query[1]));
  const path = /(?:^|\/)k\/([A-Za-z0-9]{6})(?:[/?#]|$)/.exec(url);
  return path?.[1] ? normalizeInviteCode(path[1]) : null;
}

/** Ebeveyn kapısı: iki basamaklı toplama. `random` testte sabitlenir. */
export function parentGateQuestion(random: () => number = Math.random): { a: number; b: number; answer: number } {
  const a = 11 + Math.floor(random() * 39);
  const b = 11 + Math.floor(random() * 39);
  return { a, b, answer: a + b };
}
