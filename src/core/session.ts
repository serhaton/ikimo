/**
 * Oturum sayımı. iOS uygulamayı günlerce bellekte tuttuğu için yalnızca soğuk açılışı saymak
 * yetmez: yarım saatten uzun aradan sonra öne gelmek de yeni bir oturumdur.
 */
export const SESSION_GAP_MS = 30 * 60 * 1000;

export function isNewSession(leftAt: number | null, now: number): boolean {
  return leftAt !== null && now - leftAt >= SESSION_GAP_MS;
}
