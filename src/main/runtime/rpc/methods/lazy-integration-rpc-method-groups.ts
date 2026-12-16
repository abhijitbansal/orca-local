import { prefixRpcMethodGroup, type LazyRpcMethodGroup } from '../lazy-rpc-method-group'

export const LAZY_INTEGRATION_RPC_METHOD_GROUPS: readonly LazyRpcMethodGroup[] = [
  prefixRpcMethodGroup(
    ['bots.', 'mcpServers.'],
    async () => (await import('./bot-rpc-methods')).BOT_RPC_METHODS,
    { exactNames: ['worktree.releaseBotHome'] }
  ),
  prefixRpcMethodGroup(
    ['emulator.'],
    async () => (await import('./emulator/emulator')).EMULATOR_METHODS
  ),
  prefixRpcMethodGroup(['speech.'], async () => (await import('./speech/speech')).SPEECH_METHODS),
  prefixRpcMethodGroup(
    ['computer.'],
    async () => (await import('./computer/computer')).COMPUTER_METHODS
  ),
  prefixRpcMethodGroup(['automation.', 'runtime.automaticWork.'], async () => {
    const [{ AUTOMATION_METHODS }, { AUTOMATIC_WORK_METHODS }] = await Promise.all([
      import('./automations/automations'),
      import('./automations/automatic-work')
    ])
    return [...AUTOMATION_METHODS, ...AUTOMATIC_WORK_METHODS]
  }),
  prefixRpcMethodGroup(['skills.'], async () => (await import('./skills/skills')).SKILL_METHODS),
  prefixRpcMethodGroup(
    ['diagnostics.'],
    async () => (await import('./host-management/diagnostics')).DIAGNOSTICS_METHODS
  )
]
