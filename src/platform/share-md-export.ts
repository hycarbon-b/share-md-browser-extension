import { conversationToMarkdown } from '../core/export-markdown'
import { buildExportOptions } from '../core/export-options'
import { generateFilename, sanitizeFilename } from '../core/filename'
import { loadLocale, type Locale } from '../core/i18n'
import { partialFilenameSuffix } from '../core/export-scope'
import { prepareShareCopy } from '../core/share-copy'
import type { Conversation, ExtensionSettings } from '../core/types'
import { sendBackgroundMessage } from './background-messages'

export async function prepareMarkdownDraft(
  conversation: Conversation,
  settings?: ExtensionSettings
) {
  const options = {
    ...buildExportOptions('markdown', settings),
    archiveBundle: false,
    includeRawPayload: false
  }
  await loadLocale(options.locale)
  const naming = options.safeShare
    ? prepareShareCopy(conversation, options.referenceExportMode)
    : conversation
  const base = settings?.filenamePattern
    ? generateFilename(settings.filenamePattern, naming)
    : sanitizeFilename(naming.title || '')
  const filename = `${(base || 'conversation').replace(/^\.+/, '') || 'conversation'}${partialFilenameSuffix(conversation)}.md`
  return { filename, markdown: conversationToMarkdown(conversation, options) }
}

export async function importInShareMd(conversation: Conversation, settings?: ExtensionSettings) {
  const draft = await prepareMarkdownDraft(conversation, settings)
  const result = await sendBackgroundMessage({
    type: 'OPEN_SHARE_MD_PICKER',
    data: draft
  })
  if (result?.data !== true) throw new Error(result?.error || 'Could not open Share-MD')
}

export const shareMdLabel = (locale: Locale) =>
  ({
    'zh-CN': '导入到 Share-MD',
    'zh-TW': '匯入 Share-MD',
    de: 'In Share-MD importieren',
    ja: 'Share-MD にインポート',
    ko: 'Share-MD로 가져오기',
    en: 'Import to Share-MD'
  })[locale]

export function shareMdError(locale: Locale, error: unknown) {
  const size =
    error instanceof Error && error.message === 'Share-MD accepts one Markdown file up to 5 MB'
  if (locale === 'zh-CN')
    return size
      ? 'Share-MD 仅支持导入 5 MB 以内的 Markdown 文件。'
      : '无法打开 Share-MD 导入窗口，请重试。'
  if (locale === 'zh-TW')
    return size
      ? 'Share-MD 僅支援匯入 5 MB 以內的 Markdown 檔案。'
      : '無法開啟 Share-MD 匯入視窗，請重試。'
  return size
    ? 'Share-MD accepts one Markdown file up to 5 MB.'
    : 'Could not open the Share-MD import window. Try again.'
}
