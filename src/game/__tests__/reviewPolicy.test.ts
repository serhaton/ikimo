import { REVIEW_RULE, shouldAskForReview, type ReviewContext } from '../reviewPolicy';

const base: ReviewContext = { completedCards: 1, asked: 0, lastAskedAt: 0, now: 1_000, otherPromptVisible: false, demo: false };

describe('puanlama isteği', () => {
  test('ilk dolan karttan sonra istenir', () => {
    expect(shouldAskForReview(base)).toBe(true);
    expect(shouldAskForReview({ ...base, completedCards: 2 })).toBe(false);
    expect(shouldAskForReview({ ...base, completedCards: 5 })).toBe(true);
  });

  test('başka bir pencereyle aynı anda istenmez', () => {
    expect(shouldAskForReview({ ...base, otherPromptVisible: true })).toBe(false);
  });

  test('demo kart tetiklemez', () => {
    expect(shouldAskForReview({ ...base, demo: true })).toBe(false);
  });

  test('60 günde bir ve en çok üç kez', () => {
    expect(shouldAskForReview({ ...base, completedCards: 5, asked: 1, lastAskedAt: 500 })).toBe(false);
    expect(shouldAskForReview({ ...base, completedCards: 5, asked: 1, lastAskedAt: 0, now: REVIEW_RULE.minGapMs + 1 })).toBe(true);
    expect(shouldAskForReview({ ...base, completedCards: 15, asked: 3, now: Number.MAX_SAFE_INTEGER })).toBe(false);
  });
});
