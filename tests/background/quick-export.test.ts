import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { handleQuickExport, openQuickExportSettings } from '../../src/background/quick-export'
import { quickExportPage } from '../../src/core/quick-export'
import { stageShareMdDraft } from '../../src/background/share-md-import'
import { downloadBackgroundPayload } from '../../src/platform/download-completion'
import { handleExportRequest } from '../../src/background/export-history'
import type { Conversation } from '../../src/core/types'

vi.mock('../../src/background/share-md-import', () => ({
  SHARE_MD_SIZE_ERROR: 'too big',
  stageShareMdDraft: vi.fn(async () => ({ data: true }))
}))
vi.mock('../../src/platform/share-md-contract', () => ({ shareMdSupported: true }))
vi.mock('../../src/platform/download-completion', () => ({
  downloadBackgroundPayload: vi.fn(async () => 14),
  resolveDownloadedFilename: vi.fn(async () => 'Downloaded.md')
}))
vi.mock('../../src/background/export-history', () => ({
  handleExportRequest: vi.fn(async () => ({ data: 'aabb' }))
}))

const url = 'https://chatgpt.com/c/aabb'
const tab = { id: 6, url, title: 'Test - ChatGPT' } as chrome.tabs.Tab
const conversation: Conversation = {
  id: 'aabb',
  title: 'Test',
  url,
  platform: 'chatgpt',
  sourceCompleteness: 'verified',
  messages: [
    { id: 'u', role: 'user', content: 'Synthetic question' },
    { id: 'a', role: 'assistant', content: 'Synthetic answer' }
  ]
}
const toolbar = { url: 'chrome-extension://abc/popup.html' }
const floating = { tab, url, frameId: 0, documentId: 'page-document' }
const query = vi.fn()
const get = vi.fn()
const send = vi.fn()
const openOptionsPage = vi.fn()
const request = { type: 'QUICK_EXPORT', data: { action: 'markdown' } } as const

beforeEach(() => {
  vi.clearAllMocks()
  query.mockResolvedValue([tab])
  get.mockResolvedValue(tab)
  send.mockResolvedValue({ data: conversation })
  vi.stubGlobal('chrome', {
    tabs: { query, get, sendMessage: send },
    storage: {
      local: {
        get: async () => ({
          settings: {
            filenamePattern: '{title}',
            downloadFolder: 'by-platform',
            archiveBundle: true,
            includeRawPayload: true
          }
        })
      }
    },
    runtime: { getURL: (path: string) => `chrome-extension://abc/${path}`, openOptionsPage }
  })
})
afterEach(() => vi.unstubAllGlobals())

describe('quick export', () => {
  it('downloads just Markdown from the toolbar and remembers the completed download', async () => {
    expect(await handleQuickExport(request, toolbar)).toEqual({ data: 'downloaded' })
    expect(query).toHaveBeenCalledWith({ active: true, currentWindow: true })
    expect(downloadBackgroundPayload).toHaveBeenCalledWith(
      expect.stringContaining('Synthetic answer'),
      'text/markdown',
      { filename: 'ChatGPT/Test.md', saveAs: false }
    )
    expect(handleExportRequest).toHaveBeenCalledWith({
      conversation,
      format: 'markdown',
      filename: 'Downloaded.md'
    })
  })
  it('reads the floating entry document and stages rather than downloads the import', async () => {
    expect(await handleQuickExport({ ...request, data: { action: 'share-md' } }, floating)).toEqual(
      { data: 'opened' }
    )
    expect(send).toHaveBeenCalledWith(
      6,
      { type: 'PARSE_CONVERSATION', data: { forceVerify: true } },
      { frameId: 0, documentId: 'page-document' }
    )
    expect(stageShareMdDraft).toHaveBeenCalledWith({
      filename: 'Test.md',
      markdown: expect.stringContaining('Synthetic answer')
    })
    expect(downloadBackgroundPayload).not.toHaveBeenCalled()
  })
  it('stops unverified transcripts and a navigation before committing either action', async () => {
    send.mockResolvedValueOnce({ data: { ...conversation, sourceCompleteness: 'unverified' } })
    expect(await handleQuickExport(request, floating)).toEqual({ data: 'unverified' })
    get.mockResolvedValueOnce({ ...tab, url: 'https://chatgpt.com/c/bbcc' })
    expect(await handleQuickExport(request, floating)).toEqual({ data: 'open-chat' })
    expect(downloadBackgroundPayload).not.toHaveBeenCalled()
  })
  it('returns actionable instructions when the old tab has no receiving script', async () => {
    send.mockRejectedValueOnce(
      new Error('Could not establish connection. Receiving end does not exist.')
    )
    expect(await handleQuickExport(request, toolbar)).toEqual({ data: 'refresh-chat' })
  })
  it('rejects child frames and unrelated origins but accepts SPA documents', async () => {
    for (const sender of [
      { ...floating, frameId: 1 },
      { ...floating, url: 'https://example.test/c/aabb' }
    ])
      expect(await handleQuickExport(request, sender)).toEqual({ data: 'open-chat' })
    expect(send).not.toHaveBeenCalled()
    expect(await handleQuickExport(request, { ...floating, url: 'https://chatgpt.com/' })).toEqual({
      data: 'downloaded'
    })
    expect(await openQuickExportSettings({ type: 'OPEN_QUICK_EXPORT_SETTINGS' }, floating)).toEqual(
      { data: true }
    )
    expect(openOptionsPage).toHaveBeenCalledTimes(1)
  })
})

describe('floating export routes', () => {
  it('only matches provider conversations, including client-side route variants', () => {
    for (const page of [
      url,
      'https://chatgpt.com/g/g-test/c/aabb',
      'https://claude.ai/chat/aabb',
      'https://gemini.google.com/app/thread',
      'https://chat.deepseek.com/a/chat/s/thread',
      'https://www.grok.com/conversation/thread'
    ]) {
      expect(quickExportPage(`${page}?ref=test#turn`)).toBe(page)
    }
    for (const page of [
      'https://chatgpt.com/',
      'https://gemini.google.com/app',
      'https://claude.ai/new',
      'http://chatgpt.com/c/aabb',
      'https://www.share-md.cn/',
      'https://chatgpt.com.evil.test/c/aabb'
    ]) {
      expect(quickExportPage(page)).toBeNull()
    }
  })
})
