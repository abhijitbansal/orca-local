import type React from 'react'
import { AppWindow } from 'lucide-react'
import type { OpenInApplication } from '../../../../../shared/ui-chrome/ui-chrome-types'
import { translate } from '@/i18n/i18n'
import { createLocalizedCatalog } from '@/i18n/localized-catalog'
import { BUILT_IN_EDITOR_COMMANDS } from '../../../../../shared/editor/launch/open-in-applications'

export type OpenInAppPreset = {
  id: string
  label: string
  command: string
}

export const getOpenInAppPresets = createLocalizedCatalog(() => [
  {
    id: 'vscode',
    label: translate('auto.lib.open.in.app.catalog.173553f73a', 'VS Code'),
    command: BUILT_IN_EDITOR_COMMANDS.vscode
  },
  {
    id: 'cursor',
    label: translate('auto.lib.open.in.app.catalog.d62b12e98a', 'Cursor'),
    command: BUILT_IN_EDITOR_COMMANDS.cursor
  },
  {
    id: 'zed',
    label: translate('auto.lib.open.in.app.catalog.f8b8ca2711', 'Zed'),
    command: BUILT_IN_EDITOR_COMMANDS.zed
  },
  {
    id: 'devin-desktop',
    label: translate('settings.openInApp.preset.devinDesktop', 'Devin Desktop'),
    command: BUILT_IN_EDITOR_COMMANDS['devin-desktop']
  },
  {
    id: 'antigravity-ide',
    label: translate('settings.openInApp.preset.antigravityIde', 'Antigravity IDE'),
    command: BUILT_IN_EDITOR_COMMANDS['antigravity-ide']
  }
])

export function getOpenInAppPreset(
  application: Pick<OpenInApplication, 'command'>
): OpenInAppPreset | null {
  const command = application.command.trim().toLowerCase()
  return getOpenInAppPresets().find((preset) => preset.command === command) ?? null
}

export function isOpenInAppPresetAdded(
  applications: readonly Pick<OpenInApplication, 'command'>[],
  preset: OpenInAppPreset
): boolean {
  return applications.some(
    (application) => application.command.trim().toLowerCase() === preset.command
  )
}

// Local glyph only: a favicon lookup would send the editor name to a third-party host.
export function OpenInApplicationIcon({
  size = 14
}: {
  application?: Pick<OpenInApplication, 'command'>
  size?: number
}): React.JSX.Element {
  return <AppWindow width={size} height={size} />
}
