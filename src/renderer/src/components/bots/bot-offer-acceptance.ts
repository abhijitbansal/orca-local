import { translate } from '@/i18n/i18n'
import {
  LOCAL_EXECUTION_HOST_ID,
  type ExecutionHostId
} from '../../../../shared/execution-host/execution-host'

/** The computer an offer is accepted on; only this computer exists in this build. */
export type BotOfferRoute = {
  hostId: ExecutionHostId
  label: string
}

export function thisComputerOfferRoute(): BotOfferRoute {
  return {
    hostId: LOCAL_EXECUTION_HOST_ID,
    label: translate('auto.components.sidebar.hostSection.thisComputer', 'This computer')
  }
}

/** An offer naming a computer is accepted here only when that computer is this installation. */
export function isBotOfferDestinationThisComputer(
  destination: { installationId: string },
  ownInstallationId: string | undefined
): boolean {
  return ownInstallationId !== undefined && destination.installationId === ownInstallationId
}

export function botOfferDestinationUnsupportedError(): Error {
  return new Error(
    translate(
      'bots.new.offerDestinationUnsupportedLocal',
      'Accepting an offer on another computer isn’t supported in this build.'
    )
  )
}
