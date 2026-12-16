import { describe, expect, it } from 'vitest'
import { parsePluginManifest } from './plugin-manifest'

function manifestReplacing(...replaces: string[]): Record<string, unknown> {
  return {
    manifestVersion: 2,
    execution: 'trusted-worker',
    id: 'legacy-replaces',
    name: 'Legacy replaces',
    version: '1.0.0',
    engines: { orca: '>=1.4.300' },
    pluginApi: 1,
    main: 'dist/main.js',
    capabilities: [],
    contributes: {
      commands: replaces.map((action, index) => ({
        id: `cmd${index}`,
        title: `Command ${index}`,
        replaces: action
      }))
    }
  }
}

describe('commands[].replaces naming an action Orca no longer ships', () => {
  it.each(['sidebar.checks.toggle', 'view.tasks'])('keeps a plugin valid with %s', (action) => {
    expect(parsePluginManifest(manifestReplacing(action))).toMatchObject({ ok: true })
  })

  it('still refuses an action that never existed', () => {
    expect(parsePluginManifest(manifestReplacing('no.such.action'))).toMatchObject({ ok: false })
  })

  it('still accepts a live action', () => {
    expect(parsePluginManifest(manifestReplacing('sidebar.explorer.toggle'))).toMatchObject({
      ok: true
    })
  })
})
