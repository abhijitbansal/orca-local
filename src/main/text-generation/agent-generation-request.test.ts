import { spawn } from 'node:child_process'
import { tmpdir } from 'node:os'
import { describe, expect, it } from 'vitest'
import type { ResolvedSourceControlAiGenerationParams } from '../../shared/source-control/ai/source-control-ai-operation-resolution'
import { generateBranchName } from './requests/source-control-text-generation-requests'
import { runGenerationRequest } from './agent-generation-request'
import type {
  CommitMessageGenerationTarget,
  SpawnSourceControlAgent
} from './source-control-text-generation-types'

const target: CommitMessageGenerationTarget = { kind: 'local', cwd: tmpdir() }

// A real child that answers like the CLI under test: `refuse` names the error it exits 1 with.
function fakeCli(answer: string, refuse: (args: string[]) => string | null = () => null) {
  const calls: string[][] = []
  const spawnAgent: SpawnSourceControlAgent = ({ args }) => {
    calls.push(args)
    const refusal = refuse(args)
    const script = refusal
      ? `process.stderr.write(${JSON.stringify(refusal)}); process.exitCode = 1`
      : `process.stdout.write(${JSON.stringify(answer)})`
    return spawn(process.execPath, ['-e', `process.stdin.resume(); ${script}`], {
      env: { ...process.env, ELECTRON_RUN_AS_NODE: '1' }
    })
  }
  return { calls, spawnAgent }
}

// Mirrors the published CLIs' commander errors (2.0.42 checks choices before unknown options).
function preEffortClaude(options: { hasDontAsk: boolean; rejectsSessionFlag?: boolean }) {
  return fakeCli('Add probe.txt', (args) =>
    !options.hasDontAsk && args.includes('dontAsk')
      ? "error: option '--permission-mode <mode>' argument 'dontAsk' is invalid. Allowed choices are acceptEdits, bypassPermissions, default, plan."
      : options.rejectsSessionFlag && args[1] === '--no-session-persistence'
        ? "error: unknown option '--no-session-persistence'"
        : args.includes('--effort')
          ? "error: unknown option '--effort'"
          : null
  )
}

function generate(
  spawnAgent: SpawnSourceControlAgent,
  params: Partial<ResolvedSourceControlAiGenerationParams> = { thinkingLevel: 'low' }
) {
  return runGenerationRequest({
    params: { agentId: 'claude', model: 'sonnet', ...params },
    prompt: 'Write a commit message.',
    target,
    operation: 'commit-message',
    spawnAgent
  })
}

describe('runGenerationRequest on Claude CLIs before --effort', () => {
  it('retries once without --effort on 2.0.63-2.1.37', async () => {
    const cli = preEffortClaude({ hasDontAsk: true })
    const result = await generate(cli.spawnAgent)
    expect(result).toMatchObject({ success: true, rawOutput: 'Add probe.txt' })
    expect(cli.calls.map((args) => args.includes('--effort'))).toEqual([true, false])
  })

  it('steps down for dontAsk, the session flag and then --effort on 1.0.69-2.0.42, keeping a literal user value', async () => {
    const cli = preEffortClaude({ hasDontAsk: false, rejectsSessionFlag: true })
    const result = await generate(cli.spawnAgent, {
      thinkingLevel: 'low',
      agentArgs: '--append-system-prompt "--no-session-persistence"'
    })
    expect(result).toMatchObject({ success: true, rawOutput: 'Add probe.txt' })
    expect(
      cli.calls.map((args) => [
        args.includes('dontAsk'),
        args[1] === '--no-session-persistence',
        args.includes('--effort'),
        args[args.indexOf('--append-system-prompt') + 1]
      ])
    ).toEqual([
      [true, true, true, '--no-session-persistence'],
      [false, true, true, '--no-session-persistence'],
      [false, false, true, '--no-session-persistence'],
      [false, false, false, '--no-session-persistence']
    ])
  })

  it('does not retry when only the user passed --effort', async () => {
    const cli = preEffortClaude({ hasDontAsk: true })
    const result = await generate(cli.spawnAgent, { agentArgs: '--effort high' })
    expect(result).toMatchObject({
      success: false,
      error: expect.stringContaining("unknown option '--effort'")
    })
    expect(cli.calls).toHaveLength(1)
  })
})

function preTrustCursor() {
  return fakeCli('Add probe.txt', (args) =>
    args.includes('--trust') ? "error: unknown option '--trust'" : null
  )
}

describe('runGenerationRequest on Cursor CLIs', () => {
  const cursor: ResolvedSourceControlAiGenerationParams = { agentId: 'cursor', model: 'auto' }

  it('retries once without --trust on builds that reject it', async () => {
    const cli = preTrustCursor()
    const result = await generate(cli.spawnAgent, cursor)
    expect(result).toMatchObject({ success: true, rawOutput: 'Add probe.txt' })
    expect(cli.calls.map((args) => args.includes('--trust'))).toEqual([true, false])
    expect(cli.calls[1]).toEqual(cli.calls[0].filter((arg) => arg !== '--trust'))
  })

  it('does not retry when the user also passed --trust', async () => {
    const cli = preTrustCursor()
    const result = await generate(cli.spawnAgent, { ...cursor, agentArgs: '--trust' })
    expect(result).toMatchObject({ success: false })
    expect(cli.calls).toHaveLength(1)
  })

  it('names the workspace from the answer following the model-routing notice', async () => {
    const result = await generateBranchName({
      params: cursor,
      context: { firstPrompt: 'Fix chat autonaming' },
      target,
      spawnAgent: fakeCli('> Auto routed to Claude Haiku 5.5\n\nfix-chat-autonaming\n').spawnAgent
    })
    expect(result).toMatchObject({ success: true, slug: 'fix-chat-autonaming' })
  })
})

describe('runGenerationRequest on a pre-dontAsk Claude CLI under an enterprise MCP config', () => {
  function enterpriseOldClaude() {
    return fakeCli('Cleaned.', (args) =>
      args.includes('--strict-mcp-config')
        ? 'You cannot use --strict-mcp-config when an enterprise MCP config is present'
        : args.includes('dontAsk')
          ? "error: option '--permission-mode <mode>' argument 'dontAsk' is invalid."
          : null
    )
  }

  it('stops tool-free dictation cleanup with a coded failure instead of loading MCP tools', async () => {
    const cli = enterpriseOldClaude()
    const result = await runGenerationRequest({
      params: { agentId: 'claude', model: 'haiku' },
      prompt: 'Clean this up.',
      target,
      operation: 'dictation-cleanup',
      spawnAgent: cli.spawnAgent
    })
    expect(result).toMatchObject({ success: false, errorCode: 'claudeCliCannotRunToolFree' })
    expect(cli.calls).toHaveLength(2)
  })

  it('runs other operations on the legacy tool policy', async () => {
    const cli = enterpriseOldClaude()
    const result = await generate(cli.spawnAgent, {})
    expect(result).toMatchObject({ success: true, rawOutput: 'Cleaned.' })
    expect(cli.calls).toHaveLength(3)
  })
})
