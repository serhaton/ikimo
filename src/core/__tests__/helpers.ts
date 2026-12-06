import type { Card, CardBundle, CompletionRule, Member, MemberRole, Punch } from '../types';

export function makeCard(overrides: Partial<Card> = {}): Card {
  return {
    id: 'c1', kind: 'punch', rule: 'solo', title: 'Kart', theme: 'classic', stamp: 'hole', color: '#F6D55C', slots: 10, reward: '', opensOn: null,
    ownerId: 'u1', maxMembers: 1, archived: false, createdAt: 0, singleDevice: false, demo: false, centerLabel: '', ...overrides,
  };
}

export function makeMember(userId: string, seat: number, role: MemberRole = seat === 0 ? 'owner' : 'member', cardId = 'c1'): Member {
  return { cardId, userId, seat, role, name: userId, color: '#000', joinedAt: seat };
}

export function punch(userId: string, slot: number, at = slot + 1, period = '', cardId = 'c1'): Punch {
  return { cardId, slot, userId, period, note: '', at };
}

export function makeBundle(rule: CompletionRule, users: string[], punches: Punch[] = [], card: Partial<Card> = {}): CardBundle {
  const members = users.map((u, i) => makeMember(u, i, rule === 'approver' && i === 1 ? 'approver' : i === 0 ? 'owner' : 'member', card.id ?? 'c1'));
  return { card: makeCard({ rule, maxMembers: Math.max(1, users.length), ...card }), members, items: [], punches, rewards: [] };
}
