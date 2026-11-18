/**
 * BLOCK NOVA - Core Engine Types & Contracts
 */

export type BoardSize = 8;

/**
 * Coordinate in the 8x8 grid (0-indexed: row 0..7, col 0..7)
 */
export interface GridPosition {
  row: number;
  col: number;
}

/**
 * Visual styling / cosmic theme color token for a piece or cell
 */
export type NovaColor =
  | 'cyan'     // Astral Cyan
  | 'magenta'  // Pulsar Magenta
  | 'amber'    // Solar Amber
  | 'violet'   // Nebula Violet
  | 'emerald'  // Comet Emerald
  | 'crimson'; // Supernova Crimson

/**
 * Cell state on the 8x8 grid
 */
export interface Cell {
  color: NovaColor;
  shapeId: string;
  pieceInstanceId: string;
  placedAt: number; // Unix timestamp
}

/**
 * 8x8 grid matrix: rows x cols. Null represents an empty cell.
 */
export type BoardGrid = (Cell | null)[][];

/**
 * Represents a discrete shape definition (matrix template)
 */
export interface ShapeDefinition {
  id: string;
  name: string;
  category: 'single' | 'line' | 'square' | 'corner' | 't-shape' | 'polyomino';
  matrix: readonly (readonly number[])[];
  width: number;
  height: number;
  cellCount: number;
  baseColor: NovaColor;
}

/**
 * An instantiated piece currently available in the player's 3-piece batch
 */
export interface Piece {
  instanceId: string;
  shapeId: string;
  name: string;
  matrix: number[][];
  width: number;
  height: number;
  cellCount: number;
  color: NovaColor;
  used: boolean;
}

/**
 * Active batch of pieces offered to the player (up to 3)
 */
export type PieceBatch = [Piece | null, Piece | null, Piece | null];

/**
 * Result of clearing completed lines after a placement
 */
export interface LineClearResult {
  clearedRows: number[];
  clearedCols: number[];
  clearedCells: GridPosition[];
  totalLines: number;
  isCombo: boolean;
  comboCount: number;
  pointsEarned: number;
}

/**
 * Placement validation result
 */
export interface PlacementValidity {
  isValid: boolean;
  reason?: 'OUT_OF_BOUNDS' | 'COLLISION' | 'PIECE_ALREADY_USED' | 'INVALID_POSITION';
}

/**
 * Summary of a successfully placed move
 */
export interface MoveResult {
  placedPiece: Piece;
  position: GridPosition;
  placementScore: number;
  lineClear: LineClearResult | null;
  totalPointsEarned: number;
  newScore: number;
  comboCount: number;
  isGameOver: boolean;
  batchExhausted: boolean;
}

/**
 * Overall game state
 */
export interface GameState {
  board: BoardGrid;
  currentBatch: PieceBatch;
  score: number;
  highScore: number;
  comboCount: number;
  maxCombo: number;
  totalPiecesPlaced: number;
  totalLinesCleared: number;
  isGameOver: boolean;
  createdAt: number;
  lastUpdatedAt: number;
}

/**
 * Audio / FX / UI Event notifications emitted by the engine
 */
export type GameEvent =
  | { type: 'PIECE_PLACED'; payload: { piece: Piece; position: GridPosition; score: number } }
  | { type: 'LINES_CLEARED'; payload: LineClearResult }
  | { type: 'COMBO'; payload: { comboCount: number; bonusPoints: number } }
  | { type: 'NEW_BATCH'; payload: { batch: PieceBatch } }
  | { type: 'GAME_OVER'; payload: { finalScore: number; highScore: number; stats: GameStats } }
  | { type: 'GAME_RESET'; payload: { initialState: GameState } };

export interface GameStats {
  score: number;
  highScore: number;
  totalPiecesPlaced: number;
  totalLinesCleared: number;
  maxCombo: number;
}

/**
 * Configuration options for the Game Engine
 */
export interface GameEngineOptions {
  enableFairPieceGeneration?: boolean;
  storageKeyPrefix?: string;
  onEvent?: (event: GameEvent) => void;
}
