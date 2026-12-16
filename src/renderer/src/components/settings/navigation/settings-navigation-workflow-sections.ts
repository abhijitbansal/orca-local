import { getAutomationsSettingsSearchEntries } from '@/components/settings/automations/automations-settings-search'
import { getBrowserPaneCombinedSearchEntries } from '@/components/settings/browser/browser-pane-search'
import { getCommitMessageAiPaneSearchEntries } from '@/components/settings/source-control/commit-message-ai-search'
import { getFloatingWorkspaceSearchEntries } from '@/components/settings/floating-workspaces/floating-workspace-search'
import { getGitPaneSearchEntries } from '@/components/settings/source-control/git-search'
import { getMobileEmulatorSearchEntries } from '@/components/settings/mobile/emulator/mobile-emulator-search'
import { getQuickCommandsPaneSearchEntries } from '@/components/settings/quick-commands/quick-commands-search'
import { getShareSkillsSettingsSearchEntries } from '@/components/settings/skills/sharing/share-skills-settings-search'
import { translate } from '@/i18n/i18n'
import type { Translate } from '@/i18n/use-translate'
import type { SettingsNavSection } from '@/components/settings/navigation/settings-navigation-types'
import {
  BookOpen,
  CalendarClock,
  History,
  GitBranch,
  Globe,
  PanelsTopLeft,
  Play,
  SquareTerminal,
  TabletSmartphone
} from 'lucide-react'
import type { SettingsNavigationBuildOptions } from './settings-navigation-build-options'

export function buildWorkflowSettingsSections(
  { isWebClient, floatingWorkspaceInSettings }: SettingsNavigationBuildOptions,
  terminalPaneSearchEntries: SettingsNavSection['searchEntries'],
  t: Translate = translate
): SettingsNavSection[] {
  const showDesktopOnlySettings = !isWebClient
  return [
    {
      id: 'automations',
      title: t('auto.hooks.useSettingsNavigationMetadata.automationsTitle', 'Automations'),
      description: t(
        'auto.hooks.useSettingsNavigationMetadata.automationsDescription',
        'Schedule agent work and choose whether Automations appears in the sidebar.'
      ),
      icon: CalendarClock,
      searchEntries: getAutomationsSettingsSearchEntries(),
      group: 'workflows'
    },
    {
      id: 'share-skills',
      title: t('auto.hooks.useSettingsNavigationMetadata.skillsTitle', 'Skills'),
      description: t(
        'auto.hooks.useSettingsNavigationMetadata.skillsDescription',
        'Choose whether the Skills shortcut appears in the sidebar.'
      ),
      // Match the skills sidebar/page icon in its settings entry.
      icon: BookOpen,
      searchEntries: getShareSkillsSettingsSearchEntries(),
      group: 'workflows'
    },
    {
      id: 'session-history',
      title: t('sessionHistory.settings.title', 'Agent Session Search'),
      description: t(
        'sessionHistory.settings.description',
        'Search everything your agents have said and done, on this computer and on any paired Orca server.'
      ),
      icon: History,
      searchEntries: [
        {
          title: t('sessionHistory.settings.indexComputers', 'Search inside sessions'),
          description: t(
            'sessionHistory.settings.searchDescription',
            'Turn on session search for this computer and paired servers, or clear search data.'
          )
        }
      ],
      group: 'workflows'
    },
    {
      id: 'git',
      title: t('auto.hooks.useSettingsNavigationMetadata.09607cb0fe', 'Git & Source Control'),
      description: t(
        'auto.hooks.useSettingsNavigationMetadata.ab4b21b58e',
        'Branch naming, base refs, and Git AI Author.'
      ),
      icon: GitBranch,
      // Git AI Author lives inside Git, so search metadata covers both surfaces.
      searchEntries: [...getGitPaneSearchEntries(), ...getCommitMessageAiPaneSearchEntries()],
      group: 'workflows'
    },
    {
      id: 'terminal',
      title: t('auto.hooks.useSettingsNavigationMetadata.a9fb10afca', 'Terminal'),
      description: t(
        'auto.hooks.useSettingsNavigationMetadata.c33bfd664c',
        'Shells, renderer, sessions, and terminal behavior.'
      ),
      icon: SquareTerminal,
      searchEntries: terminalPaneSearchEntries,
      group: 'workflows'
    },
    {
      id: 'quick-commands',
      title: t('auto.hooks.useSettingsNavigationMetadata.3fc3db144f', 'Quick Commands'),
      description: t(
        'auto.hooks.useSettingsNavigationMetadata.42ae40842f',
        'Saved terminal commands, scoped globally or per project.'
      ),
      icon: Play,
      searchEntries: getQuickCommandsPaneSearchEntries(),
      group: 'workflows'
    },
    ...(showDesktopOnlySettings
      ? [
          {
            id: 'browser',
            title: t('auto.hooks.useSettingsNavigationMetadata.8c197f74a1', 'Browser'),
            description: t(
              'auto.hooks.useSettingsNavigationMetadata.e815fd01bd',
              'Home page, link routing, and session cookies.'
            ),
            icon: Globe,
            searchEntries: getBrowserPaneCombinedSearchEntries(),
            group: 'workflows'
          }
        ]
      : []),
    ...(showDesktopOnlySettings
      ? [
          {
            id: 'mobile-emulator',
            title: t('auto.hooks.useSettingsNavigationMetadata.1e761cff2b', 'Mobile Emulator'),
            description: t(
              'auto.hooks.useSettingsNavigationMetadata.3d65d3f1b9',
              'Configure mobile emulator support for Orca and coding agents.'
            ),
            icon: TabletSmartphone,
            searchEntries: getMobileEmulatorSearchEntries(),
            group: 'workflows'
          }
        ]
      : []),
    ...(floatingWorkspaceInSettings
      ? [
          {
            id: 'floating-workspace',
            title: t('auto.hooks.useSettingsNavigationMetadata.65b19f5bde', 'Floating Workspace'),
            // Web settings never carry the cohort, so this section only exists on desktop.
            description: t(
              'auto.hooks.useSettingsNavigationMetadata.2d0659f6f0',
              'Global terminal, browser, and markdown tabs.'
            ),
            icon: PanelsTopLeft,
            searchEntries: getFloatingWorkspaceSearchEntries({
              includeBrowser: showDesktopOnlySettings
            }),
            group: 'workflows' as const
          }
        ]
      : [])
  ]
}
