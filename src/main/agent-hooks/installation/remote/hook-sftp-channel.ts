// The slice of an SFTP client the hook installers call. The WSL guest bridge answers it over the
// relay's stdio, and a local-disk stand-in answers it in tests; no SSH connection is involved.
type HookSftpCallback<T = void> = (err: unknown, value?: T) => void

export type HookSftpEntry = { filename: string }

export type HookSftp = {
  readFile(path: string, encoding: 'utf8', callback: HookSftpCallback<string | Buffer>): void
  writeFile(
    path: string,
    content: string,
    options: { encoding: 'utf8'; mode?: number },
    callback: HookSftpCallback
  ): void
  stat(path: string, callback: HookSftpCallback<{ mode: number; isDirectory: () => boolean }>): void
  ext_openssh_rename(src: string, dst: string, callback: HookSftpCallback): void
  ext_openssh_hardlink(src: string, dst: string, callback: HookSftpCallback): void
  rename(src: string, dst: string, callback: HookSftpCallback): void
  unlink(path: string, callback: HookSftpCallback): void
  chmod(path: string, mode: number, callback: HookSftpCallback): void
  readdir(path: string, callback: HookSftpCallback<HookSftpEntry[]>): void
  mkdir(path: string, callback: HookSftpCallback): void
}
