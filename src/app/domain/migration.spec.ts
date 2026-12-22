import {
  MODULES,
  answerRequests,
  homeOf,
  moveNext,
  startMigration,
  toggleModule,
  undoLast,
} from './migration';

describe('gradual migration', () => {
  it('answers every request at every step', () => {
    let migration = startMigration();
    for (let step = 1; step <= MODULES.length; step++) {
      migration = answerRequests(moveNext(migration));
      expect(migration.moved).toHaveLength(step);
      expect(migration.answered.old + migration.answered.new).toBe(step * MODULES.length);
    }
    expect(moveNext(migration)).toBe(migration);
  });

  it('moves one module without touching the others', () => {
    const migration = toggleModule(startMigration(), 'Grades');
    expect(MODULES.filter((module) => homeOf(migration, module) === 'new')).toEqual(['Grades']);
  });

  it('goes back one step', () => {
    const migration = undoLast(moveNext(moveNext(startMigration())));
    expect(migration.moved).toEqual(['Login']);
    expect(undoLast(startMigration()).moved).toEqual([]);
  });
});
