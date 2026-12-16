import { resolve } from 'node:path'
import process from 'node:process'
import { pathToFileURL } from 'node:url'
import type { OrcaInternalChildName } from '../../../src/shared/runtime/orcad-internal-child'

// The remote-host probe children (stdio-bridge, read-readiness-pid, owner-admission) are not built here.
const UNSUPPORTED_CHILDREN: ReadonlySet<string> = new Set([
  'stdio-bridge',
  'read-readiness-pid',
  'owner-admission'
])

export async function dispatchOrcaInternalMainChild(
  childName: Exclude<OrcaInternalChildName, 'cli'>,
  remainingArgs: readonly string[]
): Promise<void> {
  // Normalize argv so each child entry sees the standard `[execPath, entryName, ...args]` layout.
  process.argv = [process.argv[0] ?? 'orca', childName, ...remainingArgs]
  if (UNSUPPORTED_CHILDREN.has(childName)) {
    process.stderr.write(`Internal Orca child target is unsupported in this build: ${childName}\n`)
    process.exit(1)
  }
  switch (childName) {
    case 'daemon-entry':
      await import('../../../src/main/daemon/daemon-entry')
      return
    case 'daemon-relay-entry':
      await import('../../../src/main/daemon/daemon-relay-entry')
      return
    case 'session-scanner-service-entry':
      await import('../../../src/main/ai-vault/scan-service/session-scanner-service-entry')
      return
    case 'computer-sidecar':
      await import('../../../src/main/computer/computer-sidecar')
      return
    case 'backend-entry':
      await import('../../../src/main/backend/backend-entry')
      return
    case 'utility-worker-host-entry':
      await import('../../../src/main/utility-worker-host/utility-worker-host-entry')
      return
    case 'plugin-host-entry':
      await import('../../../src/main/plugins/workers/plugin-host-entry')
      return
    case 'run-script': {
      const scriptPath = remainingArgs[0]
      if (!scriptPath) {
        process.stderr.write('Missing script path for --orca-internal-child run-script\n')
        process.exit(1)
      }
      const resolvedPath = resolve(scriptPath)
      process.argv = [process.argv[0] ?? process.execPath, resolvedPath, ...remainingArgs.slice(1)]
      await import(pathToFileURL(resolvedPath).href)
    }
  }
}
