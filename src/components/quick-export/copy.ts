import type { QuickExportResult } from '../../core/quick-export'
import type { Locale } from '../../core/i18n'

const english = {
  markdown: 'Export to Markdown',
  share: 'Export to Share-MD',
  settings: 'Settings',
  busy: 'Exporting…',
  downloaded: 'Markdown downloaded.',
  'open-chat': 'Open an AI conversation first.',
  'refresh-chat': 'Refresh the conversation page, then try again.',
  'sign-in': 'Sign in on the conversation page and try again.',
  unverified: 'Could not verify the complete conversation. Try again.',
  'too-large': 'Share-MD accepts Markdown files up to 5 MB.',
  failed: 'Export failed. Try again.',
  settingsFailed: 'Could not open settings. Try again.'
}

const translated: Partial<Record<Locale, Partial<typeof english>>> = {
  'zh-CN': {
    markdown: '导出 Markdown',
    share: '导入到 Share-MD',
    settings: '设置',
    busy: '正在导出…',
    downloaded: 'Markdown 已下载。',
    'open-chat': '请先打开一段 AI 对话。',
    'refresh-chat': '刷新对话页后再试。',
    'sign-in': '请在对话页登录后再试。',
    unverified: '无法验证完整对话，请重试。',
    'too-large': 'Share-MD 仅支持 5 MB 以内的 Markdown 文件。',
    failed: '导出失败，请重试。',
    settingsFailed: '无法打开设置，请重试。'
  },
  'zh-TW': {
    markdown: '匯出 Markdown',
    share: '匯入 Share-MD',
    settings: '設定',
    busy: '正在匯出…',
    downloaded: 'Markdown 已下載。',
    'open-chat': '請先開啟一段 AI 對話。',
    'refresh-chat': '重新整理對話頁後再試。',
    'sign-in': '請在對話頁登入後再試。',
    unverified: '無法驗證完整對話，請重試。',
    'too-large': 'Share-MD 僅支援 5 MB 以內的 Markdown 檔案。',
    failed: '匯出失敗，請重試。',
    settingsFailed: '無法開啟設定，請重試。'
  },
  de: {
    markdown: 'Als Markdown exportieren',
    share: 'In Share-MD importieren',
    settings: 'Einstellungen'
  },
  ja: { markdown: 'Markdown にエクスポート', share: 'Share-MD にインポート', settings: '設定' },
  ko: { markdown: 'Markdown으로 내보내기', share: 'Share-MD로 가져오기', settings: '설정' }
}

export type QuickNotice = Exclude<QuickExportResult, 'opened'> | 'settingsFailed'
export const quickCopy = (locale: Locale) => ({ ...english, ...translated[locale] })
