import { InstancedMesh, Matrix4, MeshBasicMaterial, Quaternion, Scene, Vector3 } from 'three';
import {
  FlowState,
  SERVICE_IDS,
  ServiceId,
  advance,
  createFlow,
  paymentsAt,
  pushPayment,
  submitPayment,
  toggleService,
} from '../../../domain/payment-flow';
import { CoinPile } from './coins';
import { BrickField } from './pieces';
import { COIN } from './plan';

const FRAME = 1 / 60;
const FRAMES_PER_STEP = 75;
const HALF_BRICK = 0.31;
/** Rounded edges leave this much room. It is too small to see. */
const TOLERANCE = 0.03;

describe('coins and buildings', () => {
  it('never sink into each other while buildings hop and coins fly', () => {
    const world = createWorld();
    let flow: FlowState = createFlow();
    for (let frame = 0; frame < 60 * 5; frame++) world.step();

    let waiting: { service: ServiceId; id: number; at: number }[] = [];
    let deepestBrick = 0;
    let deepestCoin = 0;
    let closestCenters = Infinity;
    let tallestPile = 0;
    for (let frame = 0; frame < 60 * 90; frame++) {
      // The ledger naps for a while, so a pile grows and then empties.
      if (frame === 60 * 5 || frame === 60 * 25) flow = toggleService(flow, 'ledger');
      const inLine = flow.messages.filter(({ stage }) => stage === 'ledgerQueue').length;
      tallestPile = Math.max(tallestPile, inLine);
      if (frame % FRAMES_PER_STEP === 0 && waiting.length === 0) {
        flow = advance(submitPayment(flow));
        world.coins.show(flow.messages);
      }
      // A visitor taps a building every 1.7 seconds.
      if (frame % 102 === 50) {
        const service = SERVICE_IDS[(frame * 7) % SERVICE_IDS.length] ?? 'broker';
        world.greet(service);
        waiting = paymentsAt(flow, service)
          .map(({ id }, index) => ({ service, id, at: frame + 9 + index * 7 }))
          .reverse();
      }
      for (const { service, id } of waiting.filter(({ at }) => at <= frame)) {
        if (!world.coins.hasLanded(id)) continue;
        waiting = waiting.filter((launch) => launch.id !== id);
        if (!paymentsAt(flow, service).some((payment) => payment.id === id)) continue;
        world.coins.launch(id);
        flow = pushPayment(flow, id);
        world.coins.show(flow.messages);
      }
      world.step();
      deepestBrick = Math.max(deepestBrick, world.depthInBricks());
      deepestCoin = Math.max(deepestCoin, world.depthInCoins());
      closestCenters = Math.min(closestCenters, world.closestCenters());
    }
    expect(tallestPile).toBeGreaterThan(4);
    expect(deepestBrick).toBeLessThan(TOLERANCE);
    expect(deepestCoin).toBeLessThan(TOLERANCE);
    // In the air too: no coin goes through the middle of another one.
    expect(closestCenters).toBeGreaterThan(COIN.thickness / 2);
  }, 60_000);
});

function createWorld() {
  const scene = new Scene();
  const bricks = new BrickField(scene, new MeshBasicMaterial());
  const coins = new CoinPile(scene, (...where) => bricks.liftAt(...where));
  const [brickMesh, coinMesh] = scene.children as [InstancedMesh, InstancedMesh];
  const flatCoins = () =>
    positionsOf(coinMesh).filter(({ tilt, size }) => tilt < 0.01 && size === 1);
  return {
    coins,
    greet: (service: ServiceId) =>
      bricks.pieces.filter(({ owner }) => owner === service).forEach((piece) => piece.greet()),
    step: () => coins.update(FRAME, bricks.update(FRAME)),
    depthInBricks: () => {
      let depth = 0;
      for (const coin of flatCoins()) {
        for (const brick of positionsOf(brickMesh)) {
          const isAbove =
            Math.hypot(
              Math.max(0, Math.abs(coin.at.x - brick.at.x) - HALF_BRICK),
              Math.max(0, Math.abs(coin.at.z - brick.at.z) - HALF_BRICK),
            ) < COIN.radius;
          if (!isAbove) continue;
          const gap = Math.abs(coin.at.y - brick.at.y) - HALF_BRICK - COIN.thickness / 2;
          depth = Math.max(depth, -gap);
        }
      }
      return depth;
    },
    closestCenters: () => {
      const all = positionsOf(coinMesh).filter(({ size }) => size === 1);
      return Math.min(
        ...all.flatMap((a, index) => all.slice(index + 1).map((b) => a.at.distanceTo(b.at))),
      );
    },
    depthInCoins: () => {
      let depth = 0;
      const all = flatCoins();
      all.forEach((a, index) => {
        for (const b of all.slice(index + 1)) {
          if (Math.hypot(a.at.x - b.at.x, a.at.z - b.at.z) > COIN.radius * 2) continue;
          depth = Math.max(depth, COIN.thickness - Math.abs(a.at.y - b.at.y));
        }
      });
      return depth;
    },
  };
}

function positionsOf(mesh: InstancedMesh) {
  const matrix = new Matrix4();
  return Array.from({ length: mesh.count }, (_, index) => {
    mesh.getMatrixAt(index, matrix);
    const [at, rotation, scale] = [new Vector3(), new Quaternion(), new Vector3()];
    matrix.decompose(at, rotation, scale);
    return { at, tilt: 2 * Math.acos(Math.min(1, Math.abs(rotation.w))), size: scale.x };
  });
}
