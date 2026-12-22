import { Point } from '../scene/isometric';

/** One thrown object. The styles turn these values into an arc, without a frame loop. */
export interface Flight {
  readonly id: string;
  readonly from: Point;
  readonly to: Point;
  readonly delay: number;
}

/** Custom properties that the `fly` animation reads. */
export function flightStyle({ from, to, delay }: Flight): string {
  return `--x0:${from.x}px;--y0:${from.y}px;--x1:${to.x}px;--y1:${to.y}px;--delay:${delay}ms`;
}
