import assert from 'node:assert/strict'
import { mkdir, mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { chromium } from 'playwright'

const extension = resolve('build/chrome-mv3-dev')
const profile = await mkdtemp(join(tmpdir(), 'share-md-quick-smoke-'))
const origin = 'http://127.0.0.1:8787'
const id = '629a974e-1815-49c7-bde5-d76db4200870'
const title = `Quick Export ${Date.now()}`
const requestPaths = []
let context
try {
  context = await chromium.launchPersistentContext(profile, {
    channel: 'chromium',
    headless: true,
    locale: 'en-US',
    args: [`--disable-extensions-except=${extension}`, `--load-extension=${extension}`],
    viewport: { width: 1024, height: 650 }
  })
  const worker = context.serviceWorkers()[0] || (await context.waitForEvent('serviceworker'))
  const extensionOrigin = `chrome-extension://${new URL(worker.url()).host}`
  await worker.evaluate(() =>
    chrome.storage.local.set({
      settings: { filenamePattern: '{title}', archiveBundle: true, locale: 'en' }
    })
  )
  await context.route('https://chatgpt.com/**', route => {
    const { pathname } = new URL(route.request().url())
    requestPaths.push(pathname)
    if (pathname === '/api/auth/session')
      return route.fulfill({ json: { accessToken: 'synthetic-token' } })
    if (pathname === `/backend-api/conversation/${id}`) {
      const message = (role, text) => ({ id: role, author: { role }, content: { parts: [text] } })
      return route.fulfill({
        json: {
          id,
          title,
          current_node: 'answer',
          mapping: {
            root: { id: 'root', parent: null, children: ['question'], message: null },
            question: {
              id: 'question',
              parent: 'root',
              children: ['answer'],
              message: message('user', 'Synthetic quick question')
            },
            answer: {
              id: 'answer',
              parent: 'question',
              children: [],
              message: message('assistant', 'Synthetic quick answer')
            }
          }
        }
      })
    }
    if (route.request().isNavigationRequest())
      return route.fulfill({
        contentType: 'text/html',
        body: `<!doctype html><title>Synthetic ChatGPT</title><style>button,h1,p { color: magenta !important; font-size: 50px !important; } body { margin: 0; background: #f5f5f5; font: 16px system-ui; } article {max-width: 560px; margin: 70px auto; padding: 36px; background: white; border-radius: 16px;} h2{ margin-top:0; }</style><article><h2>Synthetic ChatGPT conversation</h2><div data-message-author-role="user">Synthetic quick question</div><hr><div data-message-author-role="assistant">Synthetic quick answer</div></article>`
      })
    return route.abort()
  })
  const toolbar = await context.newPage()
  await toolbar.goto(`${extensionOrigin}/popup.html`)
  const cdp = await context.newCDPSession(toolbar)
  const downloadDir = join(profile, 'downloads')
  await mkdir(downloadDir)
  await cdp.send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: downloadDir })
  const panel = toolbar.locator('.panel')
  await panel.getByRole('button', { name: 'Export to Markdown' }).waitFor()
  assert.equal(await panel.getByRole('button').count(), 3)
  await panel.getByRole('button', { name: 'Export to Markdown' }).click()
  await panel.getByRole('status').getByText('Open an AI conversation first.').waitFor()
  const page = await context.newPage()
  await page.goto('https://chatgpt.com/')
  const host = page.locator('share-md-quick-export')
  assert.equal(await host.count(), 0)
  await page.evaluate(path => history.pushState({}, '', path), `/c/${id}`)
  await host.waitFor({ state: 'attached' })
  assert.equal(
    await page.evaluate(() => document.querySelector('share-md-quick-export').shadowRoot),
    null
  )

  // The floating view deliberately uses a closed shadow. Operate real pointer/keyboard events.
  const launch = async () => page.mouse.click(980, 604)
  const size = process.env.SHARE_MD_QUICK_SCREENSHOTS
  if (size) {
    await mkdir(size, { recursive: true })
    await toolbar.reload()
    await toolbar.locator('.panel').screenshot({ path: join(size, 'toolbar.png') })
  }
  await launch()
  if (size) await page.screenshot({ path: join(size, 'floating.png') })
  assert.equal(
    requestPaths.filter(p => p.includes('/backend-api/conversation')).length,
    0,
    'Do not read conversation on open'
  )
  const saved = worker.evaluate(
    () =>
      new Promise(resolve => {
        const listener = async delta => {
          if (delta.state?.current !== 'complete') return
          const [item] = await chrome.downloads.search({ id: delta.id })
          chrome.downloads.onChanged.removeListener(listener)
          resolve(item.filename)
        }
        chrome.downloads.onChanged.addListener(listener)
        setTimeout(() => {
          chrome.downloads.onChanged.removeListener(listener)
          resolve(null)
        }, 6000)
      })
  )
  await page.keyboard.press('Enter')
  const filename = await saved
  if (!filename && size) await page.screenshot({ path: join(size, 'quick-debug.png') })
  assert.ok(filename, `No completed download after ${requestPaths.join(', ')}`)
  assert.match(filename, /\.md$/)
  assert.match(await readFile(filename, 'utf8'), /Synthetic quick answer/)
  await page.keyboard.press('Escape')

  await launch()
  await page.keyboard.press('Tab')
  const pickerPage = context.waitForEvent('page')
  await page.keyboard.press('Enter')
  const picker = await pickerPage
  await picker.waitForURL(url => url.pathname === '/extension/import')
  assert.equal(new URL(picker.url()).origin, origin)
  await picker
    .getByRole('heading', { name: 'Choose a folder' })
    .waitFor({ timeout: 8000 })
    .catch(async error => {
      console.error('Picker text:', await picker.locator('main').innerText())
      throw error
    })
  await picker.getByLabel('Filename').fill(`${title}.md`)
  await picker.getByRole('button', { name: 'Root folder', exact: true }).click()
  await picker.getByRole('button', { name: 'Confirm import' }).click()
  await picker.getByText('Markdown file imported.').waitFor()
  await picker.close()

  await launch()
  await page.keyboard.press('Shift+Tab')
  const optionsPage = context.waitForEvent('page')
  await page.keyboard.press('Enter')
  const options = await optionsPage
  await options.waitForURL('**/options.html')
  await page.evaluate(() => history.pushState({}, '', '/'))
  await host.waitFor({ state: 'detached' })
  console.log(
    'Passed Chromium quick toolbar, SPA launcher, verified Markdown download, folder import and settings.'
  )
} finally {
  await context?.close()
  await rm(profile, { recursive: true, force: true })
}
