import { createLogger } from '../core/logger'

const log = createLogger('Support')

export const SUPPORT_URL = 'https://github.com/hycarbon-b/share-md/issues'

/** Clear any URL left behind by a previous upstream build loaded at the same path. */
export async function clearUninstallRedirect(): Promise<void> {
  try {
    if (typeof chrome.runtime.setUninstallURL === 'function') {
      await chrome.runtime.setUninstallURL('')
    }
  } catch {
    log.warn('Could not clear uninstall redirect')
  }
}

export function supportLabel(locale: string): string {
  return (
    (
      {
        'zh-CN': '帮助与反馈',
        'zh-TW': '說明與意見',
        de: 'Hilfe & Feedback',
        ja: 'ヘルプとフィードバック',
        ko: '도움말 및 피드백'
      } as Record<string, string>
    )[locale] || 'Help & feedback'
  )
}
