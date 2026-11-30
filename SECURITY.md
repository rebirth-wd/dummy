# Security

## Reporting a problem

Please report a suspected vulnerability privately, not in a public issue:
[report a vulnerability](https://github.com/rebirth-wd/pulse-site/security/advisories/new).

Say what you found, how to reproduce it and what it lets someone do. Please do not access other people's data,
send bulk enquiries or email, or run automated scans against the live sites: a local copy shows the same behaviour.

We aim to reply within 5 business days and to tell you when a fix is live. There is no bug bounty.

## What is checked automatically

`.github/workflows/security.yml` runs CodeQL on every change and weekly, and audits the shipped packages for known
high and critical vulnerabilities. The contact file served to researchers is `public/.well-known/security.txt`; a test
fails when its expiry date is less than 30 days away, so renew the date then.
