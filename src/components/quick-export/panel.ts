import { sendBackgroundMessage } from '../../platform/background-messages'
import { shareMdSupported } from '../../platform/share-md-contract'
import { mergeExtensionSettings, type SettingsStorage } from '../../core/types'
import { quickCopy, type QuickNotice } from './copy'
import styles from './panel.css?inline'
import brandIcon from '../../../store-assets/share-md/icon.svg?raw'

const svg = (path: string) =>
  `<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}</svg>`
const download = svg('<path d="M12 3v12m-4-4 4 4 4-4M5 15v4a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-4"/>')
const importIcon = svg(
  '<path d="M7 7V5a2 2 0 0 1 2-2h7l4 4v12a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2v-2m9-14v5h4M3 12h11m-3-3 3 3-3 3"/>'
)
const settings = svg(
  '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .34 1.87l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.7 1.7 0 0 0-1.87-.34 1.7 1.7 0 0 0-1.04 1.54V21a2 2 0 0 1-4 0v-.08A1.7 1.7 0 0 0 9 19.4a1.7 1.7 0 0 0-1.87.34l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.7 1.7 0 0 0 4.64 15 1.7 1.7 0 0 0 3.1 14H3a2 2 0 0 1 0-4h.08A1.7 1.7 0 0 0 4.6 9a1.7 1.7 0 0 0-.34-1.87l-.06-.06A2 2 0 0 1 7.03 4.24l.06.06A1.7 1.7 0 0 0 9 4.64 1.7 1.7 0 0 0 10 3.1V3a2 2 0 0 1 4 0v.08A1.7 1.7 0 0 0 15 4.6a1.7 1.7 0 0 0 1.87-.34l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.7 1.7 0 0 0 19.4 9a1.7 1.7 0 0 0 1.54 1.04H21a2 2 0 0 1 0 4h-.08A1.7 1.7 0 0 0 19.4 15Z"/>'
)

/** Shared view; stays small enough to load as an isolated content script. */
export function mountQuickPanel(root: ShadowRoot, floating: boolean) {
  const style = document.createElement('style')
  style.textContent = styles
  const container = document.createElement('div')
  container.className = floating ? 'quick floating' : 'quick toolbar'
  container.innerHTML = `
    <section class="panel" id="share-md-quick-panel" aria-labelledby="share-md-wordmark" ${floating ? 'hidden' : ''}>
      <header><h1 id="share-md-wordmark">share<span>-</span>md</h1>
        <button type="button" class="settings" aria-label="Settings" title="Settings">${settings}</button>
      </header>
      <div class="actions">
        <button type="button" class="action markdown">${download}<span></span></button>
        ${shareMdSupported ? `<button type="button" class="action share">${importIcon}<span></span></button>` : ''}
      </div>
      <p class="status" role="status" hidden></p>
    </section>
    ${floating ? `<button type="button" class="launcher" aria-label="share-md" title="share-md" aria-expanded="false" aria-controls="share-md-quick-panel"><span class="launcher-mark" aria-hidden="true">${brandIcon}</span></button>` : ''}`
  root.append(style, container)
  const panel = container.querySelector<HTMLElement>('.panel')!
  const launcher = container.querySelector<HTMLButtonElement>('.launcher')
  const markdown = container.querySelector<HTMLButtonElement>('.markdown')!
  const share = container.querySelector<HTMLButtonElement>('.share')
  const preferences = container.querySelector<HTMLButtonElement>('.settings')!
  const status = container.querySelector<HTMLParagraphElement>('.status')!
  let copy = quickCopy('en')
  let busy: 'markdown' | 'share-md' | 'settings' | null = null
  let notice: QuickNotice | null = null
  let mounted = true

  function render() {
    markdown.querySelector('span')!.textContent = busy === 'markdown' ? copy.busy : copy.markdown
    if (share)
      share.querySelector('span')!.textContent = busy === 'share-md' ? copy.busy : copy.share
    preferences.setAttribute('aria-label', copy.settings)
    preferences.title = copy.settings
    for (const button of [markdown, share, preferences])
      if (button) button.setAttribute('aria-disabled', String(!!busy))
    status.textContent = notice ? copy[notice] : ''
    status.hidden = !notice
    status.dataset.error = String(!!notice && notice !== 'downloaded')
    panel.setAttribute('aria-busy', String(!!busy))
  }

  function applySettings(value?: SettingsStorage['settings']) {
    const settings = mergeExtensionSettings(value)
    copy = quickCopy(settings.locale)
    container.dataset.theme = settings.theme
    render()
  }
  applySettings()
  void chrome.storage.local
    .get<SettingsStorage>('settings')
    .then(value => {
      if (mounted) applySettings(value.settings)
    })
    .catch(() => {})
  const onSettings = (changes: { [key: string]: chrome.storage.StorageChange }, area: string) => {
    if (area === 'local' && changes.settings)
      applySettings(changes.settings.newValue as SettingsStorage['settings'])
  }
  chrome.storage.onChanged.addListener(onSettings)

  function setExpanded(expanded: boolean, focus = false) {
    if (!launcher) return
    panel.hidden = !expanded
    launcher.setAttribute('aria-expanded', String(expanded))
    if (focus) (expanded ? markdown : launcher).focus()
  }
  async function perform(action: NonNullable<typeof busy>) {
    if (busy) return
    busy = action
    notice = null
    render()
    try {
      if (action === 'settings') {
        const result = await sendBackgroundMessage({ type: 'OPEN_QUICK_EXPORT_SETTINGS' })
        if (!result?.data) notice = 'settingsFailed'
        else setExpanded(false)
      } else {
        const result = await sendBackgroundMessage({ type: 'QUICK_EXPORT', data: { action } })
        if (result?.data === 'opened') setExpanded(false)
        else notice = result?.data ?? 'failed'
      }
    } catch {
      notice = action === 'settings' ? 'settingsFailed' : 'failed'
    } finally {
      busy = null
      if (mounted) render()
    }
  }
  markdown.addEventListener('click', event => {
    if (event.isTrusted) void perform('markdown')
  })
  share?.addEventListener('click', event => {
    if (event.isTrusted) void perform('share-md')
  })
  preferences.addEventListener('click', event => {
    if (event.isTrusted) void perform('settings')
  })
  launcher?.addEventListener('click', event => {
    if (event.isTrusted) setExpanded(panel.hidden, true)
  })
  const outside = (event: PointerEvent) => {
    if (!panel.hidden && !event.composedPath().includes(root.host)) setExpanded(false)
  }
  const escape = (event: KeyboardEvent) => {
    if (event.key === 'Escape' && !panel.hidden && root.activeElement) {
      event.stopPropagation()
      setExpanded(false, true)
    }
  }
  if (floating) {
    document.addEventListener('pointerdown', outside, true)
    root.addEventListener('keydown', escape as EventListener)
  }
  return () => {
    mounted = false
    try {
      chrome.storage.onChanged.removeListener(onSettings)
    } catch {
      /* extension reloaded */
    }
    document.removeEventListener('pointerdown', outside, true)
    root.removeEventListener('keydown', escape as EventListener)
    container.remove()
    style.remove()
  }
}
