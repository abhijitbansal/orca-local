import { isAzureDevOpsOrganizationName } from './azure-devops-organization-name'

function decodeSegment(value: string): string {
  try {
    return decodeURIComponent(value)
  } catch {
    return value
  }
}

function splitPath(path: string): string[] {
  return path
    .replace(/\/+$/, '')
    .replace(/\.git$/i, '')
    .split('/')
    .map((part) => part.trim())
    .filter(Boolean)
    .map(decodeSegment)
}

function joinUrl(origin: string, segments: readonly string[]): string {
  return `${origin}/${segments.map(encodeURIComponent).join('/')}`
}

// Azure's cloud clone URLs omit the project when the repository has the same name.
function restoreOmittedProject(parts: string[], projectIndex: number): string[] {
  const repository = parts[projectIndex + 1]
  return repository && parts[projectIndex]?.toLowerCase() === '_git'
    ? parts.toSpliced(projectIndex, 0, repository)
    : parts
}

function gitPathWebUrl(
  origin: string,
  parts: readonly string[],
  minPrefixLength = 0
): string | null {
  const gitIndex = parts.findIndex((part) => part.toLowerCase() === '_git')
  const repository = parts[gitIndex + 1]
  if (gitIndex < minPrefixLength + 1 || !repository) {
    return null
  }
  return joinUrl(origin, [...parts.slice(0, gitIndex), '_git', repository])
}

function cloudSshWebUrl(host: string, rawPath: string): string | null {
  const [version, organization, project, repository] = splitPath(rawPath)
  if (version?.toLowerCase() !== 'v3' || !organization || !project || !repository) {
    return null
  }
  if (host === 'ssh.dev.azure.com') {
    return joinUrl('https://dev.azure.com', [organization, project, '_git', repository])
  }
  // Older orgs' SSH host; match what their https://<org>.visualstudio.com remotes resolve to.
  return isAzureDevOpsOrganizationName(organization)
    ? joinUrl(`https://${organization.toLowerCase()}.visualstudio.com`, [
        project,
        '_git',
        repository
      ])
    : null
}

function isCloudSshHost(host: string): boolean {
  return host === 'ssh.dev.azure.com' || host === 'vs-ssh.visualstudio.com'
}

/** The repository's web page for an Azure DevOps remote, from the URL text alone; null for any other remote. */
export function azureDevOpsRepoWebUrl(remoteUrl: string): string | null {
  const trimmed = remoteUrl.trim()
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(trimmed)) {
    const match = trimmed.match(/^(?:[^@/:]+@)?([^:\s/]+):([^\s]+?)(?:\.git)?$/)
    const host = match?.[1].toLowerCase()
    return match && host && isCloudSshHost(host) ? cloudSshWebUrl(host, match[2]) : null
  }
  if (!URL.canParse(trimmed)) {
    return null
  }
  const url = new URL(trimmed)
  const host = url.hostname.toLowerCase()
  if (isCloudSshHost(host)) {
    return cloudSshWebUrl(host, url.pathname)
  }
  const parts = splitPath(url.pathname)
  if (host === 'dev.azure.com') {
    return gitPathWebUrl('https://dev.azure.com', restoreOmittedProject(parts, 1), 1)
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    return null
  }
  if (host.endsWith('.visualstudio.com')) {
    const projectIndex = parts[0]?.toLowerCase() === 'defaultcollection' ? 1 : 0
    return gitPathWebUrl(url.origin, restoreOmittedProject(parts, projectIndex))
  }
  // Self-hosted Azure remotes are identified by the _git path, not the hostname.
  return gitPathWebUrl(url.origin, parts)
}
