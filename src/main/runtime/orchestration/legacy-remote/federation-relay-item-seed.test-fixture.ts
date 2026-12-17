import type { OrchestrationDb } from '../db/orchestration-db'
import type { FederationRelayItemRow } from '../db/orchestration-records'

/** Writes a relay row as a legacy profile database holds one; nothing in the app queues them now. */
export function seedFederationRelayItem(
  db: OrchestrationDb,
  params: {
    dispatchId: string
    direction: 'to_home' | 'to_worker'
    kind: string
    payload: string
    messageId?: string
    remoteQuestion?: true
  }
): FederationRelayItemRow {
  const latest = db.db
    .prepare(
      'SELECT COALESCE(MAX(sequence), 0) AS sequence FROM federation_relay_items WHERE dispatch_id = ? AND direction = ?'
    )
    .get(params.dispatchId, params.direction)
  const sequence = Number(latest?.sequence) + 1
  const messageId = params.messageId ?? `relay_seed_${params.dispatchId}_${sequence}`
  db.db
    .prepare(
      `INSERT INTO federation_relay_items (
         dispatch_id, direction, sequence, message_id, kind, payload, byte_count
       ) VALUES (?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      params.dispatchId,
      params.direction,
      sequence,
      messageId,
      params.kind,
      params.payload,
      Buffer.byteLength(params.payload, 'utf8')
    )
  if (params.remoteQuestion) {
    db.db
      .prepare('INSERT INTO remote_questions (message_id, dispatch_id) VALUES (?, ?)')
      .run(messageId, params.dispatchId)
  }
  const row = db.getFederationRelayItem(params.dispatchId, params.direction, sequence)
  if (!row) {
    throw new Error('seeded relay row not found')
  }
  return row
}
