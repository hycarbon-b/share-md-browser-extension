import { isConversationExportable } from '../core/conversation-integrity'
import { resolveConversationTitle } from '../core/conversation-title'
import { buildDownloadFilename } from '../core/download-path'
import { quickExportPage, type QuickExportResult } from '../core/quick-export'
import { mergeExtensionSettings, type Conversation, type SettingsStorage } from '../core/types'
import type { BackgroundRequestOf, BackgroundResponse } from '../platform/background-messages'
import {
  downloadBackgroundPayload,
  resolveDownloadedFilename
} from '../platform/download-completion'
import { shareMdSupported } from '../platform/share-md-contract'
import { prepareMarkdownDraft } from '../platform/share-md-export'
import { withReadTimeout } from '../providers/provider-read'
import { handleExportRequest } from './export-history'
import { SHARE_MD_SIZE_ERROR, stageShareMdDraft } from './share-md-import'

interface ParsedConversation {
  data?: Conversation
  error?: string
  meta?: { noConversation?: boolean; authRequired?: boolean }
}

const isToolbar = (sender: chrome.runtime.MessageSender) =>
  !sender.tab && sender.url === chrome.runtime.getURL('popup.html')
function isConversationFrame(sender: chrome.runtime.MessageSender): boolean {
  if (sender.frameId !== 0 || !sender.tab?.id || !quickExportPage(sender.tab.url)) return false
  // A content script survives SPA navigation; its sender URL can still refer
  // to the original provider homepage. Bind the fresh read to the actual tab
  // and document, while using the sender URL only to check the origin.
  try {
    return new URL(sender.url ?? '').origin === new URL(sender.tab.url!).origin
  } catch {
    return false
  }
}

export async function openQuickExportSettings(
  _request: BackgroundRequestOf<'OPEN_QUICK_EXPORT_SETTINGS'>,
  sender: chrome.runtime.MessageSender
): Promise<BackgroundResponse<true>> {
  if (!isToolbar(sender) && !isConversationFrame(sender))
    return { error: 'Invalid settings source' }
  await chrome.runtime.openOptionsPage()
  return { data: true }
}

/** Read the trusted extension content script, never take a tab ID or transcript from the UI. */
export async function handleQuickExport(
  { data }: BackgroundRequestOf<'QUICK_EXPORT'>,
  sender: chrome.runtime.MessageSender
): Promise<BackgroundResponse<QuickExportResult>> {
  const action = data?.action
  if (action !== 'markdown' && (action !== 'share-md' || !shareMdSupported))
    return { data: 'failed' }
  const toolbar = isToolbar(sender)
  const tab = toolbar
    ? (await chrome.tabs.query({ active: true, currentWindow: true }))[0]
    : isConversationFrame(sender)
      ? sender.tab
      : undefined
  const tabId = tab?.id
  const page = quickExportPage(tab?.url)
  if (typeof tabId !== 'number' || !page) {
    return { data: 'open-chat' }
  }

  let response: ParsedConversation | undefined
  try {
    response = await withReadTimeout(
      chrome.tabs.sendMessage(
        tabId,
        { type: 'PARSE_CONVERSATION', data: { forceVerify: true } },
        { frameId: 0, ...(!toolbar && sender.documentId && { documentId: sender.documentId }) }
      )
    )
  } catch (error) {
    return {
      data:
        error instanceof Error &&
        /receiving end does not exist|could not establish connection|no document/i.test(
          error.message
        )
          ? 'refresh-chat'
          : 'unverified'
    }
  }
  if (response?.meta?.noConversation) return { data: 'open-chat' }
  if (
    response?.meta?.authRequired ||
    /authentication required|sign.?in|session expired/i.test(response?.error ?? '')
  ) {
    return { data: 'sign-in' }
  }
  if (!isConversationExportable(response?.data)) return { data: 'unverified' }
  const settings = mergeExtensionSettings(
    (await chrome.storage.local.get<SettingsStorage>('settings')).settings
  )
  const conversation = resolveConversationTitle(response.data, tab?.title)
  const draft = await prepareMarkdownDraft(conversation, settings)
  const current = await chrome.tabs.get(tabId).catch(() => null)
  if (quickExportPage(current?.url) !== page) return { data: 'open-chat' }
  if (action === 'share-md') {
    const result = await stageShareMdDraft(draft)
    return {
      data: result.data ? 'opened' : result.error === SHARE_MD_SIZE_ERROR ? 'too-large' : 'failed'
    }
  }

  const filename = buildDownloadFilename(
    draft.filename,
    conversation.platform,
    '.md',
    settings.downloadFolder,
    settings.customFolderName
  )
  const id = await downloadBackgroundPayload(draft.markdown, 'text/markdown', {
    filename,
    saveAs: settings.askForSaveLocation
  })
  await handleExportRequest({
    conversation,
    format: 'markdown',
    filename: await resolveDownloadedFilename(id, filename)
  })
  return { data: 'downloaded' }
}
