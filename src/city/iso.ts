// The isometric projection. World units go in, picture units come out.
// x runs down to the right, y runs down to the left, and z goes up.
//
// This is the engine of the petak app. Only the colours are different: a part says which face it is, and the style
// sheet knows the colours. So a building changes its state without being drawn again.

export interface Point {
  readonly x: number;
  readonly y: number;
}

/** A filled shape in the picture. */
export interface Part {
  readonly d: string;
  readonly face: 'top' | 'side' | 'ink';
  /** How far a side is turned away from the left, from 0 to 100. The left and the right have different colours. */
  readonly turn?: number;
}

const ACROSS = 0.866;
const DOWN = 0.5;

/** Districts are this high, and everything else stands on them. */
export const SLAB = 14;

export const project = (x: number, y: number, z = 0): Point => ({ x: (x - y) * ACROSS, y: (x + y) * DOWN - z });

const short = (n: number): string => String(Math.round(n * 10) / 10);
const text = (p: Point): string => `${short(p.x)} ${short(p.y)}`;

export const path = (points: readonly Point[], z: number, close = false): string =>
  `M${points.map((p) => text(project(p.x, p.y, z))).join('L')}${close ? 'Z' : ''}`;

/** Places something flat on the ground or on a roof. The text or icon starts at the given point. */
export const flat = (x: number, y: number, z: number, scale = 1): string => {
  const at = project(x, y, z);
  const a = short(ACROSS * scale * 100);
  const b = short(DOWN * scale * 100);
  return `translate(${text(at)}) scale(.01) matrix(${a} ${b} -${a} ${b} 0 0)`;
};

export const box = (x: number, y: number, width: number, depth: number): Point[] => [
  { x, y },
  { x: x + width, y },
  { x: x + width, y: y + depth },
  { x, y: y + depth },
];

export const ring = (x: number, y: number, radius: number, corners: number, turn = 0): Point[] =>
  Array.from({ length: corners }, (_, i) => {
    const angle = turn + (i * 2 * Math.PI) / corners;
    return { x: x + radius * Math.cos(angle), y: y + radius * Math.sin(angle) };
  });

/** A solid with straight sides. Only the sides that face the viewer are drawn. */
export const solid = (outline: readonly Point[], z: number, height: number): Part[] => {
  const middle = {
    x: outline.reduce((sum, p) => sum + p.x, 0) / outline.length,
    y: outline.reduce((sum, p) => sum + p.y, 0) / outline.length,
  };
  const parts: Part[] = [];
  outline.forEach((a, i) => {
    const b = outline[(i + 1) % outline.length] ?? a;
    const nx = (a.x + b.x) / 2 - middle.x;
    const ny = (a.y + b.y) / 2 - middle.y;
    const length = Math.hypot(nx, ny);
    if ((nx + ny) / length <= 0.02) return;
    const share = Math.min(1, Math.max(0, (nx - ny) / length / 1.42 / 2 + 0.5));
    const corners = [
      project(a.x, a.y, z + height),
      project(b.x, b.y, z + height),
      project(b.x, b.y, z),
      project(a.x, a.y, z),
    ];
    parts.push({ d: `M${corners.map(text).join('L')}Z`, face: 'side', turn: Math.round(share * 100) });
  });
  parts.push({ d: path(outline, z + height, true), face: 'top' });
  return parts;
};
