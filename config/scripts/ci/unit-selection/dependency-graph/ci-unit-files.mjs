import { globSync } from 'node:fs'
import { defaultExclude } from 'vitest/config'

export const UNIT_INCLUDE = [
  'src/**/*.test.ts',
  'src/**/*.test.tsx',
  'config/scripts/**/*.test.ts',
  'config/scripts/**/*.test.mjs',
  'tests/tools/**/*.test.mjs',
  'tests/e2e/**/*.unit.test.ts'
]

export const UNIT_SETUP_FILES = [
  'config/scripts/test-runtime/environment/vitest-real-agent-home-write-guard.ts',
  'config/scripts/test-runtime/environment/vitest-real-agent-cli-guard.ts',
  'config/scripts/test-runtime/environment/vitest-bun-node-builtins.ts',
  'config/scripts/test-runtime/dom/vitest-dom-setup.ts',
  'config/scripts/test-runtime/environment/vitest-host-ports-setup.ts',
  'config/scripts/test-runtime/environment/vitest-caller-identity-env-setup.ts',
  'config/scripts/test-runtime/environment/inherited-git-env-setup.ts',
  'config/scripts/test-runtime/environment/vitest-process-worker-setup.ts'
]

export const UNIT_EXCLUDE = [
  ...defaultExclude,
  // Real-shell contracts: the shell_contracts job runs them with fish, zsh and node-pty installed.
  'src/main/daemon/shell-readiness/shell-ready.test.ts',
  'src/main/daemon/pty-subprocess/node-pty-fd-leak.test.ts',
  'src/main/providers/local-pty/local-pty-shell-ready-zsh-launch-environment.test.ts',
  'src/main/providers/__tests__/shell-ready-framework-example.test.ts',
  'src/main/pty/shell-startup/codex-shell-launch-preflight.test.ts',
  'src/main/pty/shell-startup/codex-shell-no-daemon.test.ts',
  'src/main/pty/shell-startup/omp-shell-wrapper-alias-safety.test.ts',
  'src/main/pty/shell-startup/omp-shell-wrapper.node-pty.test.ts',
  'src/main/pty/shell-startup/shell-startup-feature-channel.test.ts',
  'src/main/pty/history/terminal-history-fish-session.node-pty.test.ts',
  'src/main/pty/shell-startup/zsh-scoped-histfile.live-shell.test.ts',
  'src/main/pty/shell-startup/zsh-startup-hook-user-config-equivalence.live-shell.test.ts',
  'src/main/runtime/structured-session-cli-login-shell.live-shell.test.ts',
  'src/shared/terminal/pty/ingress/fish-query-reply-child-stdin.node-pty.test.ts',
  'src/shared/terminal/pty/ingress/pty-reply-echo-shapes.node-pty.test.ts',
  'src/shared/agent-launch/startup/startup-shell-portability.live-shell.test.ts',
  'src/shared/shell/command-resolution/posix-command-path-lookup-shells.test.ts'
]

export function discoverUnitFiles(root = process.cwd()) {
  return globSync(UNIT_INCLUDE, { cwd: root, exclude: UNIT_EXCLUDE })
    .map((file) => file.replaceAll('\\', '/'))
    .sort()
}
