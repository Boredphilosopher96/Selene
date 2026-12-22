# Selene security policy

## Reporting a vulnerability

Please report suspected vulnerabilities privately to the maintainers. Do not file public issues
for exploitable security defects. Include a reproducible description, affected component,
reproduction steps, potential impact, and any known mitigations. Do not include credentials,
tokens, or customer data.

We acknowledge reports within five business days and will coordinate a fix and disclosure plan
with the reporter. This repository has no supported published release lines yet; security fixes
are made on the default branch.

## Supply-chain controls

Pull requests receive dependency review with vulnerability and license policy checks. CodeQL runs
on pull requests, `main`, and a weekly schedule. The manually dispatched Electron artifact workflow
produces a CycloneDX SBOM for each packaged runtime, rejects the same prohibited-license set, and
records GitHub build provenance for the artifacts and their SBOMs; it does not publish software or
use signing credentials unless protected signing is explicitly requested and approved.

These controls reduce risk but do not replace review. Contributors must not add secrets to pull
request workflows or log sensitive values in CI output. Future publishing and signing must use a
protected environment, short-lived OIDC credentials where supported, immutable action SHAs, and
secrets limited to the one manual release workflow that needs them.
