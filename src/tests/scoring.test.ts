import { describe, it, expect } from 'vitest';
import {
  calculateBaseLinePoints,
  calculateComboBonus,
  calculatePlacementPoints,
  evaluateLineClear,
} from '../core/scoring';
import { createPieceInstance } from '../core/generator';
import { SHAPES } from '../core/shapes';

describe('Scoring Core', () => {
  it('awards points equal to cell count on placement', () => {
    const single = createPieceInstance(SHAPES.find((s) => s.id === 'single_1x1')!);
    const square = createPieceInstance(SHAPES.find((s) => s.id === 'square_2x2')!);
    const bigSquare = createPieceInstance(SHAPES.find((s) => s.id === 'square_3x3')!);

    expect(calculatePlacementPoints(single)).toBe(1);
    expect(calculatePlacementPoints(square)).toBe(4);
    expect(calculatePlacementPoints(bigSquare)).toBe(9);
  });

  it('calculates multi-line clear rewards', () => {
    expect(calculateBaseLinePoints(0)).toBe(0);
    expect(calculateBaseLinePoints(1)).toBe(10);
    expect(calculateBaseLinePoints(2)).toBe(30);
    expect(calculateBaseLinePoints(3)).toBe(60);
    expect(calculateBaseLinePoints(4)).toBe(100);
  });

  it('calculates combo bonus rewards', () => {
    // 0 combo = 0 bonus
    expect(calculateComboBonus(0, 1)).toBe(0);
    // combo 1, 1 line: 1 * 15 * 1 = 15
    expect(calculateComboBonus(1, 1)).toBe(15);
    // combo 2, 2 lines: 2 * 15 * 2 = 60
    expect(calculateComboBonus(2, 2)).toBe(60);
  });

  it('resets combo when no lines are cleared', () => {
    const res = evaluateLineClear([], [], 0, 3);
    expect(res.newCombo).toBe(0);
    expect(res.totalPoints).toBe(0);
    expect(res.lineClear).toBeNull();
  });

  it('increments combo when lines are cleared', () => {
    const res = evaluateLineClear([1], [], 8, 2);
    expect(res.newCombo).toBe(3);
    expect(res.lineClear?.isCombo).toBe(true);
    // base (10) + combo bonus (3 * 15 * 1 = 45) = 55
    expect(res.totalPoints).toBe(55);
  });
});
