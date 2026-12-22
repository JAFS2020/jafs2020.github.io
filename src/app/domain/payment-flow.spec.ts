import {
  FlowState,
  MAX_IN_FLIGHT,
  SERVICE_IDS,
  ServiceId,
  advance,
  createFlow,
  paymentsAt,
  pushPayment,
  repeatLastPayment,
  submitPayment,
  summarize,
  toggleService,
} from './payment-flow';

const run = (state: FlowState, ticks: number): FlowState =>
  Array.from({ length: ticks }).reduce<FlowState>((current) => advance(current), state);
const submit = (state: FlowState, count: number): FlowState =>
  Array.from({ length: count }).reduce<FlowState>((current) => submitPayment(current), state);

describe('payment flow', () => {
  it('settles valid payments and declines the one above the risk limit', () => {
    const summary = summarize(run(submit(createFlow(), 4), 40));
    expect(summary).toEqual({
      accepted: 4,
      settled: 3,
      declined: 1,
      waiting: 0,
      lost: 0,
      doubleCharges: 0,
    });
  });

  it.each<ServiceId>(['broker', 'risk', 'ledger'])(
    'keeps accepting payments while %s is stopped, then finishes them',
    (service) => {
      const stopped = run(submit(toggleService(createFlow(), service), 3), 40);
      expect(summarize(stopped)).toMatchObject({ accepted: 3, settled: 0, waiting: 3, lost: 0 });

      const recovered = run(toggleService(stopped, service), 40);
      expect(summarize(recovered)).toMatchObject({ settled: 3, waiting: 0, lost: 0 });
    },
  );

  it.each<ServiceId>(['gateway', 'payments'])(
    'does not accept payments while %s is stopped, then accepts the retries',
    (service) => {
      const stopped = run(submit(toggleService(createFlow(), service), 2), 20);
      expect(summarize(stopped).accepted).toBe(0);
      expect(summarize(run(toggleService(stopped, service), 40)).settled).toBe(2);
    },
  );

  it('charges once when the customer sends the same payment again', () => {
    const paid = run(submit(createFlow(), 1), 20);
    const repeated = run(repeatLastPayment(paid), 20);
    expect(repeated.duplicatesBlocked).toBe(1);
    expect(repeated.ledgerEntries).toBe(1);
  });

  it('ignores a repeat when nothing was accepted yet', () => {
    const flow = createFlow();
    expect(repeatLastPayment(flow)).toBe(flow);
  });

  it('pushes every payment of a service, one step each', () => {
    const asleep = run(submit(toggleService(createFlow(), 'risk'), 3), 20);
    const ids = paymentsAt(asleep, 'broker').map(({ id }) => id);
    expect(ids).toHaveLength(3);
    // Nobody can be pushed into a service that sleeps.
    expect(ids.reduce(pushPayment, asleep)).toEqual(asleep);

    const pushed = ids.reduce(pushPayment, toggleService(asleep, 'risk'));
    expect(paymentsAt(pushed, 'broker')).toHaveLength(0);
    expect(pushed.messages.map(({ stage }) => stage)).toEqual([
      'assessing',
      'assessing',
      'assessing',
    ]);
  });

  it('caps the demo backlog', () => {
    expect(submit(createFlow(), MAX_IN_FLIGHT + 10).messages).toHaveLength(MAX_IN_FLIGHT);
  });

  it('never loses or double charges a payment under random failures', () => {
    for (let seed = 1; seed <= 200; seed++) {
      const random = createRandom(seed);
      let state = createFlow();
      for (let step = 0; step < 300; step++) {
        const roll = random();
        if (roll < 0.2) state = submitPayment(state);
        else if (roll < 0.28) state = repeatLastPayment(state);
        else if (roll < 0.4) {
          const service = SERVICE_IDS[Math.floor(random() * SERVICE_IDS.length)] ?? 'risk';
          state = toggleService(state, service);
        }
        const pushed = SERVICE_IDS[Math.floor(random() * SERVICE_IDS.length)] ?? 'risk';
        state = advance(state);
        state = paymentsAt(state, pushed).reduce((flow, { id }) => pushPayment(flow, id), state);
        expect(summarize(state)).toMatchObject({ lost: 0, doubleCharges: 0 });
      }
      for (const service of SERVICE_IDS) {
        if (!state.running[service]) state = toggleService(state, service);
      }
      const { accepted, settled, declined, waiting } = summarize(run(state, 400));
      expect(waiting).toBe(0);
      expect(settled + declined).toBe(accepted);
    }
  });
});

/** Small seeded generator: a failing run can be repeated exactly. */
function createRandom(seed: number): () => number {
  let value = seed;
  return () => (value = (value * 48_271) % 2_147_483_647) / 2_147_483_647;
}
