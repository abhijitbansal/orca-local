// Why: parking a paired PTY needs a host advertising bounded snapshot restore, and this build can
// never pair with a host, so no environment is ever eligible.
const NO_PARKING_ENVIRONMENT_IDS: ReadonlySet<string> = new Set()

export function runtimeEnvironmentSupportsTerminalParking(_entry?: unknown): boolean {
  return false
}

export function createPairedRuntimeParkingEnvironmentIdsSelector() {
  return (_statuses?: ReadonlyMap<string, unknown>): ReadonlySet<string> =>
    NO_PARKING_ENVIRONMENT_IDS
}

export function selectPairedRuntimeParkingEnvironmentIds(
  _statuses?: ReadonlyMap<string, unknown>
): ReadonlySet<string> {
  return NO_PARKING_ENVIRONMENT_IDS
}
