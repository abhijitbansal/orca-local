// Local-only stub: this build never updates itself, so no update ever holds up a quit.
export function isQuittingForUpdate(): boolean {
  return false
}

export function isNativeUpdateInstallUnderWay(): boolean {
  return false
}
