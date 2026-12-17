// Which logo a tool or app is drawn with, wherever tools and apps are listed: a bundled brand mark, else none
// (the caller's generic icon).
import { hasBotAppBrand } from './BotAppBrandLogo'

export type BotAppLogoSource = { id: string }

const normalize = (value: string): string => value.toLowerCase().replace(/[^a-z0-9]/g, '')

function sourceForWord(word: string): BotAppLogoSource | null {
  const key = normalize(word)
  return key && hasBotAppBrand(key) ? { id: key } : null
}

/** The words of a URL's host, most specific first: mcp.figma.com → mcp, figma. */
function hostWords(detail: string | undefined): string[] {
  if (!detail || !/^https?:\/\//i.test(detail)) {
    return []
  }
  try {
    return new URL(detail).hostname.split('.').slice(0, -1)
  } catch {
    return []
  }
}

/**
 * A tool's logo by its name ("sentry", "Figma"), then by its server's host. Null when no logo is
 * known, so the caller draws its generic icon.
 */
export function botAppLogoSource(name: string, detail?: string): BotAppLogoSource | null {
  for (const word of [name, ...hostWords(detail)]) {
    const source = sourceForWord(word)
    if (source) {
      return source
    }
  }
  return null
}
