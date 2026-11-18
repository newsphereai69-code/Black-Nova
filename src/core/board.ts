import { BOARD_SIZE } from './constants';
import {
  BoardGrid,
  Cell,
  GridPosition,
  Piece,
  PlacementValidity,
  ShapeDefinition,
} from './types';

/**
 * Creates a clean 8x8 empty board filled with null cells.
 */
export function createEmptyBoard(size: number = BOARD_SIZE): BoardGrid {
  return Array.from({ length: size }, () =>
    Array.from({ length: size }, () => null)
  );
}

/**
 * Deep clones the 8x8 board grid.
 */
export function cloneBoard(board: BoardGrid): BoardGrid {
  return board.map((row) =>
    row.map((cell) => (cell ? { ...cell } : null))
  );
}

/**
 * Validates whether a piece or shape can be placed at the target position.
 */
export function validatePlacement(
  board: BoardGrid,
  pieceOrShape: Piece | ShapeDefinition,
  pos: GridPosition
): PlacementValidity {
  if ('used' in pieceOrShape && pieceOrShape.used) {
    return { isValid: false, reason: 'PIECE_ALREADY_USED' };
  }

  const { matrix, height, width } = pieceOrShape;
  const boardSize = board.length;

  // Check if root position is completely invalid or bounds exceed board size
  if (
    pos.row < 0 ||
    pos.col < 0 ||
    pos.row + height > boardSize ||
    pos.col + width > boardSize
  ) {
    return { isValid: false, reason: 'OUT_OF_BOUNDS' };
  }

  // Check for cell collisions
  for (let r = 0; r < height; r++) {
    for (let c = 0; c < width; c++) {
      if (matrix[r][c] === 1) {
        const boardRow = pos.row + r;
        const boardCol = pos.col + c;

        if (boardRow >= boardSize || boardCol >= boardSize) {
          return { isValid: false, reason: 'OUT_OF_BOUNDS' };
        }

        if (board[boardRow][boardCol] !== null) {
          return { isValid: false, reason: 'COLLISION' };
        }
      }
    }
  }

  return { isValid: true };
}

/**
 * Quick boolean check if a piece can be placed at a position.
 */
export function canPlacePiece(
  board: BoardGrid,
  pieceOrShape: Piece | ShapeDefinition,
  pos: GridPosition
): boolean {
  return validatePlacement(board, pieceOrShape, pos).isValid;
}

/**
 * Places a piece onto the board at the given position, returning a new board.
 * Throws an error if the placement is invalid.
 */
export function placePiece(
  board: BoardGrid,
  piece: Piece,
  pos: GridPosition
): { newBoard: BoardGrid; placedCells: GridPosition[] } {
  const validity = validatePlacement(board, piece, pos);
  if (!validity.isValid) {
    throw new Error(`Cannot place piece: ${validity.reason}`);
  }

  const newBoard = cloneBoard(board);
  const placedCells: GridPosition[] = [];
  const now = Date.now();

  for (let r = 0; r < piece.height; r++) {
    for (let c = 0; c < piece.width; c++) {
      if (piece.matrix[r][c] === 1) {
        const boardRow = pos.row + r;
        const boardCol = pos.col + c;

        const cell: Cell = {
          color: piece.color,
          shapeId: piece.shapeId,
          pieceInstanceId: piece.instanceId,
          placedAt: now,
        };

        newBoard[boardRow][boardCol] = cell;
        placedCells.push({ row: boardRow, col: boardCol });
      }
    }
  }

  return { newBoard, placedCells };
}

/**
 * Detects all rows and columns that are completely full on the given board.
 */
export function findCompletedLines(board: BoardGrid): {
  completedRows: number[];
  completedCols: number[];
} {
  const size = board.length;
  const completedRows: number[] = [];
  const completedCols: number[] = [];

  // Check rows
  for (let r = 0; r < size; r++) {
    let full = true;
    for (let c = 0; c < size; c++) {
      if (board[r][c] === null) {
        full = false;
        break;
      }
    }
    if (full) {
      completedRows.push(r);
    }
  }

  // Check columns
  for (let c = 0; c < size; c++) {
    let full = true;
    for (let r = 0; r < size; r++) {
      if (board[r][c] === null) {
        full = false;
        break;
      }
    }
    if (full) {
      completedCols.push(c);
    }
  }

  return { completedRows, completedCols };
}

/**
 * Simultaneously clears all specified rows and columns from the board.
 * Returns the modified board and the unique list of cleared cell positions.
 */
export function clearCompletedLines(
  board: BoardGrid,
  completedRows: number[],
  completedCols: number[]
): { newBoard: BoardGrid; clearedCells: GridPosition[] } {
  if (completedRows.length === 0 && completedCols.length === 0) {
    return { newBoard: board, clearedCells: [] };
  }

  const newBoard = cloneBoard(board);
  const size = board.length;
  const clearedSet = new Set<string>();
  const clearedCells: GridPosition[] = [];

  const rowSet = new Set(completedRows);
  const colSet = new Set(completedCols);

  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (rowSet.has(r) || colSet.has(c)) {
        if (newBoard[r][c] !== null) {
          newBoard[r][c] = null;
          const key = `${r},${c}`;
          if (!clearedSet.has(key)) {
            clearedSet.add(key);
            clearedCells.push({ row: r, col: c });
          }
        }
      }
    }
  }

  return { newBoard, clearedCells };
}

/**
 * Checks if a given piece can fit in at least one position on the board.
 */
export function canPieceFitAnywhere(
  board: BoardGrid,
  pieceOrShape: Piece | ShapeDefinition
): boolean {
  if ('used' in pieceOrShape && pieceOrShape.used) {
    return false;
  }

  const size = board.length;
  const maxRow = size - pieceOrShape.height;
  const maxCol = size - pieceOrShape.width;

  if (maxRow < 0 || maxCol < 0) {
    return false;
  }

  for (let r = 0; r <= maxRow; r++) {
    for (let c = 0; c <= maxCol; c++) {
      if (canPlacePiece(board, pieceOrShape, { row: r, col: c })) {
        return true;
      }
    }
  }

  return false;
}

/**
 * Finds the first valid coordinate where the piece can fit, or null if none.
 */
export function findAnyValidPosition(
  board: BoardGrid,
  pieceOrShape: Piece | ShapeDefinition
): GridPosition | null {
  const size = board.length;
  const maxRow = size - pieceOrShape.height;
  const maxCol = size - pieceOrShape.width;

  for (let r = 0; r <= maxRow; r++) {
    for (let c = 0; c <= maxCol; c++) {
      const pos = { row: r, col: c };
      if (canPlacePiece(board, pieceOrShape, pos)) {
        return pos;
      }
    }
  }

  return null;
}

/**
 * Returns all valid grid coordinates where this piece can be placed.
 */
export function findAllValidPositions(
  board: BoardGrid,
  pieceOrShape: Piece | ShapeDefinition
): GridPosition[] {
  const validPositions: GridPosition[] = [];
  const size = board.length;
  const maxRow = size - pieceOrShape.height;
  const maxCol = size - pieceOrShape.width;

  for (let r = 0; r <= maxRow; r++) {
    for (let c = 0; c <= maxCol; c++) {
      const pos = { row: r, col: c };
      if (canPlacePiece(board, pieceOrShape, pos)) {
        validPositions.push(pos);
      }
    }
  }

  return validPositions;
}

/**
 * Determines whether the player has ANY legal move available from the active piece pool.
 */
export function hasAnyValidMove(
  board: BoardGrid,
  pieces: readonly (Piece | null)[]
): boolean {
  for (const piece of pieces) {
    if (piece && !piece.used) {
      if (canPieceFitAnywhere(board, piece)) {
        return true;
      }
    }
  }
  return false;
}

/**
 * Counts empty cells on the board.
 */
export function countEmptyCells(board: BoardGrid): number {
  let count = 0;
  for (const row of board) {
    for (const cell of row) {
      if (cell === null) count++;
    }
  }
  return count;
}
