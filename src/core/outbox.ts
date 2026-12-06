/**
 * Giden kutusu ve birleştirme (saf). İyimser arayüz: dokunuş önce ekranda
 * görünür, giden kutusuna yazılır, bağlantı gelince sunucuya gönderilir.
 *
 * Her işlem yinelenebilir: (kart, sıra, kullanıcı, dönem) tekil olduğu için
 * aynı damga iki kez gönderilse de tek satır kalır; olmayan satırı silmek hata değildir.
 */
import { punchKey, type Punch } from './types';

export type PunchRef = Pick<Punch, 'cardId' | 'slot' | 'userId' | 'period'>;

export type OutboxOp =
  | { id: string; type: 'punch'; punch: Punch }
  | { id: string; type: 'unpunch'; ref: PunchRef }
  | { id: string; type: 'note'; ref: PunchRef; note: string };

const keyOf = (op: OutboxOp): string => punchKey(op.type === 'punch' ? op.punch : op.ref);

/**
 * Kutuyu sadeleştirerek yeni işlemi ekler:
 *  - henüz gönderilmemiş bir damganın geri alınması ikisini de siler (sunucu hiç duymaz),
 *  - aynı satır için bekleyen eski işlemler yenisiyle değişir,
 *  - bekleyen damganın notu damganın içine yazılır.
 */
export function enqueue(ops: readonly OutboxOp[], op: OutboxOp): OutboxOp[] {
  const key = keyOf(op);
  const same = ops.filter((o) => keyOf(o) === key);
  const rest = ops.filter((o) => keyOf(o) !== key);
  const pendingPunch = same.find((o): o is Extract<OutboxOp, { type: 'punch' }> => o.type === 'punch');

  if (op.type === 'unpunch') return pendingPunch ? rest : [...rest, op];
  if (op.type === 'note') {
    if (pendingPunch) return [...rest, { ...pendingPunch, punch: { ...pendingPunch.punch, note: op.note } }];
    return [...rest, ...same.filter((o) => o.type === 'unpunch'), op];
  }
  return [...rest, op];
}

/** Gönderimi onaylanan işlemi kutudan çıkarır. */
export function acknowledge(ops: readonly OutboxOp[], opId: string): OutboxOp[] {
  return ops.filter((o) => o.id !== opId);
}

/** Sunucudan gelen satırlara bekleyen işlemleri uygular: ekranda görünen durum. */
export function applyOutbox(server: readonly Punch[], ops: readonly OutboxOp[]): Punch[] {
  const map = new Map<string, Punch>();
  for (const punch of server) map.set(punchKey(punch), punch);
  for (const op of ops) {
    const key = keyOf(op);
    if (op.type === 'punch') {
      // Sunucuda zaten varsa onun zamanı korunur (ilk yazan kazanır; yinelenen istek zararsız).
      const existing = map.get(key);
      map.set(key, existing ? { ...existing, note: op.punch.note || existing.note } : op.punch);
    } else if (op.type === 'unpunch') {
      map.delete(key);
    } else {
      const existing = map.get(key);
      if (existing) map.set(key, { ...existing, note: op.note });
    }
  }
  return sortPunches([...map.values()]);
}

/**
 * İki damga listesini birleştirir (ör. cihazdaki önbellek + canlı gelen satırlar).
 * Aynı satır iki tarafta da varsa erken zamanlı olan kalır; not boş değilse korunur.
 */
export function mergePunches(a: readonly Punch[], b: readonly Punch[]): Punch[] {
  const map = new Map<string, Punch>();
  for (const punch of [...a, ...b]) {
    const key = punchKey(punch);
    const existing = map.get(key);
    if (!existing) map.set(key, punch);
    else map.set(key, { ...(punch.at < existing.at ? punch : existing), note: punch.note || existing.note });
  }
  return sortPunches([...map.values()]);
}

export function sortPunches(punches: Punch[]): Punch[] {
  return punches.sort((x, y) => x.at - y.at || punchKey(x).localeCompare(punchKey(y)));
}

/** Belirli bir kartın bekleyen işlemleri. */
export function opsForCard(ops: readonly OutboxOp[], cardId: string): OutboxOp[] {
  return ops.filter((o) => (o.type === 'punch' ? o.punch.cardId : o.ref.cardId) === cardId);
}
