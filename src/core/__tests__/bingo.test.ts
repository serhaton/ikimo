import { BINGO_LINES, bingoLines, completesNewLine } from '../bingo';

describe('bingo satırları', () => {
  test('12 çizgi var: 5 satır, 5 sütun, 2 çapraz', () => {
    expect(BINGO_LINES).toHaveLength(12);
    expect(BINGO_LINES.every((line) => line.length === 5)).toBe(true);
  });

  test('satır, sütun ve çapraz tanınır', () => {
    expect(bingoLines(new Set([0, 1, 2, 3, 4]))).toEqual([[0, 1, 2, 3, 4]]);
    expect(bingoLines(new Set([1, 6, 11, 16, 21]))).toEqual([[1, 6, 11, 16, 21]]);
    expect(bingoLines(new Set([0, 6, 18, 24]))).toEqual([[0, 6, 12, 18, 24]]);
    expect(bingoLines(new Set([4, 8, 16, 20]))).toEqual([[4, 8, 12, 16, 20]]);
  });

  test('ortası bedava: orta satır dört kareyle tamamlanır', () => {
    expect(bingoLines(new Set([10, 11, 13, 14]))).toHaveLength(1);
    expect(bingoLines(new Set([10, 11, 13]))).toHaveLength(0);
  });

  test('yeni çizgi yalnızca son kareyle tamamlanır', () => {
    const marked = new Set([0, 1, 2, 3]);
    expect(completesNewLine(marked, 4)).toBe(true);
    expect(completesNewLine(marked, 5)).toBe(false);
    expect(completesNewLine(new Set([0, 1, 2, 3, 4]), 4)).toBe(false);
  });

  test('bir kare iki çizgiyi birden tamamlayabilir', () => {
    const marked = new Set([0, 1, 2, 3, 9, 14, 19, 24]);
    expect(bingoLines(new Set(marked).add(4))).toHaveLength(2);
  });
});
