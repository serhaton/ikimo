/**
 * Dışarıdan gelen bağlantılar. Davet bağlantısı `https://serhaton.com/ikimo/k/?c=KOD`
 * (evrensel bağlantı) ya da `ikimo://k/KOD` biçimindedir; ikisi de katılma ekranına çevrilir.
 */
import { parseInviteUrl } from '@/core/invite';

export function redirectSystemPath({ path }: { path: string; initial: boolean }): string {
  try {
    if (/(^|\/)k(\/|\?|$)/.test(path)) {
      const code = parseInviteUrl(path);
      return code ? `/k/${code}` : '/k';
    }
    const card = /card\/([0-9A-Za-z-]+)/.exec(path);
    if (card) return `/card/${card[1]}`;
    return path;
  } catch {
    return '/';
  }
}
