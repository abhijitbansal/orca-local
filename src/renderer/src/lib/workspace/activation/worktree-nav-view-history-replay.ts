import { useAppStore } from '@/store/index'
import type { WorktreeNavHistoryViewEntry } from '@/store/slices/ui/workspace-navigation-history'

// Replay via setActiveView: open*Page would mutate previousViewBefore* or duplicate history (navigateToIndex).
export function applyWorktreeNavViewEntry(entry: WorktreeNavHistoryViewEntry): void {
  if (entry === 'automations' || entry === 'skills') {
    if (entry === 'automations') {
      // Why: Back/Forward is a user navigation; the page focuses its title once it settles.
      useAppStore.setState({ automationsPageFocusTitleOnOpen: true })
    }
    useAppStore.getState().setActiveView(entry)
    return
  }
  // Why: the page owns its sub-page state; it applies this request and clears it.
  useAppStore.setState({
    activeView: 'automations',
    automationsPageLocationRequest: entry.location,
    automationsPageFocusTitleOnOpen: true
  })
}
