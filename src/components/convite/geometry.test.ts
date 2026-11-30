import { describe, it, expect } from 'vitest';
import { END, REST, WIDTH, HEIGHT, clipHalfPlane, fitScale, fold, shouldComplete } from './geometry';

describe('Invitation coordinates and page turn rules', () => {
  it('fits the 1080×1920 stage on a 390×844 phone', () => {
    expect(fitScale(390, 844)).toBe(390 / 1080);
    expect(HEIGHT * fitScale(390, 844)).toBeLessThanOrEqual(844);
  });
  it('only completes a drag that exceeds 380 stage pixels', () => {
    expect(shouldComplete({ x: 1080, y: 1920 }, { x: 700, y: 1920 })).toBe(false);
    expect(shouldComplete({ x: 1080, y: 1920 }, { x: 699, y: 1920 })).toBe(true);
  });
  it('reflects the bottom-right corner exactly onto the pointer', () => {
    const result = fold(REST);
    const [a, b, c, d, e, f] = result.matrix;
    if (a === undefined || b === undefined || c === undefined || d === undefined || e === undefined || f === undefined) throw new Error('Incomplete reflection');
    expect(a * WIDTH + c * HEIGHT + e).toBeCloseTo(990);
    expect(b * WIDTH + d * HEIGHT + f).toBeCloseTo(1840);
  });
  it('clips the top to the specified non-positive half-plane', () => {
    const { n, m } = fold(REST);
    const clipped = clipHalfPlane([{ x: 0, y: 0 }, { x: WIDTH, y: 0 }, { x: WIDTH, y: HEIGHT }, { x: 0, y: HEIGHT }], m, n, false);
    expect(clipped.length).toBe(5);
    for (const p of clipped) expect((p.x - m.x) * n.x + (p.y - m.y) * n.y).toBeLessThanOrEqual(0.000001);
  });
  it('finishes the turn at the specified off-stage endpoint', () => {
    expect(END).toEqual({ x: -1080, y: 1920 });
    const { m, n } = fold(END);
    const clipped = clipHalfPlane([{ x: 0, y: 0 }, { x: WIDTH, y: 0 }, { x: WIDTH, y: HEIGHT }, { x: 0, y: HEIGHT }], m, n, false);
    expect(clipped.length).toBeGreaterThan(0);
    expect(clipped.every(point => point.x === 0)).toBe(true);
  });
});