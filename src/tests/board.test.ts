import { describe, it, expect } from 'vitest';
import {
  canPieceFitAnywhere,
  canPlacePiece,
  clearCompletedLines,
  cloneBoard,
  createEmptyBoard,
  findCompletedLines,
  hasAnyValidMove,
  placePiece,
  validatePlacement,
} from '../core/board';
import { createPieceInstance } from '../core/generator';
import { SHAPES } from '../core/shapes';
import { Cell } from '../core/types';

describe('Board Core Engine', () => {
  it('creates an empty 8x8 board', () => {
    const board = createEmptyBoard();
    expect(board.length).toBe(8);
    expect(board[0].length).toBe(8);
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        expect(board[r][c]).toBeNull();
      }
    }
  });

  it('correctly clones a board without mutating the original', () => {
    const board = createEmptyBoard();
    const cloned = cloneBoard(board);
    cloned[0][0] = {
      color: 'cyan',
      shapeId: 'single_1x1',
      pieceInstanceId: 'test_id',
      placedAt: Date.now(),
    };
    expect(board[0][0]).toBeNull();
    expect(cloned[0][0]).not.toBeNull();
  });

  it('validates bounds when placing a piece', () => {
    const board = createEmptyBoard();
    const square = createPieceInstance(SHAPES.find((s) => s.id === 'square_2x2')!);

    // Valid placement
    expect(canPlacePiece(board, square, { row: 0, col: 0 })).toBe(true);
    expect(canPlacePiece(board, square, { row: 6, col: 6 })).toBe(true);

    // Out of bounds
    expect(canPlacePiece(board, square, { row: 7, col: 7 })).toBe(false);
    expect(canPlacePiece(board, square, { row: -1, col: 0 })).toBe(false);
    expect(canPlacePiece(board, square, { row: 0, col: 7 })).toBe(false);

    const valResult = validatePlacement(board, square, { row: 7, col: 7 });
    expect(valResult.isValid).toBe(false);
    expect(valResult.reason).toBe('OUT_OF_BOUNDS');
  });

  it('prevents collision on occupied cells', () => {
    const board = createEmptyBoard();
    const single = createPieceInstance(SHAPES.find((s) => s.id === 'single_1x1')!);
    const square = createPieceInstance(SHAPES.find((s) => s.id === 'square_2x2')!);

    const { newBoard } = placePiece(board, single, { row: 1, col: 1 });
    expect(newBoard[1][1]).not.toBeNull();

    // Trying to place square covering (1, 1) should collide
    const collisionResult = validatePlacement(newBoard, square, { row: 0, col: 0 });
    expect(collisionResult.isValid).toBe(false);
    expect(collisionResult.reason).toBe('COLLISION');

    // Placing square elsewhere should succeed
    expect(canPlacePiece(newBoard, square, { row: 3, col: 3 })).toBe(true);
  });

  it('prevents placement of already used piece', () => {
    const board = createEmptyBoard();
    const single = createPieceInstance(SHAPES.find((s) => s.id === 'single_1x1')!);
    single.used = true;

    const valResult = validatePlacement(board, single, { row: 0, col: 0 });
    expect(valResult.isValid).toBe(false);
    expect(valResult.reason).toBe('PIECE_ALREADY_USED');
  });

  it('detects completed rows and columns correctly', () => {
    const board = createEmptyBoard();
    const dummyCell: Cell = {
      color: 'cyan',
      shapeId: 'single_1x1',
      pieceInstanceId: 'id',
      placedAt: 100,
    };

    // Fill row 2
    for (let c = 0; c < 8; c++) {
      board[2][c] = dummyCell;
    }

    // Fill column 5
    for (let r = 0; r < 8; r++) {
      board[r][5] = dummyCell;
    }

    const { completedRows, completedCols } = findCompletedLines(board);
    expect(completedRows).toEqual([2]);
    expect(completedCols).toEqual([5]);
  });

  it('simultaneously clears completed rows and columns, handling intersection cells cleanly', () => {
    const board = createEmptyBoard();
    const dummyCell: Cell = {
      color: 'amber',
      shapeId: 'test',
      pieceInstanceId: 'id',
      placedAt: 100,
    };

    // Fill row 3 and col 4
    for (let c = 0; c < 8; c++) board[3][c] = dummyCell;
    for (let r = 0; r < 8; r++) board[r][4] = dummyCell;

    const { completedRows, completedCols } = findCompletedLines(board);
    const { newBoard, clearedCells } = clearCompletedLines(board, completedRows, completedCols);

    // Row 3 and Col 4 should be empty
    for (let c = 0; c < 8; c++) expect(newBoard[3][c]).toBeNull();
    for (let r = 0; r < 8; r++) expect(newBoard[r][4]).toBeNull();

    // 8 + 8 - 1 (intersection at 3,4) = 15 cells cleared
    expect(clearedCells.length).toBe(15);
  });

  it('detects when a piece can and cannot fit anywhere on the board', () => {
    const board = createEmptyBoard();
    const dot = createPieceInstance(SHAPES.find((s) => s.id === 'single_1x1')!);
    const bigSquare = createPieceInstance(SHAPES.find((s) => s.id === 'square_3x3')!);

    expect(canPieceFitAnywhere(board, dot)).toBe(true);
    expect(canPieceFitAnywhere(board, bigSquare)).toBe(true);

    // Fill every cell on board
    const fullBoard = board.map((row) =>
      row.map(() => ({
        color: 'crimson' as const,
        shapeId: 'single_1x1',
        pieceInstanceId: 'id',
        placedAt: 1,
      }))
    );

    expect(canPieceFitAnywhere(fullBoard, dot)).toBe(false);
    expect(canPieceFitAnywhere(fullBoard, bigSquare)).toBe(false);
    expect(hasAnyValidMove(fullBoard, [dot, bigSquare])).toBe(false);
  });
});
