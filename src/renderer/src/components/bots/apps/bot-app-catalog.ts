// What "Add to <bot>" lists: each MCP app once, in its natural category. A new MCP app is one
// BOT_MCP_APPS entry and its logo in BotAppBrandLogo. Apps that need a browser sign-in are left
// out: this build can't sign in to a tool in a browser.
import { translate } from '@/i18n/i18n'
import {
  BOT_APP_CATEGORIES,
  BOT_MCP_APPS,
  type BotAppCategory,
  type BotMcpApp
} from '../../../../../shared/bots/bot-mcp-apps'
import { botMcpAppLine } from '../../../../../shared/bots/bot-app-lines'

export type { BotAppCategory }
export { BOT_APP_CATEGORIES }

export function botAppCategoryName(category: BotAppCategory): string {
  switch (category) {
    case 'coding':
      return translate('bots.apps.category.coding', 'Coding')
    case 'chat':
      return translate('bots.apps.category.chat', 'Chat')
    case 'monitoring':
      return translate('bots.apps.category.monitoring', 'Monitoring')
    case 'docs':
      return translate('bots.apps.category.docs', 'Docs and projects')
    case 'mail':
      return translate('bots.apps.category.mail', 'Mail and meetings')
    case 'sales':
      return translate('bots.apps.category.sales', 'Sales and support')
    case 'design':
      return translate('bots.apps.category.design', 'Design')
  }
}

/** An MCP server added to the bot's tools by URL under `id`. */
export type BotDirectApp = {
  route: 'mcp'
  category: BotAppCategory
  id: string
  name: string
  line: string
  url: string
  variable?: BotMcpApp['variable']
  signIn: BotMcpApp['signIn']
}

export const DIRECT_APPS: readonly BotDirectApp[] = BOT_MCP_APPS.filter(
  ({ signIn }) => signIn === 'none'
).map(({ id, name, line, url, variable, signIn, category }): BotDirectApp => ({
  route: 'mcp',
  id,
  name,
  line,
  url,
  variable,
  signIn,
  category
}))

/** A row's one line: what the app does for the bot, before it is added. */
export function directAppLine(app: BotDirectApp): string {
  return botMcpAppLine(app, translate)
}

export function matchesAppQuery(query: string, ...texts: string[]): boolean {
  const needle = query.trim().toLocaleLowerCase()
  return !needle || texts.some((text) => text.toLocaleLowerCase().includes(needle))
}
