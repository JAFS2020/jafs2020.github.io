import { Stage } from '../../../domain/payment-flow';

export interface Place {
  readonly stage: Stage;
  /** Position in the pile. Zero lies at the bottom. */
  readonly level: number;
}

export interface Arrangement {
  readonly places: ReadonlyMap<number, Place>;
  /** Pairs of payments that trade coins, so nobody notices who leaves first. */
  readonly swaps: readonly (readonly [number, number])[];
}

/**
 * The oldest payment leaves first, but it lies at the bottom of its pile. All
 * coins look the same, so it trades places with the one on top. No coin has to
 * pass through another one, and the rest of the pile stays still.
 */
export function arrangePiles(
  before: ReadonlyMap<number, Place>,
  payments: readonly { readonly id: number; readonly stage: Stage }[],
): Arrangement {
  const now = new Map(payments.map(({ id, stage }) => [id, stage]));
  const levels = new Map([...before].map(([id, { level }]) => [id, level]));
  const swaps: [number, number][] = [];

  const stays = (id: number) => now.get(id) === before.get(id)?.stage;
  for (const [leaver, { stage }] of before) {
    if (stays(leaver)) continue;
    const own = levels.get(leaver) ?? 0;
    const [top] = [...before]
      .filter(([id, place]) => place.stage === stage && stays(id) && (levels.get(id) ?? 0) > own)
      .map(([id]) => id)
      .sort((a, b) => (levels.get(b) ?? 0) - (levels.get(a) ?? 0));
    if (top === undefined) continue;
    levels.set(leaver, levels.get(top) ?? 0);
    levels.set(top, own);
    swaps.push([leaver, top]);
  }

  const heights = new Map<Stage, number>();
  const places = new Map<number, Place>();
  const add = (id: number, stage: Stage) => {
    const level = heights.get(stage) ?? 0;
    heights.set(stage, level + 1);
    places.set(id, { stage, level });
  };
  payments
    .filter(({ id }) => stays(id))
    .sort((a, b) => (levels.get(a.id) ?? 0) - (levels.get(b.id) ?? 0))
    .forEach(({ id, stage }) => add(id, stage));
  payments.filter(({ id }) => !stays(id)).forEach(({ id, stage }) => add(id, stage));
  return { places, swaps };
}
