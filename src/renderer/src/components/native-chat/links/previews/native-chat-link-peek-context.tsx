import { createContext, useMemo, type ReactNode } from 'react'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import type { NativeChatFileLinkContext } from '../actions/native-chat-file-link-context'
import type { ExecutionHostId } from '../../../../../../shared/execution-host/execution-host'

export type NativeChatLinkPeek = {
  /** Null while web link previews are turned off. */
  webPreviews: { runtimeEnvironmentId: string | null } | null
}

export const NativeChatLinkPeekContext = createContext<NativeChatLinkPeek>({
  webPreviews: null
})

/** Resolved once per chat; every message's links read it. */
export function NativeChatLinkPeekProvider({
  fileLinkContext,
  children
}: {
  fileLinkContext: NativeChatFileLinkContext | null
  /** The workspace's host when the caller knows it, as a bot's folder does. */
  hostId?: ExecutionHostId
  isVisible?: boolean
  children: ReactNode
}): React.JSX.Element {
  const webPreviewsEnabled = useAppStoreKey(
    'settings',
    (settings) => settings?.nativeChatLinkPreviews !== false
  )
  const runtimeEnvironmentId = fileLinkContext?.runtimeEnvironmentId ?? null
  const value = useMemo(
    () => ({ webPreviews: webPreviewsEnabled ? { runtimeEnvironmentId } : null }),
    [runtimeEnvironmentId, webPreviewsEnabled]
  )
  return (
    <NativeChatLinkPeekContext.Provider value={value}>
      {children}
    </NativeChatLinkPeekContext.Provider>
  )
}
