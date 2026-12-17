import { requestSkillFreshnessUpdateDialog } from '../../skills/freshness/skill-freshness-update-dialog'
import type { AttentionUpdateId } from './attention-update-notices'

/** Opens where an update row's own actions live, as its old status item did. */
export function openAttentionUpdate(_id: AttentionUpdateId): void {
  requestSkillFreshnessUpdateDialog()
}
