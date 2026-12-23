import {
  ExamDay,
  MAX_ARRIVALS,
  MAX_WORKERS,
  STUDENTS,
  changeArrivals,
  countLost,
  ringBell,
  serve,
} from './exam-day';

const run = (day: ExamDay, ticks: number): ExamDay =>
  Array.from({ length: ticks }).reduce<ExamDay>((current) => serve(current), day);

describe('exam day', () => {
  it('starts workers for a rush and stops them all afterwards', () => {
    const rush = run(ringBell(MAX_ARRIVALS), 10);
    expect(rush.workers).toBeGreaterThan(5);
    expect(run(changeArrivals(rush, 0), 40).workers).toBe(0);
  });

  it('receives the whole school even at the highest demand, then rests', () => {
    const end = run(ringBell(MAX_ARRIVALS), 60);
    expect(end).toMatchObject({ waiting: 0, handedIn: STUDENTS, workers: 0 });
  });

  it('never loses an exam and never counts one twice', () => {
    let day = ringBell(0);
    for (let tick = 0; tick < 200; tick++) {
      day = serve(changeArrivals(day, (tick * 17) % (MAX_ARRIVALS + 1)));
      expect(day.handedIn).toBeLessThanOrEqual(STUDENTS);
      expect(day.workers).toBeLessThanOrEqual(MAX_WORKERS);
      expect(countLost(day)).toBe(0);
    }
    expect(day.handedIn).toBe(STUDENTS);
  });

  it('keeps arrivals inside the allowed range', () => {
    expect(changeArrivals(ringBell(5), 999).arrivals).toBe(MAX_ARRIVALS);
    expect(changeArrivals(ringBell(5), -3).arrivals).toBe(0);
  });
});
