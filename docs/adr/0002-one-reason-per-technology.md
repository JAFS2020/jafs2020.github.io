# 2. Add a technology only when it solves a problem better

**Decision:** .NET is the default. Go is limited to the gateway and Quarkus to risk. Each must be removable without changing the others.

**Why:** the gateway mostly waits on many connections, and banks often keep risk rules in Java.

**Cost:** .NET could do all of it, and one team would run it more cheaply. The mix is justified here because systems in banking are usually mixed, and it is limited to two services for that reason.
