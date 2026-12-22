# SpyreSec domain grade

[![Test](https://github.com/SpyreSec/domain-grade/actions/workflows/test.yml/badge.svg)](https://github.com/SpyreSec/domain-grade/actions/workflows/test.yml)

Fails your workflow when the external security score of your domain drops below the minimum you set. The score covers TLS and certificates, HTTP security headers, email authentication (SPF, DKIM, DMARC), DNS and public exposure.

```yaml
name: SpyreSec
on:
  schedule:
    - cron: "17 6 * * *"
  workflow_dispatch:
permissions: {}
jobs:
  grade:
    runs-on: ubuntu-latest
    steps:
      - uses: SpyreSec/domain-grade@v1
        with:
          api-key: ${{ secrets.SPYRESEC_KEY }}
          domain: example.com
          min-score: "80"
```

## Before you start

1. Create an account at [spyresec.com](https://spyresec.com/en/entrar) and verify your domain with a DNS record.
2. In **Account > Integrations**, create a **read-only** API key.
3. Save it in your repository as the secret `SPYRESEC_KEY`.

The API is part of the Professional and Enterprise plans, and of the 14-day free trial (no card).

## Good to know

- It reads the latest monitored score. It does not start a scan, so it takes a second or two.
- The only thing sent to SpyreSec is your API key. Your code is never read.
- Outputs: `score` (0 to 100) and `grade` (A+ to F).
- Prefer a fixed version? Pin the commit SHA of a [release](https://github.com/SpyreSec/domain-grade/releases) instead of `v1`.
- No dependencies: one file, [`index.mjs`](index.mjs).

No account? The [free scan](https://spyresec.com/en/scan) needs no sign-up. API reference: [spyresec.com/en/developers](https://spyresec.com/en/developers).

Questions: support@spyresec.com. Security reports: [spyresec.com/en/security](https://spyresec.com/en/security).
