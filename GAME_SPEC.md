# BLOCK NOVA — Architecture & Game Specification

> **Status:** Production-Ready Game Foundation & Logic Engine  
> **Target Consumer:** UI / Codex Frontend Agent  
> **Tech Stack:** React 19, TypeScript 5.7+, Vite 6, CSS Variables, Motion (Framer Motion), Vitest 3

---

## 1. Executive Summary & Brand Vision

**BLOCK NOVA** is a high-performance, mobile-first arcade puzzle game inspired by the spatial mechanics of *Block Blast*. Set against a cosmic sci-fi aesthetic ("Nova Cosmos"), players strategically place tetrominoes, trominoes, and custom cosmic polyominoes onto an 8×8 grid to complete and simultaneously clear rows and columns, unleashing luminous energy clears and escalating combo streaks.

The game is engineered with clean architectural boundaries:
- **Pure Engine Layer (`src/core/`):** 100% framework-agnostic, deterministic, pure TypeScript state machine, fully testable in Node.js.
- **Contract & Hook Layer (`src/hooks/`):** Idiomatic React hooks (`useBlockNova`, `useSoundEffects`) exposing reactive state, placement actions, preview validations, audio hooks, and visual event streams for the UI agent.
- **UI Presentation Layer (`src/App.tsx`, components):** Reserved exclusively for the Codex agent to craft visual styling, gesture controls, particle shaders, and motion choreography without modifying engine math.

---

## 2. Directory Structure

```
c:\Users\lenovo\Desktop\BLACKNOVA\
├── GAME_SPEC.md               # Master specification & engine contract (this file)
├── index.html                 # Mobile-first viewport, meta tags & root mount
├── package.json               # Dependencies (React, Motion, Vite, Vitest, TS)
├── tsconfig.json              # Strict TypeScript configuration
├── vite.config.ts             # Vite bundler config
├── vitest.config.ts           # Unit test configuration
└── src/
    ├── core/                  # PURE ENGINE LOGIC (Zero DOM/React dependencies)
    │   ├── types.ts           # Core types, interfaces, coordinates, events
    │   ├── constants.ts       # Board dimensions (8x8), scoring tables, storage keys
    │   ├── shapes.ts          # Shape catalog (20+ non-rotating geometric polyominoes)
    │   ├── board.ts           # Board matrix operations, bounds checks, collision, clears
    │   ├── scoring.ts         # Base points, line clear scales, combo streak multipliers
    │   ├── generator.ts       # Fair piece batch generator (anti-dead-end algorithm)
    │   ├── storage.ts         # LocalStorage persistence, resume game, high score
    │   ├── gameEngine.ts      # Pure state machine orchestrator & move executor
    │   └── index.ts           # Public engine barrel export
    ├── hooks/                 # REACT INTEGRATION & UI CONTRACTS
    │   ├── useBlockNova.ts    # Primary React hook: state, preview, placement, queries
    │   ├── useSoundEffects.ts # Procedural Web Audio API sound synthesizer
    │   └── index.ts           # Public hooks barrel export
    ├── tests/                 # EXHAUSTIVE UNIT TEST SUITE (Vitest)
    │   ├── board.test.ts      # Matrix manipulation, collision, bounds, line clears
    │   ├── shapes.test.ts     # Shape catalog integrity, dimensions, cell counts
    │   ├── scoring.test.ts    # Placement points, line clear bonus, combo streak math
    │   ├── generator.test.ts  # 3-piece batch constraints & anti-dead-end guarantee
    │   ├── storage.test.ts    # LocalStorage serialization & state recovery
    │   └── gameEngine.test.ts # Full state machine lifecycle, moves, game over
    ├── App.tsx                # Developer test harness & UI integration anchor
    ├── main.tsx               # React application entry point
    └── index.css              # Reset, mobile viewport styles & Nova theme variables
```

---

## 3. Game Rules & Mechanics

### 3.1 Board Grid
- **Size:** Exactly 8 rows by 8 columns (`8 × 8 = 64 cells`).
- **Coordinate System:** Row-major zero-indexed `(row: 0..7, col: 0..7)`.
  - `(0, 0)` is the top-left corner.
  - `(7, 7)` is the bottom-right corner.
- **Cell Structure:** Empty cells are represented by `null`. Occupied cells contain a `Cell` object storing `color`, `shapeId`, `pieceInstanceId`, and placement timestamp.

### 3.2 Piece Batches & Placement
- **Batch Size:** Exactly 3 pieces are offered at a time (`PieceBatch = [Piece | null, Piece | null, Piece | null]`).
- **No Rotation:** In accordance with core rules, pieces **cannot** be rotated by the player. Each orientation is a distinct shape definition in the catalog.
- **Freeform Selection:** The player may place any of the remaining pieces from the active batch in any order.
- **Batch Refill:** Once all 3 pieces in the batch are placed (`isBatchExhausted`), a new batch of 3 pieces is automatically generated.

### 3.3 Simultaneous Line Clears & Intersection Cells
- A row is complete when all 8 horizontal cells are non-null.
- A column is complete when all 8 vertical cells are non-null.
- **Simultaneous Resolution:** If a placed piece simultaneously completes one or more rows and one or more columns (e.g. cross or T-intersection):
  - All completed rows and all completed columns disappear simultaneously in the same move.
  - **Intersection cells** (cells at the intersection of a cleared row and cleared column) belong to both lines but are cleared once and counted once in `clearedCells`.

### 3.4 Fair Piece-Batch Generation (Anti-Dead-End Guarantee)
To eliminate unfair player frustration:
1. When generating a new 3-piece batch, the generator inspects the current board.
2. If the board has available space that can accommodate any catalog shape:
   - Piece 1 is guaranteed to be chosen from shapes that currently fit on the board.
   - Piece 2 has an 75% weighted bias towards currently placeable shapes.
   - Piece 3 is selected from the general catalog, preventing multi-giant-piece clusters (e.g., maximum one 5+ cell monster like a 3×3 square or 5×1 bar per batch).
3. If no piece can fit on the board at all, the engine marks `isGameOver = true`.

### 3.5 Scoring Matrix & Combo System
1. **Base Placement Points:** `1 point` per filled cell of the placed piece (e.g., placing a 4-cell tetromino awards 4 points).
2. **Line Clear Points:**
   - 1 Line: `10 pts`
   - 2 Lines: `30 pts`
   - 3 Lines: `60 pts`
   - 4 Lines: `100 pts`
   - 5 Lines: `150 pts`
   - 6 Lines: `210 pts`
   - Formula: `(lines * (lines + 1) / 2) * 10`
3. **Combo Streak Bonus:**
   - When a move clears at least 1 line, `comboCount` increments (`1, 2, 3, ...`).
   - If consecutive piece placements clear lines, a combo multiplier bonus is awarded:  
     $$\text{Bonus} = \text{comboCount} \times 15 \times \text{totalLinesCleared}$$
   - If a piece placement clears **0 lines**, `comboCount` immediately resets to `0`.

### 3.6 Persistence & Resumption
- The game automatically saves after every valid move into `localStorage`.
- Storage Keys:
  - `block_nova_game_state_v1`: Active board, remaining batch pieces, current score, combo streak.
  - `block_nova_high_score_v1`: Persistent all-time high score.
  - `block_nova_stats_v1`: Lifetime games, total lines cleared, all-time max combo.
- On page reload, the active game automatically resumes.
- When `isGameOver` occurs, the active game state is cleared from storage while the high score is preserved.

---

## 4. TypeScript Contracts & Shared Interfaces

All contracts are strictly typed and exported from `src/core/index.ts` and `src/hooks/index.ts`.

### 4.1 Core Data Models (`src/core/types.ts`)

```typescript
export interface GridPosition {
  row: number; // 0..7
  col: number; // 0..7
}

export type NovaColor =
  | 'cyan'     // Astral Cyan (#00f0ff)
  | 'magenta'  // Pulsar Magenta (#ff007f)
  | 'amber'    // Solar Amber (#ffaa00)
  | 'violet'   // Nebula Violet (#8a2be2)
  | 'emerald'  // Comet Emerald (#00f5a0)
  | 'crimson'; // Supernova Crimson (#ff3366)

export interface Cell {
  color: NovaColor;
  shapeId: string;
  pieceInstanceId: string;
  placedAt: number;
}

export type BoardGrid = (Cell | null)[][];

export interface Piece {
  instanceId: string;
  shapeId: string;
  name: string;
  matrix: number[][]; // 2D binary array (1 = filled, 0 = empty)
  width: number;
  height: number;
  cellCount: number;
  color: NovaColor;
  used: boolean;
}

export type PieceBatch = [Piece | null, Piece | null, Piece | null];

export interface LineClearResult {
  clearedRows: number[];
  clearedCols: number[];
  clearedCells: GridPosition[];
  totalLines: number;
  isCombo: boolean;
  comboCount: number;
  pointsEarned: number;
}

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
```

### 4.2 Lifecycle Event Contracts

```typescript
export type GameEvent =
  | { type: 'PIECE_PLACED'; payload: { piece: Piece; position: GridPosition; score: number } }
  | { type: 'LINES_CLEARED'; payload: LineClearResult }
  | { type: 'COMBO'; payload: { comboCount: number; bonusPoints: number } }
  | { type: 'NEW_BATCH'; payload: { batch: PieceBatch } }
  | { type: 'GAME_OVER'; payload: { finalScore: number; highScore: number; stats: GameStats } }
  | { type: 'GAME_RESET'; payload: { initialState: GameState } };
```

---

## 5. React Integration Layer (`useBlockNova`)

The UI agent should interact with the game via the `useBlockNova` hook:

```typescript
import { useBlockNova } from './hooks/useBlockNova';
import { useSoundEffects } from './hooks/useSoundEffects';

function GameScreen() {
  const { playSound, handleGameEvent } = useSoundEffects();

  const {
    // Reactive State
    gameState,                  // Full immutable GameState
    selectedPieceIndex,         // Currently selected batch index (0, 1, 2, or null)
    selectedPiece,              // Selected Piece object or null
    previewPosition,            // Current drag/hover grid coordinate or null
    isValidPlacementPreview,    // True if piece can legally be dropped at previewPosition
    lastMoveResult,             // Details of the most recent move (clears, scores)
    isGameOver,                 // True if player has no remaining legal moves

    // Action Handlers
    selectPiece,                // (batchIndex: number | null) => void
    setPreviewPosition,         // (pos: GridPosition | null) => void
    placePieceAt,               // (batchIndex: number, pos: GridPosition) => MoveResult | null
    placeSelectedPieceAt,       // (pos: GridPosition) => MoveResult | null
    restart,                    // () => void (resets state and local storage)

    // UI Helper Queries
    canPlaceAt,                 // (batchIndex: number, pos: GridPosition) => boolean
    getValidPositionsForPiece,  // (batchIndex: number) => GridPosition[]
    isPiecePlaceable,           // (batchIndex: number) => boolean (check if piece can fit anywhere)
    placeablePieceIndices,      // number[] of batch indices that can fit right now
  } = useBlockNova({
    resumeSavedGame: true,
    onEvent: handleGameEvent,   // Wire to procedural audio or visual fx
  });

  // Render UI...
}
```

---

## 6. Guidelines & Recommendations for Codex UI Agent

### 6.1 Drag & Drop / Mobile Touch Interaction
- In mobile web, when a user touches a piece in the bottom batch dock and drags it onto the board, their finger will obscure the piece if centered under the touch point.
- **Recommendation:** Apply a vertical finger offset (e.g., `-60px` to `-80px` or `1.5` cell height) during touch dragging so the piece hovers visibly above the player's fingertip.
- On touch/pointer move, map the client `(clientX, clientY)` coordinates into the nearest board cell `(row, col)` and call `setPreviewPosition({ row, col })`.
- Highlight the target cells on the board:
  - **Luminous Cyan / Green Ghost:** When `isValidPlacementPreview === true`.
  - **Subtle Red / Crimson Ghost:** When invalid (collision or out of bounds).
- On pointer up: if `isValidPlacementPreview`, call `placeSelectedPieceAt(previewPosition)`.

### 6.2 Motion & Animation Hooks (`motion` / Framer Motion)
- **Cell Placement:** Animate dropped cells with a subtle scale punch (`scale: [1.2, 1]`, duration: 150ms).
- **Line Clears:** When `LINES_CLEARED` fires, animate the cells in `event.payload.clearedCells` with a cosmic supernova flash (brightness boost, scale up to 1.3, dissolve opacity to 0, duration: 250ms).
- **Batch Entry:** When a new batch arrives (`NEW_BATCH`), stagger animate the 3 pieces sliding up from the bottom with spring physics.
- **Combo Popups:** Show a floating badge with `comboCount`x and floating bonus text (`+60 COMBO!`) anchored near the cleared line center.

### 6.3 CSS Cosmic Theme Tokens
All theme tokens are defined in `src/index.css`:
- Background: `var(--color-bg)` (`#0b0d19`)
- Surfaces & Cards: `var(--color-surface)` (`#141829`)
- Grid Outlines: `var(--color-border)` (`#232b47`)
- Text: `var(--color-text-main)` (`#f0f4fc`), `var(--color-text-muted)` (`#7e8ba8`)
- Nova Accents:
  - Cyan: `var(--nova-cyan)` (`#00f0ff`)
  - Magenta: `var(--nova-magenta)` (`#ff007f`)
  - Amber: `var(--nova-amber)` (`#ffaa00`)
  - Violet: `var(--nova-violet)` (`#8a2be2`)
  - Emerald: `var(--nova-emerald)` (`#00f5a0`)
  - Crimson: `var(--nova-crimson)` (`#ff3366`)

---

## 7. Quality Assurance & Test Coverage

The foundation includes 100% test coverage over critical game engine requirements:
- **`src/tests/board.test.ts` (8 tests):** Empty board structure, deep clone immutability, placement bounds, collision detection, completed row/column detection, simultaneous intersection clearing, `canPieceFitAnywhere`.
- **`src/tests/shapes.test.ts` (2 tests):** Polyomino geometry invariants, cell count verification, shape lookup.
- **`src/tests/scoring.test.ts` (5 tests):** Placement cell points, multi-line clear tables, combo multiplier streaks, zero-clear combo resets.
- **`src/tests/generator.test.ts` (2 tests):** 3-piece batch invariants, anti-dead-end placement guarantee over 50 iterations.
- **`src/tests/storage.test.ts` (3 tests):** LocalStorage serialization, high score monotonic updates, game-over state cleanup.
- **`src/tests/gameEngine.test.ts` (6 tests):** State initialization, move execution, batch exhaustion refill, event emissions, game over detection on blocked boards, game reset.

Run tests at any time with:
```bash
npm test
```
Build bundle with:
```bash
npm run build
```
