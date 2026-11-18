import { SCORING } from './constants';
import { LineClearResult, Piece } from './types';

/**
 * Calculates score for simply placing a piece on the board.
 */
export function calculatePlacementPoints(piece: Piece): number {
  return piece.cellCount * SCORING.POINTS_PER_CELL;
}

/**
 * Calculates base points for clearing N simultaneous lines.
 */
export function calculateBaseLinePoints(totalLines: number): number {
  if (totalLines <= 0) return 0;
  if (totalLines < SCORING.LINE_CLEAR_POINTS.length) {
    return SCORING.LINE_CLEAR_POINTS[totalLines];
  }
  // Formula fallback for rare cases >= 9 simultaneous lines
  return ((totalLines * (totalLines + 1)) / 2) * 10;
}

/**
 * Calculates combo bonus points.
 * Combo bonus rewards maintaining consecutive line clears.
 */
export function calculateComboBonus(comboCount: number, linesCleared: number): number {
  if (comboCount <= 0 || linesCleared <= 0) return 0;
  return comboCount * SCORING.COMBO_BASE_MULTIPLIER * linesCleared;
}

/**
 * Computes full line clear result including combo calculation.
 */
export function evaluateLineClear(
  completedRows: number[],
  completedCols: number[],
  _clearedCellsCount: number,
  currentCombo: number
): {
  lineClear: LineClearResult | null;
  newCombo: number;
  totalPoints: number;
} {
  const totalLines = completedRows.length + completedCols.length;

  if (totalLines === 0) {
    return {
      lineClear: null,
      newCombo: 0, // Reset combo streak if no lines cleared
      totalPoints: 0,
    };
  }

  const newCombo = currentCombo + 1;
  const basePoints = calculateBaseLinePoints(totalLines);
  const comboBonus = calculateComboBonus(newCombo, totalLines);
  const totalPoints = basePoints + comboBonus;

  const lineClear: LineClearResult = {
    clearedRows: completedRows,
    clearedCols: completedCols,
    clearedCells: [], // populated with positions by board clear if desired
    totalLines,
    isCombo: newCombo > 1,
    comboCount: newCombo,
    pointsEarned: totalPoints,
  };

  return {
    lineClear,
    newCombo,
    totalPoints,
  };
}
