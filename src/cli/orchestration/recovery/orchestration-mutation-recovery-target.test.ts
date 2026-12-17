import { describe, expect, it } from 'vitest'
import { orchestrationMutationRecoveryError } from './orchestration-mutation-recovery'
import { RuntimeClientError } from '../../runtime/connection/types'
import { parseArgs } from '../../arguments/args'

const SEND = ['orca', 'orchestration', 'send', '--type', 'worker_done', '--subject', 'done']

function recover(originalCommand: string[]) {
  const error = orchestrationMutationRecoveryError(
    new RuntimeClientError('runtime_timeout', 'Timed out.', {
      orchestrationRequestId: 'request_1',
      originalCommand
    }),
    { flags: parseArgs(originalCommand.slice(1)).flags }
  )
  if (!(error instanceof RuntimeClientError)) {
    throw new Error('expected a recovery error')
  }
  return error
}

describe('recovery guidance inspects the Orca the command chose', () => {
  it.each([
    ['a named environment', ['--environment', 'devbox'], ['--environment', 'devbox']],
    ['an explicit local route', ['--environment', 'local'], ['--environment', 'local']],
    ['an inline environment', ['--environment=devbox'], ['--environment', 'devbox']]
  ])('keeps %s in the inspect and retry command', (_case, selection, queryTarget) => {
    const command = [...SEND.slice(0, 3), ...selection, ...SEND.slice(3)]

    const { data } = recover(command)

    expect(data).toMatchObject({
      recovery: {
        queryCommand: [
          'orca',
          'orchestration',
          'request-show',
          '--request',
          'request_1',
          ...queryTarget,
          '--json'
        ],
        retryCommand: [...command, '--retry-request', 'request_1']
      }
    })
  })

  it('names no target when the command chose none', () => {
    expect(recover(SEND).data).toMatchObject({
      recovery: {
        queryCommand: ['orca', 'orchestration', 'request-show', '--request', 'request_1', '--json']
      }
    })
  })
})
