import type { Translate } from '@/i18n/use-translate'

export function checksLabel(t: Translate, checks: string | null): string | null {
  if (checks === 'success') {
    return t('browser.newTab.checks.passing', 'Checks passing')
  }
  if (checks === 'failure') {
    return t('browser.newTab.checks.failing', 'Checks failing')
  }
  if (checks === 'pending') {
    return t('browser.newTab.checks.pending', 'Checks pending')
  }
  return null
}
