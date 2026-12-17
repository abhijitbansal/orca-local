import { describe, expect, it } from 'vitest'
import type { Translate } from '@/i18n/use-translate'
import type { AutomationOwnerRef } from '../../../../../shared/automations/ownership/automation-owner-ref'
import type { AutomationHostCatalogEntry } from '../hosts/automation-host-catalog-types'
import { externalAutomationUncheckedHosts } from './external-automation-unchecked-hosts'

const sshOwner = (targetId: string, targetGeneration = 1): AutomationOwnerRef => ({
  authority: { kind: 'desktop' },
  selector: { kind: 'ssh', targetId, targetGeneration }
})

const failure = (owner: AutomationOwnerRef, message: string) => ({
  scope: { owner, provider: 'openclaw' as const },
  message
})
const entry = (
  owner: AutomationOwnerRef,
  label: string,
  extra: Partial<AutomationHostCatalogEntry> = {}
): AutomationHostCatalogEntry =>
  // oxlint-disable-next-line typescript/consistent-type-assertions -- SAFETY: a partial catalog entry; these helpers read only owner, label, catalogState and servedBy.
  ({ owner, label, catalogState: 'authoritative', ...extra }) as AutomationHostCatalogEntry
const t: Translate = (_key, fallback) => fallback

describe('externalAutomationUncheckedHosts', () => {
  it('folds several failed providers on one host into one host with every distinct reason', () => {
    const devbox = sshOwner('devbox-id')
    const hosts = externalAutomationUncheckedHosts(
      [
        failure(devbox, 'connection refused'),
        failure(devbox, 'timed out'),
        failure(devbox, 'connection refused')
      ],
      [entry(devbox, 'devbox')],
      t
    )

    expect(hosts).toHaveLength(1)
    expect(hosts[0].label).toBe('devbox')
    expect(hosts[0].reasons).toEqual(['connection refused', 'timed out'])
  })
})
