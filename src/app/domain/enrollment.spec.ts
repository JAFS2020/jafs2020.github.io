import {
  EnrollmentDay,
  MAX_ARRIVALS,
  MAX_WORKERS,
  SEATS,
  changeArrivals,
  countLost,
  openEnrollment,
  serve,
} from './enrollment';

const run = (day: EnrollmentDay, ticks: number): EnrollmentDay =>
  Array.from({ length: ticks }).reduce<EnrollmentDay>((current) => serve(current), day);

describe('enrollment day', () => {
  it('starts workers for a rush and stops them all afterwards', () => {
    const rush = run(openEnrollment(MAX_ARRIVALS), 10);
    expect(rush.workers).toBeGreaterThan(5);
    expect(run(changeArrivals(rush, 0), 40).workers).toBe(0);
  });

  it('clears the queue even at the highest demand', () => {
    expect(run(openEnrollment(MAX_ARRIVALS), 30).waiting).toBe(0);
  });

  it('never sells a seat twice and never loses a request', () => {
    let day = openEnrollment(0);
    for (let tick = 0; tick < 200; tick++) {
      day = serve(changeArrivals(day, (tick * 17) % (MAX_ARRIVALS + 1)));
      expect(day.enrolled).toBeLessThanOrEqual(SEATS);
      expect(day.workers).toBeLessThanOrEqual(MAX_WORKERS);
      expect(countLost(day)).toBe(0);
    }
    expect(day.onWaitingList).toBeGreaterThan(0);
  });

  it('keeps arrivals inside the allowed range', () => {
    expect(changeArrivals(openEnrollment(5), 999).arrivals).toBe(MAX_ARRIVALS);
    expect(changeArrivals(openEnrollment(5), -3).arrivals).toBe(0);
  });
});
