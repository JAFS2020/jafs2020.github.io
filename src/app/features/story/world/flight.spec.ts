import { GRAVITY, planFlight, positionAt, redirect, settleTime } from './flight';
import { Vec3 } from './plan';

const from: Vec3 = [0, 4, 0];
const to: Vec3 = [5, 1, 2];
const flight = planFlight(from, to, 2);

describe('coin flight', () => {
  it('starts and lands exactly where it should', () => {
    expect(positionAt(flight, 0)).toEqual(from);
    positionAt(flight, flight.airTime).forEach((value, axis) =>
      expect(value).toBeCloseTo(to[axis] ?? NaN),
    );
  });

  it('falls with constant gravity and keeps its sideways speed', () => {
    const step = 0.01;
    for (let time = step; time < flight.airTime - step; time += step) {
      const [before, now, after] = [time - step, time, time + step].map((t) =>
        positionAt(flight, t),
      );
      if (!before || !now || !after) throw new Error('Missing sample');
      expect((after[1] - 2 * now[1] + before[1]) / step ** 2).toBeCloseTo(-GRAVITY, 3);
      expect((after[0] - now[0]) / step).toBeCloseTo((now[0] - before[0]) / step);
    }
  });

  it('reaches the planned height', () => {
    expect(positionAt(flight, flight.lift / GRAVITY)[1]).toBeCloseTo(6);
  });

  it('bounces lower each time and then lies still', () => {
    const heights = Array.from(
      { length: 300 },
      (_, index) =>
        positionAt(
          flight,
          flight.airTime + (index * (settleTime(flight) - flight.airTime)) / 300,
        )[1] - 1,
    );
    expect(Math.min(...heights)).toBeGreaterThanOrEqual(-1e-9);
    expect(Math.max(...heights)).toBeLessThan(1);
    expect(Math.max(...heights.slice(230))).toBeLessThan(0.1);
    expect(positionAt(flight, settleTime(flight) + 1)).toEqual(to);
  });

  it('changes its landing point without a jerk', () => {
    const later: Vec3 = [5, 0.8, 2];
    const turned = redirect(flight, 0.3, later);
    expect(turned.from).toEqual(positionAt(flight, 0.3));
    expect(turned.lift).toBeCloseTo(flight.lift - GRAVITY * 0.3);
    positionAt(turned, turned.airTime).forEach((value, axis) =>
      expect(value).toBeCloseTo(later[axis] ?? NaN),
    );
  });

  it('simply drops when nothing pushes it up', () => {
    const drop = planFlight([0, 2, 0], [0, 1, 0], 0);
    expect(drop.lift).toBe(0);
    expect(drop.airTime).toBeCloseTo(Math.sqrt(2 / GRAVITY));
  });
});
