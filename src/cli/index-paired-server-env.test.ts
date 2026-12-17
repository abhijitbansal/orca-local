import { afterEach, describe, expect, it, vi } from 'vitest'

const { runtimeClientConstructorMock } = vi.hoisted(() => ({
  runtimeClientConstructorMock: vi.fn()
}))

vi.mock('./runtime/client', () => ({
  RuntimeClient: class {
    constructor(...args: unknown[]) {
      runtimeClientConstructorMock(...args)
    }
  }
}))

import { main } from './index'

describe('paired-server environment variables in the local-only build', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
    vi.restoreAllMocks()
    runtimeClientConstructorMock.mockReset()
    process.exitCode = undefined
  })

  it.each(['ORCA_ENVIRONMENT', 'ORCA_PAIRING_CODE', 'ORCA_REMOTE_PAIRING'])(
    'fails closed on %s without building a runtime client',
    async (name) => {
      vi.stubEnv(name, 'env-1')
      const output: string[] = []
      vi.spyOn(console, 'log').mockImplementation((line) => output.push(String(line)))
      vi.spyOn(console, 'error').mockImplementation((line) => output.push(String(line)))

      await main(['status', '--json'], '/tmp/not-a-worktree')

      expect(runtimeClientConstructorMock).not.toHaveBeenCalled()
      expect(process.exitCode).toBe(1)
      expect(output.join('\n')).toContain('remote runtimes are unsupported in this build')
    }
  )
})
