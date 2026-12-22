import { ServiceId } from '../../domain/payment-flow';

export interface ServiceView {
  readonly id: ServiceId;
  readonly name: string;
  readonly technology: string;
  /** Each service introduces itself. */
  readonly says: string;
}

export const SERVICES: readonly ServiceView[] = [
  {
    id: 'gateway',
    name: 'Gateway',
    technology: 'Go',
    says: 'Everyone comes in through me. I keep the line moving.',
  },
  {
    id: 'payments',
    name: 'Payments',
    technology: '.NET',
    says: 'I know the rules, and I never charge you twice.',
  },
  {
    id: 'broker',
    name: 'Messages',
    technology: 'RabbitMQ',
    says: 'Busy day? Leave it with me. I keep every payment safe until its turn.',
  },
  {
    id: 'risk',
    name: 'Risk',
    technology: 'Quarkus',
    says: 'I check every payment. Nobody skips me, not even on a Friday.',
  },
  {
    id: 'ledger',
    name: 'Ledger',
    technology: 'SQL Server',
    says: 'I write everything down, and I never erase.',
  },
];
