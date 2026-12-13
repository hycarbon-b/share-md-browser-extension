export const SHARE_MD_ORIGIN = import.meta.env.DEV
  ? 'http://127.0.0.1:8787'
  : 'https://www.share-md.cn'
export const SHARE_MD_IMPORT_PATH = '/extension/import'
export const shareMdSupported = import.meta.env.CHROME || import.meta.env.EDGE

export type ShareMdDraft = { filename: string; markdown: string }
