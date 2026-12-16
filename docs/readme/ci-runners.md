# CI runners

This fork runs every workflow on GitHub-hosted runners: `ubuntu-24.04`, `ubuntu-latest`,
`ubuntu-slim`, `ubuntu-24.04-arm`, `ubuntu-22.04`, `windows-2022` and `macos-15`. Nothing uses
third-party runner pools, so no workflow needs a runner-pool secret or label.

Keep matrix platform keys separate from runner labels: platform keys select
native slots, architectures, cache identities, and upload conditions.

## Pinned runners

- The `package` job in `pr.yml` and the native-cache jobs in `node-next-compat.yml`
  stay on `ubuntu-24.04`. `config/scripts/ci-script-modules-resolve.test.mjs` fails if
  those pins move.
- The `check:local-only` step in the `static_analysis` job of `pr.yml` is part of the
  required `verify` check. Do not remove it.

## Release

`orca-local-release.yml` is the only publishing workflow. It runs on `macos-15`, only in
`abhijitbansal/orca-local`, and reads its signing secrets from the `release` environment.
Upstream release, signing and channel workflows are not part of this fork.

## Platform exceptions

- Windows WSL and WSL2 tests need GitHub Windows runners for nested virtualization.
- Linux libc qualification keeps its pinned manylinux and Alpine containers,
  regardless of the host runner pool.
