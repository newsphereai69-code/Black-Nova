import { useState, useCallback, useMemo, useEffect, useRef } from 'react';
import {
  canPieceFitAnywhere,
  canPlacePiece,
  findAllValidPositions,
  validatePlacement,
} from '../core/board';
import { executeMove, initGameState, restartGame } from '../core/gameEngine';
import {
  GameEngineOptions,
  GameEvent,
  GameState,
  GridPosition,
  MoveResult,
  Piece,
} from '../core/types';

export interface UseBlockNovaOptions extends GameEngineOptions {
  /**
   * If true, attempts to restore any saved game from localStorage on mount.
   * Default: true
   */
  resumeSavedGame?: boolean;
}

export interface UseBlockNovaReturn {
  // State
  gameState: GameState;
  selectedPieceIndex: number | null;
  selectedPiece: Piece | null;
  previewPosition: GridPosition | null;
  isValidPlacementPreview: boolean;
  lastMoveResult: MoveResult | null;
  isGameOver: boolean;

  // Actions
  selectPiece: (batchIndex: number | null) => void;
  setPreviewPosition: (pos: GridPosition | null) => void;
  placePieceAt: (batchIndex: number, pos: GridPosition) => MoveResult | null;
  placeSelectedPieceAt: (pos: GridPosition) => MoveResult | null;
  restart: () => void;

  // Query helpers for UI rendering
  canPlaceAt: (batchIndex: number, pos: GridPosition) => boolean;
  getValidPositionsForPiece: (batchIndex: number) => GridPosition[];
  isPiecePlaceable: (batchIndex: number) => boolean;
  placeablePieceIndices: number[];
}

export function useBlockNova(options: UseBlockNovaOptions = {}): UseBlockNovaReturn {
  const { resumeSavedGame = true, onEvent } = options;

  // Ref to keep latest onEvent handler without breaking memoization
  const onEventRef = useRef(onEvent);
  useEffect(() => {
    onEventRef.current = onEvent;
  }, [onEvent]);

  // Initial state lazy init
  const [gameState, setGameState] = useState<GameState>(() =>
    initGameState(
      {
        ...options,
        onEvent: (event) => onEventRef.current?.(event),
      },
      resumeSavedGame
    )
  );

  const [selectedPieceIndex, setSelectedPieceIndex] = useState<number | null>(null);
  const [previewPosition, setPreviewPosition] = useState<GridPosition | null>(null);
  const [lastMoveResult, setLastMoveResult] = useState<MoveResult | null>(null);

  // Selected piece reference
  const selectedPiece = useMemo(() => {
    if (selectedPieceIndex === null) return null;
    const piece = gameState.currentBatch[selectedPieceIndex];
    return piece && !piece.used ? piece : null;
  }, [gameState.currentBatch, selectedPieceIndex]);

  // Preview placement validation
  const isValidPlacementPreview = useMemo(() => {
    if (!selectedPiece || !previewPosition) return false;
    return canPlacePiece(gameState.board, selectedPiece, previewPosition);
  }, [gameState.board, selectedPiece, previewPosition]);

  // Check which pieces can currently fit anywhere on the board
  const placeablePieceIndices = useMemo(() => {
    const indices: number[] = [];
    gameState.currentBatch.forEach((piece, idx) => {
      if (piece && !piece.used && canPieceFitAnywhere(gameState.board, piece)) {
        indices.push(idx);
      }
    });
    return indices;
  }, [gameState.board, gameState.currentBatch]);

  // Check if a specific piece can fit anywhere
  const isPiecePlaceable = useCallback(
    (batchIndex: number): boolean => {
      const piece = gameState.currentBatch[batchIndex];
      if (!piece || piece.used) return false;
      return canPieceFitAnywhere(gameState.board, piece);
    },
    [gameState.board, gameState.currentBatch]
  );

  // Check if a piece can be placed at a specific target position
  const canPlaceAt = useCallback(
    (batchIndex: number, pos: GridPosition): boolean => {
      const piece = gameState.currentBatch[batchIndex];
      if (!piece || piece.used) return false;
      return validatePlacement(gameState.board, piece, pos).isValid;
    },
    [gameState.board, gameState.currentBatch]
  );

  // Get all valid positions for a piece (e.g. for tutorial or hints)
  const getValidPositionsForPiece = useCallback(
    (batchIndex: number): GridPosition[] => {
      const piece = gameState.currentBatch[batchIndex];
      if (!piece || piece.used) return [];
      return findAllValidPositions(gameState.board, piece);
    },
    [gameState.board, gameState.currentBatch]
  );

  // Place a piece at the target position
  const placePieceAt = useCallback(
    (batchIndex: number, pos: GridPosition): MoveResult | null => {
      try {
        const { nextState, moveResult } = executeMove(gameState, batchIndex, pos, {
          ...options,
          onEvent: (event: GameEvent) => onEventRef.current?.(event),
        });

        setGameState(nextState);
        setLastMoveResult(moveResult);
        setSelectedPieceIndex(null);
        setPreviewPosition(null);

        return moveResult;
      } catch (err) {
        console.warn('BlockNova move rejected:', err);
        return null;
      }
    },
    [gameState, options]
  );

  // Convenience helper to place currently selected piece
  const placeSelectedPieceAt = useCallback(
    (pos: GridPosition): MoveResult | null => {
      if (selectedPieceIndex === null) return null;
      return placePieceAt(selectedPieceIndex, pos);
    },
    [selectedPieceIndex, placePieceAt]
  );

  // Restart the game
  const restart = useCallback(() => {
    const newState = restartGame({
      ...options,
      onEvent: (event) => onEventRef.current?.(event),
    });
    setGameState(newState);
    setSelectedPieceIndex(null);
    setPreviewPosition(null);
    setLastMoveResult(null);
  }, [options]);

  return {
    gameState,
    selectedPieceIndex,
    selectedPiece,
    previewPosition,
    isValidPlacementPreview,
    lastMoveResult,
    isGameOver: gameState.isGameOver,

    selectPiece: setSelectedPieceIndex,
    setPreviewPosition,
    placePieceAt,
    placeSelectedPieceAt,
    restart,

    canPlaceAt,
    getValidPositionsForPiece,
    isPiecePlaceable,
    placeablePieceIndices,
  };
}
