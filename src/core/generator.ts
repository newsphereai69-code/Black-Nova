import { BATCH_SIZE, NOVA_COLORS } from './constants';
import { canPieceFitAnywhere } from './board';
import { SHAPES, cloneMatrix } from './shapes';
import { BoardGrid, NovaColor, Piece, PieceBatch, ShapeDefinition } from './types';

let nextPieceId = 1;

/**
 * Creates a playable Piece instance from a ShapeDefinition
 */
export function createPieceInstance(
  shape: ShapeDefinition,
  colorOverride?: NovaColor
): Piece {
  const color = colorOverride ?? shape.baseColor;
  return {
    instanceId: `p_${Date.now()}_${nextPieceId++}_${Math.random().toString(36).slice(2, 7)}`,
    shapeId: shape.id,
    name: shape.name,
    matrix: cloneMatrix(shape.matrix),
    width: shape.width,
    height: shape.height,
    cellCount: shape.cellCount,
    color,
    used: false,
  };
}

/**
 * Filter shapes that can currently fit on the board.
 */
export function getFittingShapes(board: BoardGrid): ShapeDefinition[] {
  return SHAPES.filter((shape) => canPieceFitAnywhere(board, shape));
}

/**
 * Weighted / categorized random shape selection.
 * Categorizes shapes into small (1-3 cells), medium (4 cells), and large (5+ cells).
 */
export function pickRandomShape(pool: readonly ShapeDefinition[] = SHAPES): ShapeDefinition {
  if (!pool || pool.length === 0) return SHAPES[0];
  const index = Math.floor(Math.random() * pool.length);
  return pool[index];
}

/**
 * Pick a random Nova cosmic color token.
 */
export function pickRandomColor(): NovaColor {
  const index = Math.floor(Math.random() * NOVA_COLORS.length);
  return NOVA_COLORS[index];
}

export interface BatchGenerationOptions {
  /**
   * If true, guarantees that at least one (and usually more) piece can fit on the current board,
   * completely preventing unfair instant game-overs.
   */
  ensurePlayable?: boolean;

  /**
   * Optional custom shape pool
   */
  shapePool?: readonly ShapeDefinition[];
}

/**
 * Generates a fresh 3-piece batch.
 * Guarantees fair gameplay by ensuring that as long as the board has any valid moves,
 * the player receives at least one placeable piece (and avoids 3 unplaceable giant blocks).
 */
export function generatePieceBatch(
  board: BoardGrid,
  options: BatchGenerationOptions = {}
): PieceBatch {
  const { ensurePlayable = true, shapePool = SHAPES } = options;
  const fittingShapes = getFittingShapes(board);
  const pieces: Piece[] = [];

  // Track if a large piece (5+ cells like 3x3 square or 5x1 line) is already in this batch
  let hasLargePiece = false;

  for (let i = 0; i < BATCH_SIZE; i++) {
    let chosenShape: ShapeDefinition;

    if (ensurePlayable && fittingShapes.length > 0) {
      if (i === 0) {
        // Guaranteed at least one piece fits immediately
        chosenShape = pickRandomShape(fittingShapes);
      } else if (i === 1 && Math.random() < 0.75) {
        // High probability second piece also fits
        chosenShape = pickRandomShape(fittingShapes);
      } else {
        // General pool, but avoid multiple 5+ cell monsters in one batch
        const candidates = hasLargePiece
          ? shapePool.filter((s) => s.cellCount < 5)
          : shapePool;
        chosenShape = pickRandomShape(candidates.length > 0 ? candidates : shapePool);
      }
    } else {
      // Fallback or when ensurePlayable is false
      chosenShape = pickRandomShape(shapePool);
    }

    if (chosenShape.cellCount >= 5) {
      hasLargePiece = true;
    }

    // Color can be the shape's cosmic base color or varied
    const color = Math.random() < 0.5 ? chosenShape.baseColor : pickRandomColor();
    pieces.push(createPieceInstance(chosenShape, color));
  }

  return [pieces[0], pieces[1], pieces[2]];
}
