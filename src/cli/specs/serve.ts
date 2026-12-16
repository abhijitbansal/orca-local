import type { CommandSpec } from '../discovery/command-spec'
import { LOCAL_COMMAND_FLAGS } from '../arguments/args'

export const SERVE_COMMAND_SPECS: CommandSpec[] = [
  {
    path: ['serve'],
    summary: 'Start an Orca runtime server without opening a desktop window',
    usage: 'orca serve [--json]',
    allowedFlags: [...LOCAL_COMMAND_FLAGS],
    notes: [
      'Runs in the foreground until stopped with Ctrl+C. This build has no network listener; connect with the orca CLI on this machine.',
      'Set ORCA_USER_DATA_PATH to a private, persistent directory on local disk if your home filesystem cannot host Unix sockets or SQLite shared memory. This selects a separate profile.'
    ],
    examples: ['orca serve', 'orca serve --json']
  },
  {
    path: ['serve', 'restore', 'resume'],
    summary: 'Resume automatic terminal restores that this host paused',
    usage: 'orca serve restore resume [--json]',
    allowedFlags: [...LOCAL_COMMAND_FLAGS],
    notes: [
      'After its terminal host stops unexpectedly, or while it is overloaded, Orca keeps restored agent sessions asleep instead of starting them all at once. Each one resumes when you open it.',
      'This clears that pause so automatic restores start again, within the normal limits. It talks to the Orca running on this machine and never starts a server.',
      'It also lists restores from an older Orca client that this host refused, with the command that resumes each one.'
    ],
    examples: ['orca serve restore resume', 'orca serve restore resume --json']
  }
]
