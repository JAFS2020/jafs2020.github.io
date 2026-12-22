export interface Point {
  readonly x: number;
  readonly y: number;
}

/**
 * A box in isometric space. `along` runs up and to the right, `across` runs
 * down and to the right. Sizes are half lengths, in drawing units.
 */
export interface Box {
  readonly along: number;
  readonly across: number;
  readonly height: number;
  readonly offset?: Partial<Offset>;
}

interface Offset {
  readonly along: number;
  readonly across: number;
  readonly up: number;
}

export interface Faces {
  readonly top: string;
  readonly left: string;
  readonly right: string;
}

export function project(origin: Point, { along = 0, across = 0, up = 0 }: Partial<Offset>): Point {
  return { x: origin.x + along + across, y: origin.y + (across - along) / 2 - up };
}

/** Distance from the centre of a building to its front corner. */
export function frontDepth(boxes: readonly Box[]): number {
  return Math.max(
    ...boxes.map(({ along, across, offset = {} }) => {
      if (offset.up) return 0;
      return (across + along + (offset.across ?? 0) - (offset.along ?? 0)) / 2;
    }),
  );
}

export function facesOf(origin: Point, box: Box): Faces {
  const { along = 0, across = 0, up = 0 } = box.offset ?? {};
  const corner = (alongSide: number, acrossSide: number, level: number): string => {
    const { x, y } = project(origin, {
      along: along + alongSide * box.along,
      across: across + acrossSide * box.across,
      up: up + level * box.height,
    });
    return `${x},${y}`;
  };
  return {
    top: [corner(-1, -1, 1), corner(1, -1, 1), corner(1, 1, 1), corner(-1, 1, 1)].join(' '),
    left: [corner(-1, -1, 1), corner(-1, 1, 1), corner(-1, 1, 0), corner(-1, -1, 0)].join(' '),
    right: [corner(-1, 1, 1), corner(1, 1, 1), corner(1, 1, 0), corner(-1, 1, 0)].join(' '),
  };
}
