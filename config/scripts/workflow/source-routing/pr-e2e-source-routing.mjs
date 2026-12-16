import { execFileSync } from 'node:child_process'
import { resolve } from 'node:path'
import process from 'node:process'
import { pathToFileURL } from 'node:url'
import { isTestFile } from './pr-code-change-scope.mjs'

const E2E_SPEC_RE = /^tests\/(?:e2e|layout-owner-e2e)\/.+\.spec\.ts$/
const isProductSource = (file) => E2E_SPEC_RE.test(file) || !isTestFile(file)

export const PR_E2E_SOURCE_ROUTES = [
  {
    id: 'terminal.windows-wsl-launch-and-paste',
    specs: ['tests/e2e/golden-journeys/golden-tab-bar-agent-launch.spec.ts'],
    // Covers the IPC, daemon PTY, preload and renderer owners the WSL launch crosses.
    matches: (file) =>
      isProductSource(file) &&
      /(?:^(?:config\/scripts\/runtime-verification\/participation\/(?:verify-wsl-e2e-participation|verify-playwright-participation)\.mjs$|src\/main\/(?:wsl[/-]|ipc\/wsl\/|pty\/.*wsl|(?:daemon\/)?providers\/wsl)|src\/shared\/(?:wsl-|shell\/wsl\/|remote-runtime\/(?:wsl-hosts\/|host-(?:catalog|store)\/.*wsl)|shell\/launch\/(?:windows-terminal-shell|shell-argument-quoting))|src\/preload\/api\/wsl\/|src\/renderer\/src\/(?:runtime\/hosts\/wsl\/|components\/terminal-pane\/.*wsl|.*(?:terminal-paste|pty-paste))|\.github\/(?:actions\/setup-wsl-test-runtime\/|workflows\/windows-wsl-e2e\.yml))|^(?:tests\/e2e\/golden-journeys\/golden-stub-agent\.ts|tests\/e2e\/golden-journeys\/golden-tab-bar-agent-launch\.spec\.ts|tests\/e2e\/remote\/wsl-hosts\/wsl-golden-stub-agent\.ts)$)/.test(
        file
      )
  },
  {
    id: 'multi-window.golden',
    specs: ['tests/e2e/golden-journeys/golden-multi-window.spec.ts'],
    // Covers multi-window ownership, window-list restore, session read projection, per-window PTY delivery, and window chrome.
    matches: (file) =>
      isProductSource(file) &&
      /^(?:src\/(?:main|shared)\/(?:window|runtime\/window-ownership|window-ownership)\/|src\/main\/runtime\/rpc\/methods\/window-ownership\/|src\/shared\/rpc-contract\/window-ownership\/|src\/main\/ipc\/(?:session\.ts|pty\/delivery\/pty-window-holder)|src\/renderer\/src\/(?:lib\/workspace\/ownership|runtime\/window-ownership|components\/window-ownership|app-shell\/chrome\/WorkspaceWindowHeader|components\/sidebar\/chrome\/ProjectWindowHeader)|tests\/e2e\/golden-journeys\/(?:golden-multi-window\.spec\.ts|multi-window\/))/.test(
        file
      )
  },
  {
    id: 'terminal.new-terminal-first-keys',
    specs: ['tests/layout-owner-e2e/local-new-terminal-first-keys.spec.ts'],
    // Covers keys typed into a new local terminal before main's start binds its PTY.
    matches: (file) =>
      isProductSource(file) &&
      /^(?:src\/main\/(?:pty|ipc\/pty|runtime\/terminal\/layout)\/|src\/main\/runtime\/terminal\/surface\/(?:pane-start-statuses|restored-handle-pane-start)\.ts$|src\/renderer\/src\/(?:components\/terminal-pane\/(?:pty-connection|pty-transport|input)|store\/terminals\/tabs\/creation)\/|tests\/layout-owner-e2e\/helpers\/window-tab-main-start-harness\.ts$)/.test(
        file
      )
  },
  {
    id: 'workspace-layout.empty-split-groups',
    specs: ['tests/layout-owner-e2e/empty-split-group-lifecycle.spec.ts'],
    // Covers held empty split groups across reloads, relaunches, sleep/wake, and downgrade reads.
    matches: (file) =>
      isProductSource(file) &&
      /^(?:src\/shared\/workspace-layout\/(?:tab-groups\/|commands\/workspace-layout-(?:empty-group|group)-commands\.ts$)|src\/renderer\/src\/runtime\/workspace-layout\/(?:commands\/(?:empty-group-layout-owner|layout-owner-new-group-split|tab-group-layout-owner-commands)\.ts$|intents\/held-tab-group-follow\.ts$|server\/empty-group-holders\.ts$)|src\/renderer\/src\/store\/workspace-layout\/frames\/(?:held-empty-group-tree|workspace-layout-frame-held-tab-groups)\.ts$|src\/renderer\/src\/store\/slices\/tabs\/(?:collapse-emptied-kept-groups|split-landing-groups|tab-group-reference-repair|tab-group-state|tabs-group-actions)\.ts$|tests\/layout-owner-e2e\/empty-split-group-lifecycle\.spec\.ts$)/.test(
        file
      )
  },
  {
    id: 'workspace-layout.persistence-downgrade',
    specs: ['tests/layout-owner-e2e/layout-owner-downgrade-alternation.spec.ts'],
    // Covers saved profile/session persistence compatibility across alternating current and released builds.
    matches: (file) =>
      isProductSource(file) &&
      /^(?:src\/shared\/workspace-layout\/persistence\/|src\/main\/persistence\/(?:terminal-topology\/|workspace-session|window-sav|window-session-|profile-state\/(?:backup|startup|database|documents|document-parts)\/|loading-store\/(?:profile-writing\/workspace-session-save-|workspace-sessions\/|profile-loading\/))|src\/renderer\/src\/lib\/workspace\/persistence\/|tests\/layout-owner-e2e\/helpers\/persisted-profile-state\.ts$)/.test(
        file
      )
  }
]

export const OLD_RELEASE_E2E_SPECS = new Set([
  'tests/layout-owner-e2e/empty-split-group-lifecycle.spec.ts',
  'tests/layout-owner-e2e/layout-owner-downgrade-alternation.spec.ts'
])

export function selectPrE2eSpecs(changedPaths, reportRoute = () => undefined) {
  // A changed spec always runs itself.
  const specs = new Set(
    changedPaths.filter((file) => /^tests\/(?:e2e|layout-owner-e2e)\/.+\.spec\.ts$/.test(file))
  )
  for (const route of PR_E2E_SOURCE_ROUTES) {
    const matchedFiles = changedPaths.filter(route.matches)
    if (matchedFiles.length === 0) {
      continue
    }
    route.specs.forEach((spec) => specs.add(spec))
    reportRoute(`[pr-e2e] ${route.id}: ${route.specs.join(', ')}`)
  }
  return [...specs].sort((left, right) => left.localeCompare(right))
}

export function shouldRunReusablePrE2e(changedPaths) {
  return selectPrE2eSpecs(changedPaths).length > 0
}

export function hasWslSourceChange(changedPaths) {
  const route = PR_E2E_SOURCE_ROUTES.find(
    (candidate) => candidate.id === 'terminal.windows-wsl-launch-and-paste'
  )
  return changedPaths.some(route.matches)
}

export function needsOldReleaseForPrE2e(changedPaths) {
  return selectPrE2eSpecs(changedPaths).some((spec) => OLD_RELEASE_E2E_SPECS.has(spec))
}

export function needsLayoutCacheOracleForPrE2e(changedPaths) {
  return selectPrE2eSpecs(changedPaths).some(
    (spec) =>
      spec.startsWith('tests/layout-owner-e2e/') ||
      spec === 'tests/e2e/golden-journeys/golden-multi-window.spec.ts'
  )
}

/** A route naming a deleted spec fails every later PR that touches its sources, so refuse it here. */
function missingRouteSpecs() {
  const specs = [...new Set(PR_E2E_SOURCE_ROUTES.flatMap((route) => route.specs))]
  // CI's sparse checkout omits tests/e2e/, so ask the index rather than the disk.
  const tracked = new Set(
    execFileSync('git', ['ls-files', '-z', '--', ...specs], {
      cwd: resolve(import.meta.dirname, '../../../..'),
      encoding: 'utf8'
    }).split('\0')
  )
  return PR_E2E_SOURCE_ROUTES.flatMap((route) =>
    route.specs.filter((spec) => !tracked.has(spec)).map((spec) => `${route.id}: ${spec}`)
  )
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const missing = missingRouteSpecs()
  if (missing.length > 0) {
    console.error(
      `E2E source routes name specs that are not tracked; remove each from its route along with the spec:\n${missing.join('\n')}`
    )
    process.exit(1)
  }
  let input = ''
  process.stdin.setEncoding('utf8')
  for await (const chunk of process.stdin) {
    input += chunk
  }
  const changedPaths = input.split(/\r?\n/).filter(Boolean)
  if (process.argv.includes('--reusable-workflow')) {
    process.stdout.write(`${shouldRunReusablePrE2e(changedPaths)}\n`)
  } else if (process.argv.includes('--wsl-source')) {
    process.stdout.write(`${hasWslSourceChange(changedPaths)}\n`)
  } else if (process.argv.includes('--needs-old-release')) {
    process.stdout.write(`${needsOldReleaseForPrE2e(changedPaths)}\n`)
  } else if (process.argv.includes('--layout-cache-oracle')) {
    process.stdout.write(`${needsLayoutCacheOracleForPrE2e(changedPaths)}\n`)
  } else {
    const specs = selectPrE2eSpecs(changedPaths, (message) => console.error(message))
    process.stdout.write(`${JSON.stringify(specs)}\n`)
  }
}

// No manual-only e2e specs remain once the remote-host specs are removed.
export const MANUAL_ONLY_E2E_SPECS = []
