import { NovaColor } from './types';

export const BOARD_SIZE = 8;
export const BATCH_SIZE = 3;

export const NOVA_COLORS: NovaColor[] = [
  'cyan',
  'magenta',
  'amber',
  'violet',
  'emerald',
  'crimson',
];

export const STORAGE_KEYS = {
  GAME_STATE: 'block_nova_game_state_v1',
  HIGH_SCORE: 'block_nova_high_score_v1',
  STATS: 'block_nova_stats_v1',
} as const;

export const SCORING = {
  // Base points awarded per cell of the placed piece
  POINTS_PER_CELL: 1,

  // Base points awarded for simultaneously cleared lines
  // Index corresponds to number of lines cleared (1 to 8+)
  LINE_CLEAR_POINTS: [0, 10, 30, 60, 100, 150, 210, 280, 360] as const,

  // Multiplier for combos (consecutive line-clearing moves)
  // Bonus = comboCount * COMBO_MULTIPLIER * linesCleared
  COMBO_BASE_MULTIPLIER: 15,
} as const;
