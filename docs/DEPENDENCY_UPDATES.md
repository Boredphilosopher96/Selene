# Dependency updates

Dependabot is the only update bot. Its `bun` ecosystem opens security-fix pull requests that update
the `package.json` files and the committed `bun.lock` together. Routine npm version-update pull
requests are turned off (`open-pull-requests-limit: 0`); upgrade those deliberately. GitHub Actions
updates arrive weekly as one grouped pull request, because split CodeQL action versions fail CI.
The repository deliberately uses exact version pins.

Bun does not run dependency lifecycle scripts by default. `electron` is the only trusted
dependency because its official install script downloads the pinned Electron runtime required for
desktop smoke tests and release builds. Do not add dependencies to `trustedDependencies` without
reviewing the package's install behavior and documenting why it is necessary.

The workspace compiles with TypeScript 7.0.2. The latest stable `typescript-eslint` release does
not support that compiler, so the obsolete ESLint stack was replaced with `oxlint@1.75.0` rather
than retaining unsupported peers or weakening TypeScript linting. Oxlint enforces correctness,
performance, suspicious-code, and recommended TypeScript rules; `tsc --noEmit` remains the
type-aware correctness gate.

`bun run check:outdated` is a manual report: it queries the configured registry without cached
metadata and fails unless every direct dependency is at its latest stable version. It is not a CI
gate, because an upstream release alone would turn an unchanged commit red. `audit:dependencies`
remains the gate, and runs on pull requests, `main`, and weekly.

## Pins that move together

- Storybook, Vite, Vitest and override versions also appear in `scripts/developer-handoff-archive.mjs`,
  `scripts/fixtures/developer-handoff`, `apps/web/src/orders-review-handoff.ts`, and
  `apps/desktop/src/main/generated-project-toolchain.ts`.
- Electron archive checksums live in `apps/desktop/electron-builder.config.mjs`.
- `minimatch` and `glob` 7 have local compatibility patches in `patches/`, covered by
  `scripts/brace-expansion-compat.test.mjs`. Retire them when electron-builder no longer resolves
  legacy `minimatch` consumers.

Close a Dependabot security alert only after its fixed version is present in both the manifest and
`bun.lock`, and the frozen-lock CI suite succeeds.
