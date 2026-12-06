/**
 * Girişsiz kartların hesaba taşınması (saf mantık; depolar arayüzle verilir).
 *
 * Kullanıcı ilk kez giriş yaptığında cihazdaki tek kişilik kartlar ve damgaları
 * hesabına taşınır. Taşıma yinelenebilir: kart kimlikleri cihazda üretilir ve
 * aynen korunur, sunucuya "varsa güncelle" ile yazılır; yarıda kesilirse tekrar
 * çalışınca kopya üretmez. Bir kart ancak bütünüyle yazıldıktan sonra cihazdan silinir.
 */
import type { CardBundle } from './types';

/** Hesaba taşınabilen kart: tek kişilik, demo değil, tek cihaz kipinde değil. */
export function isMigratable(bundle: CardBundle): boolean {
  const { card } = bundle;
  return card.rule === 'solo' && !card.demo && !card.singleDevice;
}

/** Karttaki cihaz kullanıcısını hesap kullanıcısına çevirir. */
export function remapBundle(bundle: CardBundle, fromUserId: string, toUserId: string): CardBundle {
  const map = (id: string) => (id === fromUserId ? toUserId : id);
  return {
    card: { ...bundle.card, ownerId: map(bundle.card.ownerId) },
    members: bundle.members.map((m) => ({ ...m, userId: map(m.userId) })),
    items: bundle.items.map((i) => ({ ...i, authorId: map(i.authorId) })),
    punches: bundle.punches.map((p) => ({ ...p, userId: map(p.userId) })),
    rewards: bundle.rewards.map((r) => ({ ...r, authorId: map(r.authorId) })),
  };
}

export interface MigrationSource {
  list(): CardBundle[];
  remove(cardId: string): void;
}

export interface MigrationTarget {
  /** Kartı bütün satırlarıyla yazar; aynı kimlik varsa üstüne yazar (kopya üretmez). */
  upsertBundle(bundle: CardBundle): Promise<void>;
}

export interface MigrationResult {
  moved: string[];
  /** Yazılamayan ilk kartta durulur; kalanlar bir sonraki çalıştırmada taşınır. */
  failed: string | null;
}

export async function migrateLocalCards(source: MigrationSource, target: MigrationTarget, localUserId: string, accountUserId: string): Promise<MigrationResult> {
  const moved: string[] = [];
  for (const bundle of source.list().filter(isMigratable)) {
    try {
      await target.upsertBundle(remapBundle(bundle, localUserId, accountUserId));
    } catch {
      return { moved, failed: bundle.card.id };
    }
    source.remove(bundle.card.id);
    moved.push(bundle.card.id);
  }
  return { moved, failed: null };
}
