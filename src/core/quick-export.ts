/** Provider hosts and conversation routes for the Share-MD quick actions. */
const routes = {
  'chatgpt.com': /\/c\/[a-f0-9-]+\/?$/i,
  'chat.openai.com': /\/c\/[a-f0-9-]+\/?$/i,
  'claude.ai': /\/chat\/[a-f0-9-]+\/?$/i,
  'gemini.google.com': /\/app\/[a-z0-9_-]+\/?$/i,
  'chat.deepseek.com': /\/(?:a\/chat\/s|chat)\/[a-z0-9_-]+\/?$/i,
  'deepseek.com': /\/(?:a\/chat\/s|chat)\/[a-z0-9_-]+\/?$/i,
  'grok.com': /^\/(?:chat|c|conversation)\/[^/]+$/i,
  'www.grok.com': /^\/(?:chat|c|conversation)\/[^/]+$/i
}

export const quickExportMatches = Object.keys(routes).map(host => `https://${host}/*`)

export function quickExportPage(raw?: string): string | null {
  try {
    const url = new URL(raw ?? '')
    if (url.protocol !== 'https:' || url.port || url.username || url.password) return null
    const route = routes[url.hostname as keyof typeof routes]
    return route instanceof RegExp && route.test(url.pathname) ? url.origin + url.pathname : null
  } catch {
    return null
  }
}

export type QuickExportAction = 'markdown' | 'share-md'
export type QuickExportResult =
  | 'downloaded'
  | 'opened'
  | 'open-chat'
  | 'refresh-chat'
  | 'sign-in'
  | 'unverified'
  | 'too-large'
  | 'failed'
