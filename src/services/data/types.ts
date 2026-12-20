/**
 * Veri katmanının arayüzü. İki uygulaması vardır: cihazdaki depo (MMKV; girişsiz kartlar,
 * demo eşli ve tek cihaz kartları) ve Supabase (hesaptaki kartlar). Ekranlar hangisinin
 * çalıştığını bilmez; yalnızca store/cards.ts ile konuşur.
 */
import type { OutboxOp } from '@/core/outbox';
import type { Card, CardBundle, CardKind, CompletionRule, ItemKind, MemberRole, StampShape, ThemeId } from '@/core/types';

export interface Profile {
  id: string;
  name: string;
  color: string;
}

/** Karta en baştan eklenen, hesabı olmayan ikinci kişi (demo eş ya da tek cihaz kipindeki çocuk). */
export interface DraftGuest {
  id: string;
  name: string;
  color: string;
  role: MemberRole;
}

export interface CardDraft {
  id?: string;
  kind: CardKind;
  rule: CompletionRule;
  title: string;
  theme: ThemeId;
  stamp: StampShape;
  color: string;
  slots: number;
  reward: string;
  opensOn: string | null;
  /** İşaretlemenin başladığı gün; yoksa hemen. */
  startsOn?: string | null;
  maxMembers: number;
  centerLabel: string;
  singleDevice?: boolean;
  demo?: boolean;
  /** `approver` kartta sahibin rolü. */
  ownerRole?: 'owner' | 'approver';
  items: { title: string; kind: ItemKind }[];
  guest?: DraftGuest;
}

export type CardPatch = Partial<Pick<Card, 'title' | 'reward' | 'archived' | 'opensOn' | 'startsOn' | 'color' | 'theme' | 'stamp' | 'centerLabel' | 'slots'>>;

export type InviteStatus = 'ok' | 'expired' | 'full' | 'member' | 'not_found';

export interface InvitePreview {
  status: InviteStatus;
  bundle: CardBundle | null;
}

export interface Repository {
  fetchAll(): Promise<CardBundle[]>;
  fetch(cardId: string): Promise<CardBundle | null>;
  create(draft: CardDraft, me: Profile): Promise<CardBundle>;
  /** Kartı bütün satırlarıyla yazar; aynı kimlik varsa üstüne yazar (taşıma için; kopya üretmez). */
  upsertBundle(bundle: CardBundle): Promise<void>;
  update(cardId: string, patch: CardPatch): Promise<void>;
  destroy(cardId: string): Promise<void>;
  saveItem(cardId: string, item: { position: number; title: string; kind: ItemKind }, authorId: string): Promise<void>;
  removeItem(cardId: string, position: number): Promise<void>;
  /** Damga işlemi (ekle, geri al, not). Yinelenebilir. */
  apply(op: OutboxOp): Promise<void>;
  setReward(cardId: string, authorId: string, text: string): Promise<void>;
  setMember(cardId: string, userId: string, patch: { name?: string; color?: string }): Promise<void>;
  /** Davet kodu üretir (8 karakter, 7 gün). */
  invite(cardId: string, createdBy: string): Promise<string>;
  preview(code: string): Promise<InvitePreview>;
  /** Kodla katılır; kartın kimliğini döner. */
  join(code: string, me: Profile): Promise<string>;
  /** Üye ayrılır ya da sahibi üyeyi çıkarır. */
  leave(cardId: string, userId: string): Promise<void>;
  /** Kart değişince haber verir (canlı abonelik). Aboneliği kapatan fonksiyonu döner. */
  subscribe(cardId: string, onChange: () => void): () => void;
}

/** Katılma ve davet hataları (ekranda çevirisi gösterilir). */
export class JoinError extends Error {
  constructor(public readonly reason: Exclude<InviteStatus, 'ok' | 'member'> | 'offline') {
    super(reason);
  }
}
