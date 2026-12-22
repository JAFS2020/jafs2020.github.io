import {
  BoxGeometry,
  DirectionalLight,
  ExtrudeGeometry,
  Group,
  HemisphereLight,
  Material,
  Mesh,
  MeshPhysicalMaterial,
  NeutralToneMapping,
  PlaneGeometry,
  PMREMGenerator,
  Raycaster,
  Scene,
  ShadowMaterial,
  Shape,
  Vector2,
  Vector3,
  WebGLRenderer,
} from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { Message, SERVICE_IDS, ServiceId } from '../../../domain/payment-flow';
import { CameraRig } from './camera-path';
import { CoinPile } from './coins';
import { BrickField, LoosePart, Piece } from './pieces';
import { COLORS, GROUND, ROADS, SHIELD } from './plan';

const MAX_PIXEL_RATIO = 1.5;
/** Draws a little longer, so the last small movements finish. */
const REST_AFTER_SECONDS = 0.3;
/** Corners of the check mark, as fractions of half the shield width. */
const CHECK_MARK = [
  [-0.56, 0.06],
  [-0.36, 0.26],
  [-0.12, 0.02],
  [0.4, 0.54],
  [0.6, 0.34],
  [-0.12, -0.38],
] as const;
const SLOW_FRAME_SECONDS = 0.03;
const LONGEST_STEP_SECONDS = 0.05;

/** Labels stand in front. The one for risk stands beside it, or it would cover the ledger. */
const FRONT_LABEL = [0, 1.9] as const;
const RISK_LABEL = [-2.7, -1.6] as const;

type Running = Readonly<Record<ServiceId, boolean>>;

/** Draws the story in 3D. It only shows state: the rules live in the domain. */
export class World {
  private readonly renderer: WebGLRenderer;
  private readonly scene = new Scene();
  private readonly rig = new CameraRig();
  private readonly bricks: BrickField;
  private readonly coins: CoinPile;
  private readonly shield: LoosePart;
  private readonly shieldPaint: MeshPhysicalMaterial;
  private readonly hitAreas: readonly Mesh[];
  private readonly pointer = new Vector2(0, 0);
  private readonly raycaster = new Raycaster();
  private readonly resizeObserver: ResizeObserver;
  private readonly visibilityObserver: IntersectionObserver;
  private running: Running = {
    gateway: true,
    payments: true,
    broker: true,
    risk: true,
    ledger: true,
  };
  private messages: readonly Message[] = [];
  private isBuilt = false;
  private chapter = 0;
  private lastTime = 0;
  private averageFrame = 0.016;
  private stillFor = 0;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly onFrame: () => void,
  ) {
    this.renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true });
    this.renderer.toneMapping = NeutralToneMapping;
    this.renderer.shadowMap.enabled = true;

    const glossy = new MeshPhysicalMaterial({ roughness: 0.36, clearcoat: 0.55 });
    this.addLight();
    this.addGround();
    this.addPhone(glossy);
    this.bricks = new BrickField(this.scene, glossy);
    this.shieldPaint = glossy.clone();
    this.shieldPaint.color.set(COLORS.blue);
    this.shield = this.addShield(glossy);
    this.coins = new CoinPile(this.scene, (service, x, z, reach) =>
      this.bricks.liftAt(service, x, z, reach),
    );
    this.hitAreas = this.addHitAreas();

    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(canvas);
    this.visibilityObserver = new IntersectionObserver(([entry]) => {
      this.lastTime = 0;
      this.renderer.setAnimationLoop(entry?.isIntersecting ? (time) => this.frame(time) : null);
    });
    this.visibilityObserver.observe(canvas);
    this.resize();
  }

  show(messages: readonly Message[], running: Running): void {
    for (const service of SERVICE_IDS) {
      if (running[service] === this.running[service]) continue;
      this.bricks.paint(service, running[service]);
    }
    this.shieldPaint.color.set(running.risk ? COLORS.blue : COLORS.asleep);
    this.running = running;
    this.messages = messages;
    if (this.isBuilt) this.coins.show(messages);
  }

  /** The building hops to answer the visitor. */
  greet(service: ServiceId): void {
    for (const piece of [...this.bricks.pieces, this.shield.piece]) {
      if (piece.owner === service) piece.greet();
    }
  }

  hasLanded(payment: number): boolean {
    return this.coins.hasLanded(payment);
  }

  /** Makes the next move of a payment higher and faster. */
  launch(payment: number): void {
    this.coins.launch(payment);
  }

  goTo(chapter: number): void {
    this.chapter = chapter;
  }

  /** Coordinates go from -1 to 1, as in the graphics library. */
  pointAt(x: number, y: number): void {
    this.pointer.set(x, y);
  }

  serviceAtPointer(): ServiceId | null {
    this.raycaster.setFromCamera(this.pointer, this.rig.camera);
    const [hit] = this.raycaster.intersectObjects([...this.hitAreas]);
    return (hit?.object.userData['service'] as ServiceId | undefined) ?? null;
  }

  /** Screen position under a service, in pixels, to place its label. */
  labelPosition(service: ServiceId): { x: number; y: number } {
    const [x, , z] = GROUND[service];
    const [side, front] = service === 'risk' ? RISK_LABEL : FRONT_LABEL;
    const point = new Vector3(x + side, 0, z + front).project(this.rig.camera);
    return {
      x: ((point.x + 1) / 2) * this.canvas.clientWidth,
      y: ((1 - point.y) / 2) * this.canvas.clientHeight,
    };
  }

  dispose(): void {
    this.renderer.setAnimationLoop(null);
    this.resizeObserver.disconnect();
    this.visibilityObserver.disconnect();
    this.scene.environment?.dispose();
    this.scene.traverse((object) => {
      if (!(object instanceof Mesh)) return;
      object.geometry.dispose();
      (object.material as Material).dispose();
    });
    this.renderer.dispose();
  }

  private frame(time: number): void {
    const elapsed = this.lastTime ? (time - this.lastTime) / 1000 : 0.016;
    this.lastTime = time;
    this.adaptQuality(elapsed);
    const seconds = Math.min(elapsed, LONGEST_STEP_SECONDS);

    this.openWhenBuilt();
    const isShaking = [this.bricks.update(seconds), this.shield.update(seconds)].includes(true);
    const isMoving = [
      this.rig.update(seconds, this.chapter, this.pointer),
      this.coins.update(seconds, isShaking),
      isShaking,
    ].includes(true);
    this.stillFor = isMoving ? 0 : this.stillFor + seconds;
    // A still picture is not drawn again, which saves battery.
    if (this.stillFor > REST_AFTER_SECONDS) return;

    this.renderer.render(this.scene, this.rig.camera);
    this.onFrame();
  }

  /** Payments appear once there are buildings to hold them. */
  private openWhenBuilt(): void {
    if (this.isBuilt || !this.bricks.isBuilt) return;
    this.isBuilt = true;
    this.coins.show(this.messages);
  }

  /** Slower devices get fewer pixels instead of a slow animation. */
  private adaptQuality(elapsed: number): void {
    this.averageFrame += (Math.min(elapsed, 0.2) - this.averageFrame) * 0.03;
    if (this.averageFrame < SLOW_FRAME_SECONDS || this.renderer.getPixelRatio() <= 1) return;
    this.renderer.setPixelRatio(1);
    this.resize();
  }

  private resize(): void {
    const { clientWidth: width, clientHeight: height } = this.canvas;
    if (!width || !height) return;
    if (this.averageFrame < SLOW_FRAME_SECONDS) {
      this.renderer.setPixelRatio(Math.min(globalThis.devicePixelRatio, MAX_PIXEL_RATIO));
    }
    this.renderer.setSize(width, height, false);
    this.rig.resize(width, height);
    this.stillFor = 0;
  }

  private addLight(): void {
    const generator = new PMREMGenerator(this.renderer);
    this.scene.environment = generator.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.55;
    generator.dispose();

    const sun = new DirectionalLight('#fff4dc', 2.6);
    sun.position.set(-7, 15, 9);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.radius = 5;
    sun.shadow.bias = -0.0004;
    sun.shadow.normalBias = 0.03;
    Object.assign(sun.shadow.camera, { left: -15, right: 15, top: 12, bottom: -12, far: 45 });
    this.scene.add(sun, new HemisphereLight('#ffffff', '#ffd02e', 0.9));
  }

  private addGround(): void {
    // Only shadows are drawn, so the page color is the floor.
    const floor = new Mesh(
      new PlaneGeometry(80, 60),
      new ShadowMaterial({ color: '#7a4b00', opacity: 0.34 }),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    this.scene.add(floor);

    const asphalt = new MeshPhysicalMaterial({ color: COLORS.ink, roughness: 0.6 });
    for (const [start, end] of ROADS) {
      const from = new Vector3(...start);
      const to = new Vector3(...end);
      const road = new Mesh(new BoxGeometry(from.distanceTo(to), 0.1, 1.25), asphalt);
      road.position.lerpVectors(from, to, 0.5).setY(0.05);
      road.rotation.y = -Math.atan2(to.z - from.z, to.x - from.x);
      road.receiveShadow = true;
      this.scene.add(road);
    }
  }

  private addPhone(material: MeshPhysicalMaterial): void {
    const phone = new Group();
    const body = new Mesh(new RoundedBoxGeometry(1.5, 2.9, 0.26, 4, 0.12), material.clone());
    (body.material as MeshPhysicalMaterial).color.set(COLORS.ink);
    const screen = new Mesh(new RoundedBoxGeometry(1.28, 2.6, 0.06, 4, 0.03), material.clone());
    (screen.material as MeshPhysicalMaterial).color.set(COLORS.white);
    screen.position.z = 0.13;
    const button = new Mesh(new RoundedBoxGeometry(0.9, 0.34, 0.08, 4, 0.04), material.clone());
    (button.material as MeshPhysicalMaterial).color.set(COLORS.blue);
    button.position.set(0, -0.78, 0.18);
    phone.add(body, screen, button);
    phone.position.set(GROUND.client[0], 1.5, 0);
    phone.rotation.set(-0.12, 0.42, 0);
    phone.traverse((part) => (part.castShadow = true));
    this.scene.add(phone);
  }

  private addShield(material: MeshPhysicalMaterial): LoosePart {
    const { width, height, center } = SHIELD;
    const side = width / 2;
    const top = height / 2;
    const outline = new Shape()
      .moveTo(0, top)
      .quadraticCurveTo(side * 0.5, top * 0.78, side, top * 0.74)
      .lineTo(side, 0)
      .bezierCurveTo(side, -top * 0.5, side * 0.5, -top * 0.82, 0, -top)
      .bezierCurveTo(-side * 0.5, -top * 0.82, -side, -top * 0.5, -side, 0)
      .lineTo(-side, top * 0.74)
      .quadraticCurveTo(-side * 0.5, top * 0.78, 0, top);
    const check = new Shape(CHECK_MARK.map(([x, y]) => new Vector2(x * side, y * side)));

    const body = new Mesh(extrude(outline, 0.42), this.shieldPaint);
    const mark = new Mesh(extrude(check, 0.14), material.clone());
    (mark.material as MeshPhysicalMaterial).color.set(COLORS.white);
    mark.position.z = 0.46;

    // Turned a little, so it reads well from every camera position.
    const turned = new Group();
    turned.rotation.y = -0.5;
    turned.position.z = -0.1;
    turned.add(body, mark);
    turned.traverse((part) => (part.castShadow = true));
    const shield = new Group();
    shield.add(turned);
    this.scene.add(shield);
    const home = new Vector3(...GROUND.risk).setY(center).add(new Vector3(0, 0, SHIELD.depth));
    return new LoosePart(new Piece('risk', home), shield);
  }

  private addHitAreas(): readonly Mesh[] {
    return SERVICE_IDS.map((service) => {
      const isWide = service === 'broker';
      const area = new Mesh(new BoxGeometry(isWide ? 4 : 3, isWide ? 2 : 4.6, isWide ? 4 : 3));
      area.position.set(...GROUND[service]).setY(isWide ? 1 : 2.3);
      area.userData['service'] = service;
      area.visible = false;
      this.scene.add(area);
      return area;
    });
  }
}

function extrude(shape: Shape, depth: number): ExtrudeGeometry {
  return new ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelSize: 0.06,
    bevelThickness: 0.06,
    bevelSegments: 3,
    curveSegments: 20,
  });
}
