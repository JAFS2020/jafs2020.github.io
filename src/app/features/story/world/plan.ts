import { ServiceId, Stage } from '../../../domain/payment-flow';
import { Place } from './piles';

export type Vec3 = readonly [number, number, number];

export interface Brick {
  readonly at: Vec3;
  readonly size: Vec3;
  readonly color: string;
}

export const COLORS = {
  blue: '#1d43e0',
  sky: '#5f86ff',
  white: '#fbfaf6',
  ink: '#191919',
  asleep: '#b9b3a4',
} as const;

/** Where each service stands. The flow runs from left to right. */
export const GROUND: Readonly<Record<ServiceId | 'client', Vec3>> = {
  client: [-9.6, 0, 0],
  gateway: [-5.8, 0, 0],
  payments: [-1.6, 0, 0],
  broker: [3, 0, 0],
  risk: [8.8, 0, -4],
  ledger: [7.8, 0, 4.2],
};

export const ROADS: readonly (readonly [Vec3, Vec3])[] = [
  [GROUND.client, GROUND.gateway],
  [GROUND.gateway, GROUND.payments],
  [GROUND.payments, GROUND.broker],
  [GROUND.broker, GROUND.risk],
  [GROUND.broker, GROUND.ledger],
];

const UNIT = 0.62;
const COIN_THICKNESS = 0.19;
export const COIN = { radius: 0.5, thickness: COIN_THICKNESS } as const;

/** Fills a grid with bricks and leaves out the ones the filter rejects. */
function grid(
  columns: number,
  rows: number,
  depth: number,
  colorAt: (column: number, row: number, layer: number) => string | null,
): readonly Brick[] {
  const bricks: Brick[] = [];
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      for (let layer = 0; layer < depth; layer++) {
        const color = colorAt(column, row, layer);
        if (!color) continue;
        bricks.push({
          at: [
            (column - (columns - 1) / 2) * UNIT,
            (row + 0.5) * UNIT,
            (layer - (depth - 1) / 2) * UNIT,
          ],
          size: [UNIT, UNIT, UNIT],
          color,
        });
      }
    }
  }
  return bricks;
}

const isShell = (column: number, layer: number, side: number): boolean =>
  column === 0 || layer === 0 || column === side - 1 || layer === side - 1;

/** Each shape hints at the job of the service. */
export const BRICKS: Readonly<Record<ServiceId, readonly Brick[]>> = {
  // An arch that every payment crosses
  gateway: grid(2, 5, 5, (_, row, layer) => {
    if (row === 4) return COLORS.white;
    return layer === 0 || layer === 4 || row === 3 ? COLORS.blue : null;
  }),
  // The tallest tower: it holds the rules
  payments: grid(4, 7, 4, (column, row, layer) => {
    if (row === 6) return COLORS.white;
    if (!isShell(column, layer, 4)) return null;
    return row % 2 === 1 && (column + layer) % 2 === 0 ? COLORS.sky : COLORS.blue;
  }),
  // A wide platform where work waits
  broker: grid(6, 1, 6, (column, _, layer) =>
    isShell(column, layer, 6) ? COLORS.blue : COLORS.white,
  ),
  // The base of a shield: it approves or declines
  risk: grid(4, 1, 5, () => COLORS.white),
  // A pile of account books
  ledger: grid(4, 5, 4, (_, row) => (row % 2 === 0 ? COLORS.blue : COLORS.white)),
};

export const SHIELD = { width: 2.5, height: 3, center: UNIT + 1.5, depth: -0.75 } as const;
/** Coins touch what they lie on: half a coin above the surface. */
const ROAD_LEVEL = 0.1 + COIN_THICKNESS / 2;
const PLATFORM_LEVEL = UNIT + COIN_THICKNESS / 2;

const beside = ([x, y, z]: Vec3, dx: number, dy: number, dz: number): Vec3 => [
  x + dx,
  y + dy,
  z + dz,
];

const STOPS: Readonly<Record<Stage, Vec3>> = {
  atClient: beside(GROUND.client, 1.2, ROAD_LEVEL, 0),
  atGateway: beside(GROUND.gateway, 1.35, ROAD_LEVEL, 0),
  stored: beside(GROUND.payments, -0.5, 7 * UNIT + COIN_THICKNESS / 2, 0),
  decided: beside(GROUND.payments, 0.6, 7 * UNIT + COIN_THICKNESS / 2, 0),
  riskQueue: beside(GROUND.broker, 0.9, PLATFORM_LEVEL, -0.95),
  decisionQueue: beside(GROUND.broker, -0.95, PLATFORM_LEVEL, 0),
  ledgerQueue: beside(GROUND.broker, 0.9, PLATFORM_LEVEL, 0.95),
  assessing: beside(GROUND.risk, -0.5, PLATFORM_LEVEL, 0.85),
  posting: beside(GROUND.ledger, 0, 5 * UNIT + COIN_THICKNESS / 2, 0),
};

export const SERVICE_AT: Readonly<Partial<Record<Stage, ServiceId>>> = {
  stored: 'payments',
  decided: 'payments',
  riskQueue: 'broker',
  decisionQueue: 'broker',
  ledgerQueue: 'broker',
  assessing: 'risk',
  posting: 'ledger',
};

export function coinPosition({ stage, level }: Place): Vec3 {
  const [x, y, z] = STOPS[stage];
  return [x, y + level * COIN.thickness, z];
}

/** Height a coin gains above both ends. Climbing needs more, to clear the edge of a roof. */
export function clearanceFor(from: Vec3, to: Vec3): number {
  const distance = Math.hypot(from[0] - to[0], from[2] - to[2]);
  return 0.55 + distance * 0.06 + Math.max(0, to[1] - from[1]) * 0.2;
}
