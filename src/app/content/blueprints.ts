import { Blueprint } from './content.types';

export const BLUEPRINTS: readonly Blueprint[] = [
  {
    system: 'Payments',
    pattern: 'Microservices with events',
    choices: [
      { technology: '.NET, PostgreSQL', reason: 'Keep the rules in one place.' },
      { technology: 'Go', reason: 'Handles many connections with little memory.' },
      { technology: 'RabbitMQ', reason: 'Holds the work when a service stops.' },
      { technology: 'Quarkus', reason: 'Lets risk checks scale on their own.' },
      { technology: 'Kubernetes', reason: 'Restarts and multiplies services.' },
    ],
  },
  {
    system: 'Enrollment',
    pattern: 'Serverless with a queue',
    choices: [
      { technology: 'AWS Lambda', reason: 'Costs almost nothing when nobody comes.' },
      { technology: 'Amazon SQS', reason: 'Absorbs the rush.' },
      { technology: 'React', reason: 'Keeps the student screen light.' },
      { technology: 'Terraform', reason: 'Rebuilds everything from code.' },
    ],
  },
  {
    system: 'Modernization',
    pattern: 'Gradual replacement',
    choices: [
      { technology: '.NET Framework to .NET 10', reason: 'Reuses knowledge, drops old limits.' },
      { technology: 'YARP', reason: 'Routes each request to the right system.' },
      { technology: 'SQL Server', reason: 'Stays while the code around it changes.' },
      { technology: 'Azure', reason: 'Hosts both systems during the change.' },
    ],
  },
];
