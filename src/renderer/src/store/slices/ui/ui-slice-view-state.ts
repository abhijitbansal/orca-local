import type { UISlice, UISliceSet } from './ui-slice-contract'

export function createUiViewState(set: UISliceSet): Partial<UISlice> {
  return {
    activeView: 'terminal',
    previousViewBeforeSettings: 'terminal',
    previousViewBeforeActivity: 'terminal',
    previousViewBeforeAutomations: 'terminal',
    previousViewBeforeSpace: 'terminal',
    previousViewBeforeSkills: 'terminal',
    previousViewBeforePlugins: 'terminal',
    setActiveView: (view) => set({ activeView: view }),
    taskResumeState: undefined,
    newWorkspaceDraft: null
  }
}
