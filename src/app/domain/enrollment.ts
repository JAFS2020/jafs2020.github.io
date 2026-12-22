/** Model of an enrollment day: a queue in front of workers that come and go. */
export const SEATS = 600;
export const MAX_WORKERS = 12;
export const MAX_ARRIVALS = 40;
export const STUDENTS_PER_WORKER = 4;

const WORKERS_STARTED_PER_TICK = 3;
const WORKERS_STOPPED_PER_TICK = 1;

export interface EnrollmentDay {
  readonly arrivals: number;
  readonly arrived: number;
  readonly waiting: number;
  readonly workers: number;
  readonly enrolled: number;
  readonly onWaitingList: number;
}

export function openEnrollment(arrivals: number): EnrollmentDay {
  return { arrivals, arrived: 0, waiting: 0, workers: 0, enrolled: 0, onWaitingList: 0 };
}

export function changeArrivals(day: EnrollmentDay, arrivals: number): EnrollmentDay {
  return { ...day, arrivals: Math.min(MAX_ARRIVALS, Math.max(0, Math.round(arrivals))) };
}

export function serve(day: EnrollmentDay): EnrollmentDay {
  const queue = day.waiting + day.arrivals;
  const workers = scale(day.workers, queue);
  const attended = Math.min(queue, workers * STUDENTS_PER_WORKER);
  const seated = Math.min(attended, SEATS - day.enrolled);
  return {
    ...day,
    arrived: day.arrived + day.arrivals,
    waiting: queue - attended,
    workers,
    enrolled: day.enrolled + seated,
    onWaitingList: day.onWaitingList + attended - seated,
  };
}

/** Counts requests that vanished. It is always zero because the queue keeps them. */
export function countLost(day: EnrollmentDay): number {
  return day.arrived - day.waiting - day.enrolled - day.onWaitingList;
}

function scale(current: number, queue: number): number {
  const needed = Math.min(MAX_WORKERS, Math.ceil(queue / STUDENTS_PER_WORKER));
  return needed > current
    ? Math.min(needed, current + WORKERS_STARTED_PER_TICK)
    : Math.max(needed, current - WORKERS_STOPPED_PER_TICK);
}
