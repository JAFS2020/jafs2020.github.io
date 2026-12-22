import { Vec3 } from './plan';

/** Units per second squared. Stronger than on Earth, because the city is a toy. */
export const GRAVITY = 30;
/** Share of the speed that is left after each bounce. */
const BOUNCE = 0.34;
const BOUNCES = 3;

/** A throw: sideways speed stays the same, and gravity does the rest. */
export interface Flight {
  readonly from: Vec3;
  readonly to: Vec3;
  /** Upward speed at the start. */
  readonly lift: number;
  /** Seconds until it lands. */
  readonly airTime: number;
  readonly landingSpeed: number;
}

/** Finds the throw that passes `clearance` above both ends and lands on target. */
export function planFlight(from: Vec3, to: Vec3, clearance: number): Flight {
  const top = Math.max(from[1], to[1]) + clearance;
  const lift = Math.sqrt(2 * GRAVITY * (top - from[1]));
  const landingSpeed = Math.sqrt(2 * GRAVITY * (top - to[1]));
  return { from, to, lift, landingSpeed, airTime: (lift + landingSpeed) / GRAVITY };
}

/** Changes where a coin in the air will land and keeps the speed it has. */
export function redirect(flight: Flight, seconds: number, to: Vec3): Flight {
  const from = positionAt(flight, seconds);
  const lift = flight.lift - GRAVITY * seconds;
  const landingSpeed = Math.sqrt(Math.max(0, lift ** 2 + 2 * GRAVITY * (from[1] - to[1])));
  return { from, to, lift, landingSpeed, airTime: Math.max(0, lift + landingSpeed) / GRAVITY };
}

export function positionAt(flight: Flight, seconds: number): Vec3 {
  const { from, to, lift, airTime } = flight;
  if (seconds >= airTime) return [to[0], to[1] + bounceHeight(flight, seconds - airTime), to[2]];
  const share = seconds / airTime;
  return [
    from[0] + (to[0] - from[0]) * share,
    from[1] + lift * seconds - (GRAVITY * seconds ** 2) / 2,
    from[2] + (to[2] - from[2]) * share,
  ];
}

/** Seconds until it lies still, bounces included. */
export function settleTime({ airTime, landingSpeed }: Flight): number {
  let total = airTime;
  for (let bounce = 1; bounce <= BOUNCES; bounce++) {
    total += (2 * landingSpeed * BOUNCE ** bounce) / GRAVITY;
  }
  return total;
}

function bounceHeight({ landingSpeed }: Flight, sinceLanding: number): number {
  let seconds = sinceLanding;
  for (let bounce = 1; bounce <= BOUNCES; bounce++) {
    const speed = landingSpeed * BOUNCE ** bounce;
    const duration = (2 * speed) / GRAVITY;
    if (seconds < duration) return speed * seconds - (GRAVITY * seconds ** 2) / 2;
    seconds -= duration;
  }
  return 0;
}
