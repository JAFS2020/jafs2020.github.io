import { Component, computed, signal } from '@angular/core';
import {
  MAX_ARRIVALS,
  MAX_WORKERS,
  SEATS,
  changeArrivals,
  openEnrollment,
  serve,
} from '../../domain/enrollment';
import { Building } from '../scene/building';
import { Box, project } from '../scene/isometric';
import { everyVisibleTick } from './every-visible-tick';

const TICK_MS = 600;
const FIRST_ARRIVALS = 8;
const MAX_VISIBLE_STUDENTS = 48;
const COLUMNS = 4;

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

const STUDENTS = Array.from({ length: MAX_VISIBLE_STUDENTS }, (_, index) =>
  project(
    { x: 262, y: 262 },
    { along: -Math.floor(index / 4) * 20, across: ((index % 4) - 1.5) * 20 },
  ),
);

@Component({
  imports: [Building],
  selector: 'app-enrollment-demo',
  templateUrl: './enrollment-demo.html',
})
export class EnrollmentDemo {
  protected readonly maxArrivals = MAX_ARRIVALS;
  protected readonly seats = SEATS;
  protected readonly pad = PAD;
  protected readonly tower = TOWER;
  protected readonly slots = SLOTS;
  protected readonly day = signal(openEnrollment(FIRST_ARRIVALS));
  /** Shows the people being attended too, otherwise a healthy queue looks empty. */
  protected readonly students = computed(() =>
    STUDENTS.slice(0, this.day().waiting + this.day().arrivals),
  );

  constructor() {
    everyVisibleTick(TICK_MS, () => this.day.update(serve));
  }

  protected changeArrivals(event: Event): void {
    const { valueAsNumber } = event.target as HTMLInputElement;
    this.day.update((day) => changeArrivals(day, valueAsNumber));
  }

  protected restart(): void {
    this.day.update(({ arrivals }) => openEnrollment(arrivals));
  }
}
