import type { GitHubRepositoryIdentity as GitHubOwnerRepo } from '../../../shared/github/repositories/repository-identity'
import { gitHubSshConfigHostAlias, parseGitHubOwnerRepo } from './github-remote-identity-parsing'

/** `indeterminate` means SSH alias expansion failed and must remain retryable. */
export type GitHubOwnerRepoResolution =
  | { kind: 'github'; ownerRepo: GitHubOwnerRepo }
  | { kind: 'not-github'; cacheWithGitConfigSignature: boolean }
  | { kind: 'indeterminate' }

export type SshConfigResolutionContext = {
  repoPath: string
  connectionId?: string | null
  wslDistro?: string
}

/** Local-only build: SSH config is never consulted, so an alias host never resolves to a hostname. */
export async function resolveSshConfigHostname(
  _host: string,
  _context: SshConfigResolutionContext = { repoPath: '' }
): Promise<{ hostname: string | null; resolved: boolean }> {
  return { hostname: null, resolved: false }
}

/** Resolve github.com identity without rewriting the Git transport URL. */
export async function classifyGitHubOwnerRepoFromRemoteUrl(
  remoteUrl: string,
  _context: SshConfigResolutionContext = { repoPath: '' }
): Promise<GitHubOwnerRepoResolution> {
  const direct = parseGitHubOwnerRepo(remoteUrl)
  if (direct) {
    return { kind: 'github', ownerRepo: direct }
  }
  // An SSH alias needs `ssh -G` to expand, which this build never runs.
  return {
    kind: 'not-github',
    cacheWithGitConfigSignature: gitHubSshConfigHostAlias(remoteUrl) === null
  }
}
