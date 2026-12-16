import { expect, it } from 'vitest'
import { classifyPrJobs } from './pr-code-change-scope.mjs'

it.each([
  'src/main/daemon/provider-relay/provider-relay-host.ts',
  'src/main/daemon/provider-relay/provider-relay-stdout-pipe.ts',
  'src/main/daemon/provider-relay/provider-relay-windows-jobs.ts'
])('runs Windows package tests when %s changes', (file) => {
  expect(classifyPrJobs([file]).package_windows_tests).toBe(true)
})

it('runs the fork-owned gates on a source-only change and skips the package jobs it cannot affect', () => {
  const jobs = classifyPrJobs(['src/renderer/src/lib/format-duration.ts'])
  expect(jobs).toMatchObject({
    should_run: true,
    static_analysis: true,
    typecheck: true,
    test: true,
    xterm_patch_sync: false,
    package_windows_tests: false
  })
})

it('keeps only the fork job names in the routing output', () => {
  const jobs = Object.keys(classifyPrJobs(['README.md']))
  expect(jobs).not.toContain('orcad_browser')
  expect(jobs).not.toContain('mobile_web_app')
  expect(jobs).not.toContain('cross-version-wire')
  expect(jobs).not.toContain('relay_integration')
})
