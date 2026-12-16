// Local-only stub: no Dispatch is ever placed on another Orca server, so no remote record exists.
import type { OrchestrationDb } from '../orchestration-db'

export type RemoteDispatchRow = {
  dispatch_id: string
  conversation_id: string
  run_id: string
  environment_id: string
  task_id: string
  status: string
  worker_state: string | null
  last_failure: string | null
  agent: string | null
  last_report: string | null
  progress_note: string | null
  progress_updated_at: string | null
  stop_owed: number
  stop_count: number
  stop_attempt: number
  stop_retries: number
  stop_retry_at: number | null
  stop_last_error: string | null
  task_settled_here: number
  created_at: string
  updated_at: string
  asker_proven: number
  worktree_id: string | null
  creator_orca_session_id: string | null
  creator_handle: string | null
  creator_turn_source: string | null
}

export type RemoteOwnedQuestionRow = {
  message_id: string
  conversation_id: string
  run_id: string
  environment_id: string
  dispatch_id: string
  taken_by: string | null
  awaiting: 1 | null
  ended: 'answered' | 'unanswered' | 'dropped' | null
}

export function getRemoteDispatch(
  _db: OrchestrationDb,
  _dispatchId: string
): RemoteDispatchRow | undefined {
  return undefined
}

export function isRemoteAttemptSettledForRetry(
  _record: Pick<RemoteDispatchRow, 'status' | 'worker_state' | 'task_settled_here'>
): boolean {
  return false
}

export function getRemoteOwnedQuestion(
  _db: OrchestrationDb,
  _messageId: string
): RemoteOwnedQuestionRow | undefined {
  return undefined
}
