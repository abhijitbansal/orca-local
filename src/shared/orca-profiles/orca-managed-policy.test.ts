import { describe, expect, it } from 'vitest'
import { DEFAULT_MANAGED_OFFLINE_GRACE_HOURS, parseRawManagedPolicy } from './orca-managed-policy'

describe('parseRawManagedPolicy', () => {
  it('parses camelCase and PascalCase keys, REG_DWORD booleans, and string org lists', () => {
    expect(
      parseRawManagedPolicy(
        {
          RequireSignIn: 1,
          AllowedOrgIds: 'org_acme, org_beta',
          SsoDomainHint: 'ACME.COM',
          OfflineGraceHours: 24
        },
        'windows-registry'
      )
    ).toEqual({
      status: 'active',
      policy: {
        requireSignIn: true,
        allowedOrgIds: ['org_acme', 'org_beta'],
        ssoDomainHint: 'acme.com',
        offlineGraceHours: 24,
        source: 'windows-registry'
      }
    })
  })

  it('implies requireSignIn when allowedOrgIds is non-empty and defaults offlineGraceHours', () => {
    expect(parseRawManagedPolicy({ allowedOrgIds: ['org_acme'] }, 'macos-mdm')).toEqual({
      status: 'active',
      policy: {
        requireSignIn: true,
        allowedOrgIds: ['org_acme'],
        offlineGraceHours: DEFAULT_MANAGED_OFFLINE_GRACE_HOURS,
        source: 'macos-mdm'
      }
    })
  })

  it('returns none when requireSignIn is false and no allowedOrgIds are set', () => {
    expect(parseRawManagedPolicy({ requireSignIn: false }, 'linux-etc')).toEqual({ status: 'none' })
  })

  it('supports telemetry-only managed policy without forcing sign-in', () => {
    const parsed = parseRawManagedPolicy({ disableTelemetry: true }, 'linux-etc')
    expect(parsed).toEqual({
      status: 'active',
      policy: {
        requireSignIn: false,
        offlineGraceHours: DEFAULT_MANAGED_OFFLINE_GRACE_HOURS,
        disableTelemetry: true,
        source: 'linux-etc'
      }
    })
  })

  it('fails closed on contradictory or malformed policies', () => {
    expect(
      parseRawManagedPolicy({ requireSignIn: false, allowedOrgIds: ['org_acme'] }, 'macos-mdm')
        .status
    ).toBe('invalid')
    expect(parseRawManagedPolicy({ allowedOrgIds: ['bad org id!'] }, 'macos-mdm').status).toBe(
      'invalid'
    )
    expect(
      parseRawManagedPolicy({ requireSignIn: true, offlineGraceHours: 0 }, 'macos-mdm').status
    ).toBe('invalid')
    expect(parseRawManagedPolicy('not-an-object', 'linux-etc').status).toBe('invalid')
  })

  it('codes policy-value errors and keeps their English for RPC refusals', () => {
    const state = parseRawManagedPolicy({ requireSignIn: true, offlineGraceHours: 0 }, 'macos-mdm')
    expect(state).toEqual({
      status: 'invalid',
      source: 'macos-mdm',
      error: 'offlineGraceHours must be an integer between 1 and 720.',
      errorCode: 'invalid-offline-grace-hours'
    })
  })

  it('ignores unknown keys including removed update keys without error', () => {
    expect(
      parseRawManagedPolicy(
        {
          disableUpdates: true,
          updateChannel: 'stable',
          minimumVersion: '1.4.260',
          updateDelayDays: 14,
          unknownFutureKey: null
        },
        'linux-etc'
      )
    ).toEqual({ status: 'none' })

    expect(
      parseRawManagedPolicy(
        {
          requireSignIn: true,
          allowedOrgIds: ['org_acme'],
          disableUpdates: 'invalid',
          updateChannel: null,
          minimumVersion: 'not-a-version',
          updateDelayDays: 999
        },
        'macos-mdm'
      )
    ).toEqual({
      status: 'active',
      policy: {
        requireSignIn: true,
        allowedOrgIds: ['org_acme'],
        offlineGraceHours: DEFAULT_MANAGED_OFFLINE_GRACE_HOURS,
        source: 'macos-mdm'
      }
    })
  })
})
