import type { PreloadApi } from '../../../preload/api-types'
import { MAIN_WINDOW_KEY } from '../../../shared/window-ownership/window-claims'

/** What a member answers when a fixture stubs nothing: the empty value its name suggests. */
function emptyAnswer(name: string): unknown {
  if (/^on[A-Z]/.test(name)) {
    return () => undefined
  }
  if (/^(is|has)[A-Z]/.test(name) || name === 'pathExists') {
    return Promise.resolve(false)
  }
  if (/^(list|detect)/.test(name)) {
    return Promise.resolve([])
  }
  if (name === 'getZoomLevel' || name === 'declarePendingPaneSerializer') {
    return 0
  }
  return Promise.resolve(undefined)
}

function emptyMember(name: string): object {
  return new Proxy(() => undefined, {
    // `then` stays undefined so awaiting a namespace does not hang.
    get: (_target, property) => (property === 'then' ? undefined : emptyMember(String(property))),
    apply: () => emptyAnswer(name)
  })
}

function withEmptyMembers(target: object): object {
  return new Proxy(target, {
    get(current, property, receiver) {
      if (!(property in current)) {
        return emptyMember(String(property))
      }
      const value: unknown = Reflect.get(current, property, receiver)
      return typeof value === 'object' && value !== null && !Array.isArray(value)
        ? withEmptyMembers(value)
        : value
    }
  })
}

/** A `window.api` that reaches nothing, so fixtures render in a plain browser page. */
export function installFixturePreloadApi(): void {
  const platform = navigator.userAgent.includes('Mac') ? 'darwin' : 'linux'
  const known: Pick<PreloadApi, 'platform'> & { ownership: object } = {
    platform: {
      get: () => ({
        platform,
        osRelease: '',
        arch: '',
        shell: '',
        displayServer: null,
        windowMaterial: 'off'
      })
    },
    ownership: {
      windowKey: MAIN_WINDOW_KEY,
      windowKind: 'main',
      get: () => Promise.resolve({ claims: [], ownerByWorkspace: {} })
    }
  }
  Reflect.set(window, 'api', withEmptyMembers(known))
}
