import React from 'react'
import { defineFixture } from '../../../../component-fixtures/component-fixture'
import { getDefaultSettings } from '../../../../../../shared/orca-profiles/constants'
import { SidebarHeaderActions } from '../../chrome/sidebar-header-actions'

const localStore = {
  settings: getDefaultSettings('/Users/alice/orca')
}

function SidebarHeaderFrame(): React.JSX.Element {
  return (
    <div className="min-h-[260px] rounded-xl border border-border bg-sidebar p-3">
      <div className="flex w-64 items-center justify-between rounded-lg border border-border/60 bg-background/40 px-2.5 py-1.5">
        <span className="text-xs font-semibold text-foreground">Workspaces</span>
        <SidebarHeaderActions onWorkspaceBoardMenuOpenChange={() => {}} />
      </div>
    </div>
  )
}

function openTriggerMenu(button: HTMLElement | null): void {
  button?.dispatchEvent(
    new PointerEvent('pointerdown', {
      bubbles: true,
      cancelable: true,
      button: 0,
      pointerType: 'mouse'
    })
  )
}

export const sidebarMenu = defineFixture({
  width: 560,
  store: localStore,
  render: () => <SidebarHeaderFrame />,
  interact: async (frame) => {
    openTriggerMenu(frame.querySelector<HTMLButtonElement>('button[aria-label="Add project"]'))
    await new Promise((resolve) => setTimeout(resolve, 120))
  }
})
