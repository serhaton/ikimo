/**
 * Kartlar: ekranların tek veri kaynağı. Arkasında iki depo vardır ve ekranlar hangisinin
 * çalıştığını bilmez:
 *
 *  - cihaz: girişsiz kartlar, demo eşli kartlar, tek cihaz kipindeki onay kartları (MMKV);
 *  - hesap: giriş yapılınca Supabase (geliştirme arka ucunda cihazdaki sahte hesap).
 *
 * İyimser arayüz: dokunuş önce ekranda görünür, giden kutusuna yazılır, bağlantı gelince
 * gönderilir. Hesaptaki kartların son bilinen hâli cihazda saklanır; çevrimdışı açılışta o görünür.
 */
import { useMemo } from 'react';
import { AppState } from 'react-native';
import { create } from 'zustand';

import { DEV_BACKEND } from '@/config';
import { cardProgress } from '@/core/completion';
import { migrateLocalCards } from '@/core/migration';
import { startDay } from '@/core/start';
import { acknowledge, applyOutbox, enqueue, opsForCard, type OutboxOp, type PunchRef } from '@/core/outbox';
import { NO_PERIOD, type CardBundle, type ItemKind, type Punch } from '@/core/types';
import { track } from '@/services/analytics';
import { useAuth } from '@/services/auth';
import { DevAccountRepository } from '@/services/data/DevAccountRepository';
import { LocalRepository } from '@/services/data/LocalRepository';
import { BOT_ID, scheduleBot } from '@/services/data/partnerBot';
import { SupabaseRepository } from '@/services/data/SupabaseRepository';
import type { CardDraft, CardPatch, InvitePreview, Profile, Repository } from '@/services/data/types';
import { newId, readJson, writeJson } from '@/services/storage';
import { remoteAvailable } from '@/services/supabase';

import { useSettings } from './settings';

export type Home = 'device' | 'account';

interface CardsState {
  /** Ekranda görünen kartlar (bekleyen işlemler uygulanmış). */
  bundles: Record<string, CardBundle>;
  home: Record<string, Home>;
  /** Hesaptaki kartlar en az bir kez çekildi (ya da hesap yok). */
  loaded: boolean;
  /** Son gönderim başarısız: bekleyen işlem var, bağlantı bekleniyor. */
  offline: boolean;
  pending: number;
}

export const useCards = create<CardsState>(() => ({ bundles: {}, home: {}, loaded: false, offline: false, pending: 0 }));

const CACHE_KEY = 'cards.account.cache';
const OUTBOX_KEY = 'outbox.v1';

export const deviceRepo = new LocalRepository('cards.device');
const devAccount = DEV_BACKEND ? new DevAccountRepository() : null;
const remote: Repository | null = devAccount ?? (remoteAvailable ? new SupabaseRepository() : null);

/** Hesap deposu: yalnızca giriş yapılmışken. */
function accountRepo(): Repository | null {
  return useAuth.getState().user ? remote : null;
}

const repoFor = (cardId: string): Repository => (useCards.getState().home[cardId] === 'account' ? (accountRepo() ?? deviceRepo) : deviceRepo);

let cache: Record<string, CardBundle> = readJson(CACHE_KEY, {});
let outbox: OutboxOp[] = readJson(OUTBOX_KEY, []);

function rebuild(patch: Partial<CardsState> = {}): void {
  const bundles: Record<string, CardBundle> = {};
  const home: Record<string, Home> = {};
  for (const bundle of deviceRepo.list()) {
    bundles[bundle.card.id] = bundle;
    home[bundle.card.id] = 'device';
  }
  if (useAuth.getState().user) {
    for (const bundle of Object.values(cache)) {
      bundles[bundle.card.id] = { ...bundle, punches: applyOutbox(bundle.punches, opsForCard(outbox, bundle.card.id)) };
      home[bundle.card.id] = 'account';
    }
  }
  useCards.setState({ bundles, home, pending: outbox.length, ...patch });
}

function saveCache(next: Record<string, CardBundle>): void {
  cache = next;
  writeJson(CACHE_KEY, cache);
}

function saveOutbox(next: OutboxOp[]): void {
  outbox = next;
  writeJson(OUTBOX_KEY, outbox);
}

// --- kim? ---

/** Bu kartta "ben" kimim? Hesaptaki kartta hesap kimliği, cihazdaki kartta cihaz kimliği. */
export function meFor(cardId: string): string {
  const user = useAuth.getState().user;
  return useCards.getState().home[cardId] === 'account' && user ? user.id : useSettings.getState().deviceUserId;
}

export function profileFor(home: Home): Profile {
  const { deviceUserId, name, color } = useSettings.getState();
  const user = useAuth.getState().user;
  return { id: home === 'account' && user ? user.id : deviceUserId, name, color };
}

export function useMe(cardId: string): string {
  const home = useCards((s) => s.home[cardId]);
  const userId = useAuth((s) => s.user?.id);
  const deviceUserId = useSettings((s) => s.deviceUserId);
  return home === 'account' && userId ? userId : deviceUserId;
}

export function useCard(cardId: string): CardBundle | null {
  return useCards((s) => s.bundles[cardId] ?? null);
}

/** Ana ekrandaki sıra: arşivlenmemişler, yeniden eskiye. */
export function useCardList(): CardBundle[] {
  const bundles = useCards((s) => s.bundles);
  return useMemo(() => Object.values(bundles).filter((b) => !b.card.archived).sort((a, b) => b.card.createdAt - a.card.createdAt), [bundles]);
}

export function allCards(): CardBundle[] {
  return Object.values(useCards.getState().bundles);
}

// --- çekme ve gönderme ---

let flushing = false;
let retryTimer: ReturnType<typeof setTimeout> | null = null;

/** Giden kutusunu sırayla gönderir. Başarısız olursa durur ve biraz sonra yeniden dener. */
export async function flushOutbox(): Promise<void> {
  const repo = accountRepo();
  if (flushing || !repo || outbox.length === 0) return;
  flushing = true;
  let failed = false;
  try {
    for (const op of [...outbox]) {
      try {
        await repo.apply(op);
        saveOutbox(acknowledge(outbox, op.id));
      } catch {
        failed = true;
        break;
      }
    }
  } finally {
    flushing = false;
  }
  useCards.setState({ offline: failed, pending: outbox.length });
  if (retryTimer) clearTimeout(retryTimer);
  if (failed) retryTimer = setTimeout(() => void flushOutbox(), 8000);
}

/** Bütün kartları yeniden çeker. Hata olursa son bilinen durum ekranda kalır. */
export async function refreshCards(): Promise<void> {
  const repo = accountRepo();
  if (!repo) {
    rebuild({ loaded: true });
    return;
  }
  await flushOutbox();
  try {
    const list = await repo.fetchAll();
    saveCache(Object.fromEntries(list.map((b) => [b.card.id, b])));
    rebuild({ loaded: true, offline: false });
  } catch {
    rebuild({ loaded: true, offline: true });
  }
}

export async function refreshCard(cardId: string): Promise<void> {
  const repo = accountRepo();
  if (useCards.getState().home[cardId] !== 'account' || !repo) {
    rebuild();
    return;
  }
  try {
    const bundle = await repo.fetch(cardId);
    const next = { ...cache };
    if (bundle) next[cardId] = bundle;
    else delete next[cardId];
    saveCache(next);
    rebuild({ offline: false });
  } catch {
    rebuild();
  }
}

/** Açık kart için canlı abonelik. Aboneliği kapatan fonksiyonu döner. */
export function watchCard(cardId: string): () => void {
  return repoFor(cardId).subscribe(cardId, () => void refreshCard(cardId));
}

/**
 * Listede olmayan bir kart (bildirimden ya da bağlantıdan açılan): giriş yapılmışsa sunucudan
 * bir kez sorulur. Bulunursa listeye eklenir. Kart artık görünüyorsa `true` döner.
 */
export async function ensureCard(cardId: string): Promise<boolean> {
  if (useCards.getState().bundles[cardId]) return true;
  const repo = accountRepo();
  if (!repo) return false;
  try {
    const bundle = await repo.fetch(cardId);
    if (!bundle) return false;
    saveCache({ ...cache, [cardId]: bundle });
    rebuild();
    return true;
  } catch {
    return false;
  }
}

let started = false;
/**
 * Uygulama açılışında: cihazdaki kartları yükler, öne gelince yeniden çeker. `authKnown` false
 * ise oturum henüz geri yüklenmemiştir: liste "yüklendi" sayılmaz (yoksa bildirimden açılan
 * hesap kartı bir an "bulunamadı" görünür).
 */
export function startCards(authKnown = true): void {
  rebuild({ loaded: authKnown && !useAuth.getState().user });
  if (started) return;
  started = true;
  AppState.addEventListener('change', (state) => {
    if (state === 'active') void refreshCards();
  });
}

// --- kart işlemleri ---

export async function createCard(draft: CardDraft, home: Home): Promise<CardBundle> {
  const repo = home === 'account' ? accountRepo() : deviceRepo;
  if (!repo) throw new Error('not_signed_in');
  const bundle = await repo.create(draft, profileFor(home));
  if (home === 'account') saveCache({ ...cache, [bundle.card.id]: bundle });
  rebuild();
  trackCreate(bundle, home, false);
  return bundle;
}

/** Demo eşli kart: yalnızca bu cihazda, açıkça "demo" etiketiyle. Karşı taraf sahte bir eştir. */
export async function createDemoCard(draft: CardDraft, partnerName: string): Promise<CardBundle> {
  const me = profileFor('device');
  const bundle = await deviceRepo.create(
    {
      ...draft,
      id: undefined,
      demo: true,
      // Demo kart hemen denenir: başlangıç günü beklenmez.
      startsOn: null,
      guest: { id: BOT_ID, name: partnerName, color: me.color === '#9CCBF5' ? '#F7A8C4' : '#9CCBF5', role: draft.rule === 'approver' && draft.ownerRole !== 'approver' ? 'approver' : 'member' },
    },
    me,
  );
  rebuild();
  trackCreate(bundle, 'device', true);
  return bundle;
}

function trackCreate({ card }: CardBundle, home: Home, demo: boolean): void {
  track('card_create', { rule: card.rule, kind: card.kind, theme: card.theme, slots: card.slots, home, demo });
}

function draftOf(bundle: CardBundle): CardDraft {
  const { card } = bundle;
  const mine = bundle.rewards.find((r) => r.authorId === card.ownerId)?.text;
  return {
    kind: card.kind,
    rule: card.rule,
    title: card.title,
    theme: card.theme,
    stamp: card.stamp,
    color: card.color,
    slots: card.slots,
    reward: card.rule === 'solo' ? card.reward : (mine ?? ''),
    opensOn: card.opensOn,
    startsOn: startDay(card),
    maxMembers: card.maxMembers,
    centerLabel: card.centerLabel,
    ownerRole: bundle.members.find((m) => m.userId === card.ownerId)?.role === 'approver' ? 'approver' : 'owner',
    items: bundle.items.map((i) => ({ title: i.title ?? '', kind: i.kind })),
  };
}

/** Var olan bir ortak kartın demo kopyası ("önce demo eşle dene"). */
export function createDemoCopy(cardId: string, partnerName: string): Promise<CardBundle> {
  const bundle = useCards.getState().bundles[cardId];
  if (!bundle) return Promise.reject(new Error('card_not_found'));
  return createDemoCard(draftOf(bundle), partnerName);
}

function send(op: OutboxOp, cardId: string): void {
  if (useCards.getState().home[cardId] === 'account') {
    saveOutbox(enqueue(outbox, op));
    rebuild();
    void flushOutbox().then(() => refreshCard(cardId));
    return;
  }
  deviceRepo.applySync(op);
  rebuild();
}

/**
 * Damga vurur. `actorId` verilmezse "ben". Tek cihaz kipinde çocuk ve ebeveyn aynı telefonda
 * farklı kimliklerle basar.
 */
export function punch(cardId: string, slot: number, period: string = NO_PERIOD, actorId?: string): void {
  const userId = actorId ?? meFor(cardId);
  const row: Punch = { cardId, slot, userId, period, note: '', at: Date.now() };
  send({ id: newId(), type: 'punch', punch: row }, cardId);
  const bundle = useCards.getState().bundles[cardId];
  if (bundle && userId !== BOT_ID) track('stamp', { rule: bundle.card.rule, theme: bundle.card.theme });
  if (bundle?.card.demo && userId !== BOT_ID) {
    const unsubscribe = deviceRepo.subscribe(cardId, () => {
      unsubscribe();
      rebuild();
    });
    scheduleBot(deviceRepo, cardId, BOT_ID, slot, period);
  }
}

export function unpunch(cardId: string, slot: number, period: string = NO_PERIOD, actorId?: string): void {
  const ref: PunchRef = { cardId, slot, userId: actorId ?? meFor(cardId), period };
  send({ id: newId(), type: 'unpunch', ref }, cardId);
}

export function setNote(cardId: string, slot: number, note: string, period: string = NO_PERIOD): void {
  const ref: PunchRef = { cardId, slot, userId: meFor(cardId), period };
  send({ id: newId(), type: 'note', ref, note: note.slice(0, 280) }, cardId);
}

async function change(cardId: string, action: (repo: Repository) => Promise<void>): Promise<void> {
  await action(repoFor(cardId));
  await refreshCard(cardId);
}

export const updateCard = (cardId: string, patch: CardPatch) => change(cardId, (repo) => repo.update(cardId, patch));
export const saveItem = (cardId: string, item: { position: number; title: string; kind: ItemKind }) => change(cardId, (repo) => repo.saveItem(cardId, item, meFor(cardId)));
export const removeItem = (cardId: string, position: number) => change(cardId, (repo) => repo.removeItem(cardId, position));
export const setReward = (cardId: string, text: string) => change(cardId, (repo) => repo.setReward(cardId, meFor(cardId), text.trim().slice(0, 120)));
export const leaveCard = (cardId: string, userId: string) => change(cardId, (repo) => repo.leave(cardId, userId));

export async function deleteCard(cardId: string): Promise<void> {
  await repoFor(cardId).destroy(cardId);
  if (cache[cardId]) {
    const next = { ...cache };
    delete next[cardId];
    saveCache(next);
  }
  saveOutbox(outbox.filter((op) => (op.type === 'punch' ? op.punch.cardId : op.ref.cardId) !== cardId));
  rebuild();
}

/** Davet kodu üretir (ya da geçerli olanı döner). */
export function createInvite(cardId: string): Promise<string> {
  const rule = useCards.getState().bundles[cardId]?.card.rule;
  if (rule) track('invite_create', { rule });
  return repoFor(cardId).invite(cardId, meFor(cardId));
}

/** Davet önizlemesi giriş gerektirmez. */
export function previewInvite(code: string): Promise<InvitePreview> {
  if (!remote) return Promise.resolve({ status: 'not_found', bundle: null });
  return remote.preview(code);
}

export async function joinCard(code: string): Promise<string> {
  const repo = accountRepo();
  if (!repo) throw new Error('not_signed_in');
  const cardId = await repo.join(code, profileFor('account')).catch((error: unknown) => {
    track('invite_join', { ok: false });
    throw error;
  });
  track('invite_join', { ok: true });
  await refreshCards();
  return cardId;
}

// --- giriş ve çıkış ---

/**
 * İlk girişte cihazdaki tek kişilik kartlar hesaba taşınır (yinelenebilir; yarıda kesilirse
 * tekrar çalışınca kopya üretmez). Taşınan kart sayısını döner.
 */
export async function migrateToAccount(): Promise<number> {
  const repo = accountRepo();
  const user = useAuth.getState().user;
  if (!repo || !user) return 0;
  const result = await migrateLocalCards(deviceRepo, repo, useSettings.getState().deviceUserId, user.id);
  await refreshCards();
  return result.moved.length;
}

/** Çıkış: hesaptaki kartlar cihazdan kalkar (sunucuda durur); bekleyen işlemler silinir. */
export function clearAccountCards(): void {
  saveCache({});
  saveOutbox([]);
  rebuild({ loaded: true, offline: false });
}

/** Geliştirme arka ucu: sahte hesabın deposu (yalnızca /dev ekranı ve hazır sahneler kullanır). */
export const devAccountRepo = devAccount;

/** Kart doldu mu? (Ödül ekranına geçiş için.) */
export function isComplete(cardId: string, period: string = NO_PERIOD): boolean {
  const bundle = useCards.getState().bundles[cardId];
  return bundle ? cardProgress(bundle, period).complete : false;
}
