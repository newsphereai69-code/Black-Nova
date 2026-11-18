import { describe, it, expect, beforeEach } from 'vitest';
import {
  clearCompletedLines,
  createEmptyBoard,
  findCompletedLines,
  canPlacePiece,
  hasAnyValidMove,
} from '../core/board';
import { executeMove, initGameState } from '../core/gameEngine';
import { createPieceInstance, generatePieceBatch } from '../core/generator';
import { getShapeById } from '../core/shapes';
import { loadSavedGameState, saveGameState, saveHighScore, loadHighScore } from '../core/storage';
import { calculateComboBonus } from '../core/scoring';
import { Cell, GameState } from '../core/types';

describe('QA Edge Cases — BLOCK NOVA', () => {
  let mockStorage: Record<string, string> = {};

  beforeEach(() => {
    mockStorage = {};
    (globalThis as unknown as { window: { localStorage: unknown } }).window = {
      localStorage: {
        getItem: (key: string) => mockStorage[key] || null,
        setItem: (key: string, value: string) => {
          mockStorage[key] = value;
        },
        removeItem: (key: string) => {
          delete mockStorage[key];
        },
        clear: () => {
          mockStorage = {};
        },
      },
    };
  });

  describe('1. Complex Collision & Boundary Detection', () => {
    it('validates irregular polyomino shapes (T, Z, Corner, Cross) with interior empty cells', () => {
      const board = createEmptyBoard();
      const cross = createPieceInstance(getShapeById('cross_3x3')!);
      const tShape = createPieceInstance(getShapeById('t_shape_up')!);

      // Cross has empty corners: (0,0), (0,2), (2,0), (2,2) are 0
      // Place an obstacle at (0, 0)
      board[0][0] = {
        color: 'cyan',
        shapeId: 'single_1x1',
        pieceInstanceId: 'obs',
        placedAt: 1,
      };

      // Cross placed at (0, 0) should still be VALID because its (0,0) matrix cell is 0!
      expect(canPlacePiece(board, cross, { row: 0, col: 0 })).toBe(true);

      // But if obstacle is at center of cross: (1, 1), it should COLLIDE
      board[1][1] = {
        color: 'cyan',
        shapeId: 'single_1x1',
        pieceInstanceId: 'obs_center',
        placedAt: 1,
      };
      expect(canPlacePiece(board, cross, { row: 0, col: 0 })).toBe(false);

      // T-shape (3x2, top has (0,0)=0, (0,1)=1, (0,2)=0; bottom has (1,0)=1, (1,1)=1, (1,2)=1)
      expect(canPlacePiece(board, tShape, { row: 3, col: 3 })).toBe(true);
      // Place near right boundary: col 6 + width 3 = 9 -> OUT OF BOUNDS
      expect(canPlacePiece(board, tShape, { row: 3, col: 6 })).toBe(false);
    });
  });

  describe('2. Multi-Line Clears & Simultaneous Cross Intersections', () => {
    it('handles 2 rows AND 2 columns clearing simultaneously with 4 intersections', () => {
      const board = createEmptyBoard();
      const cell: Cell = {
        color: 'violet',
        shapeId: 'test',
        pieceInstanceId: 'id',
        placedAt: 1,
      };

      // Fill rows 1 & 2
      for (let c = 0; c < 8; c++) {
        board[1][c] = cell;
        board[2][c] = cell;
      }
      // Fill cols 3 & 4
      for (let r = 0; r < 8; r++) {
        board[r][3] = cell;
        board[r][4] = cell;
      }

      const { completedRows, completedCols } = findCompletedLines(board);
      expect(completedRows).toEqual([1, 2]);
      expect(completedCols).toEqual([3, 4]);

      const { newBoard, clearedCells } = clearCompletedLines(board, completedRows, completedCols);

      // Total unique cells: 8 * 2 + 8 * 2 - 4 (the 4 intersections: (1,3), (1,4), (2,3), (2,4)) = 28 cells
      expect(clearedCells.length).toBe(28);

      // Verify all cleared positions are null
      for (const pos of clearedCells) {
        expect(newBoard[pos.row][pos.col]).toBeNull();
      }
    });
  });

  describe('3. Combo Scoring & Streaks', () => {
    it('accurately accumulates multi-move combo streak and resets on non-clearing move', () => {
      let state = initGameState({}, false);
      const single = createPieceInstance(getShapeById('single_1x1')!);

      // Prepare board where row 0 has only (0, 0) empty
      const dummyCell: Cell = {
        color: 'emerald',
        shapeId: 'single_1x1',
        pieceInstanceId: 'd',
        placedAt: 1,
      };
      for (let c = 1; c < 8; c++) state.board[0][c] = dummyCell;
      for (let c = 1; c < 8; c++) state.board[1][c] = dummyCell;

      state.currentBatch = [single, single, single];

      // Move 1: Places single at (0, 0) -> clears row 0! (Combo = 1)
      const res1 = executeMove(state, 0, { row: 0, col: 0 }, { enableFairPieceGeneration: false });
      expect(res1.moveResult.comboCount).toBe(1);
      expect(res1.nextState.comboCount).toBe(1);
      expect(res1.moveResult.lineClear?.totalLines).toBe(1);

      // Move 2: Places single at (1, 0) -> clears row 1! (Combo = 2)
      const res2 = executeMove(res1.nextState, 1, { row: 1, col: 0 }, { enableFairPieceGeneration: false });
      expect(res2.moveResult.comboCount).toBe(2);
      expect(res2.nextState.comboCount).toBe(2);
      expect(res2.moveResult.lineClear?.isCombo).toBe(true);

      // Verify combo bonus calculation: combo 2, 1 line = 2 * 15 * 1 = 30 pts bonus
      expect(calculateComboBonus(2, 1)).toBe(30);

      // Move 3: Places single at (5, 5) -> does not clear any line -> Combo resets to 0!
      const res3 = executeMove(res2.nextState, 2, { row: 5, col: 5 }, { enableFairPieceGeneration: false });
      expect(res3.moveResult.comboCount).toBe(0);
      expect(res3.nextState.comboCount).toBe(0);
      expect(res3.moveResult.lineClear).toBeNull();
    });
  });

  describe('4. Game Over Logic With Partial Batches', () => {
    it('does NOT trigger game over if at least one remaining piece in batch is placeable', () => {
      const board = createEmptyBoard();
      const dot = createPieceInstance(getShapeById('single_1x1')!);
      const giant = createPieceInstance(getShapeById('square_3x3')!);

      // Only one cell is empty at (0, 0)
      const fullCell: Cell = {
        color: 'crimson',
        shapeId: 'single_1x1',
        pieceInstanceId: 'f',
        placedAt: 1,
      };
      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          if (r === 0 && c === 0) continue;
          board[r][c] = fullCell;
        }
      }

      // Batch has giant (cannot fit) and dot (can fit)
      expect(hasAnyValidMove(board, [giant, dot, null])).toBe(true);

      // If dot is used, only giant remains
      dot.used = true;
      expect(hasAnyValidMove(board, [giant, dot, null])).toBe(false);
    });
  });

  describe('5. High Board Density & Anti-Dead-End Batch Generation', () => {
    it('guarantees 1x1 dot generation when board has only single isolated empty cells', () => {
      const board = createEmptyBoard();
      const blocker: Cell = {
        color: 'amber',
        shapeId: 'single_1x1',
        pieceInstanceId: 'b',
        placedAt: 1,
      };

      // Fill board in checkerboard pattern with 1x1 gaps
      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          if ((r + c) % 2 === 0) board[r][c] = blocker;
        }
      }

      // Under checkerboard, no piece larger than 1x1 can fit
      for (let i = 0; i < 50; i++) {
        const batch = generatePieceBatch(board, { ensurePlayable: true });
        const canFit = batch.some((p) => p && !p.used && canPlacePiece(board, p, { row: 0, col: 1 }));
        expect(canFit).toBe(true);
      }
    });
  });

  describe('6. Storage & State Recovery Resilience', () => {
    it('safely handles corrupted, truncated, or malformed board state in localStorage', () => {
      // 1. Missing rows
      mockStorage['block_nova_game_state_v1'] = JSON.stringify({
        board: [[null]],
        currentBatch: [null, null, null],
        score: 100,
      });
      expect(loadSavedGameState()).toBeNull();

      // 2. Corrupted row (not an array of 8)
      const badBoard = Array.from({ length: 8 }, () => Array.from({ length: 7 }, () => null));
      mockStorage['block_nova_game_state_v1'] = JSON.stringify({
        board: badBoard,
        currentBatch: [null, null, null],
        score: 100,
      });
      expect(loadSavedGameState()).toBeNull();

      // 3. Batch length not 3
      const goodBoard = Array.from({ length: 8 }, () => Array.from({ length: 8 }, () => null));
      mockStorage['block_nova_game_state_v1'] = JSON.stringify({
        board: goodBoard,
        currentBatch: [null],
        score: 100,
      });
      expect(loadSavedGameState()).toBeNull();

      // 4. Non-JSON string
      mockStorage['block_nova_game_state_v1'] = '{bad-json';
      expect(loadSavedGameState()).toBeNull();
    });

    it('preserves all-time high score when resetting or saving a game with lower score', () => {
      saveHighScore(1200);
      expect(loadHighScore()).toBe(1200);

      // Save a game with lower score
      const board = createEmptyBoard();
      const state: GameState = {
        board,
        currentBatch: generatePieceBatch(board),
        score: 450,
        highScore: 1200,
        comboCount: 0,
        maxCombo: 0,
        totalPiecesPlaced: 3,
        totalLinesCleared: 0,
        isGameOver: false,
        createdAt: 1,
        lastUpdatedAt: 1,
      };
      saveGameState(state);
      expect(loadHighScore()).toBe(1200);

      // Beating high score updates it immediately
      saveHighScore(1850);
      expect(loadHighScore()).toBe(1850);
    });
  });
});
