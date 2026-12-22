# 4. Use Wolverine for messaging

**Decision:** use Wolverine (MIT) with RabbitMQ. Do not use MassTransit 9 or current MediatR versions.

**Why:** MassTransit 9 needs a commercial license, and official maintenance of version 8 was announced only through 2026. Wolverine includes an outbox, an inbox and sagas.

**Cost:** fewer developers know Wolverine. It stays inside `Infrastructure`, so it can be replaced.
