import { Component, computed, signal, untracked } from '@angular/core';
import {
  MAX_ARRIVALS,
  MAX_WORKERS,
  STUDENTS,
  changeArrivals,
  countArriving,
  ringBell,
  serve,
} from '../../domain/exam-day';
import { SYSTEM_URLS } from '../../content/blueprints';
import { Building } from '../scene/building';
import { Box, project } from '../scene/isometric';
import { everyVisibleTick } from './every-visible-tick';
import { Flight, flightStyle } from './flight-path';

const TICK_MS = 600;
const FIRST_ARRIVALS = 8;
const MAX_VISIBLE_STUDENTS = 48;
const COLUMNS = 4;

const TOWER_TOP = 90;
const RUNNER_GAP_MS = 14;

const PAD: readonly Box[] = [{ along: 25, across: 25, height: 6 }];
const TOWER: readonly Box[] = [
  { along: 20, across: 20, height: 82 },
  { along: 23, across: 23, height: 8, offset: { up: 82 } },
];

/** Back to front, so near towers cover far ones. */
const SLOTS = Array.from({ length: MAX_WORKERS }, (_, index) => {
  const row = Math.floor(index / COLUMNS);
  const column = index % COLUMNS;
  const { x, y } = project(
    { x: 470, y: 160 },
    { along: (1 - row) * 60, across: (column - 1.5) * 60 },
  );
  return { index, x, y };
}).sort((a, b) => a.y - b.y);

const QUEUE = Array.from({ length: MAX_VISIBLE_STUDENTS }, (_, index) =>
  project(
    { x: 262, y: 262 },
    { along: -Math.floor(index / 4) * 20, across: ((index % 4) - 1.5) * 20 },
  ),
);

@Component({
  imports: [Building],
  selector: 'app-exam-demo',
  templateUrl: './exam-demo.html',
})
export class ExamDemo {
  protected readonly maxArrivals = MAX_ARRIVALS;
  protected readonly school = STUDENTS;
  protected readonly url = SYSTEM_URLS.exams;
  protected readonly pad = PAD;
  protected readonly tower = TOWER;
  protected readonly slots = SLOTS;
  protected readonly day = signal(ringBell(FIRST_ARRIVALS));
  /** Shows the people being attended too, otherwise a healthy queue looks empty. */
  protected readonly students = computed(() =>
    QUEUE.slice(0, this.day().waiting + countArriving(this.day())),
  );

  protected readonly flightStyle = flightStyle;
  private readonly tick = signal(0);
  protected readonly isOver = computed(() => this.day().handedIn === STUDENTS);
  /** The same movement under two names, so each arrival starts it again. */
  protected readonly beat = computed(() => (this.tick() === 0 ? null : this.tick() % 2));
  /** The front of the queue jumps into the servers that are running. */
  protected readonly runners = computed((): readonly Flight[] => {
    const tick = this.tick();
    const day = untracked(this.day);
    if (tick === 0 || countArriving(day) + day.waiting === 0) return [];
    return SLOTS.filter(({ index }) => index < day.workers).map(({ index, x, y }) => ({
      id: `${tick}-${index}`,
      from: QUEUE[index % COLUMNS] ?? { x, y },
      to: { x, y: y - TOWER_TOP },
      delay: index * RUNNER_GAP_MS,
    }));
  });

  constructor() {
    everyVisibleTick(TICK_MS, () => {
      this.day.update(serve);
      this.tick.update((tick) => tick + 1);
    });
  }

  protected changeArrivals(event: Event): void {
    const { valueAsNumber } = event.target as HTMLInputElement;
    this.day.update((day) => changeArrivals(day, valueAsNumber));
  }

  protected restart(): void {
    this.day.update(({ arrivals }) => ringBell(arrivals));
  }
}
