/**
 * Kartlarım sırası (saf hesap). Kullanıcı kartları uzun basıp sürükleyerek sıralar; sıra kart
 * kimliklerinin listesi olarak cihazda saklanır. Sıraya henüz girmemiş (yeni) kartlar en üstte,
 * geldikleri sırayla durur; listede olup artık bulunmayan kimlikler yok sayılır.
 */

export function applyOrder<T>(items: readonly T[], keyOf: (item: T) => string, order: readonly string[]): T[] {
  const rank = new Map(order.map((key, index) => [key, index]));
  const fresh = items.filter((item) => !rank.has(keyOf(item)));
  const ranked = items.filter((item) => rank.has(keyOf(item))).sort((a, b) => (rank.get(keyOf(a)) ?? 0) - (rank.get(keyOf(b)) ?? 0));
  return [...fresh, ...ranked];
}

/** Bir öğeyi `from` konumundan `to` konumuna taşır (yeni dizi döner). */
export function moveItem<T>(items: readonly T[], from: number, to: number): T[] {
  if (from === to || from < 0 || from >= items.length) return [...items];
  const next = [...items];
  const [moved] = next.splice(from, 1);
  next.splice(Math.max(0, Math.min(to, next.length)), 0, moved as T);
  return next;
}

/**
 * Sürüklenen öğe nereye düşer? `heights` öğelerin yükseklikleri, `gap` aralarındaki boşluk,
 * `dy` parmağın kaydırdığı yol. Sürüklenen öğenin ortası, ortasını geçtiği öğelerin sayısı
 * kadar aşağıda durur: komşu öğe ancak yarısı geçilince yer değiştirir (uzun kartta erken atlamaz).
 */
export function dropIndex(heights: readonly number[], gap: number, from: number, dy: number): number {
  'worklet';
  if (from < 0 || from >= heights.length) return from;
  let top = 0;
  let center = 0;
  const middles: number[] = [];
  for (let i = 0; i < heights.length; i++) {
    const h = heights[i] ?? 0;
    middles.push(top + h / 2);
    if (i === from) center = top + h / 2 + dy;
    top += h + gap;
  }
  let index = 0;
  for (let i = 0; i < heights.length; i++) {
    // Ortaya tam gelince geçilmiş sayılır: aşağı inerken alttaki, yukarı çıkarken üstteki yer verir.
    const middle = middles[i] ?? 0;
    if (i < from ? middle < center : i > from && middle <= center) index++;
  }
  return index;
}

/** Kenara bu kadar yaklaşınca sayfa kendiliğinden kaymaya başlar (pt). */
export const EDGE_ZONE = 120;
/** Kare başına en yüksek kaydırma (pt). */
export const EDGE_MAX_SPEED = 16;

/**
 * Sürüklerken kenarda kendiliğinden kaydırma: parmak üst kenara yaklaştıkça yukarı (eksi),
 * alt kenara yaklaştıkça aşağı (artı) kaydırılır; kenara ne kadar yakınsa o kadar hızlı.
 */
export function edgeSpeed(fingerY: number, top: number, bottom: number): number {
  'worklet';
  if (fingerY < top + EDGE_ZONE) return -EDGE_MAX_SPEED * Math.min(1, (top + EDGE_ZONE - fingerY) / EDGE_ZONE);
  if (fingerY > bottom - EDGE_ZONE) return EDGE_MAX_SPEED * Math.min(1, (fingerY - (bottom - EDGE_ZONE)) / EDGE_ZONE);
  return 0;
}
