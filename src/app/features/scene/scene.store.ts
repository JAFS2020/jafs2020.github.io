import { DestroyRef, Injectable, computed, inject, signal } from '@angular/core';
import {
  ServiceId,
  advance,
  createFlow,
  paymentsAt,
  pushPayment,
  repeatLastPayment,
  submitPayment,
  summarize,
  toggleService,
} from '../../domain/payment-flow';

/** Long enough for a payment to land before it moves again. */
const TICK_MS = 1_250;
const TICKS_BETWEEN_PAYMENTS = 2;
/** Without a visitor, the simulation rests to save energy. */
const REST_AFTER_MS = 30_000;
const ACTIVITY = ['pointermove', 'pointerdown', 'keydown', 'scroll'] as const;

/** The scene opens with payments already moving. */
const WARM_UP_TICKS = 12;

@Injectable()
export class SceneStore {
  private readonly state = signal(warmFlow());
  private ticks = 0;
  private heldUntil = 0;
  private lastActivity = performance.now();

  readonly playing = signal(!prefersReducedMotion());
  readonly running = computed(() => this.state().running);
  readonly messages = computed(() => this.state().messages);
  readonly summary = computed(() => summarize(this.state()));
  readonly duplicatesBlocked = computed(() => this.state().duplicatesBlocked);
  readonly met = signal<ServiceId | null>(null);

  constructor() {
    const timer = setInterval(() => this.tick(), TICK_MS);
    const wake = () => (this.lastActivity = performance.now());
    for (const event of ACTIVITY) addEventListener(event, wake, { passive: true });
    inject(DestroyRef).onDestroy(() => {
      clearInterval(timer);
      for (const event of ACTIVITY) removeEventListener(event, wake);
    });
  }

  /** A service that sleeps keeps its work waiting in line. */
  setAwake(service: ServiceId, isAwake: boolean): void {
    if (this.running()[service] === isAwake) return;
    this.state.update((state) => toggleService(state, service));
  }

  meet(service: ServiceId): void {
    this.met.set(service);
  }

  /** Newest first, because it lies on top of the pile. */
  paymentsAt(service: ServiceId): readonly number[] {
    return paymentsAt(this.state(), service)
      .map(({ id }) => id)
      .reverse();
  }

  /** Returns false when the payment has to stay where it is. */
  push(payment: number): boolean {
    const before = this.state();
    const after = pushPayment(before, payment);
    this.state.set(after);
    return before.messages.some((message) => !after.messages.includes(message));
  }

  /** The usual pace waits, so it does not interrupt payments in the air. */
  holdPace(milliseconds: number): void {
    this.heldUntil = performance.now() + milliseconds;
  }

  payTwice(): void {
    this.playing.set(true);
    this.state.update(repeatLastPayment);
  }

  togglePlaying(): void {
    this.playing.update((playing) => !playing);
  }

  private tick(): void {
    const isAlone = performance.now() - this.lastActivity > REST_AFTER_MS;
    const isHeld = performance.now() < this.heldUntil;
    if (!this.playing() || document.hidden || isAlone || isHeld) return;
    this.ticks += 1;
    // A new payment waits for the next step, so visitors see it leave the phone.
    this.state.update(advance);
    if (this.ticks % TICKS_BETWEEN_PAYMENTS === 0) this.state.update(submitPayment);
  }
}

function warmFlow() {
  let flow = createFlow();
  for (let tick = 0; tick < WARM_UP_TICKS; tick++) {
    if (tick % TICKS_BETWEEN_PAYMENTS === 0) flow = submitPayment(flow);
    flow = advance(flow);
  }
  return flow;
}

function prefersReducedMotion(): boolean {
  return globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
}
