import { Component, computed, signal, untracked } from '@angular/core';
import {
  MODULES,
  ModuleName,
  answerRequests,
  homeOf,
  moveNext,
  startMigration,
  toggleModule,
  undoLast,
} from '../../domain/migration';
import { SYSTEM_URLS } from '../../content/blueprints';
import { Building } from '../scene/building';
import { Box, Point, project } from '../scene/isometric';
import { everyVisibleTick } from './every-visible-tick';
import { Flight, flightStyle } from './flight-path';

const TICK_MS = 900;
const OLD_SYSTEM: Point = { x: 185, y: 285 };
const NEW_SYSTEM: Point = { x: 530, y: 195 };
const CUBE: readonly Box[] = [{ along: 32, across: 32, height: 62 }];
const DOOR: Point = { x: 372, y: 372 };
const DOOR_BOXES: readonly Box[] = [
  { along: 24, across: 24, height: 10 },
  { along: 13, across: 13, height: 20, offset: { up: 10 } },
];
const REQUEST_GAP_MS = 70;
const BASE: readonly Box[] = [{ along: 108, across: 76, height: 14 }];

/** Three columns and two rows, inside either system. */
const placeOf = (origin: Point, index: number): Point =>
  project(origin, {
    along: (1 - (index % 3)) * 68,
    across: (Math.floor(index / 3) - 0.5) * 68,
    up: 14,
  });

@Component({
  imports: [Building],
  selector: 'app-migration-demo',
  templateUrl: './migration-demo.html',
})
export class MigrationDemo {
  protected readonly url = SYSTEM_URLS.modernization;
  protected readonly base = BASE;
  protected readonly cube = CUBE;
  protected readonly doorBoxes = DOOR_BOXES;
  protected readonly door = DOOR;
  protected readonly requestGap = REQUEST_GAP_MS;
  protected readonly flightStyle = flightStyle;
  protected readonly oldSystem = OLD_SYSTEM;
  protected readonly newSystem = NEW_SYSTEM;
  protected readonly total = MODULES.length;
  protected readonly migration = signal(startMigration());
  protected readonly isDone = computed(() => this.migration().moved.length === MODULES.length);
  protected readonly answered = computed(() => {
    const { old, new: modern } = this.migration().answered;
    return old + modern;
  });
  protected readonly modules = computed(() =>
    MODULES.map((name, index) => {
      const isMoved = homeOf(this.migration(), name) === 'new';
      const { x, y } = placeOf(isMoved ? NEW_SYSTEM : OLD_SYSTEM, index);
      return { name, isMoved, x, y, transform: `translate(${x}px, ${y}px)` };
    }),
  );
  private readonly tick = signal(0);
  /** The same movement under two names, so each request starts it again. */
  protected readonly beat = computed(() => (this.tick() === 0 ? null : this.tick() % 2));
  /** One request for each part, always through the same door. */
  protected readonly requests = computed((): readonly Flight[] => {
    const tick = this.tick();
    if (tick === 0) return [];
    return untracked(this.modules).map(({ x, y }, index) => ({
      id: `${tick}-${index}`,
      from: { x: DOOR.x, y: DOOR.y - 34 },
      to: { x, y: y - 62 },
      delay: index * REQUEST_GAP_MS,
    }));
  });
  protected readonly step = computed(() => {
    const { moved } = this.migration();
    if (moved.length === 0) return 'start';
    return this.isDone() ? 'end' : 'middle';
  });

  constructor() {
    everyVisibleTick(TICK_MS, () => {
      this.migration.update(answerRequests);
      this.tick.update((tick) => tick + 1);
    });
  }

  protected toggle(module: ModuleName): void {
    this.migration.update((migration) => toggleModule(migration, module));
  }

  protected next(): void {
    this.migration.update(moveNext);
  }

  protected undo(): void {
    this.migration.update(undoLast);
  }
}
