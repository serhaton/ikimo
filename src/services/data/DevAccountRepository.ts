/**
 * Geliştirme arka ucu (EXPO_PUBLIC_DEV_BACKEND=1): "hesaptaki" kartlar cihazda ayrı bir
 * dosyada durur ve sahte bir karşı taraf (Elif) vardır. Hiçbir hesap ya da anahtar olmadan
 * ortak kart akışı baştan sona gezilir: davet gönderilince Elif birkaç saniye sonra katılır,
 * damga vurulunca kendi yarısını doldurur; "kodu gir" ile Elif'in hazır kartına katılınır.
 *
 * Yayın derlemesinde kullanılmaz.
 */
import { generateInviteCode } from '@/core/invite';
import type { OutboxOp } from '@/core/outbox';
import type { CardBundle } from '@/core/types';
import { newId } from '@/services/storage';

import { LocalRepository } from './LocalRepository';
import { BOT_DELAY_MS, scheduleBot } from './partnerBot';
import { JoinError, type InvitePreview, type Profile } from './types';

export const DEV_PARTNER = { id: 'dev-elif', name: 'Elif', color: '#F7A8C4' } as const;
/** Geliştirme arka ucunda her zaman geçerli olan hazır davet kodu. */
export const DEV_INVITE_CODE = 'ELF234';

function sampleCard(): CardBundle {
  const id = 'dev-elif-card';
  const titles = ['Sahilde yürüyüş', 'Birlikte kahvaltı', 'Film gecesi', 'Yeni bir tarif', 'Telefonsuz akşam'];
  return {
    card: { id, kind: 'list', rule: 'pair', title: 'İkimizin 5 şeyi', theme: 'classic', stamp: 'heart', color: '#F7A8C4', slots: 5, reward: '', opensOn: null, ownerId: DEV_PARTNER.id, maxMembers: 2, archived: false, createdAt: Date.now(), singleDevice: false, demo: false, centerLabel: '' },
    members: [{ cardId: id, userId: DEV_PARTNER.id, seat: 0, role: 'owner', name: DEV_PARTNER.name, color: DEV_PARTNER.color, joinedAt: Date.now() }],
    items: titles.map((title, position) => ({ id: `${id}-${position}`, cardId: id, position, title, kind: position === 4 ? 'mutual' : 'together', authorId: DEV_PARTNER.id })),
    punches: [0, 1].map((slot) => ({ cardId: id, slot, userId: DEV_PARTNER.id, period: '', note: '', at: Date.now() - (2 - slot) * 3_600_000 })),
    rewards: [{ cardId: id, authorId: DEV_PARTNER.id, text: 'Sürpriz' }],
  };
}

export class DevAccountRepository extends LocalRepository {
  constructor() {
    super('cards.devaccount');
  }

  /** Davet gönderildi: Elif birkaç saniye sonra katılır. */
  override invite(cardId: string, _createdBy: string): Promise<string> {
    setTimeout(() => {
      const bundle = this.get(cardId);
      if (!bundle || bundle.members.length >= bundle.card.maxMembers || bundle.members.some((m) => m.userId === DEV_PARTNER.id)) return;
      const approverTaken = bundle.members.some((m) => m.role === 'approver');
      this.put({
        ...bundle,
        members: [...bundle.members, { cardId, userId: DEV_PARTNER.id, seat: bundle.members.length, role: bundle.card.rule === 'approver' && !approverTaken ? 'approver' : 'member', name: DEV_PARTNER.name, color: DEV_PARTNER.color, joinedAt: Date.now() }],
        rewards: bundle.card.rule === 'pair' ? [...bundle.rewards, { cardId, authorId: DEV_PARTNER.id, text: 'Sürpriz' }] : bundle.rewards,
      });
    }, BOT_DELAY_MS * 1.5);
    return Promise.resolve(generateInviteCode());
  }

  override preview(code: string): Promise<InvitePreview> {
    if (code !== DEV_INVITE_CODE) return Promise.resolve({ status: 'not_found', bundle: null });
    const joined = this.get(sampleCard().card.id);
    return Promise.resolve({ status: joined ? 'member' : 'ok', bundle: joined ?? sampleCard() });
  }

  override join(code: string, me: Profile): Promise<string> {
    if (code !== DEV_INVITE_CODE) return Promise.reject(new JoinError('not_found'));
    const sample = sampleCard();
    if (!this.get(sample.card.id)) {
      this.put({ ...sample, members: [...sample.members, { cardId: sample.card.id, userId: me.id, seat: 1, role: 'member', name: me.name, color: me.color, joinedAt: Date.now() }] });
    }
    return Promise.resolve(sample.card.id);
  }

  override apply(op: OutboxOp): Promise<void> {
    this.applySync(op);
    if (op.type === 'punch' && op.punch.userId !== DEV_PARTNER.id) {
      const bundle = this.get(op.punch.cardId);
      if (bundle?.members.some((m) => m.userId === DEV_PARTNER.id)) scheduleBot(this, op.punch.cardId, DEV_PARTNER.id, op.punch.slot, op.punch.period);
    }
    return Promise.resolve();
  }

  /** Gizli iş örneği: Elif bir gizli iş ekler (geliştirme ekranından çağrılır). */
  addSecretFromPartner(cardId: string, title: string): void {
    const bundle = this.get(cardId);
    if (!bundle) return;
    const position = bundle.items.length;
    this.put({ ...bundle, items: [...bundle.items, { id: newId(), cardId, position, title, kind: 'secret', authorId: DEV_PARTNER.id }] });
  }
}
