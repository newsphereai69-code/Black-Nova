import {
  clearCompletedLines,
  createEmptyBoard,
  findCompletedLines,
  hasAnyValidMove,
  placePiece,
} from './board';
import { generatePieceBatch } from './generator';
import {
  calculatePlacementPoints,
  calculateComboBonus,
  evaluateLineClear,
} from './scoring';
import {
  clearSavedGameState,
  loadHighScore,
  loadSavedGameState,
  saveGameState,
  updateLifetimeStats,
} from './storage';
import {
  GameEngineOptions,
  GameState,
  GridPosition,
  MoveResult,
  PieceBatch,
} from './types';

/**
 * Checks if all pieces in the current 3-piece batch have been placed.
 */
export function isBatchExhausted(batch: PieceBatch): boolean {
  return batch.every((piece) => piece === null || piece.used);
}

/**
 * Initializes a new or resumed GameState.
 */
export function initGameState(
  options: GameEngineOptions = {},
  resumeIfAvailable: boolean = true
): GameState {
  const { enableFairPieceGeneration = true, onEvent } = options;

  if (resumeIfAvailable) {
    const saved = loadSavedGameState();
    if (saved) {
      return saved;
    }
  }

  const board = createEmptyBoard();
  const currentBatch = generatePieceBatch(board, {
    ensurePlayable: enableFairPieceGeneration,
  });
  const highScore = loadHighScore();
  const now = Date.now();

  const initialState: GameState = {
    board,
    currentBatch,
    score: 0,
    highScore,
    comboCount: 0,
    maxCombo: 0,
    totalPiecesPlaced: 0,
    totalLinesCleared: 0,
    isGameOver: false,
    createdAt: now,
    lastUpdatedAt: now,
  };

  saveGameState(initialState);
  onEvent?.({ type: 'GAME_RESET', payload: { initialState } });
  onEvent?.({ type: 'NEW_BATCH', payload: { batch: currentBatch } });

  return initialState;
}

/**
 * Restarts the game from scratch, clearing saved game state.
 */
export function restartGame(options: GameEngineOptions = {}): GameState {
  clearSavedGameState();
  return initGameState(options, false);
}

/**
 * Pure state transition: Executes a piece placement on the board.
 * Returns the immutable next GameState and a detailed MoveResult.
 */
export function executeMove(
  state: GameState,
  batchIndex: number,
  position: GridPosition,
  options: GameEngineOptions = {}
): { nextState: GameState; moveResult: MoveResult } {
  if (state.isGameOver) {
    throw new Error('Cannot make move: Game is already over');
  }

  const piece = state.currentBatch[batchIndex];
  if (!piece) {
    throw new Error(`Cannot make move: No piece at batch index ${batchIndex}`);
  }
  if (piece.used) {
    throw new Error(`Cannot make move: Piece at batch index ${batchIndex} has already been used`);
  }

  const { onEvent, enableFairPieceGeneration = true } = options;

  // 1. Place the piece on the board
  const { newBoard: boardAfterPlacement } = placePiece(state.board, piece, position);
  const placementPoints = calculatePlacementPoints(piece);

  // Mark piece as used in a cloned batch
  const nextBatch: PieceBatch = [
    state.currentBatch[0] ? { ...state.currentBatch[0] } : null,
    state.currentBatch[1] ? { ...state.currentBatch[1] } : null,
    state.currentBatch[2] ? { ...state.currentBatch[2] } : null,
  ];
  const placedPieceInstance = { ...piece, used: true };
  nextBatch[batchIndex] = placedPieceInstance;

  // 2. Detect & clear completed rows and columns simultaneously
  const { completedRows, completedCols } = findCompletedLines(boardAfterPlacement);
  const { newBoard: boardAfterClearing, clearedCells } = clearCompletedLines(
    boardAfterPlacement,
    completedRows,
    completedCols
  );

  // 3. Evaluate line clears & combo streak
  const { lineClear, newCombo, totalPoints: lineClearPoints } = evaluateLineClear(
    completedRows,
    completedCols,
    clearedCells.length,
    state.comboCount
  );

  if (lineClear) {
    lineClear.clearedCells = clearedCells;
  }

  const totalPointsEarned = placementPoints + lineClearPoints;
  const newScore = state.score + totalPointsEarned;
  const newHighScore = Math.max(state.highScore, newScore);
  const newMaxCombo = Math.max(state.maxCombo, newCombo);
  const linesClearedThisMove = completedRows.length + completedCols.length;

  // 4. Check if batch is exhausted; generate new batch if needed
  let finalBatch: PieceBatch = nextBatch;
  let batchExhausted = false;

  if (isBatchExhausted(nextBatch)) {
    batchExhausted = true;
    finalBatch = generatePieceBatch(boardAfterClearing, {
      ensurePlayable: enableFairPieceGeneration,
    });
  }

  // 5. Check Game Over condition: Can ANY remaining piece in the active batch fit?
  const hasValidMoves = hasAnyValidMove(boardAfterClearing, finalBatch);
  const isGameOver = !hasValidMoves;

  const now = Date.now();
  const nextState: GameState = {
    board: boardAfterClearing,
    currentBatch: finalBatch,
    score: newScore,
    highScore: newHighScore,
    comboCount: newCombo,
    maxCombo: newMaxCombo,
    totalPiecesPlaced: state.totalPiecesPlaced + 1,
    totalLinesCleared: state.totalLinesCleared + linesClearedThisMove,
    isGameOver,
    createdAt: state.createdAt,
    lastUpdatedAt: now,
  };

  const moveResult: MoveResult = {
    placedPiece: placedPieceInstance,
    position,
    placementScore: placementPoints,
    lineClear,
    totalPointsEarned,
    newScore,
    comboCount: newCombo,
    isGameOver,
    batchExhausted,
  };

  // 6. Persistence
  saveGameState(nextState);
  if (isGameOver) {
    updateLifetimeStats(nextState);
  }

  // 7. Dispatch events
  onEvent?.({
    type: 'PIECE_PLACED',
    payload: { piece: placedPieceInstance, position, score: placementPoints },
  });

  if (lineClear && lineClear.totalLines > 0) {
    onEvent?.({ type: 'LINES_CLEARED', payload: lineClear });
    if (newCombo > 1) {
      onEvent?.({
        type: 'COMBO',
        payload: { comboCount: newCombo, bonusPoints: calculateComboBonus(newCombo, linesClearedThisMove) },
      });
    }
  }

  if (batchExhausted) {
    onEvent?.({ type: 'NEW_BATCH', payload: { batch: finalBatch } });
  }

  if (isGameOver) {
    onEvent?.({
      type: 'GAME_OVER',
      payload: {
        finalScore: newScore,
        highScore: newHighScore,
        stats: {
          score: newScore,
          highScore: newHighScore,
          totalPiecesPlaced: nextState.totalPiecesPlaced,
          totalLinesCleared: nextState.totalLinesCleared,
          maxCombo: newMaxCombo,
        },
      },
    });
  }

  return { nextState, moveResult };
}
