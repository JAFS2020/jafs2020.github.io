import { Stage } from '../../../domain/payment-flow';
import { planFlight, positionAt } from './flight';
import { BRICKS, COIN, GROUND, Vec3, clearanceFor, coinPosition } from './plan';

const LAUNCH = 2.1;
const HALF_BRICK = 0.31;
const ROUTES: readonly (readonly [Stage, Stage])[] = [
  ['atClient', 'atGateway'],
  ['atGateway', 'atClient'],
  ['atGateway', 'stored'],
  ['stored', 'riskQueue'],
  ['riskQueue', 'assessing'],
  ['assessing', 'decisionQueue'],
  ['decisionQueue', 'decided'],
  ['decided', 'ledgerQueue'],
  ['ledgerQueue', 'posting'],
];
const bricks = (Object.keys(BRICKS) as (keyof typeof BRICKS)[]).flatMap((service) =>
  BRICKS[service].map(({ at }) => add(at, GROUND[service])),
);

describe('world plan', () => {
  it.each(ROUTES)('flies from %s to %s without touching a building', (start, end) => {
    const from = coinPosition({ stage: start, level: 0 });
    const to = coinPosition({ stage: end, level: 0 });
    // Only services can be tapped, so nothing is launched from the phone or back to it.
    const isLaunchable = start !== 'atClient' && end !== 'atClient';
    for (const extra of isLaunchable ? [0, LAUNCH] : [0]) {
      const flight = planFlight(from, to, clearanceFor(from, to) + extra);
      expect(smallestGap(flight)).toBeGreaterThan(0);
    }
  });

  it('stacks coins so that they touch and do not overlap', () => {
    const [low, high] = [0, 1].map((level) => coinPosition({ stage: 'ledgerQueue', level }));
    expect((high?.[1] ?? 0) - (low?.[1] ?? 0)).toBeCloseTo(COIN.thickness);
  });

  it('keeps the brick count low enough for a phone', () => {
    expect(bricks.length).toBeLessThan(400);
  });
});

/** Treats the spinning coin as a ball. The ends are left out: there it rests on a surface. */
function smallestGap(flight: ReturnType<typeof planFlight>): number {
  let smallest = Infinity;
  for (let share = 0.14; share <= 0.86; share += 0.01) {
    const coin = positionAt(flight, flight.airTime * share);
    for (const brick of bricks) {
      const outside = coin.map((value, axis) =>
        Math.max(0, Math.abs(value - (brick[axis] ?? 0)) - HALF_BRICK),
      );
      smallest = Math.min(smallest, Math.hypot(...outside) - COIN.radius);
    }
  }
  return smallest;
}

function add(a: Vec3, b: Vec3): Vec3 {
  return [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
}
