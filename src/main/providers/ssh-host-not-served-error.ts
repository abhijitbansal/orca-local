/** SSH remotes are removed in this build, so work routed to an `ssh:<target>` host fails closed. */
export const SSH_HOST_NOT_SERVED_MESSAGE = 'SSH remotes are not supported in this build.'

/** Only a single Delete opens the forget dialog; a batch carrying an SSH row has to tell the person that. */
export const SSH_WORKTREE_REMOVAL_NOT_SERVED_MESSAGE =
  'Orca can’t delete this workspace on its SSH host in this build. Delete it on its own to remove it from Orca; files on the host are left untouched.'

export const SSH_GIT_RECONNECT_MESSAGE =
  'SSH Git provider is not available. Reconnect to this target and try again.'

// Preserve Error: message through Electron IPC; a custom name would change renderer-visible errors.
export class SshHostNotServedError extends Error {
  readonly code = 'ssh_host_not_served'

  constructor(
    readonly connectionId: string,
    message: string = SSH_HOST_NOT_SERVED_MESSAGE
  ) {
    super(message)
  }
}
