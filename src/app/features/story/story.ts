import {
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  computed,
  effect,
  inject,
  output,
  signal,
  viewChild,
  viewChildren,
} from '@angular/core';
import { PROFILE } from '../../content/profile';
import type { ServiceId } from '../../domain/payment-flow';
import { SceneStore } from '../scene/scene.store';
import { SERVICES } from '../scene/services';
import type { World } from './world/world';

const LAST_CHAPTER = 3;
const NAP_CHAPTERS = [1, 2];
const MEET_CHAPTER = 3;
const LAUNCH_DELAY_MS = 150;
const LAUNCH_INTERVAL_MS = 120;
const FLIGHT_MS = 1_400;
const LANDING_CHECK_MS = 60;
const LABEL_MARGIN_PX = 6;

@Component({
  selector: 'app-story',
  templateUrl: './story.html',
  providers: [SceneStore],
  host: {
    '(window:scroll)': 'followScroll()',
    '(window:pointermove)': 'followPointer($event)',
  },
})
export class Story {
  /** Asks the page to show the flat version when 3D cannot start. */
  readonly failed = output();

  protected readonly store = inject(SceneStore);
  protected readonly profile = PROFILE;
  protected readonly services = SERVICES;
  protected readonly isReady = signal(false);
  protected readonly isOverService = signal(false);
  protected readonly chapter = signal(0);
  /** A list of one or none, so the whole line is replaced when it changes. */
  protected readonly speaking = computed(() =>
    SERVICES.filter(({ id }) => id === this.store.met()),
  );

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');
  private readonly labels = viewChildren<ElementRef<HTMLElement>>('label');
  private readonly world = signal<World | null>(null);
  private isDestroyed = false;

  constructor() {
    afterNextRender(() => void this.start());
    effect(() => this.world()?.show(this.store.messages(), this.store.running()));
    inject(DestroyRef).onDestroy(() => {
      this.isDestroyed = true;
      this.world()?.dispose();
    });
  }

  protected meet(service: ServiceId): void {
    this.store.meet(service);
    this.world()?.greet(service);
    // Payments leave one after another as the building starts to rise.
    const payments = this.store.paymentsAt(service);
    this.store.holdPace(LAUNCH_DELAY_MS + payments.length * LAUNCH_INTERVAL_MS + FLIGHT_MS);
    payments.forEach((payment, index) => {
      const wait = LAUNCH_DELAY_MS + index * LAUNCH_INTERVAL_MS;
      setTimeout(() => this.launch(service, payment), wait);
    });
  }

  private launch(service: ServiceId, payment: number): void {
    // A second tap may have moved it already.
    if (!this.store.paymentsAt(service).includes(payment)) return;
    if (this.isDestroyed) return;
    this.store.holdPace(FLIGHT_MS);
    // A coin that is still arriving has to land first.
    if (this.world()?.hasLanded(payment) === false) {
      setTimeout(() => this.launch(service, payment), LANDING_CHECK_MS);
      return;
    }
    if (this.store.push(payment)) this.world()?.launch(payment);
  }

  protected meetAtPointer(event: MouseEvent): void {
    if ((event.target as Element).closest('button, a')) return;
    this.followPointer(event);
    const service = this.world()?.serviceAtPointer();
    if (service) this.meet(service);
  }

  protected followPointer({ clientX, clientY }: MouseEvent): void {
    const world = this.world();
    if (!world) return;
    const { left, top, width, height } = this.canvas().nativeElement.getBoundingClientRect();
    world.pointAt(((clientX - left) / width) * 2 - 1, 1 - ((clientY - top) / height) * 2);
    this.isOverService.set(world.serviceAtPointer() !== null);
  }

  protected followScroll(): void {
    const { top, height } = this.host.nativeElement.getBoundingClientRect();
    const distance = height - globalThis.innerHeight;
    const progress = distance > 0 ? Math.min(1, Math.max(0, -top / distance)) : 0;
    this.world()?.goTo(progress * LAST_CHAPTER);
    this.enter(Math.round(progress * LAST_CHAPTER));
  }

  /** Scrolling tells the story: a service naps, work waits, and it wakes up. */
  private enter(chapter: number): void {
    if (chapter === this.chapter()) return;
    this.chapter.set(chapter);
    this.store.setAwake('ledger', !NAP_CHAPTERS.includes(chapter));
  }

  private async start(): Promise<void> {
    try {
      const { World } = await import('./world/world');
      if (this.isDestroyed) return;
      const canvas = this.canvas().nativeElement;
      canvas.addEventListener('webglcontextlost', () => this.failed.emit(), { once: true });
      this.world.set(new World(canvas, () => this.placeLabels()));
      this.isReady.set(true);
      this.followScroll();
    } catch {
      this.failed.emit();
    }
  }

  private placeLabels(): void {
    const world = this.world();
    if (!world || this.chapter() !== MEET_CHAPTER) return;
    this.labels().forEach(({ nativeElement }, index) => {
      const service = SERVICES[index];
      if (!service) return;
      const { x, y } = world.labelPosition(service.id);
      const margin = nativeElement.offsetWidth / 2 + LABEL_MARGIN_PX;
      const left = Math.min(Math.max(x, margin), globalThis.innerWidth - margin);
      nativeElement.style.transform = `translate(${left}px, ${y}px) translate(-50%, 0)`;
    });
  }
}
