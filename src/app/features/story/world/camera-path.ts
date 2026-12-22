import { PerspectiveCamera, Vector3 } from 'three';
import { Vec3 } from './plan';

interface View {
  readonly from: Vec3;
  readonly to: Vec3;
  /** Moves the picture aside to leave room for text. Fractions of the screen. */
  readonly shift: readonly [number, number];
}

/** One view for each chapter. */
const LANDSCAPE: readonly View[] = [
  { from: [-5, 8.6, 24.5], to: [0.1, 1.2, 0], shift: [0, 0.15] },
  { from: [3.5, 8.4, 21], to: [5.6, 1, 1.2], shift: [0.05, 0.14] },
  { from: [2.2, 10.5, 19.5], to: [3.4, 0.5, 0.8], shift: [0.03, 0.21] },
  { from: [2.6, 14.5, 23.5], to: [0.3, 0.6, 0.4], shift: [0.03, 0.02] },
];

const PORTRAIT: readonly View[] = [
  { from: [-29, 22, 17], to: [-0.4, 0.4, 0], shift: [0, 0.12] },
  { from: [-4, 13, 26], to: [6.6, 1, 1.8], shift: [0, 0.14] },
  { from: [-5.5, 12.5, 19], to: [4, 0.8, 0.2], shift: [0, 0.18] },
  { from: [-35, 32, 17], to: [-0.4, 0, 0], shift: [-0.15, -0.02] },
];

export const CHAPTERS = LANDSCAPE.length;

const STILL = 0.002;
/** Short windows need the city higher, so labels do not touch the controls. */
const SHORT_WINDOW_PX = 660;
const SHORT_WINDOW_LIFT = 0.09;

const mix = (a: number, b: number, amount: number): number => a + (b - a) * amount;
const smooth = (value: number): number => value * value * (3 - 2 * value);

export class CameraRig {
  readonly camera = new PerspectiveCamera(32, 1, 0.5, 90);
  private readonly target = new Vector3();
  private width = 1;
  private height = 1;
  private chapter = 0;
  private readonly sway = { x: 0, y: 0 };

  resize(width: number, height: number): void {
    this.width = width;
    this.height = height;
    this.camera.aspect = width / height;
  }

  /**
   * `chapter` can be a fraction while the visitor scrolls between two views.
   * Returns whether the picture changed.
   */
  update(seconds: number, chapter: number, pointer: { x: number; y: number }): boolean {
    const remaining =
      Math.abs(chapter - this.chapter) +
      Math.abs(pointer.x - this.sway.x) +
      Math.abs(pointer.y - this.sway.y);
    const follow = 1 - Math.exp(-5 * seconds);
    this.chapter = mix(this.chapter, chapter, follow);
    this.sway.x = mix(this.sway.x, pointer.x, follow * 0.6);
    this.sway.y = mix(this.sway.y, pointer.y, follow * 0.6);

    const views = this.camera.aspect < 1 ? PORTRAIT : LANDSCAPE;
    const index = Math.min(Math.floor(this.chapter), views.length - 2);
    const current = views[index];
    const next = views[index + 1];
    if (!current || !next) return false;
    const amount = smooth(this.chapter - index);
    const along = (a: Vec3, b: Vec3, axis: 0 | 1 | 2) => mix(a[axis], b[axis], amount);

    // Narrow landscape windows need more distance to show the whole flow.
    const distance = this.camera.aspect < 1 ? 1 : Math.max(1, 1.65 / this.camera.aspect);
    this.target.set(
      along(current.to, next.to, 0),
      along(current.to, next.to, 1),
      along(current.to, next.to, 2),
    );
    this.camera.position
      .set(
        along(current.from, next.from, 0),
        along(current.from, next.from, 1),
        along(current.from, next.from, 2),
      )
      .sub(this.target)
      .multiplyScalar(distance)
      .add(this.target);
    // Buttons follow the buildings in the last view, so it moves much less.
    const calm = this.chapter > 2 ? 1 - (this.chapter - 2) * 0.8 : 1;
    this.camera.position.x += this.sway.x * 1.4 * calm;
    this.camera.position.y -= this.sway.y * 0.8 * calm;
    this.camera.lookAt(this.target);
    const isShort = this.height < SHORT_WINDOW_PX && this.camera.aspect >= 1;
    const lift = isShort ? Math.max(0, this.chapter - 2) * SHORT_WINDOW_LIFT : 0;
    this.camera.setViewOffset(
      this.width,
      this.height,
      -mix(current.shift[0], next.shift[0], amount) * this.width,
      (lift - mix(current.shift[1], next.shift[1], amount)) * this.height,
      this.width,
      this.height,
    );
    return remaining > STILL;
  }
}
