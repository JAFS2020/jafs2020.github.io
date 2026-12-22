# Cauce Payments: target architecture

Status: target design. The [first version](https://github.com/JAFS2020/payments) solves the same problems without servers. Cauce is a fictional company and all its data is sample data.

## Goal

Accept payments while risk checks or accounting are unavailable, without losing or repeating a charge.

## Services

```mermaid
flowchart LR
  UI[Operations screen<br/>Angular] --> G[Gateway<br/>Go]
  G --> P[Payments<br/>.NET 10]
  P --- PDB[(PostgreSQL)]
  P <--> B{{RabbitMQ}}
  B <--> R[Risk<br/>Quarkus]
  B <--> L[Ledger<br/>.NET 10]
  L --- LDB[(SQL Server)]
```

| Service  | Owns                              | Does not do                       |
| -------- | --------------------------------- | --------------------------------- |
| Gateway  | Token checks, limits, timeouts    | Business rules                    |
| Payments | Payment state, saga, idempotency  | Accounting or risk rules          |
| Risk     | Risk rules and their explanations | Change a payment                  |
| Ledger   | Double-entry records              | Decide whether a payment is valid |

No service reads another service's database. They share versioned message contracts only.

## Payment path

1. The gateway checks the token and forwards the request with its idempotency key.
2. Payments stores the payment and its outgoing message in one transaction, then answers `202 Accepted`.
3. A background relay publishes the saved message (transactional outbox).
4. Risk answers with a decision. Payments moves the saga forward.
5. Ledger records the entry. A unique key makes a repeated message harmless.

## What happens when something fails

| Failure                | Effect on the customer     | Protection                                  |
| ---------------------- | -------------------------- | ------------------------------------------- |
| Risk or Ledger stops   | Can pay, sees "processing" | Durable queue, manual acknowledgement       |
| RabbitMQ stops         | Can pay, sees "processing" | Outbox in PostgreSQL                        |
| Payments stops         | Quick error, safe retry    | Timeout, circuit breaker, idempotency key   |
| Gateway instance stops | Another instance answers   | Several replicas and readiness checks       |
| A message always fails | One payment needs review   | Limited retries, dead-letter queue, alert   |
| PostgreSQL stops       | Cannot pay                 | Backups and a replica. This is a hard limit |

## Adding a feature

A new reaction to a payment, such as sending receipts, is a new consumer of an existing event. Payments does not change. A new risk rule is one class in Risk.

## Inside the .NET services

`Domain` has no dependencies. `Application` holds use cases and interfaces. `Infrastructure` implements them with EF Core for writes, Dapper for reports, and Wolverine for messages. `Api` only connects the parts. Architecture tests enforce these directions.

## Delivery and operation

- Tests: xUnit for rules, Testcontainers for real databases and queues, contract tests between services, and tests that stop services on purpose.
- Kubernetes manifests are tested in a temporary `kind` cluster inside GitHub Actions, at no cost.
- OpenTelemetry follows one payment through every service.
- Images run without root, are scanned, and carry a list of their components.
