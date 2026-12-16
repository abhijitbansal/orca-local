import { isCliSwitchValueOn } from '../../../shared/cli/cli-argument-boundary'
export type ServeOptions = {
  json: boolean
}

function optionsBeforeTerminator(argv: readonly string[]): readonly string[] {
  const terminatorIndex = argv.indexOf('--')
  return terminatorIndex === -1 ? argv : argv.slice(0, terminatorIndex)
}

function optionName(token: string): string {
  const equalsIndex = token.indexOf('=')
  return equalsIndex === -1 ? token : token.slice(0, equalsIndex)
}

function lastBooleanValue(
  argv: readonly string[],
  flags: readonly string[],
  // CLI boolean flags are true only in bare form; `--flag=...` is a string value.
  isAssignedValueOn: (value: string) => boolean = () => false
): boolean {
  const flagNames = new Set(flags)
  let value = false
  for (const token of argv) {
    const name = optionName(token)
    if (!flagNames.has(name)) {
      continue
    }
    value = name === token || isAssignedValueOn(token.slice(name.length + 1))
  }
  return value
}

/** Parse and validate the serve options shared by direct CLI and Electron startup paths. */
export function getServeOptions(argv: readonly string[]): ServeOptions {
  const optionsArgv = optionsBeforeTerminator(argv)
  return {
    // Read like the CLI's global switches, so `--json=false` is off.
    json: lastBooleanValue(optionsArgv, ['--serve-json', '--json'], isCliSwitchValueOn)
  }
}
