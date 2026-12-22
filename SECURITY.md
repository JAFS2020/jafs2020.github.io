# Security

## Protections

- Static files only: there is no server code, database, session or secret to attack.
- A content security policy blocks inline code, outside resources and form submissions. Trusted Types restrict DOM script injection.
- Dependencies cannot run scripts during installation, and their versions are locked.
- GitHub Actions are pinned to full commit hashes and receive only the permissions they need.
- CodeQL, dependency review, `npm audit` and Dependabot check every change or run weekly.

## Accepted risks

- **Low:** GitHub Pages does not allow custom response headers, so another site could show this page in a frame. The page has no account or sensitive action to misuse.
- **Low:** the contact email is public and may receive spam.

## Report a problem

Use **Security > Report a vulnerability** in this repository. Please do not open a public issue.
