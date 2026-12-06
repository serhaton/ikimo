import { generateInviteCode, INVITE_ALPHABET, inviteUrl, normalizeInviteCode, parentGateQuestion, parseInviteUrl } from '../invite';

describe('davet kodu', () => {
  test('6 karakter, karışan harf yok', () => {
    for (const forbidden of ['0', 'O', '1', 'I']) expect(INVITE_ALPHABET).not.toContain(forbidden);
    let seed = 7;
    const random = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
    for (let i = 0; i < 200; i++) expect(generateInviteCode(random)).toMatch(/^[2-9A-HJ-NP-Z]{6}$/);
  });

  test('yazılan kod toparlanır; geçersiz kod reddedilir', () => {
    expect(normalizeInviteCode(' k7m-2pq ')).toBe('K7M2PQ');
    expect(normalizeInviteCode('K7M2P')).toBeNull();
    expect(normalizeInviteCode('K7M2P0')).toBeNull();
    expect(normalizeInviteCode('K7M2PO')).toBeNull();
  });

  test('bağlantıdan kod okunur', () => {
    expect(inviteUrl('https://serhaton.com/ikimo', 'K7M2PQ')).toBe('https://serhaton.com/ikimo/k/?c=K7M2PQ');
    expect(parseInviteUrl('https://serhaton.com/ikimo/k/?c=K7M2PQ')).toBe('K7M2PQ');
    expect(parseInviteUrl('ikimo://k/K7M2PQ')).toBe('K7M2PQ');
    expect(parseInviteUrl('/k?c=k7m2pq')).toBe('K7M2PQ');
    expect(parseInviteUrl('https://serhaton.com/ikimo/tr/')).toBeNull();
  });

  test('ebeveyn kapısı iki basamaklı toplama sorar', () => {
    const q = parentGateQuestion(() => 0.5);
    expect(q.a).toBeGreaterThanOrEqual(10);
    expect(q.b).toBeLessThan(100);
    expect(q.answer).toBe(q.a + q.b);
  });
});
