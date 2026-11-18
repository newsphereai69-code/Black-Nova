import { ShapeDefinition, NovaColor } from './types';

export const SHAPES: readonly ShapeDefinition[] = [
  // --- Monomino ---
  {
    id: 'single_1x1',
    name: 'Astral Dot',
    category: 'single',
    matrix: [[1]],
    width: 1,
    height: 1,
    cellCount: 1,
    baseColor: 'cyan',
  },

  // --- Dominoes ---
  {
    id: 'line_1x2',
    name: 'Dual Horizontal',
    category: 'line',
    matrix: [[1, 1]],
    width: 2,
    height: 1,
    cellCount: 2,
    baseColor: 'cyan',
  },
  {
    id: 'line_2x1',
    name: 'Dual Vertical',
    category: 'line',
    matrix: [[1], [1]],
    width: 1,
    height: 2,
    cellCount: 2,
    baseColor: 'cyan',
  },

  // --- Trominoes ---
  {
    id: 'line_1x3',
    name: 'Trio Horizontal',
    category: 'line',
    matrix: [[1, 1, 1]],
    width: 3,
    height: 1,
    cellCount: 3,
    baseColor: 'amber',
  },
  {
    id: 'line_3x1',
    name: 'Trio Vertical',
    category: 'line',
    matrix: [[1], [1], [1]],
    width: 1,
    height: 3,
    cellCount: 3,
    baseColor: 'amber',
  },
  {
    id: 'corner_2x2_tl',
    name: 'Mini Corner TL',
    category: 'corner',
    matrix: [
      [1, 1],
      [1, 0],
    ],
    width: 2,
    height: 2,
    cellCount: 3,
    baseColor: 'amber',
  },
  {
    id: 'corner_2x2_tr',
    name: 'Mini Corner TR',
    category: 'corner',
    matrix: [
      [1, 1],
      [0, 1],
    ],
    width: 2,
    height: 2,
    cellCount: 3,
    baseColor: 'amber',
  },
  {
    id: 'corner_2x2_bl',
    name: 'Mini Corner BL',
    category: 'corner',
    matrix: [
      [1, 0],
      [1, 1],
    ],
    width: 2,
    height: 2,
    cellCount: 3,
    baseColor: 'amber',
  },
  {
    id: 'corner_2x2_br',
    name: 'Mini Corner BR',
    category: 'corner',
    matrix: [
      [0, 1],
      [1, 1],
    ],
    width: 2,
    height: 2,
    cellCount: 3,
    baseColor: 'amber',
  },

  // --- Squares ---
  {
    id: 'square_2x2',
    name: 'Cosmic Core 2x2',
    category: 'square',
    matrix: [
      [1, 1],
      [1, 1],
    ],
    width: 2,
    height: 2,
    cellCount: 4,
    baseColor: 'emerald',
  },
  {
    id: 'square_3x3',
    name: 'Supernova 3x3',
    category: 'square',
    matrix: [
      [1, 1, 1],
      [1, 1, 1],
      [1, 1, 1],
    ],
    width: 3,
    height: 3,
    cellCount: 9,
    baseColor: 'crimson',
  },

  // --- Tetromino Lines ---
  {
    id: 'line_1x4',
    name: 'Quad Horizontal',
    category: 'line',
    matrix: [[1, 1, 1, 1]],
    width: 4,
    height: 1,
    cellCount: 4,
    baseColor: 'violet',
  },
  {
    id: 'line_4x1',
    name: 'Quad Vertical',
    category: 'line',
    matrix: [[1], [1], [1], [1]],
    width: 1,
    height: 4,
    cellCount: 4,
    baseColor: 'violet',
  },

  // --- Pentamino Lines ---
  {
    id: 'line_1x5',
    name: 'Penta Beam Horizontal',
    category: 'line',
    matrix: [[1, 1, 1, 1, 1]],
    width: 5,
    height: 1,
    cellCount: 5,
    baseColor: 'magenta',
  },
  {
    id: 'line_5x1',
    name: 'Penta Beam Vertical',
    category: 'line',
    matrix: [[1], [1], [1], [1], [1]],
    width: 1,
    height: 5,
    cellCount: 5,
    baseColor: 'magenta',
  },

  // --- Large Corners (3x3, 5 cells) ---
  {
    id: 'corner_3x3_tl',
    name: 'Great Corner TL',
    category: 'corner',
    matrix: [
      [1, 1, 1],
      [1, 0, 0],
      [1, 0, 0],
    ],
    width: 3,
    height: 3,
    cellCount: 5,
    baseColor: 'crimson',
  },
  {
    id: 'corner_3x3_tr',
    name: 'Great Corner TR',
    category: 'corner',
    matrix: [
      [1, 1, 1],
      [0, 0, 1],
      [0, 0, 1],
    ],
    width: 3,
    height: 3,
    cellCount: 5,
    baseColor: 'crimson',
  },
  {
    id: 'corner_3x3_bl',
    name: 'Great Corner BL',
    category: 'corner',
    matrix: [
      [1, 0, 0],
      [1, 0, 0],
      [1, 1, 1],
    ],
    width: 3,
    height: 3,
    cellCount: 5,
    baseColor: 'crimson',
  },
  {
    id: 'corner_3x3_br',
    name: 'Great Corner BR',
    category: 'corner',
    matrix: [
      [0, 0, 1],
      [0, 0, 1],
      [1, 1, 1],
    ],
    width: 3,
    height: 3,
    cellCount: 5,
    baseColor: 'crimson',
  },

  // --- T-Shapes (4 cells) ---
  {
    id: 't_shape_up',
    name: 'T-Spur Up',
    category: 't-shape',
    matrix: [
      [0, 1, 0],
      [1, 1, 1],
    ],
    width: 3,
    height: 2,
    cellCount: 4,
    baseColor: 'magenta',
  },
  {
    id: 't_shape_down',
    name: 'T-Spur Down',
    category: 't-shape',
    matrix: [
      [1, 1, 1],
      [0, 1, 0],
    ],
    width: 3,
    height: 2,
    cellCount: 4,
    baseColor: 'magenta',
  },
  {
    id: 't_shape_left',
    name: 'T-Spur Left',
    category: 't-shape',
    matrix: [
      [0, 1],
      [1, 1],
      [0, 1],
    ],
    width: 2,
    height: 3,
    cellCount: 4,
    baseColor: 'magenta',
  },
  {
    id: 't_shape_right',
    name: 'T-Spur Right',
    category: 't-shape',
    matrix: [
      [1, 0],
      [1, 1],
      [1, 0],
    ],
    width: 2,
    height: 3,
    cellCount: 4,
    baseColor: 'magenta',
  },

  // --- Z & S Shapes (4 cells) ---
  {
    id: 'z_horizontal',
    name: 'Z-Cluster Horizontal',
    category: 'polyomino',
    matrix: [
      [1, 1, 0],
      [0, 1, 1],
    ],
    width: 3,
    height: 2,
    cellCount: 4,
    baseColor: 'amber',
  },
  {
    id: 's_horizontal',
    name: 'S-Cluster Horizontal',
    category: 'polyomino',
    matrix: [
      [0, 1, 1],
      [1, 1, 0],
    ],
    width: 3,
    height: 2,
    cellCount: 4,
    baseColor: 'emerald',
  },
  {
    id: 'z_vertical',
    name: 'Z-Cluster Vertical',
    category: 'polyomino',
    matrix: [
      [0, 1],
      [1, 1],
      [1, 0],
    ],
    width: 2,
    height: 3,
    cellCount: 4,
    baseColor: 'amber',
  },
  {
    id: 's_vertical',
    name: 'S-Cluster Vertical',
    category: 'polyomino',
    matrix: [
      [1, 0],
      [1, 1],
      [0, 1],
    ],
    width: 2,
    height: 3,
    cellCount: 4,
    baseColor: 'emerald',
  },

  // --- Standard L & J Tetrominoes ---
  {
    id: 'l_standard',
    name: 'L-Form',
    category: 'polyomino',
    matrix: [
      [1, 0],
      [1, 0],
      [1, 1],
    ],
    width: 2,
    height: 3,
    cellCount: 4,
    baseColor: 'cyan',
  },
  {
    id: 'j_standard',
    name: 'J-Form',
    category: 'polyomino',
    matrix: [
      [0, 1],
      [0, 1],
      [1, 1],
    ],
    width: 2,
    height: 3,
    cellCount: 4,
    baseColor: 'cyan',
  },
  {
    id: 'l_horizontal',
    name: 'L-Form Horizontal',
    category: 'polyomino',
    matrix: [
      [1, 1, 1],
      [1, 0, 0],
    ],
    width: 3,
    height: 2,
    cellCount: 4,
    baseColor: 'cyan',
  },
  {
    id: 'j_horizontal',
    name: 'J-Form Horizontal',
    category: 'polyomino',
    matrix: [
      [1, 1, 1],
      [0, 0, 1],
    ],
    width: 3,
    height: 2,
    cellCount: 4,
    baseColor: 'cyan',
  },

  // --- Cross / Plus ---
  {
    id: 'cross_3x3',
    name: 'Pulsar Cross',
    category: 'polyomino',
    matrix: [
      [0, 1, 0],
      [1, 1, 1],
      [0, 1, 0],
    ],
    width: 3,
    height: 3,
    cellCount: 5,
    baseColor: 'violet',
  },
] as const;

export const SHAPE_MAP = new Map<string, ShapeDefinition>(
  SHAPES.map((shape) => [shape.id, shape])
);

export function getShapeById(id: string): ShapeDefinition | undefined {
  return SHAPE_MAP.get(id);
}

export function cloneMatrix(matrix: readonly (readonly number[])[]): number[][] {
  return matrix.map((row) => [...row]);
}

/**
 * Assign a color to a shape. Can use the shape's baseColor or an override.
 */
export function resolveShapeColor(shape: ShapeDefinition, customColor?: NovaColor): NovaColor {
  return customColor ?? shape.baseColor;
}
