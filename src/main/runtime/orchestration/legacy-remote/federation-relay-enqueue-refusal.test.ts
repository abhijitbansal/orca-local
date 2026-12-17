import { afterEach, expect, it } from 'vitest'
import { LocalOnlyUnsupportedError } from '../../../../shared/local-only-unsupported-error'
import { OrchestrationDb } from '../db/orchestration-db'
import '../db/contract-constants'
import '../db/messages/mailbox-routing-page'
import '../db/dispatch-row-writer'
import '../db/attempt-outcome-projection'

let db: OrchestrationDb | undefined
afterEach(() => db?.close())

it('refuses to queue anything for the removed federation relay and stores nothing', () => {
  db = new OrchestrationDb(':memory:')

  expect(() =>
    db!.enqueueFederationRelay({
      dispatchId: 'dsp_legacy',
      direction: 'to_worker',
      kind: 'control_message',
      payload: '{}'
    })
  ).toThrow(LocalOnlyUnsupportedError)

  const stored = db.db.prepare('SELECT COUNT(*) AS n FROM federation_relay_items').get()
  expect(Number(stored?.n)).toBe(0)
})
