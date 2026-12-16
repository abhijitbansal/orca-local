import type { Store } from '../persistence/loading-store/store'
import type { OrcaRuntimeService } from '../runtime/orca-runtime'
import type { AutomationService } from './automation-service'
import type { AutomationBotLauncher } from './launch/automation-launch'
import { runtimeBotAutomationSessions } from '../bots/bot-automation-sessions'
import { bindLookAroundToAutomations } from '../bots/bot-look-around-runtime'
import { runtimeBotRunResults } from '../bots/bot-run-results'
import { runtimeBotRunRefusals, runtimeBotRunsNotLaunched } from '../bots/bot-could-not-finish'
import { runtimeBotWaits } from '../bots/bot-waits'

/** The scheduler's bot side: runs that open in a bot's chat, and the alert when one cannot. */
export function botAutomationServiceOptions(runtime: OrcaRuntimeService) {
  let loadedDispatcher: AutomationBotLauncher | null = null
  let pendingDispatcher: Promise<AutomationBotLauncher> | null = null
  const loadBotDispatcher = (): Promise<AutomationBotLauncher> => {
    if (loadedDispatcher) {
      return Promise.resolve(loadedDispatcher)
    }
    if (!pendingDispatcher) {
      const pending = import('./bot-automation-launch')
        .then(({ createBotAutomationDispatcher }) => {
          loadedDispatcher = createBotAutomationDispatcher(
            runtimeBotAutomationSessions(runtime),
            runtimeBotRunResults(runtime)
          )
          return loadedDispatcher
        })
        .catch((error: unknown) => {
          if (pendingDispatcher === pending) {
            pendingDispatcher = null
          }
          throw error
        })
      pendingDispatcher = pending
    }
    return pendingDispatcher
  }
  const botDispatcher: AutomationBotLauncher = Object.assign(
    (request: Parameters<AutomationBotLauncher>[0]) =>
      loadedDispatcher
        ? loadedDispatcher(request)
        : loadBotDispatcher().then((dispatcher) => dispatcher(request)),
    {
      prepare: async () => {
        await loadBotDispatcher()
      }
    }
  )
  return {
    botDispatcher,
    onRunRefused: runtimeBotRunRefusals(runtime),
    onRunNotLaunched: runtimeBotRunsNotLaunched(runtime)
  }
}

/** Bots' waits and Look around, on the runtime's scheduler. */
export function bindBotAutomations(
  service: AutomationService,
  _store: Store,
  runtime: OrcaRuntimeService
): void {
  service.once = runtimeBotWaits(runtime)
  runtime.inAutomationLane = (automationId, operation) =>
    service.runInAutomationLane(automationId, operation)
  bindLookAroundToAutomations(service, runtime)
}
