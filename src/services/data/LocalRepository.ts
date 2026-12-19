/**
 * Cihazdaki depo (MMKV). Girişsiz kullanıcının kartları, demo eşli kartlar ve tek cihaz
 * kipindeki onay kartları burada durur. Bütün işlemler senkron çalışır; arayüz gereği söz döner.
 */
import { generateInviteCode } from '@/core/invite';
import type { MigrationSource } from '@/core/migration';
import { mergePunches, type OutboxOp } from '@/core/outbox';
import { punchKey, type CardBundle, type ItemKind, type Member } from '@/core/types';
import { newId, readJson, writeJson } from '@/services/storage';

import { JoinError, type CardDraft, type CardPatch, type InvitePreview, type Profile, type Repository } from './types';

type Listener = () => void;

export function bundleFromDraft(draft: CardDraft, me: Profile, now = Date.now()): CardBundle {
  const id = draft.id ?? newId();
  const members: Member[] = [
    {
      cardId: id,
      userId: me.id,
      seat: 0,
      role: draft.rule === 'approver' && draft.ownerRole === 'approver' ? 'approver' : 'owner',
      name: me.name,
      color: me.color,
      joinedAt: now,
    },
  ];
  if (draft.guest) members.push({ cardId: id, userId: draft.guest.id, seat: 1, role: draft.guest.role, name: draft.guest.name, color: draft.guest.color, joinedAt: now });
  return {
    card: {
      id,
      kind: draft.kind,
      rule: draft.rule,
      title: draft.title,
      theme: draft.theme,
      stamp: draft.stamp,
      color: draft.color,
      slots: draft.slots,
      reward: draft.reward,
      opensOn: draft.opensOn,
      startsOn: draft.startsOn ?? null,
      ownerId: me.id,
      maxMembers: draft.maxMembers,
      archived: false,
      createdAt: now,
      singleDevice: draft.singleDevice ?? false,
      demo: draft.demo ?? false,
      centerLabel: draft.centerLabel,
    },
    members,
    items: draft.items.map((item, position) => ({ id: newId(), cardId: id, position, title: item.title, kind: item.kind, authorId: me.id })),
    punches: [],
    rewards: draft.rule !== 'solo' && draft.reward ? [{ cardId: id, authorId: me.id, text: draft.reward }] : [],
  };
}

export class LocalRepository implements Repository, MigrationSource {
  private readonly listeners = new Map<string, Set<Listener>>();

  constructor(protected readonly storageKey: string) {}

  // --- senkron çekirdek (taşıma ve demo eş bunları kullanır) ---

  protected all(): Record<string, CardBundle> {
    return readJson<Record<string, CardBundle>>(this.storageKey, {});
  }

  protected save(all: Record<string, CardBundle>, changed?: string): void {
    writeJson(this.storageKey, all);
    if (changed) this.listeners.get(changed)?.forEach((listener) => listener());
  }

  list(): CardBundle[] {
    return Object.values(this.all()).sort((a, b) => b.card.createdAt - a.card.createdAt);
  }

  get(cardId: string): CardBundle | null {
    return this.all()[cardId] ?? null;
  }

  put(bundle: CardBundle): void {
    this.save({ ...this.all(), [bundle.card.id]: bundle }, bundle.card.id);
  }

  remove(cardId: string): void {
    const all = this.all();
    delete all[cardId];
    this.save(all, cardId);
  }

  clear(): void {
    this.save({});
  }

  protected mutate(cardId: string, change: (bundle: CardBundle) => CardBundle): void {
    const bundle = this.get(cardId);
    if (bundle) this.put(change(bundle));
  }

  applySync(op: OutboxOp): void {
    const cardId = op.type === 'punch' ? op.punch.cardId : op.ref.cardId;
    this.mutate(cardId, (b) => {
      if (op.type === 'punch') return { ...b, punches: mergePunches(b.punches, [op.punch]) };
      const key = punchKey(op.ref);
      if (op.type === 'unpunch') return { ...b, punches: b.punches.filter((p) => punchKey(p) !== key) };
      return { ...b, punches: b.punches.map((p) => (punchKey(p) === key ? { ...p, note: op.note } : p)) };
    });
  }

  // --- Repository ---

  fetchAll(): Promise<CardBundle[]> {
    return Promise.resolve(this.list());
  }

  fetch(cardId: string): Promise<CardBundle | null> {
    return Promise.resolve(this.get(cardId));
  }

  create(draft: CardDraft, me: Profile): Promise<CardBundle> {
    const bundle = bundleFromDraft(draft, me);
    this.put(bundle);
    return Promise.resolve(bundle);
  }

  upsertBundle(bundle: CardBundle): Promise<void> {
    const existing = this.get(bundle.card.id);
    this.put(existing ? { ...bundle, punches: mergePunches(existing.punches, bundle.punches) } : bundle);
    return Promise.resolve();
  }

  update(cardId: string, patch: CardPatch): Promise<void> {
    this.mutate(cardId, (b) => ({ ...b, card: { ...b.card, ...patch } }));
    return Promise.resolve();
  }

  destroy(cardId: string): Promise<void> {
    this.remove(cardId);
    return Promise.resolve();
  }

  saveItem(cardId: string, item: { position: number; title: string; kind: ItemKind }, authorId: string): Promise<void> {
    this.mutate(cardId, (b) => {
      const existing = b.items.find((i) => i.position === item.position);
      const next = existing ? { ...existing, title: item.title, kind: item.kind } : { id: newId(), cardId, position: item.position, title: item.title, kind: item.kind, authorId };
      return { ...b, items: [...b.items.filter((i) => i.position !== item.position), next].sort((x, y) => x.position - y.position) };
    });
    return Promise.resolve();
  }

  removeItem(cardId: string, position: number): Promise<void> {
    // Sıralar boşluksuz kalır: sonraki işler ve damgaları bir geri kayar.
    this.mutate(cardId, (b) => ({
      ...b,
      items: b.items.filter((i) => i.position !== position).map((i) => (i.position > position ? { ...i, position: i.position - 1 } : i)),
      punches: b.punches.filter((p) => p.slot !== position).map((p) => (p.slot > position ? { ...p, slot: p.slot - 1 } : p)),
    }));
    return Promise.resolve();
  }

  apply(op: OutboxOp): Promise<void> {
    this.applySync(op);
    return Promise.resolve();
  }

  setReward(cardId: string, authorId: string, text: string): Promise<void> {
    this.mutate(cardId, (b) =>
      b.card.rule === 'solo'
        ? { ...b, card: { ...b.card, reward: text } }
        : { ...b, rewards: [...b.rewards.filter((r) => r.authorId !== authorId), ...(text ? [{ cardId, authorId, text }] : [])] },
    );
    return Promise.resolve();
  }

  setMember(cardId: string, userId: string, patch: { name?: string; color?: string }): Promise<void> {
    this.mutate(cardId, (b) => ({ ...b, members: b.members.map((m) => (m.userId === userId ? { ...m, ...patch } : m)) }));
    return Promise.resolve();
  }

  invite(_cardId: string, _createdBy: string): Promise<string> {
    // Cihazdaki kart başka telefona gönderilemez; kod yalnızca biçim olarak üretilir.
    return Promise.resolve(generateInviteCode());
  }

  preview(_code: string): Promise<InvitePreview> {
    return Promise.resolve({ status: 'not_found', bundle: null });
  }

  join(_code: string, _me: Profile): Promise<string> {
    return Promise.reject(new JoinError('not_found'));
  }

  leave(cardId: string, userId: string): Promise<void> {
    this.mutate(cardId, (b) => ({
      ...b,
      members: b.members.filter((m) => m.userId !== userId),
      punches: b.punches.filter((p) => p.userId !== userId),
      rewards: b.rewards.filter((r) => r.authorId !== userId),
    }));
    return Promise.resolve();
  }

  subscribe(cardId: string, onChange: () => void): () => void {
    const set = this.listeners.get(cardId) ?? new Set<Listener>();
    set.add(onChange);
    this.listeners.set(cardId, set);
    return () => {
      set.delete(onChange);
    };
  }
}
