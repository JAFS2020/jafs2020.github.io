# 3. Deliver messages at least once and make repeats harmless

**Decision:** save each message in the same transaction as the data, then publish it. Every consumer records what it already processed.

**Why:** writing to a database and a broker separately can lose one of the two.

**Cost:** a short delay, an outbox table to clean, and consumers that must handle repeats.
