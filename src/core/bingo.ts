/** Bingo: 5×5 ızgara, ortası bedava. Satır, sütun ya da çapraz dolunca bingo. */
import { BINGO_FREE_SLOT, BINGO_SIZE } from './types';

const range = Array.from({ length: BINGO_SIZE }, (_, i) => i);

/** 12 çizgi: 5 satır, 5 sütun, 2 çapraz. */
export const BINGO_LINES: readonly (readonly number[])[] = [
  ...range.map((r) => range.map((c) => r * BINGO_SIZE + c)),
  ...range.map((c) => range.map((r) => r * BINGO_SIZE + c)),
  range.map((i) => i * BINGO_SIZE + i),
  range.map((i) => i * BINGO_SIZE + (BINGO_SIZE - 1 - i)),
];

/** İşaretli kareler kümesinden (orta her zaman sayılır) tamamlanan çizgiler. */
export function bingoLines(marked: ReadonlySet<number>): number[][] {
  const has = (slot: number) => slot === BINGO_FREE_SLOT || marked.has(slot);
  return BINGO_LINES.filter((line) => line.every(has)).map((line) => [...line]);
}

/** Dolu karelerden (kartın ilerlemesinden) tamamlanan çizgi sayısı. */
export function lineCount(slots: readonly { slot: number; state: string }[]): number {
  return bingoLines(new Set(slots.filter((s) => s.state === 'full').map((s) => s.slot))).length;
}

/** Bu kareyi işaretlemek yeni bir bingo yapar mı? (Kutlama yalnızca yeni çizgide çalar.) */
export function completesNewLine(marked: ReadonlySet<number>, slot: number): boolean {
  if (marked.has(slot) || slot === BINGO_FREE_SLOT) return false;
  const after = new Set(marked).add(slot);
  return bingoLines(after).length > bingoLines(marked).length;
}
