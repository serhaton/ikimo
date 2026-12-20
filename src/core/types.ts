/**
 * Alan modeli: kartlar, üyeler, işler, damgalar. Saf veri; React ve yerel modül yok.
 *
 * Temel kural: "dolu" bilgisi hiçbir yere yazılmaz. Her (yarım) damga `Punch`
 * satırıdır ve bir deliğin durumu satırlardan türetilir (bkz. completion.ts).
 */

export const CARD_KINDS = ['punch', 'bingo', 'list', 'weekly', 'coupon'] as const;
export type CardKind = (typeof CARD_KINDS)[number];

export const COMPLETION_RULES = ['solo', 'pair', 'rows', 'approver', 'pool'] as const;
export type CompletionRule = (typeof COMPLETION_RULES)[number];

/** `pair` kartlarda işin türü. */
export const ITEM_KINDS = ['together', 'mutual', 'secret'] as const;
export type ItemKind = (typeof ITEM_KINDS)[number];

export const THEME_IDS = ['classic', 'goals', 'newyear', 'valentine', 'ramadan', 'easter'] as const;
/** Herkese açık temalar: satılmaz, Plus gerektirmez. Ramazan ve Paskalya bilerek ücretsizdir. */
export const FREE_THEMES: readonly (typeof THEME_IDS)[number][] = ['classic', 'ramadan', 'easter'];
export type ThemeId = (typeof THEME_IDS)[number];

export const STAMP_SHAPES = ['hole', 'bolt', 'star', 'heart', 'crescent', 'egg'] as const;
export type StampShape = (typeof STAMP_SHAPES)[number];

export type MemberRole = 'owner' | 'member' | 'approver';

/** Haftalık kart dışındaki kartlarda dönem boştur. */
export const NO_PERIOD = '';

export const MIN_SLOTS = 3;
export const MAX_SLOTS = 30;
export const BINGO_SIZE = 5;
export const BINGO_SLOTS = BINGO_SIZE * BINGO_SIZE;
export const BINGO_FREE_SLOT = 12;
export const MAX_MEMBERS = 8;

export interface Card {
  id: string;
  kind: CardKind;
  rule: CompletionRule;
  title: string;
  theme: ThemeId;
  stamp: StampShape;
  /** Klasik temada kartın rengi (sarı, mavi, pembe, limon, turuncu). */
  color: string;
  /** Delik sayısı. `list`, `bingo`, `weekly` kartlarda iş sayısına eşittir. */
  slots: number;
  /** Tek kişilik kartın ödülü. Ortak kartlarda ödüller `Reward` satırlarıdır. */
  reward: string;
  /** Ödüllerin açılacağı gün (YYYY-AA-GG); yoksa kart dolunca açılır. */
  opensOn: string | null;
  /** İşaretlemenin başladığı gün (YYYY-AA-GG); yoksa hemen. Eski kartlarda alan hiç yoktur (bkz. start.ts). */
  startsOn?: string | null;
  ownerId: string;
  /** En çok kaç üye (sahibi belirler; `pair` ve `approver` kartlarda 2). */
  maxMembers: number;
  archived: boolean;
  createdAt: number;
  /** `approver` kartın tek cihaz kipi: çocuk aynı telefonda basar, hesap açılmaz. */
  singleDevice: boolean;
  /** Yalnızca bu cihazda duran demo eşli kart. */
  demo: boolean;
  /** Bingo kartının ortasında yazan yıl ya da kısa yazı. */
  centerLabel: string;
}

export interface Member {
  cardId: string;
  userId: string;
  /** Taraf ya da sıra numarası (0 = birinci üye / sol yarı). */
  seat: number;
  role: MemberRole;
  name: string;
  color: string;
  joinedAt: number;
}

export interface Item {
  id: string;
  cardId: string;
  /** Kart üstündeki sıra; damganın `slot` değeridir. */
  position: number;
  /** Gizli işte, görme hakkı olmayan üye için `null`. */
  title: string | null;
  kind: ItemKind;
  authorId: string;
}

export interface Punch {
  cardId: string;
  slot: number;
  userId: string;
  /** Haftalık kartlarda haftanın Pazartesi günü (YYYY-AA-GG), diğerlerinde ''. */
  period: string;
  note: string;
  at: number;
}

export interface Reward {
  cardId: string;
  authorId: string;
  /** Kilitliyken karşı taraf için `null`. */
  text: string | null;
}

/** Bir kartın bütün verisi. Ekranlar yalnızca bunu okur. */
export interface CardBundle {
  card: Card;
  members: Member[];
  items: Item[];
  punches: Punch[];
  rewards: Reward[];
}

/** (kart, sıra, kullanıcı, dönem) tekildir: aynı istek iki kez gelse de tek satır. */
export function punchKey(p: Pick<Punch, 'cardId' | 'slot' | 'userId' | 'period'>): string {
  return `${p.cardId}|${p.slot}|${p.userId}|${p.period}`;
}
