export type DesktopCoreOwner = 'main' | 'backend'

// Local-only build: the backend-owned core is upstream's remote server host, which listens on a
// socket. Electron main always owns the core here, so no environment variable can select it.
export const ORCA_DESKTOP_CORE_OWNER: DesktopCoreOwner = 'main'
export const ORCA_DESKTOP_CORE_OWNER_IS_BACKEND: boolean = false
