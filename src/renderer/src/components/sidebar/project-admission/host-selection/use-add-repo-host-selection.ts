import {
  LOCAL_EXECUTION_HOST_ID,
  type ExecutionHostId,
  type ParsedExecutionHost
} from '../../../../../../shared/execution-host/execution-host'

export type AddRepoHostSelection = {
  selectedHostId: ExecutionHostId
  requestedHostId: ExecutionHostId
  selectedParsedHost: ParsedExecutionHost
  selectedHostLabel: string | null
}

const THIS_COMPUTER: AddRepoHostSelection = {
  selectedHostId: LOCAL_EXECUTION_HOST_ID,
  requestedHostId: LOCAL_EXECUTION_HOST_ID,
  selectedParsedHost: { kind: 'local', id: LOCAL_EXECUTION_HOST_ID },
  selectedHostLabel: null
}

/** Local-only: projects are only ever added on this computer, so there is no host to choose or connect. */
export function useAddRepoHostSelection(): AddRepoHostSelection {
  return THIS_COMPUTER
}
