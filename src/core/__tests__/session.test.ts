import { isNewSession, SESSION_GAP_MS } from '../session';

test('yalnızca uzun aradan sonra öne gelmek yeni oturumdur', () => {
  expect(isNewSession(null, 1_000)).toBe(false);
  expect(isNewSession(1_000, 1_000 + SESSION_GAP_MS - 1)).toBe(false);
  expect(isNewSession(1_000, 1_000 + SESSION_GAP_MS)).toBe(true);
});
