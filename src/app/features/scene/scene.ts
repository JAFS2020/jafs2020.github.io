import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { ServiceId } from '../../domain/payment-flow';
import { PROFILE } from '../../content/profile';
import { Building } from './building';
import { frontDepth } from './isometric';
import { BUILDINGS, NARROW_LAYOUT, NodeId, ROADS, WIDE_LAYOUT, placeCoins } from './scene-layout';
import { SceneStore } from './scene.store';
import { SERVICES } from './services';

@Component({
  imports: [Building],
  selector: 'app-scene',
  templateUrl: './scene.html',
  providers: [SceneStore],
})
export class Scene {
  protected readonly store = inject(SceneStore);
  protected readonly profile = PROFILE;
  private readonly isNarrow = signal(false);

  protected readonly layout = computed(() => (this.isNarrow() ? NARROW_LAYOUT : WIDE_LAYOUT));
  protected readonly coins = computed(() => placeCoins(this.store.messages(), this.layout()));
  protected readonly roads = computed(() => {
    const { nodes } = this.layout();
    return ROADS.map(([from, to]) => ({ from: nodes[from], to: nodes[to] }));
  });
  /** Far buildings first, so near ones cover them. */
  protected readonly buildings = computed(() => {
    const { nodes, scale } = this.layout();
    return (Object.keys(nodes) as NodeId[])
      .sort((a, b) => nodes[a].y - nodes[b].y)
      .map((id) => ({
        id,
        boxes: BUILDINGS[id],
        transform: `translate(${nodes[id].x} ${nodes[id].y}) scale(${scale})`,
      }));
  });
  protected readonly labels = computed(() => {
    const { nodes, width, height, scale, labelShift } = this.layout();
    return SERVICES.map((service) => ({
      ...service,
      left: ((nodes[service.id].x + (labelShift[service.id] ?? 0)) / width) * 100,
      top: ((nodes[service.id].y + frontDepth(BUILDINGS[service.id]) * scale) / height) * 100,
    }));
  });
  /** A list of one or none, so the whole line is replaced when it changes. */
  protected readonly speaking = computed(() =>
    SERVICES.filter(({ id }) => id === this.store.met()),
  );

  protected meet(service: ServiceId): void {
    this.store.meet(service);
    for (const payment of this.store.paymentsAt(service)) this.store.push(payment);
  }

  constructor() {
    const query = globalThis.matchMedia?.('(max-width: 1100px)');
    if (!query) return;
    const update = () => this.isNarrow.set(query.matches);
    update();
    query.addEventListener('change', update);
    inject(DestroyRef).onDestroy(() => query.removeEventListener('change', update));
  }
}
