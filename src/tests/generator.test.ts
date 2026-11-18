import { describe, it, expect } from 'vitest';
import { createEmptyBoard, canPieceFitAnywhere } from '../core/board';
import { generatePieceBatch, getFittingShapes } from '../core/generator';
import { Cell } from '../core/types';

describe('Piece Batch Generator & Anti-Dead-End Guarantee', () => {
  it('always generates exactly 3 distinct piece instances in a batch', () => {
    const board = createEmptyBoard();
    const batch = generatePieceBatch(board);

    expect(batch.length).toBe(3);
    expect(batch[0]).not.toBeNull();
    expect(batch[1]).not.toBeNull();
    expect(batch[2]).not.toBeNull();

    // Unique instance ids
    const ids = new Set(batch.map((p) => p?.instanceId));
    expect(ids.size).toBe(3);
  });

  it('guarantees at least one placeable piece if board has open space', () => {
    const board = createEmptyBoard();
    const dummyCell: Cell = {
      color: 'cyan',
      shapeId: 'single_1x1',
      pieceInstanceId: 'id',
      placedAt: 1,
    };

    // Fill almost the entire board, leaving only a 2x2 hole in the corner
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        if (r >= 6 && c >= 6) continue; // 2x2 empty space at (6,6)
        board[r][c] = dummyCell;
      }
    }

    const fitting = getFittingShapes(board);
    expect(fitting.length).toBeGreaterThan(0);

    // Over 50 random batch generations, verify every batch contains at least 1 piece that can fit
    for (let test = 0; test < 50; test++) {
      const batch = generatePieceBatch(board, { ensurePlayable: true });
      const hasPlaceable = batch.some((piece) => piece && canPieceFitAnywhere(board, piece));
      expect(hasPlaceable).toBe(true);
    }
  });
});
