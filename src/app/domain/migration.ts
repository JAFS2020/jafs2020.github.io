/**
 * Model of a gradual migration. A router sends each request to the old or the
 * new system, so one module can move, or go back, while the rest keep working.
 */
export const MODULES = ['Login', 'Courses', 'Grades', 'Payments', 'Reports', 'Messages'] as const;
export type ModuleName = (typeof MODULES)[number];
export type Home = 'old' | 'new';

export interface Migration {
  /** In the order they moved, which makes the last step easy to undo. */
  readonly moved: readonly ModuleName[];
  readonly answered: Readonly<Record<Home, number>>;
}

export function startMigration(): Migration {
  return { moved: [], answered: { old: 0, new: 0 } };
}

export function homeOf(migration: Migration, module: ModuleName): Home {
  return migration.moved.includes(module) ? 'new' : 'old';
}

export function toggleModule(migration: Migration, module: ModuleName): Migration {
  const moved =
    homeOf(migration, module) === 'new'
      ? migration.moved.filter((name) => name !== module)
      : [...migration.moved, module];
  return { ...migration, moved };
}

export function moveNext(migration: Migration): Migration {
  const next = MODULES.find((module) => homeOf(migration, module) === 'old');
  return next ? toggleModule(migration, next) : migration;
}

export function undoLast(migration: Migration): Migration {
  return { ...migration, moved: migration.moved.slice(0, -1) };
}

/** Every module receives one request, and exactly one system answers it. */
export function answerRequests(migration: Migration): Migration {
  const byNew = migration.moved.length;
  return {
    ...migration,
    answered: {
      old: migration.answered.old + MODULES.length - byNew,
      new: migration.answered.new + byNew,
    },
  };
}
