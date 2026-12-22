import {
  Color,
  InstancedMesh,
  Material,
  Matrix4,
  Object3D,
  Quaternion,
  Scene,
  Vector3,
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { ServiceId } from '../../../domain/payment-flow';
import { BRICKS, COLORS, GROUND } from './plan';

const UPRIGHT = new Quaternion();
export const HOP_SECONDS = 0.5;
const HOP_HEIGHT = 0.55;
const between = (min: number, max: number): number => min + Math.random() * (max - min);

/** The arc of a jump under gravity. Progress goes from zero to one. */
export function hopHeight(progress: number): number {
  const share = Math.min(1, Math.max(0, progress));
  return 4 * HOP_HEIGHT * share * (1 - share);
}

type Phase = 'resting' | 'arriving' | 'hopping';

/** One part of a building. It flies into place at the start and hops when greeted. */
export class Piece {
  readonly position: Vector3;
  readonly rotation = new Quaternion();
  private phase: Phase = 'arriving';
  private wait: number;
  private hop = 0;

  constructor(
    readonly owner: ServiceId,
    private readonly home: Vector3,
  ) {
    this.position = home.clone().add(new Vector3(between(-5, 5), between(6, 13), between(-5, 5)));
    this.rotation.setFromAxisAngle(
      new Vector3(between(-1, 1), between(-1, 1), between(-1, 1)).normalize(),
      between(1, 5),
    );
    // Left to right and lower parts first, as a builder would do it.
    this.wait = 0.25 + (home.x + 10) * 0.055 + home.y * 0.17 + between(0, 0.15);
  }

  get isMoving(): boolean {
    return this.phase !== 'resting';
  }

  /** How far it is above its place while it hops. */
  get lift(): number {
    return this.phase === 'hopping' ? this.position.y - this.home.y : 0;
  }

  isUnder(x: number, z: number, reach: number): boolean {
    return Math.abs(this.home.x - x) < reach && Math.abs(this.home.z - z) < reach;
  }

  greet(): void {
    if (this.phase !== 'resting') return;
    const [x, , z] = GROUND[this.owner];
    this.wait = (this.home.x - x + this.home.z - z + 2) * 0.05;
    this.hop = 0;
    this.phase = 'hopping';
  }

  update(seconds: number): void {
    if (this.phase === 'resting') return;
    this.wait -= seconds;
    if (this.wait > 0) return;
    if (this.phase === 'arriving') this.arrive(seconds);
    else this.jump(seconds);
  }

  private arrive(seconds: number): void {
    const step = 1 - Math.exp(-8 * seconds);
    this.position.lerp(this.home, step);
    this.rotation.slerp(UPRIGHT, step);
    if (this.position.distanceToSquared(this.home) < 0.00002) this.rest();
  }

  private jump(seconds: number): void {
    this.hop += seconds / HOP_SECONDS;
    this.position.y = this.home.y + hopHeight(this.hop);
    if (this.hop >= 1) this.rest();
  }

  private rest(): void {
    this.position.copy(this.home);
    this.rotation.identity();
    this.phase = 'resting';
  }
}

/** Draws every brick of every building in one call. */
export class BrickField {
  readonly pieces: readonly Piece[];
  private readonly mesh: InstancedMesh;
  private readonly sizes: readonly Vector3[];
  private readonly colors: readonly Color[];
  private readonly matrix = new Matrix4();

  constructor(scene: Scene, material: Material) {
    const parts = (Object.keys(BRICKS) as ServiceId[]).flatMap((owner) =>
      BRICKS[owner].map((brick) => ({ owner, brick })),
    );
    this.pieces = parts.map(
      ({ owner, brick }) =>
        new Piece(owner, new Vector3(...brick.at).add(new Vector3(...GROUND[owner]))),
    );
    this.sizes = parts.map(({ brick }) => new Vector3(...brick.size).multiplyScalar(0.985));
    this.colors = parts.map(({ brick }) => new Color(brick.color));
    this.mesh = new InstancedMesh(new RoundedBoxGeometry(1, 1, 1, 3, 0.1), material, parts.length);
    this.mesh.castShadow = true;
    this.mesh.receiveShadow = true;
    this.mesh.frustumCulled = false;
    scene.add(this.mesh);
    this.pieces.forEach((_, index) => this.draw(index));
    this.colors.forEach((color, index) => this.mesh.setColorAt(index, color));
  }

  get isBuilt(): boolean {
    return this.pieces.every(({ isMoving }) => !isMoving);
  }

  paint(owner: ServiceId, isAwake: boolean): void {
    const asleep = new Color(COLORS.asleep);
    this.pieces.forEach((piece, index) => {
      if (piece.owner !== owner) return;
      this.mesh.setColorAt(index, isAwake ? (this.colors[index] ?? asleep) : asleep);
    });
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }

  /** Height of the highest hopping brick under a point. Coins lie on it. */
  liftAt(service: ServiceId, x: number, z: number, reach: number): number {
    let lift = 0;
    for (const piece of this.pieces) {
      if (piece.owner === service && piece.isUnder(x, z, reach)) lift = Math.max(lift, piece.lift);
    }
    return lift;
  }

  /** Returns whether a brick moved. */
  update(seconds: number): boolean {
    let changed = false;
    this.pieces.forEach((piece, index) => {
      if (!piece.isMoving) return;
      piece.update(seconds);
      this.draw(index);
      changed = true;
    });
    if (changed) this.mesh.instanceMatrix.needsUpdate = true;
    return changed;
  }

  private draw(index: number): void {
    const piece = this.pieces[index];
    const size = this.sizes[index];
    if (!piece || !size) return;
    this.mesh.setMatrixAt(index, this.matrix.compose(piece.position, piece.rotation, size));
  }
}

/** A single object, such as the shield, that moves like a brick. */
export class LoosePart {
  constructor(
    readonly piece: Piece,
    private readonly object: Object3D,
  ) {
    object.position.copy(piece.position);
  }

  update(seconds: number): boolean {
    if (!this.piece.isMoving) return false;
    this.piece.update(seconds);
    this.object.position.copy(this.piece.position);
    this.object.quaternion.copy(this.piece.rotation);
    return true;
  }
}
