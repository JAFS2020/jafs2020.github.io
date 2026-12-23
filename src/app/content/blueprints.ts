import { Blueprint } from './content.types';

const SITE = 'https://jafs2020.github.io';

export const SYSTEM_URLS = {
  payments: `${SITE}/payments/`,
  exams: `${SITE}/exams/`,
  modernization: `${SITE}/modernization/`,
} as const;

/** In the order of the story: a student pays, takes an exam and receives a grade. */
export const BLUEPRINTS: readonly Blueprint[] = [
  {
    system: 'Payments',
    url: SYSTEM_URLS.payments,
    moment: 'A student pays, even when the internet is down.',
    choices: [
      { technology: '.NET 10', reason: 'The same rules on the server and in the browser.' },
      { technology: 'Blazor', reason: 'One language for the whole team.' },
      { technology: 'IndexedDB', reason: 'Keeps each payment safe until the signal returns.' },
    ],
    next: 'To grow: Go, RabbitMQ, Quarkus and Kubernetes, like the city above.',
  },
  {
    system: 'Exams with AI',
    url: SYSTEM_URLS.exams,
    moment: 'The whole school takes the exam. The AI helps to see copies.',
    choices: [
      { technology: 'TypeScript, Hono', reason: 'One API that runs in Node.js and in a browser.' },
      { technology: 'PostgreSQL, pgvector', reason: 'Compares what the answers mean.' },
      { technology: 'React', reason: 'Keeps the student screen light.' },
    ],
    next: 'To grow: AWS Lambda and Amazon SQS, created with Terraform.',
  },
  {
    system: 'Modernization',
    url: SYSTEM_URLS.modernization,
    moment: 'A teacher records the grade while the old system is replaced.',
    choices: [
      { technology: 'Web Forms to .NET 10', reason: 'Reuses knowledge, drops old limits.' },
      { technology: 'Next.js', reason: '160 bytes to change a grade, not 22 KB.' },
      { technology: 'SQL Server', reason: 'Stays while the code around it changes.' },
      { technology: 'YARP', reason: 'Sends each request to the right system.' },
    ],
    next: 'To grow: Azure, with both systems during the change.',
  },
];
