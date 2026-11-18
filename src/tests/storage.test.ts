import { describe, it, expect, beforeEach } from 'vitest';
import {
  clearSavedGameState,
  loadHighScore,
  loadSavedGameState,
  saveGameState,
  saveHighScore,
} from '../core/storage';
import { createEmptyBoard } from '../core/board';
import { generatePieceBatch } from '../core/generator';
import { GameState } from '../core/types';

describe('Storage & Persistence', () => {
  let mockStorage: Record<string, string> = {};

  beforeEach(() => {
    mockStorage = {};
    // Polyfill window.localStorage for test environment
    const storageMock = {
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
    };

    (globalThis as unknown as { window: { localStorage: typeof storageMock } }).window = {
      localStorage: storageMock,
    };
  });

  it('persists and updates high score correctly', () => {
    expect(loadHighScore()).toBe(0);
    saveHighScore(150);
    expect(loadHighScore()).toBe(150);

    // Saving lower score should not overwrite high score
    saveHighScore(80);
    expect(loadHighScore()).toBe(150);

    // Saving higher score updates it
    saveHighScore(320);
    expect(loadHighScore()).toBe(320);
  });

  it('saves and restores active game state', () => {
    const board = createEmptyBoard();
    const batch = generatePieceBatch(board);
    const state: GameState = {
      board,
      currentBatch: batch,
      score: 250,
      highScore: 500,
      comboCount: 2,
      maxCombo: 3,
      totalPiecesPlaced: 12,
      totalLinesCleared: 4,
      isGameOver: false,
      createdAt: 1000,
      lastUpdatedAt: 2000,
    };

    saveGameState(state);
    const restored = loadSavedGameState();
    expect(restored).not.toBeNull();
    expect(restored?.score).toBe(250);
    expect(restored?.comboCount).toBe(2);
    expect(restored?.totalPiecesPlaced).toBe(12);

    clearSavedGameState();
    expect(loadSavedGameState()).toBeNull();
  });

  it('does not restore game if it was marked isGameOver', () => {
    const board = createEmptyBoard();
    const batch = generatePieceBatch(board);
    const state: GameState = {
      board,
      currentBatch: batch,
      score: 100,
      highScore: 100,
      comboCount: 0,
      maxCombo: 1,
      totalPiecesPlaced: 5,
      totalLinesCleared: 1,
      isGameOver: true,
      createdAt: 100,
      lastUpdatedAt: 200,
    };

    saveGameState(state);
    expect(loadSavedGameState()).toBeNull();
  });
});
