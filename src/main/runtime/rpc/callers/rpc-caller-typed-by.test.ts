import { describe, expect, it } from 'vitest'
import { typedByOf } from './rpc-caller-typed-by'

describe('where a message was typed', () => {
  it('keeps the device an agent’s CLI used its pairing from', () => {
    const caller = { kind: 'paired-device', deviceId: 'd1', agent: true } as const
    expect(typedByOf({ caller })).toEqual({ by: 'agent', deviceId: 'd1' })
  })

  it('names no device for an agent on this host', () => {
    expect(typedByOf({ caller: { kind: 'local-cli' } })).toEqual({ by: 'agent' })
  })

  it('stamps the desktop window as the host', () => {
    expect(typedByOf({ caller: { kind: 'desktop' } })).toEqual({ by: 'host' })
  })
})
