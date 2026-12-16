/** `/mnt/<letter>` or below: the default automount spelling of a Windows drive in a distro. */
export function isWindowsDriveMountPath(path: string): boolean {
  return /^\/mnt\/[A-Za-z](?:\/|$)/.test(path)
}
