import {
  InstancedMesh,
  LatheGeometry,
  Matrix4,
  MeshPhysicalMaterial,
  Quaternion,
  Scene,
  Vector2,
  Vector3,
} from 'three';
import { MAX_IN_FLIGHT, ServiceId, Stage } from '../../../domain/payment-flow';
import { Flight, planFlight, positionAt, redirect, settleTime } from './flight';
import { Place, arrangePiles } from './piles';
import { COIN, SERVICE_AT, Vec3, clearanceFor, coinPosition } from './plan';

/** Half a coin plus half a brick: bricks inside this distance touch the coin. */
const REACH = COIN.radius + 0.31;
const LAUNCH_CLEARANCE = 2.1;
const LAUNCH_TURNS = 3;
/** A payment that is finished leaves the city and lands here, relative to the ledger. */
const FAREWELL: Vec3 = [3.6, -3, 1.6];
const FADE_PER_SECOND = 5;
const LANDING_WOBBLE = 0.16;
const SIDE = new Vector3(0, 0, 1);

/** Tells how much the building under a coin is raised right now. */
type LiftAt = (service: ServiceId, x: number, z: number, reach: number) => number;

interface Coin {
  readonly flight: Flight;
  readonly turns: number;
  readonly restsOn: ServiceId | undefined;
  time: number;
  /** How far its building lifts it in this frame. */
  lift: number;
  size: number;
  leaving: boolean;
}

export class CoinPile {
  private readonly coins = new Map<number, Coin>();
  private readonly launched = new Set<number>();
  private places: ReadonlyMap<number, Place> = new Map();
  private readonly mesh: InstancedMesh;
  private readonly matrix = new Matrix4();
  private readonly position = new Vector3();
  private readonly rotation = new Quaternion();
  private readonly scale = new Vector3();

  constructor(
    scene: Scene,
    private readonly liftAt: LiftAt,
  ) {
    const material = new MeshPhysicalMaterial({
      color: '#ffc21f',
      metalness: 0.55,
      roughness: 0.28,
      clearcoat: 0.6,
    });
    // Twice the limit leaves room for coins that are still disappearing.
    this.mesh = new InstancedMesh(coinShape(), material, MAX_IN_FLIGHT * 2);
    this.mesh.castShadow = true;
    this.mesh.receiveShadow = true;
    this.mesh.frustumCulled = false;
    scene.add(this.mesh);
  }

  show(payments: readonly { readonly id: number; readonly stage: Stage }[]): void {
    const before = this.places;
    const { places, swaps } = arrangePiles(before, payments);
    this.places = places;
    for (const [a, b] of swaps) this.trade(a, b);
    for (const [id, coin] of this.coins) {
      if (!places.has(id) && !coin.leaving) this.sendAway(id, coin);
    }
    for (const [id, place] of places) {
      const at = coinPosition(place);
      const restsOn = SERVICE_AT[place.stage];
      const coin = this.coins.get(id);
      if (!coin) this.coins.set(id, { ...appear(at), restsOn });
      else if (before.get(id)?.stage !== place.stage) this.move(id, coin, at, restsOn);
      else if (coin.flight.to[1] !== at[1]) this.adjust(id, coin, at);
    }
  }

  hasLanded(id: number): boolean {
    const coin = this.coins.get(id);
    return !coin || coin.time >= coin.flight.airTime;
  }

  launch(id: number): void {
    this.launched.add(id);
  }

  /** Returns whether a coin moved. `isShaking` says that a building is moving. */
  update(seconds: number, isShaking: boolean): boolean {
    const isStill = [...this.coins.values()].every(
      ({ flight, time, size, leaving }) => time >= settleTime(flight) && size === 1 && !leaving,
    );
    if (isStill && !isShaking && this.mesh.count === this.coins.size) return false;

    let slot = 0;
    for (const [id, coin] of this.coins) {
      coin.time += seconds;
      coin.lift = this.liftOf(coin);
      // A coin that flies away disappears only when it is about to land.
      const isFading = coin.leaving && coin.time > coin.flight.airTime * 0.85;
      const growth = isFading ? -FADE_PER_SECOND : coin.leaving ? 0 : FADE_PER_SECOND;
      coin.size = Math.min(1, Math.max(0, coin.size + growth * seconds));
      if (isFading && coin.size === 0) {
        this.coins.delete(id);
        continue;
      }
      if (slot >= MAX_IN_FLIGHT * 2) break;
      this.rotation.setFromAxisAngle(SIDE, tilt(coin));
      this.mesh.setMatrixAt(
        slot,
        this.matrix.compose(
          this.position.set(...locate(coin)),
          this.rotation,
          this.scale.setScalar(coin.size),
        ),
      );
      slot += 1;
    }
    this.mesh.count = slot;
    this.mesh.instanceMatrix.needsUpdate = true;
    return true;
  }

  private move(id: number, coin: Coin, to: Vec3, restsOn: ServiceId | undefined): void {
    const from = locate(coin);
    const isLaunched = this.launched.delete(id);
    const clearance = clearanceFor(from, to) + (isLaunched ? LAUNCH_CLEARANCE : 0);
    this.coins.set(id, {
      ...coin,
      flight: planFlight(from, to, clearance),
      turns: isLaunched ? LAUNCH_TURNS : 1,
      restsOn,
      time: 0,
      lift: 0,
    });
  }

  /** The pile under a coin changed. In the air it keeps its speed, at rest it drops. */
  private adjust(id: number, coin: Coin, to: Vec3): void {
    const isFlying = coin.time < coin.flight.airTime;
    const flight = isFlying
      ? redirect(coin.flight, coin.time, to)
      : planFlight(coin.flight.to, to, 0);
    this.coins.set(id, { ...coin, flight, turns: isFlying ? coin.turns : 0, time: 0 });
  }

  private trade(a: number, b: number): void {
    const [first, second] = [this.coins.get(a), this.coins.get(b)];
    if (!first || !second) return;
    this.coins.set(a, second);
    this.coins.set(b, first);
  }

  private sendAway(id: number, coin: Coin): void {
    const from = locate(coin);
    const isLaunched = this.launched.delete(id);
    const to: Vec3 = isLaunched
      ? [from[0] + FAREWELL[0], from[1] + FAREWELL[1], from[2] + FAREWELL[2]]
      : from;
    this.coins.set(id, {
      ...coin,
      flight: planFlight(from, to, isLaunched ? LAUNCH_CLEARANCE : 0),
      turns: isLaunched ? LAUNCH_TURNS : 0,
      restsOn: isLaunched ? undefined : coin.restsOn,
      time: 0,
      lift: 0,
      leaving: true,
    });
  }

  /** A resting coin follows its building. One about to land never sinks into it. */
  private liftOf({ flight, time, restsOn }: Coin): number {
    if (!restsOn) return 0;
    const [x, , z] = flight.to;
    const lift = this.liftAt(restsOn, x, z, REACH);
    if (lift === 0 || time >= flight.airTime) return lift;
    const position = positionAt(flight, time);
    const isOver = Math.hypot(position[0] - x, position[2] - z) < REACH;
    return isOver ? Math.max(0, flight.to[1] + lift - position[1]) : 0;
  }
}

function appear(at: Vec3): Coin {
  return {
    flight: planFlight(at, at, 0),
    turns: 0,
    restsOn: undefined,
    time: 0,
    lift: 0,
    size: 0,
    leaving: false,
  };
}

function locate(coin: Coin): Vec3 {
  const [x, y, z] = positionAt(coin.flight, coin.time);
  // A tilted coin stands on its edge, so its center is higher.
  const edge = coin.time < coin.flight.airTime ? 0 : Math.abs(Math.sin(tilt(coin))) * COIN.radius;
  return [x, y + coin.lift + edge, z];
}

/** Turns at a steady speed in the air, lands flat and wobbles while it bounces. */
function tilt({ flight, time, turns }: Coin): number {
  if (turns === 0) return 0;
  if (time < flight.airTime) return (-time / flight.airTime) * turns * Math.PI * 2;
  const bouncing = settleTime(flight) - flight.airTime;
  const left = Math.max(0, 1 - (time - flight.airTime) / bouncing);
  return Math.sin((1 - left) * Math.PI * 5) * LANDING_WOBBLE * left;
}

/** A disc with a raised edge, so light separates the coins of a pile. */
function coinShape(): LatheGeometry {
  const { radius, thickness } = COIN;
  const half = thickness / 2;
  const profile: readonly (readonly [number, number])[] = [
    [0, -half * 0.6],
    [radius * 0.74, -half * 0.6],
    [radius * 0.8, -half],
    [radius * 0.95, -half],
    [radius, -half * 0.6],
    [radius, half * 0.6],
    [radius * 0.95, half],
    [radius * 0.8, half],
    [radius * 0.74, half * 0.6],
    [0, half * 0.6],
  ];
  return new LatheGeometry(
    profile.map(([x, y]) => new Vector2(x, y)),
    40,
  );
}
