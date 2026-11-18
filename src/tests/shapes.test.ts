import { describe, it, expect } from 'vitest';
import { SHAPES, getShapeById } from '../core/shapes';

describe('Shapes Catalog & Integrity', () => {
  it('contains valid shape definitions', () => {
    expect(SHAPES.length).toBeGreaterThan(15);

    for (const shape of SHAPES) {
      expect(shape.id).toBeDefined();
      expect(shape.name).toBeDefined();
      expect(shape.matrix.length).toBe(shape.height);
      expect(shape.matrix[0].length).toBe(shape.width);

      // Verify cellCount matches count of 1s in matrix
      let actualCells = 0;
      for (let r = 0; r < shape.height; r++) {
        for (let c = 0; c < shape.width; c++) {
          if (shape.matrix[r][c] === 1) actualCells++;
        }
      }
      expect(shape.cellCount).toBe(actualCells);
      expect(shape.cellCount).toBeGreaterThan(0);
      expect(shape.width).toBeLessThanOrEqual(8);
      expect(shape.height).toBeLessThanOrEqual(8);
    }
  });

  it('can look up shapes by ID', () => {
    const square2x2 = getShapeById('square_2x2');
    expect(square2x2).toBeDefined();
    expect(square2x2?.width).toBe(2);
    expect(square2x2?.height).toBe(2);
    expect(square2x2?.cellCount).toBe(4);

    expect(getShapeById('non_existent')).toBeUndefined();
  });
});
