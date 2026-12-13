import assert from 'node:assert/strict'
import { mkdir, mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { resolve, join } from 'node:path'
import { chromium } from 'playwright'

const extensionPath = resolve('build/chrome-mv3-dev')
const profile = await mkdtemp(join(tmpdir(), 'share-md-extension-test-'))
const base = 'http://127.0.0.1:8787'
const localCase = `Browser import ${Date.now()}`
let context
let phase = 'launch'
try {
  context = await chromium.launchPersistentContext(profile, {
    channel: 'chromium',
    headless: true,
    locale: 'en-US',
    executablePath: process.env.SHARE_MD_CHROMIUM,
    args: [`--disable-extensions-except=${extensionPath}`, `--load-extension=${extensionPath}`]
  })
  const worker = context.serviceWorkers()[0] || (await context.waitForEvent('serviceworker'))
  const id = new URL(worker.url()).hostname
  const seedTree = await context.request.get(`${base}/api/tree`)
  assert.equal(seedTree.status(), 200, 'Start an isolated Share-MD Worker before running this test')
  const { folders } = await seedTree.json()
  for (const path of ['Browser imports', 'Browser imports/Nested']) {
    if (folders.includes(path)) continue
    const created = await context.request.post(`${base}/api/ops`, {
      data: { action: 'mkdir', type: 'folder', path }
    })
    assert.equal(created.status(), 200)
  }
  const popup = await context.newPage()
  await popup.goto(`chrome-extension://${id}/popup.html`)
  assert.equal(
    await popup.evaluate(
      async ({ localCase }) =>
        (
          await chrome.runtime.sendMessage({
            type: 'STORE_PREVIEW_SNAPSHOT',
            data: {
              id: 'share-md-smoke',
              title: localCase,
              url: 'https://example.invalid/test',
              platform: 'chatgpt',
              source: 'api',
              sourceCompleteness: 'verified',
              messages: [
                { id: 'u', role: 'user', content: 'EXCLUDE_THIS_QUESTION' },
                { id: 'a', role: 'assistant', content: 'IMPORT_THIS_ANSWER' }
              ]
            }
          })
        )?.data,
      { localCase }
    ),
    true
  )
  const preview = await context.newPage()
  await preview.goto(`chrome-extension://${id}/tabs/preview.html?id=share-md-smoke`)
  await preview.getByRole('button', { name: 'Import to Share-MD' }).waitFor()
  await preview.getByRole('button', { name: 'Last answer', exact: true }).click()
  let writes = 0
  context.on('request', req => {
    if (req.method() === 'PUT' && new URL(req.url()).pathname === '/api/file') writes++
  })
  const pick = async () => {
    const created = context.waitForEvent('page')
    await preview.getByRole('button', { name: 'Import to Share-MD' }).click()
    const page = await created
    await page.waitForURL(url => url.pathname === '/extension/import')
    page.on('pageerror', err => console.error('picker page error:', err.message))
    await page.getByRole('heading', { name: 'Choose a folder' }).waitFor()
    await page.setViewportSize({ width: 640, height: 720 })
    return page
  }
  phase = 'logged-in picker'
  const picker = await pick()
  assert.equal(new URL(picker.url()).hash, '')
  assert.equal(await picker.getByRole('button', { name: 'Confirm import' }).isDisabled(), true)
  const storageKey = 'share-md-extension-ticket'
  const handoff = await picker.evaluate(key => JSON.parse(sessionStorage.getItem(key)), storageKey)
  const stolen = await context.newPage()
  const denied = await stolen.goto(
    `${base}/extension/import#extension=${id}&ticket=${handoff.ticket}`
  )
  assert.equal(denied.status(), 200)
  await stolen.getByText('This draft expired.', { exact: false }).waitFor()
  await stolen.close()
  await picker
    .getByRole('button', { name: 'Browser imports' })
    .filter({ has: picker.locator('svg.lucide-chevron-right') })
    .click()
  await picker.getByRole('button', { name: 'Nested', exact: true }).click()
  await picker.getByLabel('Filename').fill(`${localCase}.md`)
  assert.equal(writes, 0)
  if (process.env.SHARE_MD_SCREENSHOT) {
    const screenshot = resolve(process.env.SHARE_MD_SCREENSHOT)
    await mkdir(resolve(screenshot, '..'), { recursive: true })
    await picker.getByRole('button', { name: 'Confirm import' }).focus()
    await picker.screenshot({ path: screenshot })
  }
  phase = 'confirm and verify file'
  await picker.getByRole('button', { name: 'Confirm import' }).click()
  await picker.getByText('Markdown file imported.').waitFor()
  assert.equal(writes, 1)
  const path = `Browser imports/Nested/${localCase}.md`
  const file = await context.request.get(`${base}/api/file?path=${encodeURIComponent(path)}`)
  assert.equal(file.status(), 200)
  const saved = await file.text()
  assert.match(saved, /IMPORT_THIS_ANSWER/)
  assert.doesNotMatch(saved, /EXCLUDE_THIS_QUESTION/)
  const opening = picker.waitForResponse(
    response => response.url().includes('/api/file?') && response.request().method() === 'GET'
  )
  await picker.getByRole('link', { name: 'Open file' }).click()
  assert.equal((await opening).status(), 200)
  await picker.waitForURL(url => url.pathname === '/' && !url.hash)
  phase = 'duplicate'
  const duplicate = await pick()
  await duplicate
    .getByRole('button', { name: 'Browser imports' })
    .filter({ has: duplicate.locator('svg.lucide-chevron-right') })
    .click()
  await duplicate.getByRole('button', { name: 'Nested', exact: true }).click()
  await duplicate.getByLabel('Filename').fill(`${localCase}.md`)
  await duplicate.getByRole('button', { name: 'Confirm import' }).click()
  await duplicate.getByText('That name already exists.', { exact: false }).waitFor()
  assert.equal(writes, 1)
  await duplicate.getByRole('button', { name: 'Cancel', exact: true }).click()
  phase = 'login continuation'
  let authenticated = false
  await context.route(`${base}/auth/session`, route => route.fulfill({ json: { authenticated } }))
  await context.route(`${base}/auth/login?*`, route => {
    const next = new URL(route.request().url()).searchParams.get('next')
    assert.equal(next, '/extension/import')
    return route.fulfill({ json: { url: `${base}/test-oauth-return` } })
  })
  await context.route(`${base}/test-oauth-return`, route => {
    authenticated = true
    return route.fulfill({ status: 302, headers: { Location: '/extension/import' } })
  })
  const gate = context.waitForEvent('page')
  await preview.getByRole('button', { name: 'Import to Share-MD' }).click()
  const signin = await gate
  await signin.waitForURL(url => url.pathname === '/extension/import')
  await signin.getByRole('button', { name: 'Sign in with GitHub' }).click()
  await signin.getByRole('heading', { name: 'Choose a folder' }).waitFor()
  assert.match(await signin.getByLabel('Filename').inputValue(), /last-answer\.md$/)
  assert.equal(writes, 1)
  console.log(
    'Passed Chromium extension/Worker E2E: selected message, ticket tab binding, nested destination, create, open, duplicate, simulated OAuth continuation.'
  )
} catch (error) {
  console.error(`Failed in ${phase}: ${error.message}`)
  console.error(
    await Promise.all(
      context
        ?.pages()
        .map(async page => [
          page.url(),
          (await page.locator('body').innerText({ timeout: 500 })).slice(-700)
        ]) ?? []
    )
  )
  process.exitCode = 1
} finally {
  await context?.close()
  await rm(profile, { recursive: true, force: true })
}
