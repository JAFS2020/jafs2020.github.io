# Threat model

There is no server, account, form or database, so most attacks have no target. What can be attacked is the code that reaches the visitor.

| Threat (STRIDE)        | Attack                                        | Defense                                                          |
| ---------------------- | --------------------------------------------- | ---------------------------------------------------------------- |
| Tampering              | A dependency brings hidden code               | Locked versions, no install scripts, audits on each push         |
| Tampering              | Someone changes a GitHub Action               | Actions pinned to a full commit hash                             |
| Tampering              | Injected script                               | Strict content policy and Trusted Types. No HTML built from text |
| Information disclosure | A key in the code                             | The site needs none. GitHub blocks pushes with known secrets     |
| Denial of service      | A drawing that uses all the memory or battery | Limits on objects. Nothing runs off screen                       |
| Elevation of privilege | A pull request that tries to publish          | Publishing needs a push to `main`. Minimal permissions           |

The accepted risks are in [SECURITY.md](../../SECURITY.md).
