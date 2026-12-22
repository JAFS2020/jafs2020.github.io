/**
 * Deterministic model of the payment platform. It has no framework imports,
 * so every resilience claim made on the page can be unit tested.
 */
export const SERVICE_IDS = ['gateway', 'payments', 'broker', 'risk', 'ledger'] as const;
export type ServiceId = (typeof SERVICE_IDS)[number];

export type Stage =
  | 'atClient'
  | 'atGateway'
  | 'stored'
  | 'riskQueue'
  | 'assessing'
  | 'decisionQueue'
  | 'decided'
  | 'ledgerQueue'
  | 'posting';

export interface Message {
  readonly id: number;
  /** Repeated requests share the key of the original payment. */
  readonly idempotencyKey: number;
  readonly amountInCents: number;
  readonly stage: Stage;
}

export interface FlowState {
  readonly running: Readonly<Record<ServiceId, boolean>>;
  /** Oldest first, which keeps every queue in arrival order. */
  readonly messages: readonly Message[];
  readonly acceptedKeys: ReadonlySet<number>;
  readonly settledKeys: ReadonlySet<number>;
  readonly declinedKeys: ReadonlySet<number>;
  readonly ledgerEntries: number;
  readonly duplicatesBlocked: number;
  readonly nextId: number;
}

export interface FlowSummary {
  readonly accepted: number;
  readonly settled: number;
  readonly declined: number;
  readonly waiting: number;
  readonly lost: number;
  readonly doubleCharges: number;
}

export const RISK_LIMIT_IN_CENTS = 500_000;
export const MAX_IN_FLIGHT = 24;

const SAMPLE_AMOUNTS_IN_CENTS = [12_000, 8_990, 45_050, 640_000, 23_500, 3_990, 99_900] as const;

interface Transition {
  readonly to: Stage;
  readonly requires: readonly ServiceId[];
}

/** Adding a step to the flow means adding a row here, not editing the engine. */
const TRANSITIONS: Readonly<Partial<Record<Stage, Transition>>> = {
  atClient: { to: 'atGateway', requires: ['gateway'] },
  atGateway: { to: 'stored', requires: ['gateway', 'payments'] },
  stored: { to: 'riskQueue', requires: ['payments', 'broker'] },
  riskQueue: { to: 'assessing', requires: ['broker', 'risk'] },
  assessing: { to: 'decisionQueue', requires: ['risk', 'broker'] },
  decisionQueue: { to: 'decided', requires: ['broker', 'payments'] },
  decided: { to: 'ledgerQueue', requires: ['payments', 'broker'] },
  ledgerQueue: { to: 'posting', requires: ['broker', 'ledger'] },
};

/** Work held in memory by a stopped service goes back to its last durable place. */
const RECOVERY: Readonly<Partial<Record<ServiceId, { from: Stage; to: Stage }>>> = {
  gateway: { from: 'atGateway', to: 'atClient' },
  risk: { from: 'assessing', to: 'riskQueue' },
  ledger: { from: 'posting', to: 'ledgerQueue' },
};

/** Where the payments of each service are. */
export const STAGES_AT: Readonly<Record<ServiceId, readonly Stage[]>> = {
  gateway: ['atGateway'],
  payments: ['decided', 'stored'],
  broker: ['ledgerQueue', 'decisionQueue', 'riskQueue'],
  risk: ['assessing'],
  ledger: ['posting'],
};

export function createFlow(): FlowState {
  return {
    running: { gateway: true, payments: true, broker: true, risk: true, ledger: true },
    messages: [],
    acceptedKeys: new Set(),
    settledKeys: new Set(),
    declinedKeys: new Set(),
    ledgerEntries: 0,
    duplicatesBlocked: 0,
    nextId: 1,
  };
}

export function submitPayment(state: FlowState): FlowState {
  if (state.messages.length >= MAX_IN_FLIGHT) return state;
  const amount = SAMPLE_AMOUNTS_IN_CENTS[(state.nextId - 1) % SAMPLE_AMOUNTS_IN_CENTS.length] ?? 0;
  return enqueue(state, state.nextId, amount);
}

/** Simulates a customer pressing "Pay" again for a payment that was already accepted. */
export function repeatLastPayment(state: FlowState): FlowState {
  const lastKey = [...state.acceptedKeys].at(-1);
  if (lastKey === undefined || state.messages.length >= MAX_IN_FLIGHT) return state;
  return enqueue(state, lastKey, 0);
}

export function toggleService(state: FlowState, service: ServiceId): FlowState {
  const isRunning = !state.running[service];
  const recovery = isRunning ? undefined : RECOVERY[service];
  return {
    ...state,
    running: { ...state.running, [service]: isRunning },
    messages: recovery
      ? state.messages.map((message) =>
          message.stage === recovery.from ? { ...message, stage: recovery.to } : message,
        )
      : state.messages,
  };
}

/** The payments that a service holds, oldest first. */
export function paymentsAt(state: FlowState, service: ServiceId): readonly Message[] {
  return state.messages.filter(({ stage }) => STAGES_AT[service].includes(stage));
}

/** Moves one payment ahead of time. It takes its normal next step, so no check is skipped. */
export function pushPayment(state: FlowState, payment: number): FlowState {
  return advance(state, ({ id }) => id === payment);
}

/** Moves each message at most one step. Every consumer handles one message per tick. */
export function advance(
  state: FlowState,
  canMove: (message: Message) => boolean = () => true,
): FlowState {
  const busy = new Set<Stage>();
  const messages: Message[] = [];
  const acceptedKeys = new Set(state.acceptedKeys);
  const settledKeys = new Set(state.settledKeys);
  const declinedKeys = new Set(state.declinedKeys);
  let { ledgerEntries, duplicatesBlocked } = state;

  for (const message of state.messages) {
    if (busy.has(message.stage) || !canMove(message)) {
      messages.push(message);
      continue;
    }
    busy.add(message.stage);

    if (message.stage === 'posting') {
      ledgerEntries += 1;
      settledKeys.add(message.idempotencyKey);
      continue;
    }
    if (message.stage === 'decided' && message.amountInCents > RISK_LIMIT_IN_CENTS) {
      if (state.running.payments) declinedKeys.add(message.idempotencyKey);
      else messages.push(message);
      continue;
    }
    if (message.stage === 'atGateway' && !state.running.payments) {
      // Circuit open: fail fast. The client keeps the key and tries again.
      messages.push({ ...message, stage: 'atClient' });
      continue;
    }

    const transition = TRANSITIONS[message.stage];
    if (!transition?.requires.every((service) => state.running[service])) {
      messages.push(message);
      continue;
    }
    if (transition.to === 'stored') {
      if (acceptedKeys.has(message.idempotencyKey)) {
        duplicatesBlocked += 1;
        continue;
      }
      acceptedKeys.add(message.idempotencyKey);
    }
    messages.push({ ...message, stage: transition.to });
  }

  return {
    ...state,
    messages,
    acceptedKeys,
    settledKeys,
    declinedKeys,
    ledgerEntries,
    duplicatesBlocked,
  };
}

/** Counts each outcome separately, so a lost payment or double charge would show up. */
export function summarize(state: FlowState): FlowSummary {
  const accepted = state.acceptedKeys.size;
  const settled = state.settledKeys.size;
  const declined = state.declinedKeys.size;
  const waiting = state.messages.filter(
    ({ stage }) => stage !== 'atClient' && stage !== 'atGateway',
  ).length;
  return {
    accepted,
    settled,
    declined,
    waiting,
    lost: accepted - settled - declined - waiting,
    doubleCharges: state.ledgerEntries - settled,
  };
}

function enqueue(state: FlowState, idempotencyKey: number, amountInCents: number): FlowState {
  const message: Message = { id: state.nextId, idempotencyKey, amountInCents, stage: 'atClient' };
  return { ...state, messages: [...state.messages, message], nextId: state.nextId + 1 };
}
