import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  executeMove,
  initGameState,
  isBatchExhausted,
  restartGame,
} from '../core/gameEngine';
import { createPieceInstance } from '../core/generator';
import { SHAPES } from '../core/shapes';
import { GameEvent, GameState } from '../core/types';

describe('Game Engine State Machine & Lifecycle', () => {
  beforeEach(() => {
    let mockStorage: Record<string, string> = {};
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

  it('initializes a fresh game with 3 batch pieces and empty board', () => {
    const state = initGameState({}, false);
    expect(state.score).toBe(0);
    expect(state.comboCount).toBe(0);
    expect(state.isGameOver).toBe(false);
    expect(state.currentBatch.length).toBe(3);
    expect(state.board.length).toBe(8);
    expect(isBatchExhausted(state.currentBatch)).toBe(false);
  });

  it('executes a valid move and updates score and piece status', () => {
    const state = initGameState({}, false);
    const piece = state.currentBatch[0];
    expect(piece).not.toBeNull();

    const { nextState, moveResult } = executeMove(state, 0, { row: 0, col: 0 });

    expect(moveResult.placementScore).toBe(piece!.cellCount);
    expect(nextState.score).toBe(piece!.cellCount);
    expect(nextState.totalPiecesPlaced).toBe(1);
    expect(nextState.currentBatch[0]?.used).toBe(true);
  });

  it('generates a new 3-piece batch when current batch is exhausted', () => {
    let state = initGameState({}, false);

    // Place piece 0
    let res = executeMove(state, 0, { row: 0, col: 0 });
    state = res.nextState;
    expect(res.moveResult.batchExhausted).toBe(false);

    // Place piece 1
    res = executeMove(state, 1, { row: 4, col: 0 });
    state = res.nextState;
    expect(res.moveResult.batchExhausted).toBe(false);

    // Place piece 2
    res = executeMove(state, 2, { row: 4, col: 4 });
    state = res.nextState;

    // After 3rd piece, batch should be refreshed with 3 new unused pieces
    expect(res.moveResult.batchExhausted).toBe(true);
    expect(state.currentBatch.every((p) => p !== null && !p.used)).toBe(true);
  });

  it('emits lifecycle events on move and clear', () => {
    const events: GameEvent[] = [];
    const eventHandler = vi.fn((e: GameEvent) => events.push(e));

    const state = initGameState({ onEvent: eventHandler }, false);

    // Initial events: GAME_RESET and NEW_BATCH
    expect(events.some((e) => e.type === 'NEW_BATCH')).toBe(true);

    executeMove(state, 0, { row: 0, col: 0 }, { onEvent: eventHandler });
    expect(events.some((e) => e.type === 'PIECE_PLACED')).toBe(true);
  });

  it('detects game over when no remaining pieces can fit', () => {
    const single = createPieceInstance(SHAPES.find((s) => s.id === 'single_1x1')!);
    const bigSquare = createPieceInstance(SHAPES.find((s) => s.id === 'square_3x3')!);

    const dummyCell = {
      color: 'cyan' as const,
      shapeId: 'single_1x1',
      pieceInstanceId: 'id',
      placedAt: 1,
    };

    // Board where every row and col has at least 2 empty cells, preventing any row/col clears
    // but without any 3x3 open areas
    const board = Array.from({ length: 8 }, (_, r) =>
      Array.from({ length: 8 }, (_, c) => {
        // Keep diagonals empty, so no row or col is complete
        if (r === c || (r + 1) % 8 === c) {
          return null;
        }
        return dummyCell;
      })
    );

    const gameOverEvents: GameEvent[] = [];
    const state: GameState = {
      board,
      currentBatch: [single, bigSquare, null],
      score: 100,
      highScore: 100,
      comboCount: 0,
      maxCombo: 0,
      totalPiecesPlaced: 10,
      totalLinesCleared: 0,
      isGameOver: false,
      createdAt: 1,
      lastUpdatedAt: 1,
    };

    // Placing single at (0, 0) does not clear any lines, leaving only small isolated empty cells
    const { nextState } = executeMove(state, 0, { row: 0, col: 0 }, {
      onEvent: (e) => gameOverEvents.push(e),
      enableFairPieceGeneration: false,
    });

    // The remaining piece in batch is bigSquare (3x3), which cannot fit in any open space
    expect(nextState.isGameOver).toBe(true);
    expect(gameOverEvents.some((e) => e.type === 'GAME_OVER')).toBe(true);
  });

  it('resets the game cleanly on restart', () => {
    const state = initGameState({}, false);
    const { nextState } = executeMove(state, 0, { row: 0, col: 0 });
    expect(nextState.score).toBeGreaterThan(0);

    const restarted = restartGame();
    expect(restarted.score).toBe(0);
    expect(restarted.totalPiecesPlaced).toBe(0);
    expect(restarted.board.every((row) => row.every((c) => c === null))).toBe(true);
  });
});
