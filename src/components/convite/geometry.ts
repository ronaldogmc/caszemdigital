export const WIDTH = 1080;
export const HEIGHT = 1920;
export const REST = { x: 990, y: 1840 };
export const END = { x: -1080, y: 1920 };
export interface Point { x: number; y: number }
const rectangle: Point[] = [{ x: 0, y: 0 }, { x: WIDTH, y: 0 }, { x: WIDTH, y: HEIGHT }, { x: 0, y: HEIGHT }];

export function clipHalfPlane(vertices: Point[], middle: Point, normal: Point, positive: boolean) {
  const result: Point[] = [];
  const distance = (p: Point) => ((p.x - middle.x) * normal.x + (p.y - middle.y) * normal.y) * (positive ? 1 : -1);
  for (let i = 0; i < vertices.length; i++) {
    const a = vertices[i];
    const b = vertices[(i + 1) % vertices.length];
    if (!a || !b) continue;
    const da = distance(a), db = distance(b);
    if (da >= 0) result.push(a);
    if ((da >= 0) !== (db >= 0)) {
      const t = da / (da - db);
      result.push({ x: a.x + t * (b.x - a.x), y: a.y + t * (b.y - a.y) });
    }
  }
  return result;
}

export function fold(point: Point) {
  const dx = WIDTH - point.x, dy = HEIGHT - point.y;
  const length = Math.max(Math.hypot(dx, dy), 0.001);
  const n = { x: dx / length, y: dy / length };
  const m = { x: (WIDTH + point.x) / 2, y: (HEIGHT + point.y) / 2 };
  const d = m.x * n.x + m.y * n.y;
  const polygon = (points: Point[]) => points.length >= 3 ? `polygon(${points.map(p => `${p.x}px ${p.y}px`).join(',')})` : 'polygon(0px 0px,0px 0px,0px 0px)';
  return {
    top: polygon(clipHalfPlane(rectangle, m, n, false)),
    flap: polygon(clipHalfPlane(rectangle, m, n, true)),
    matrix: [1 - 2 * n.x * n.x, -2 * n.x * n.y, -2 * n.x * n.y, 1 - 2 * n.y * n.y, 2 * d * n.x, 2 * d * n.y],
    n, m, d,
  };
}

export function shouldComplete(start: Point, end: Point) { return Math.abs(start.x - end.x) > 380; }
export function fitScale(width: number, height: number) { return Math.min(width / WIDTH, height / HEIGHT); }