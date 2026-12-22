import { Place, arrangePiles } from './piles';

const pile = (...ids: number[]): ReadonlyMap<number, Place> =>
  new Map(ids.map((id, level) => [id, { stage: 'ledgerQueue', level }]));

describe('coin piles', () => {
  it('takes the coin on top when the oldest payment leaves', () => {
    const { places, swaps } = arrangePiles(pile(1, 2, 3), [
      { id: 1, stage: 'posting' },
      { id: 2, stage: 'ledgerQueue' },
      { id: 3, stage: 'ledgerQueue' },
    ]);
    expect(swaps).toEqual([[1, 3]]);
    // The coin at the bottom now belongs to payment 3. Nothing else moves.
    expect(places.get(3)?.level).toBe(0);
    expect(places.get(2)?.level).toBe(1);
  });

  it('puts new payments on top', () => {
    const { places, swaps } = arrangePiles(pile(1), [
      { id: 1, stage: 'ledgerQueue' },
      { id: 2, stage: 'ledgerQueue' },
    ]);
    expect(swaps).toEqual([]);
    expect(places.get(2)?.level).toBe(1);
  });

  it('never leaves a gap when several leave at once', () => {
    const { places } = arrangePiles(pile(1, 2, 3, 4, 5), [
      { id: 2, stage: 'ledgerQueue' },
      { id: 5, stage: 'ledgerQueue' },
    ]);
    expect([...places.values()].map(({ level }) => level)).toEqual([0, 1]);
  });
});
