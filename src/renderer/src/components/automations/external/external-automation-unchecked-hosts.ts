/** Name hosts whose probes failed; no answer cannot be presented as an empty external-manager inventory. */

import { translate } from '@/i18n/i18n'
import type { Translate } from '@/i18n/use-translate'
import { ownerKey } from '../../../../../shared/automations/ownership/automation-owner-key'
import type { AutomationHostCatalogEntry } from '../hosts/automation-host-catalog-types'
import type { ScopedExternalAutomationFailure } from './external-automation-scope-client'

export type ExternalAutomationUncheckedHost = {
  key: string
  label: string
  /** One per failed provider, deduplicated. */
  reasons: string[]
  entry: AutomationHostCatalogEntry | null
}

export type ExternalAutomationUncheckedSummary = {
  text: string
  hosts: readonly ExternalAutomationUncheckedHost[]
}

export function externalAutomationUncheckedHosts(
  failures: readonly ScopedExternalAutomationFailure[],
  entries: readonly AutomationHostCatalogEntry[],
  t: Translate = translate
): ExternalAutomationUncheckedHost[] {
  const entryByOwnerKey = new Map<string, AutomationHostCatalogEntry>()
  for (const entry of entries) {
    if (entry.owner) {
      entryByOwnerKey.set(ownerKey(entry.owner), entry)
    }
  }
  const hosts = new Map<string, ExternalAutomationUncheckedHost>()
  // Per host, not per provider: two failed providers are still one unchecked host.
  for (const failure of failures) {
    const key = ownerKey(failure.scope.owner)
    const existing = hosts.get(key)
    if (existing) {
      if (failure.message && !existing.reasons.includes(failure.message)) {
        existing.reasons.push(failure.message)
      }
      continue
    }
    const entry = entryByOwnerKey.get(key) ?? null
    hosts.set(key, {
      key,
      label: entry?.label ?? t('auto.components.automations.emptyState.unknownHost', 'this host'),
      reasons: failure.message ? [failure.message] : [],
      entry
    })
  }
  return [...hosts.values()]
}

/** Distinct from the empty state on purpose: unchecked is not the same as clean. */
export function externalAutomationUncheckedSummary(
  failures: readonly ScopedExternalAutomationFailure[],
  entries: readonly AutomationHostCatalogEntry[],
  t: Translate = translate
): ExternalAutomationUncheckedSummary | null {
  const hosts = externalAutomationUncheckedHosts(failures, entries, t)
  if (hosts.length === 0) {
    return null
  }
  const text =
    hosts.length === 1
      ? t('auto.components.automations.externalScope.uncheckedHost', "Couldn't check {{host}}", {
          host: hosts[0].label
        })
      : t(
          'auto.components.automations.externalScope.uncheckedHostCount',
          "Couldn't check {{count}} hosts",
          { count: hosts.length, defaultValue_one: "Couldn't check {{count}} host" }
        )
  return { text, hosts }
}
