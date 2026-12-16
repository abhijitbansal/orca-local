// Specs another job owns, or that need an OS the general Linux shards do not have.
export const DEDICATED_E2E_SPECS = [
  'tests/e2e/terminal-ibus-hangul-native.spec.ts',
  'tests/e2e/windows-missing-appdata-startup.spec.ts',
  'tests/e2e/file-explorer-copy-file-windows.spec.ts'
]
const dedicatedSpecs = new Set(DEDICATED_E2E_SPECS)

export function isDedicatedE2eSpec(spec) {
  return dedicatedSpecs.has(spec)
}
