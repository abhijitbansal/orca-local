import { homedir } from 'node:os'
import { envValue } from './antigravity-chat-credential'

export function resolveAntigravityHostHome(
  env: NodeJS.ProcessEnv,
  platform: NodeJS.Platform
): string {
  return platform === 'win32'
    ? (envValue(env, 'USERPROFILE', platform) ?? envValue(env, 'HOME', platform) ?? homedir())
    : (env.HOME ?? env.USERPROFILE ?? homedir())
}
