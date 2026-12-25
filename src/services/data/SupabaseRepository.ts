/**
 * Hesaptaki kartlar (Supabase). Yetkiyi sunucu verir: gizli iş başlıkları ve kilitli ödüller
 * buraya hiç gelmez (bkz. supabase/migrations/*_rls.sql).
 *
 * Her yazma yinelenebilir: kart kimliği cihazda üretilir, damgalar (kart, sıra, kullanıcı, dönem)
 * tekildir; aynı istek iki kez gitse de tek satır kalır.
 */
import { newInviteCode } from '@/services/inviteCode';
import type { OutboxOp } from '@/core/outbox';
import { startDay } from '@/core/start';
import type { Card, CardBundle, Item, ItemKind, Member, Punch, Reward } from '@/core/types';
import { newId } from '@/services/storage';
import { supabase } from '@/services/supabase';

import { bundleFromDraft } from './LocalRepository';
import type { Database } from './database.types';
import { JoinError, type CardDraft, type CardPatch, type InvitePreview, type InviteStatus, type Profile, type Repository } from './types';

type Tables = Database['public']['Tables'];
type CardRow = Tables['cards']['Row'];
type MemberRow = Tables['card_members']['Row'];
type ItemRow = Tables['card_items']['Row'];
type PunchRow = Tables['punches']['Row'];

const ms = (iso: string): number => new Date(iso).getTime();

function toCard(row: CardRow): Card {
  return {
    id: row.id,
    kind: row.kind as Card['kind'],
    rule: row.completion_rule as Card['rule'],
    title: row.title,
    theme: row.theme as Card['theme'],
    stamp: row.stamp as Card['stamp'],
    color: row.color,
    slots: row.slots,
    reward: row.reward,
    opensOn: row.opens_on,
    startsOn: row.starts_on,
    ownerId: row.owner_id,
    maxMembers: row.max_members,
    archived: row.archived,
    createdAt: ms(row.created_at),
    singleDevice: false,
    demo: false,
    centerLabel: row.center_label,
  };
}

const toMember = (row: Pick<MemberRow, 'card_id' | 'user_id' | 'seat' | 'role' | 'display_name' | 'color'> & { joined_at?: string }): Member => ({
  cardId: row.card_id,
  userId: row.user_id,
  seat: row.seat,
  role: row.role as Member['role'],
  name: row.display_name,
  color: row.color,
  joinedAt: row.joined_at ? ms(row.joined_at) : 0,
});

const toPunch = (row: PunchRow): Punch => ({ cardId: row.card_id, slot: row.slot, userId: row.user_id, period: row.period, note: row.note, at: ms(row.created_at) });

function cardRow(card: Card, ownerRole: 'owner' | 'approver') {
  const start = startDay(card);
  return {
    id: card.id,
    kind: card.kind,
    completion_rule: card.rule,
    title: card.title,
    theme: card.theme,
    stamp: card.stamp,
    color: card.color,
    slots: card.slots,
    reward: card.reward,
    center_label: card.centerLabel,
    opens_on: card.opensOn,
    // Başlangıç günü yalnızca varsa yazılır (eski karttan türetilen gün de taşınırken sunucuya geçer).
    ...(start ? { starts_on: start } : {}),
    owner_id: card.ownerId,
    owner_role: ownerRole,
    max_members: card.maxMembers,
    archived: card.archived,
  };
}

function fail(error: { message: string } | null): void {
  if (error) throw new Error(error.message);
}

export class SupabaseRepository implements Repository {
  private async assemble(cards: CardRow[]): Promise<CardBundle[]> {
    if (cards.length === 0) return [];
    const db = supabase();
    const ids = cards.map((c) => c.id);
    const [members, items, secrets, punches, rewards] = await Promise.all([
      db.from('card_members').select('*').in('card_id', ids),
      db.from('card_items').select('*').in('card_id', ids),
      db.from('card_item_secrets').select('*').in('card_id', ids),
      db.from('punches').select('*').in('card_id', ids),
      db.from('rewards').select('*').in('card_id', ids),
    ]);
    fail(members.error ?? items.error ?? secrets.error ?? punches.error ?? rewards.error);
    const secretTitle = new Map((secrets.data ?? []).map((s) => [s.item_id, s.title]));
    return cards.map((row) => ({
      card: toCard(row),
      members: (members.data ?? []).filter((m) => m.card_id === row.id).map(toMember).sort((a, b) => a.seat - b.seat),
      items: (items.data ?? [])
        .filter((i) => i.card_id === row.id)
        .map((i: ItemRow): Item => ({ id: i.id, cardId: i.card_id, position: i.position, title: i.kind === 'secret' ? (secretTitle.get(i.id) ?? null) : i.title, kind: i.kind as ItemKind, authorId: i.author_id }))
        .sort((a, b) => a.position - b.position),
      punches: (punches.data ?? []).filter((p) => p.card_id === row.id).map(toPunch).sort((a, b) => a.at - b.at),
      rewards: (rewards.data ?? []).filter((r) => r.card_id === row.id).map((r): Reward => ({ cardId: r.card_id, authorId: r.author_id, text: r.body })),
    }));
  }

  async fetchAll(): Promise<CardBundle[]> {
    const { data, error } = await supabase().from('cards').select('*').order('created_at', { ascending: false });
    fail(error);
    return this.assemble(data ?? []);
  }

  async fetch(cardId: string): Promise<CardBundle | null> {
    const { data, error } = await supabase().from('cards').select('*').eq('id', cardId).maybeSingle();
    fail(error);
    return data ? ((await this.assemble([data]))[0] ?? null) : null;
  }

  async create(draft: CardDraft, me: Profile): Promise<CardBundle> {
    const bundle = bundleFromDraft({ ...draft, guest: undefined, demo: false, singleDevice: false }, me);
    await this.write(bundle, draft.ownerRole ?? 'owner');
    return bundle;
  }

  upsertBundle(bundle: CardBundle): Promise<void> {
    return this.write(bundle, 'owner');
  }

  /** Kartı bütün satırlarıyla yazar. Her adım "varsa güncelle"dir; yarıda kesilirse tekrar çalıştırılabilir. */
  private async write(bundle: CardBundle, ownerRole: 'owner' | 'approver'): Promise<void> {
    const db = supabase();
    const { card } = bundle;
    fail((await db.from('cards').upsert(cardRow(card, ownerRole), { onConflict: 'id' })).error);
    const me = bundle.members.find((m) => m.userId === card.ownerId);
    if (me) fail((await db.from('card_members').update({ display_name: me.name, color: me.color }).eq('card_id', card.id).eq('user_id', me.userId)).error);
    for (const item of bundle.items) await this.saveItem(card.id, { position: item.position, title: item.title ?? '', kind: item.kind }, item.authorId);
    if (bundle.punches.length > 0) {
      const rows = bundle.punches.map((p) => ({ card_id: p.cardId, slot: p.slot, user_id: p.userId, period: p.period, note: p.note, created_at: new Date(p.at).toISOString() }));
      fail((await db.from('punches').upsert(rows, { onConflict: 'card_id,slot,user_id,period', ignoreDuplicates: true })).error);
    }
    for (const reward of bundle.rewards) if (reward.text) await this.setReward(card.id, reward.authorId, reward.text);
  }

  async update(cardId: string, patch: CardPatch): Promise<void> {
    const row: Tables['cards']['Update'] = {};
    if (patch.title !== undefined) row.title = patch.title;
    if (patch.reward !== undefined) row.reward = patch.reward;
    if (patch.archived !== undefined) row.archived = patch.archived;
    if (patch.opensOn !== undefined) row.opens_on = patch.opensOn;
    if (patch.startsOn !== undefined) row.starts_on = patch.startsOn;
    if (patch.color !== undefined) row.color = patch.color;
    if (patch.theme !== undefined) row.theme = patch.theme;
    if (patch.stamp !== undefined) row.stamp = patch.stamp;
    if (patch.centerLabel !== undefined) row.center_label = patch.centerLabel;
    if (patch.slots !== undefined) row.slots = patch.slots;
    fail((await supabase().from('cards').update(row).eq('id', cardId)).error);
  }

  async destroy(cardId: string): Promise<void> {
    fail((await supabase().from('cards').delete().eq('id', cardId)).error);
  }

  async saveItem(cardId: string, item: { position: number; title: string; kind: ItemKind }, authorId: string): Promise<void> {
    const db = supabase();
    const secret = item.kind === 'secret';
    const { data, error } = await db
      .from('card_items')
      .upsert({ card_id: cardId, position: item.position, title: secret ? null : item.title, kind: item.kind, author_id: authorId }, { onConflict: 'card_id,position' })
      .select('id')
      .single();
    fail(error);
    if (secret && data && item.title) {
      fail((await db.from('card_item_secrets').upsert({ item_id: data.id, card_id: cardId, author_id: authorId, title: item.title }, { onConflict: 'item_id' })).error);
    }
  }

  async removeItem(cardId: string, position: number): Promise<void> {
    const db = supabase();
    fail((await db.from('punches').delete().eq('card_id', cardId).eq('slot', position)).error);
    fail((await db.from('card_items').delete().eq('card_id', cardId).eq('position', position)).error);
  }

  async apply(op: OutboxOp): Promise<void> {
    const db = supabase();
    if (op.type === 'punch') {
      const p = op.punch;
      const row = { card_id: p.cardId, slot: p.slot, user_id: p.userId, period: p.period, note: p.note, created_at: new Date(p.at).toISOString() };
      fail((await db.from('punches').upsert(row, { onConflict: 'card_id,slot,user_id,period', ignoreDuplicates: true })).error);
      return;
    }
    const r = op.ref;
    const match = { card_id: r.cardId, slot: r.slot, user_id: r.userId, period: r.period };
    if (op.type === 'unpunch') fail((await db.from('punches').delete().match(match)).error);
    else fail((await db.from('punches').update({ note: op.note }).match(match)).error);
  }

  async setReward(cardId: string, authorId: string, text: string): Promise<void> {
    const db = supabase();
    if (!text) {
      fail((await db.from('rewards').delete().eq('card_id', cardId).eq('author_id', authorId)).error);
      return;
    }
    fail((await db.from('rewards').upsert({ card_id: cardId, author_id: authorId, body: text, updated_at: new Date().toISOString() }, { onConflict: 'card_id,author_id' })).error);
  }

  async setMember(cardId: string, userId: string, patch: { name?: string; color?: string }): Promise<void> {
    const row: Tables['card_members']['Update'] = {};
    if (patch.name !== undefined) row.display_name = patch.name;
    if (patch.color !== undefined) row.color = patch.color;
    fail((await supabase().from('card_members').update(row).eq('card_id', cardId).eq('user_id', userId)).error);
  }

  async invite(cardId: string, createdBy: string): Promise<string> {
    const db = supabase();
    // Geçerli bir davet varsa o kullanılır ("tekrar gönder" aynı kodu verir).
    const existing = await db.from('invites').select('code, expires_at, uses_left').eq('card_id', cardId).gt('expires_at', new Date().toISOString()).gt('uses_left', 0).limit(1);
    if (existing.data?.[0]) return existing.data[0].code;
    const card = await db.from('cards').select('max_members').eq('id', cardId).single();
    fail(card.error);
    const uses = Math.max(1, (card.data?.max_members ?? 2) - 1);
    for (let attempt = 0; attempt < 4; attempt++) {
      const code = newInviteCode();
      const { error } = await db.from('invites').insert({ code, card_id: cardId, created_by: createdBy, uses_left: uses });
      if (!error) return code;
      if (error.code !== '23505') fail(error);
    }
    throw new Error('invite_code_collision');
  }

  async preview(code: string): Promise<InvitePreview> {
    const { data, error } = await supabase().rpc('invite_preview', { p_code: code });
    fail(error);
    const raw = data as unknown as {
      status: InviteStatus;
      card?: Pick<CardRow, 'id' | 'kind' | 'completion_rule' | 'title' | 'theme' | 'stamp' | 'color' | 'slots' | 'center_label' | 'opens_on' | 'max_members' | 'owner_id'>;
      members?: Pick<MemberRow, 'user_id' | 'seat' | 'role' | 'display_name' | 'color'>[];
      item_count?: number;
      punches?: { slot: number; user_id: string; period: string }[];
    };
    if (!raw?.card) return { status: raw?.status ?? 'not_found', bundle: null };
    const c = raw.card;
    const card = toCard({ ...c, reward: '', owner_role: 'owner', archived: false, created_at: new Date().toISOString() } as CardRow);
    return {
      status: raw.status,
      bundle: {
        card,
        members: (raw.members ?? []).map((m) => toMember({ ...m, card_id: c.id })),
        // Önizlemede iş başlıkları gelmez; yalnızca kaç iş olduğu bilinir.
        items: Array.from({ length: raw.item_count ?? 0 }, (_, position) => ({ id: `preview-${position}`, cardId: c.id, position, title: null, kind: 'together' as ItemKind, authorId: c.owner_id })),
        punches: (raw.punches ?? []).map((p) => ({ cardId: c.id, slot: p.slot, userId: p.user_id, period: p.period, note: '', at: 0 })),
        rewards: [],
      },
    };
  }

  async join(code: string, me: Profile): Promise<string> {
    const { data, error } = await supabase().rpc('join_card', { p_code: code, p_name: me.name, p_color: me.color });
    if (error) {
      const m = error.message;
      throw new JoinError(m.includes('invite_not_found') ? 'not_found' : m.includes('invite_expired') ? 'expired' : m.includes('card_full') ? 'full' : 'offline');
    }
    return data as string;
  }

  async leave(cardId: string, userId: string): Promise<void> {
    fail((await supabase().from('card_members').delete().eq('card_id', cardId).eq('user_id', userId)).error);
  }

  subscribe(cardId: string, onChange: () => void): () => void {
    const db = supabase();
    let timer: ReturnType<typeof setTimeout> | null = null;
    // Art arda gelen satırlar tek bir yeniden çekmeye toplanır.
    const ping = () => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(onChange, 250);
    };
    const filter = `card_id=eq.${cardId}`;
    // Konu her abonelikte ayrıdır: Supabase aynı konuda var olan kanalı geri verir ve ona yeni
    // dinleyici eklemek hata fırlatır (aynı kartı iki ekran birden izleyince uygulama düşüyordu).
    const channel = db
      .channel(`card:${cardId}:${newId()}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'punches', filter }, ping)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'card_members', filter }, ping)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'card_items', filter }, ping)
      .subscribe();
    return () => {
      if (timer) clearTimeout(timer);
      void db.removeChannel(channel);
    };
  }
}
