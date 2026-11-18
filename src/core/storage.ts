import { STORAGE_KEYS } from './constants';
import { GameState, GameStats } from './types';

function isStorageAvailable(): boolean {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return false;
    }
    const testKey = '__storage_test__';
    window.localStorage.setItem(testKey, '1');
    window.localStorage.removeItem(testKey);
    return true;
  } catch {
    return false;
  }
}

/**
 * Loads high score from persistent storage.
 */
export function loadHighScore(): number {
  if (!isStorageAvailable()) return 0;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.HIGH_SCORE);
    if (!raw) return 0;
    const parsed = parseInt(raw, 10);
    return Number.isFinite(parsed) ? Math.max(0, parsed) : 0;
  } catch (error) {
    console.warn('Failed to load high score from localStorage:', error);
    return 0;
  }
}

/**
 * Saves high score to persistent storage if higher than existing.
 */
export function saveHighScore(score: number): number {
  const current = loadHighScore();
  const newHigh = Math.max(current, score);
  if (!isStorageAvailable()) return newHigh;
  try {
    window.localStorage.setItem(STORAGE_KEYS.HIGH_SCORE, newHigh.toString());
  } catch (error) {
    console.warn('Failed to save high score to localStorage:', error);
  }
  return newHigh;
}

/**
 * Saves current active game state for later resumption.
 */
export function saveGameState(state: GameState): void {
  if (!isStorageAvailable()) return;
  try {
    if (state.isGameOver) {
      // If the game ended, clear the active saved state so next launch starts fresh
      window.localStorage.removeItem(STORAGE_KEYS.GAME_STATE);
    } else {
      window.localStorage.setItem(STORAGE_KEYS.GAME_STATE, JSON.stringify(state));
    }
    // Always persist high score
    saveHighScore(state.score);
  } catch (error) {
    console.warn('Failed to save game state to localStorage:', error);
  }
}

/**
 * Loads previously saved active game state if available and not game over.
 */
export function loadSavedGameState(): GameState | null {
  if (!isStorageAvailable()) return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.GAME_STATE);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as GameState;

    // Validate essential structure
    if (
      !parsed ||
      !Array.isArray(parsed.board) ||
      parsed.board.length !== 8 ||
      !parsed.board.every((row) => Array.isArray(row) && row.length === 8) ||
      !Array.isArray(parsed.currentBatch) ||
      parsed.currentBatch.length !== 3 ||
      typeof parsed.score !== 'number' ||
      parsed.isGameOver
    ) {
      return null;
    }

    // Refresh high score in case localStorage high score is higher
    parsed.highScore = Math.max(parsed.highScore || 0, loadHighScore());

    return parsed;
  } catch (error) {
    console.warn('Failed to load saved game state from localStorage:', error);
    return null;
  }
}

/**
 * Clears saved game state (e.g. on new game or reset).
 */
export function clearSavedGameState(): void {
  if (!isStorageAvailable()) return;
  try {
    window.localStorage.removeItem(STORAGE_KEYS.GAME_STATE);
  } catch (error) {
    console.warn('Failed to clear saved game state from localStorage:', error);
  }
}

/**
 * Load lifetime player statistics.
 */
export function loadLifetimeStats(): GameStats {
  const defaultStats: GameStats = {
    score: 0,
    highScore: loadHighScore(),
    totalPiecesPlaced: 0,
    totalLinesCleared: 0,
    maxCombo: 0,
  };

  if (!isStorageAvailable()) return defaultStats;

  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.STATS);
    if (!raw) return defaultStats;
    const parsed = JSON.parse(raw) as Partial<GameStats>;
    return {
      ...defaultStats,
      ...parsed,
      highScore: Math.max(defaultStats.highScore, parsed.highScore || 0),
    };
  } catch {
    return defaultStats;
  }
}

/**
 * Record stats from a finished game.
 */
export function updateLifetimeStats(state: GameState): GameStats {
  const current = loadLifetimeStats();
  const updated: GameStats = {
    score: state.score,
    highScore: Math.max(current.highScore, state.score),
    totalPiecesPlaced: current.totalPiecesPlaced + state.totalPiecesPlaced,
    totalLinesCleared: current.totalLinesCleared + state.totalLinesCleared,
    maxCombo: Math.max(current.maxCombo, state.maxCombo),
  };

  if (isStorageAvailable()) {
    try {
      window.localStorage.setItem(STORAGE_KEYS.STATS, JSON.stringify(updated));
    } catch {
      // Ignore storage errors
    }
  }

  return updated;
}
