import { generateInviteCode, INVITE_ALPHABET, inviteUrl, normalizeInviteCode, parentGateQuestion, parseInviteUrl } from '../invite';

describe('davet kodu', () => {
  test('8 karakter, karışan harf yok, her bayt eşit olasılıklı harfe düşer', () => {
    for (const forbidden of ['0', 'O', '1', 'I']) expect(INVITE_ALPHABET).not.toContain(forbidden);
    expect(INVITE_ALPHABET).toHaveLength(32);
    for (let b = 0; b < 256; b += 7) expect(generateInviteCode(Array.from({ length: 8 }, (_, i) => (b + i * 31) % 256))).toMatch(/^[2-9A-HJ-NP-Z]{8}$/);
    expect(generateInviteCode([0, 31, 32, 255, 1, 2, 3, 4])).toBe('2Z2Z3456');
    expect(() => generateInviteCode([1, 2, 3])).toThrow();
  });

  test('yazılan kod toparlanır; geçersiz kod reddedilir', () => {
    expect(normalizeInviteCode(' k7m2-pq4x ')).toBe('K7M2PQ4X');
    expect(normalizeInviteCode('K7M2PQ4')).toBeNull();
    expect(normalizeInviteCode('K7M2PQ40')).toBeNull();
    expect(normalizeInviteCode('K7M2PQ4O')).toBeNull();
  });

  test('bağlantıdan kod okunur', () => {
    expect(inviteUrl('https://ikimo-app.com', 'K7M2PQ4X')).toBe('https://ikimo-app.com/k/?c=K7M2PQ4X');
    expect(parseInviteUrl('https://ikimo-app.com/k/?c=K7M2PQ4X')).toBe('K7M2PQ4X');
    // Eski alan adıyla paylaşılmış davetler de çözülür.
    expect(parseInviteUrl('https://serhaton.com/ikimo/k/?c=K7M2PQ4X')).toBe('K7M2PQ4X');
    expect(parseInviteUrl('ikimo://k/K7M2PQ4X')).toBe('K7M2PQ4X');
    expect(parseInviteUrl('/k?c=k7m2pq4x')).toBe('K7M2PQ4X');
    expect(parseInviteUrl('https://ikimo-app.com/tr/')).toBeNull();
  });

  test('ebeveyn kapısı iki basamaklı toplama sorar', () => {
    const q = parentGateQuestion(() => 0.5);
    expect(q.a).toBeGreaterThanOrEqual(10);
    expect(q.b).toBeLessThan(100);
    expect(q.answer).toBe(q.a + q.b);
  });
});
