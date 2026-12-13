import { defineContentScript } from 'wxt/utils/define-content-script'
import { quickExportMatches, quickExportPage } from '../../core/quick-export'
import { mountQuickPanel } from '../../components/quick-export/panel'

export default defineContentScript({
  matches: quickExportMatches,
  main(ctx) {
    let cleanup: (() => void) | undefined
    let boundPage: string | null = null
    function update() {
      const page = quickExportPage(location.href)
      if (page === boundPage) return
      cleanup?.()
      cleanup = undefined
      boundPage = page
      if (!page) return
      const host = document.createElement('share-md-quick-export')
      host.style.cssText =
        'all:initial!important;position:fixed!important;inset:0!important;z-index:2147483000!important;pointer-events:none!important;'
      const destroy = mountQuickPanel(host.attachShadow({ mode: 'closed' }), true)
      document.documentElement.append(host)
      cleanup = () => {
        destroy()
        host.remove()
      }
    }
    update()
    // The Navigation API reports pushState before location.href is updated.
    ctx.addEventListener(window, 'wxt:locationchange', () => ctx.setTimeout(update, 0))
    ctx.onInvalidated(() => cleanup?.())
  }
})
