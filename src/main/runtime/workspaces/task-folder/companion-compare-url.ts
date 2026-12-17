import { normalizeForgeWebHost } from '../../../../shared/git/remotes/git-remote-host-alias'

function normalizeRepoPath(rawPath: string): string {
  return rawPath.replace(/^\/+|\/+$/g, '').replace(/\.git$/i, '')
}

/** Azure DevOps serves a repo at `<project>/_git/<repo>` and has no /compare/ page; its SSH remotes are `ssh.<web host>:v3/<org>/<project>/<repo>`. */
function azureRepoPage(host: string, repoPath: string): string | null {
  if (/^(?:.+\/)?_git\/[^/]+$/i.test(repoPath)) {
    return `${host}/${repoPath}`
  }
  const ssh = /^v3\/([^/]+)\/([^/]+)\/([^/]+)$/i.exec(repoPath)
  return ssh && host.startsWith('ssh.')
    ? `${host.slice('ssh.'.length)}/${ssh[1]}/${ssh[2]}/_git/${ssh[3]}`
    : null
}

export function buildComparePrUrl(remoteUrl: string, branch: string): string | null {
  const trimmed = remoteUrl.trim().replace(/^git\+/i, '')
  let protocol: 'http:' | 'https:' = 'https:'
  let host: string | undefined
  let repoPath: string | undefined

  if (/^[a-z][a-z0-9+.-]*:\/\//i.test(trimmed)) {
    try {
      const parsed = new URL(trimmed)
      if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
        protocol = parsed.protocol
        // Use parsed.host (never userinfo) so embedded HTTPS credentials never leak into browser URLs.
        host = parsed.host.toLowerCase()
      } else if (parsed.protocol === 'ssh:' || parsed.protocol === 'git:') {
        host = normalizeForgeWebHost(parsed.hostname)
      } else {
        return null
      }
      repoPath = normalizeRepoPath(parsed.pathname)
    } catch {
      return null
    }
  } else {
    // Reject `@`, `?`, `#`, `\` inside host/path so malformed SCP remotes cannot inject userinfo or queries.
    const sshMatch = /^[^@/\s]+@(\[[^\]]+\]|[^:@/?#\\\s]+):([^?#\\\s]+)$/.exec(trimmed)
    host = sshMatch?.[1] ? normalizeForgeWebHost(sshMatch[1]) : undefined
    repoPath = sshMatch?.[2] ? normalizeRepoPath(sshMatch[2]) : undefined
  }
  if (!host || !repoPath) {
    return null
  }
  const encodedBranch = encodeURIComponent(branch)
  let candidate: string
  if (host.includes('gitlab')) {
    candidate = `${protocol}//${host}/${repoPath}/-/merge_requests/new?merge_request[source_branch]=${encodedBranch}`
  } else if (host.includes('bitbucket')) {
    candidate = `${protocol}//${host}/${repoPath}/pull-requests/new?source=${encodedBranch}`
  } else {
    // Why last: `_git` can appear in GitLab and Bitbucket paths too.
    const azurePage = azureRepoPage(host, repoPath)
    candidate = azurePage
      ? `${protocol}//${azurePage}/pullrequestcreate?sourceRef=${encodedBranch}`
      : `${protocol}//${host}/${repoPath}/compare/${encodedBranch}?expand=1`
  }
  try {
    const validated = new URL(candidate)
    if (
      (validated.protocol !== 'https:' && validated.protocol !== 'http:') ||
      validated.username ||
      validated.password
    ) {
      return null
    }
    return validated.toString()
  } catch {
    return null
  }
}
