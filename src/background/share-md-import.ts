import type { BackgroundRequestOf, BackgroundResponse } from '../platform/background-messages'
import {
  SHARE_MD_IMPORT_PATH,
  SHARE_MD_ORIGIN,
  type ShareMdDraft
} from '../platform/share-md-contract'

export const SHARE_MD_SIZE_ERROR = 'Share-MD accepts one Markdown file up to 5 MB'

const TTL_MS = 20 * 60_000
const ALARM = 'expire-share-md-drafts'
const STORE = 'drafts'
const ID = /^[a-f0-9-]{36}$/
const EXTENSION_PAGES = new Set([
  '/popup.html',
  '/tabs/preview.html',
  '/tabs/export-workspace.html'
])

type Pending = ShareMdDraft & { id: string; tabId: number; expiresAt: number }
let database: Promise<IDBDatabase> | undefined

function openDatabase(): Promise<IDBDatabase> {
  if (!database) {
    database = new Promise((resolve, reject) => {
      const request = indexedDB.open('share-md-import', 2)
      request.onupgradeneeded = event => {
        const store =
          event.oldVersion < 1
            ? request.result.createObjectStore(STORE, { keyPath: 'id' })
            : request.transaction!.objectStore(STORE)
        store.createIndex('expiry', 'expiresAt')
        store.createIndex('tab', 'tabId')
      }
      request.onsuccess = () => resolve(request.result)
      request.onerror = () => reject(request.error)
    })
    void database.catch(() => {
      database = undefined
    })
  }
  return database
}

async function transact<T>(run: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await openDatabase()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite')
    const request = run(tx.objectStore(STORE))
    tx.oncomplete = () => resolve(request.result)
    tx.onabort = () => reject(tx.error)
  })
}

async function cleanup(tabId?: number) {
  const keys = await transact(store =>
    tabId === undefined
      ? store.index('expiry').getAllKeys(IDBKeyRange.upperBound(Date.now()))
      : store.index('tab').getAllKeys(tabId)
  )
  await Promise.all(keys.map(key => transact(store => store.delete(key))))
}

export function isShareMdPicker(sender: chrome.runtime.MessageSender): boolean {
  if (sender.id || typeof sender.tab?.id !== 'number' || sender.frameId !== 0 || !sender.url)
    return false
  try {
    const url = new URL(sender.url)
    return (
      sender.origin === SHARE_MD_ORIGIN &&
      url.origin === SHARE_MD_ORIGIN &&
      url.pathname === SHARE_MD_IMPORT_PATH
    )
  } catch {
    return false
  }
}

export async function openShareMdPicker(
  { data }: BackgroundRequestOf<'OPEN_SHARE_MD_PICKER'>,
  sender: chrome.runtime.MessageSender
): Promise<BackgroundResponse<true>> {
  const source = sender.url && new URL(sender.url)
  if (
    !source ||
    !sender.url?.startsWith(chrome.runtime.getURL('')) ||
    !EXTENSION_PAGES.has(source.pathname)
  ) {
    return { error: 'Invalid Share-MD export source' }
  }
  return stageShareMdDraft(data)
}

/** Internal entry point for a draft built by the quick-export worker. */
export async function stageShareMdDraft(data: ShareMdDraft): Promise<BackgroundResponse<true>> {
  if (
    !data ||
    typeof data.filename !== 'string' ||
    typeof data.markdown !== 'string' ||
    data.filename.length > 255 ||
    !data.markdown.trim() ||
    new TextEncoder().encode(data.markdown).length > 5 * 1024 * 1024
  ) {
    return { error: SHARE_MD_SIZE_ERROR }
  }
  const id = crypto.randomUUID()
  const picker = await chrome.windows.create({
    url: 'about:blank',
    type: 'popup',
    width: 640,
    height: 720
  })
  const tabId = picker?.tabs?.[0]?.id
  try {
    if (typeof tabId !== 'number') throw new Error('Could not open Share-MD')
    await cleanup()
    await transact(store =>
      store.put({
        id,
        tabId,
        expiresAt: Date.now() + TTL_MS,
        filename: data.filename,
        markdown: data.markdown
      })
    )
    if (!(await chrome.alarms.get(ALARM))) await chrome.alarms.create(ALARM, { periodInMinutes: 5 })
    const url = new URL(SHARE_MD_IMPORT_PATH, SHARE_MD_ORIGIN)
    url.hash = new URLSearchParams({ extension: chrome.runtime.id, ticket: id }).toString()
    await chrome.tabs.update(tabId, { url: url.href })
    return { data: true }
  } catch {
    await transact(store => store.delete(id)).catch(() => {})
    if (typeof picker?.id === 'number') await chrome.windows.remove(picker.id).catch(() => {})
    return { error: 'Could not open Share-MD' }
  }
}

async function readPickerMessage(
  message: unknown,
  tabId: number
): Promise<ShareMdDraft | Pick<ShareMdDraft, 'filename'> | true | null> {
  if (!message || typeof message !== 'object') return null
  const { type, ticket } = message as { type?: unknown; ticket?: unknown }
  if (
    (type !== 'share-md:inspect' && type !== 'share-md:read' && type !== 'share-md:discard') ||
    typeof ticket !== 'string' ||
    !ID.test(ticket)
  )
    return null
  const row = (await transact(store => store.get(ticket))) as Pending | undefined
  if (!row || row.tabId !== tabId) return null
  if (row.expiresAt <= Date.now() || type === 'share-md:discard') {
    await transact(store => store.delete(ticket))
    return type === 'share-md:discard' ? true : null
  }
  return type === 'share-md:inspect'
    ? { filename: row.filename }
    : { filename: row.filename, markdown: row.markdown }
}

export function registerShareMdImport() {
  chrome.runtime.onMessageExternal?.addListener((message, sender, reply) => {
    if (!isShareMdPicker(sender)) return false
    void readPickerMessage(message, sender.tab!.id!).then(reply, () => reply(null))
    return true
  })
  chrome.tabs.onRemoved.addListener(tabId => {
    void cleanup(tabId).catch(() => {})
  })
  chrome.alarms.onAlarm.addListener(alarm => {
    if (alarm.name === ALARM) void cleanup().catch(() => {})
  })
}
