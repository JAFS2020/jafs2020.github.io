# 5. Deploy to AWS without stored keys

**Decision:** GitHub Actions uses OpenID Connect to receive short-lived AWS credentials. The role trusts one repository and one protected environment.

**Why:** there is no permanent key to leak or rotate.

**Cost:** an initial trust setup in AWS. Without an AWS account, the same Terraform runs against a local emulator, and the project says so.
