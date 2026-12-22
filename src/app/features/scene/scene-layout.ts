import { Message, ServiceId, Stage } from '../../domain/payment-flow';
import { Box, Point, project } from './isometric';

export type NodeId = ServiceId | 'client';

export interface SceneLayout {
  readonly width: number;
  readonly height: number;
  readonly scale: number;
  readonly nodes: Readonly<Record<NodeId, Point>>;
  /** Moves a label sideways when a road runs behind it. */
  readonly labelShift: Readonly<Partial<Record<NodeId, number>>>;
}

export const WIDE_LAYOUT: SceneLayout = {
  width: 1240,
  height: 690,
  scale: 1,
  labelShift: {},
  nodes: {
    client: { x: 110, y: 610 },
    gateway: { x: 340, y: 495 },
    payments: { x: 570, y: 380 },
    broker: { x: 800, y: 265 },
    risk: { x: 1030, y: 150 },
    ledger: { x: 1030, y: 380 },
  },
};

export const NARROW_LAYOUT: SceneLayout = {
  width: 400,
  height: 430,
  scale: 0.62,
  labelShift: { gateway: 42 },
  nodes: {
    client: { x: 80, y: 60 },
    gateway: { x: 200, y: 125 },
    payments: { x: 80, y: 205 },
    broker: { x: 200, y: 270 },
    risk: { x: 80, y: 360 },
    ledger: { x: 325, y: 345 },
  },
};

export const ROADS: readonly (readonly [NodeId, NodeId])[] = [
  ['client', 'gateway'],
  ['gateway', 'payments'],
  ['payments', 'broker'],
  ['broker', 'risk'],
  ['broker', 'ledger'],
];

/** Each silhouette hints at the job of the service. */
export const BUILDINGS: Readonly<Record<NodeId, readonly Box[]>> = {
  // A phone on a stand
  client: [
    { along: 26, across: 26, height: 8 },
    { along: 18, across: 5, height: 58, offset: { up: 8 } },
  ],
  // A gate
  gateway: [
    { along: 9, across: 30, height: 54, offset: { along: 24 } },
    { along: 9, across: 30, height: 54, offset: { along: -24 } },
    { along: 36, across: 30, height: 14, offset: { up: 54 } },
  ],
  // The tallest tower: it holds the rules
  payments: [
    { along: 42, across: 42, height: 14 },
    { along: 33, across: 33, height: 78, offset: { up: 14 } },
    { along: 38, across: 38, height: 8, offset: { up: 92 } },
  ],
  // A wide platform where work waits
  broker: [
    { along: 60, across: 60, height: 12 },
    { along: 54, across: 54, height: 12, offset: { up: 12 } },
  ],
  // A watchtower
  risk: [
    { along: 38, across: 38, height: 12 },
    { along: 20, across: 20, height: 52, offset: { up: 12 } },
    { along: 34, across: 34, height: 18, offset: { up: 64 } },
  ],
  // A pile of account books
  ledger: [
    { along: 40, across: 40, height: 16 },
    { along: 36, across: 38, height: 16, offset: { up: 18 } },
    { along: 40, across: 36, height: 16, offset: { up: 36 } },
    { along: 36, across: 38, height: 16, offset: { up: 54 } },
  ],
};

interface Stop {
  readonly node: NodeId;
  readonly along?: number;
  readonly across?: number;
  readonly up: number;
}

const STOPS: Readonly<Record<Stage, Stop>> = {
  atClient: { node: 'client', up: 66 },
  atGateway: { node: 'gateway', up: 68 },
  stored: { node: 'payments', up: 100 },
  riskQueue: { node: 'broker', along: 28, across: -18, up: 24 },
  assessing: { node: 'risk', up: 82 },
  decisionQueue: { node: 'broker', along: -28, across: -18, up: 24 },
  decided: { node: 'payments', up: 100 },
  ledgerQueue: { node: 'broker', across: 30, up: 24 },
  posting: { node: 'ledger', up: 70 },
};

export const COIN_THICKNESS = 8;

export interface Coin extends Point {
  readonly id: number;
  /** Changes on every move, which restarts the jump. */
  readonly jump: 'even' | 'odd';
  readonly repeated: boolean;
}

const STAGE_ORDER = Object.keys(STOPS) as Stage[];

export function placeCoins(messages: readonly Message[], layout: SceneLayout): readonly Coin[] {
  const piles = new Map<string, number>();
  return messages.map((message) => {
    const { node, along = 0, across = 0, up } = STOPS[message.stage];
    const pile = `${node}:${along}:${across}`;
    const level = piles.get(pile) ?? 0;
    piles.set(pile, level + 1);
    const { x, y } = project(layout.nodes[node], {
      along: along * layout.scale,
      across: across * layout.scale,
      up: (up + level * COIN_THICKNESS) * layout.scale,
    });
    return {
      id: message.id,
      x,
      y,
      jump: STAGE_ORDER.indexOf(message.stage) % 2 === 0 ? 'even' : 'odd',
      repeated: message.id !== message.idempotencyKey,
    };
  });
}
