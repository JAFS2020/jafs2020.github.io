/** Model of an exam day: a queue in front of workers that come and go. */
export const STUDENTS = 600;
export const MAX_WORKERS = 12;
export const MAX_ARRIVALS = 40;
export const STUDENTS_PER_WORKER = 4;

const WORKERS_STARTED_PER_TICK = 3;
const WORKERS_STOPPED_PER_TICK = 1;

export interface ExamDay {
  /** How many students press the button in each step. */
  readonly arrivals: number;
  readonly arrived: number;
  readonly waiting: number;
  readonly workers: number;
  readonly handedIn: number;
}

export function ringBell(arrivals: number): ExamDay {
  return { arrivals, arrived: 0, waiting: 0, workers: 0, handedIn: 0 };
}

export function changeArrivals(day: ExamDay, arrivals: number): ExamDay {
  return { ...day, arrivals: Math.min(MAX_ARRIVALS, Math.max(0, Math.round(arrivals))) };
}

/** Students still at home come in groups until the whole school has arrived. */
export function countArriving(day: ExamDay): number {
  return Math.min(day.arrivals, STUDENTS - day.arrived);
}

export function serve(day: ExamDay): ExamDay {
  const arriving = countArriving(day);
  const queue = day.waiting + arriving;
  const workers = scale(day.workers, queue);
  const attended = Math.min(queue, workers * STUDENTS_PER_WORKER);
  return {
    ...day,
    arrived: day.arrived + arriving,
    waiting: queue - attended,
    workers,
    handedIn: day.handedIn + attended,
  };
}

/** Counts exams that vanished. It is always zero because the queue keeps them. */
export function countLost(day: ExamDay): number {
  return day.arrived - day.waiting - day.handedIn;
}

function scale(current: number, queue: number): number {
  const needed = Math.min(MAX_WORKERS, Math.ceil(queue / STUDENTS_PER_WORKER));
  return needed > current
    ? Math.min(needed, current + WORKERS_STARTED_PER_TICK)
    : Math.max(needed, current - WORKERS_STOPPED_PER_TICK);
}
