// Local-only stub: WSL hosts deploy an Orca server into a distro, which this build never does.
import type { AppState } from '@/store/types'

export function wslHostsAvailable(): boolean {
  return false
}

export function selectWslHostsServing(_state: AppState): boolean {
  return false
}

export function useWslHostsAcceptNewWork(): boolean {
  return false
}

export function useWslHostsPaused(): boolean {
  return false
}

export function openWslHostsSetting(): void {}
