# Security policy

## Supported versions

Only the version on the website, which is the latest commit on `main`, receives security fixes.

## Reporting a vulnerability

Please do not open a public issue for security problems. Report privately instead:
[Report a vulnerability](https://github.com/pdz1804/com-oi/security/advisories/new).

Include what you found, how to reproduce it and the impact you expect. You can expect an acknowledgement within a few
days, and a fix or a plan once the report is confirmed.

## Scope notes

- The game is a static page. It has no server, no accounts, no analytics and no third-party requests.
- Progress stays in `localStorage` on the player's device. It holds scores and the steps that went wrong, nothing personal.
- Never commit secrets. gitleaks scans every push and pull request.

A recipe that could make someone ill is also urgent, but it is not a secret: please
[open an issue](https://github.com/pdz1804/com-oi/issues/new/choose).
