import { translate } from '@/i18n/i18n'
import type { Translate } from '@/i18n/use-translate'

export type PreflightIssue = {
  id: string
  title: string
  description: string
  fixLabel: string
  fixUrl: string
  /** Git is a hard global dependency and stays pinned. */
  dismissible?: boolean
}

export type LandingPreflightStatus = {
  git: { installed: boolean }
}

export function getLandingPreflightIssues(
  status: LandingPreflightStatus,
  t: Translate = translate
): PreflightIssue[] {
  const issues: PreflightIssue[] = []

  if (!status.git.installed) {
    issues.push({
      id: 'git',
      title: t('auto.components.Landing.e5b7296d9d', 'Git is not installed'),
      description: t(
        'auto.components.Landing.b673e7cf1b',
        'Git is required for Git projects, source control, and workspace management.'
      ),
      fixLabel: t('auto.components.Landing.installGit', 'Install Git'),
      fixUrl: 'https://git-scm.com/downloads'
    })
  }

  return issues
}
