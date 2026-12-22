import { Component, computed, signal } from '@angular/core';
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
import { Building } from '../scene/building';
import { Box, Point, project } from '../scene/isometric';
import { everyVisibleTick } from './every-visible-tick';

const TICK_MS = 900;
const OLD_SYSTEM: Point = { x: 185, y: 285 };
const NEW_SYSTEM: Point = { x: 530, y: 195 };
const CUBE: readonly Box[] = [{ along: 32, across: 32, height: 62 }];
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
  protected readonly base = BASE;
  protected readonly cube = CUBE;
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
      return { name, isMoved, transform: `translate(${x}px, ${y}px)` };
    }),
  );
  protected readonly step = computed(() => {
    const { moved } = this.migration();
    if (moved.length === 0) return 'start';
    return this.isDone() ? 'end' : 'middle';
  });

  constructor() {
    everyVisibleTick(TICK_MS, () => this.migration.update(answerRequests));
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
