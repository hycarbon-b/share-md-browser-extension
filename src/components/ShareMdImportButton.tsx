import { useState } from 'react'
import type { Locale } from '../core/i18n'
import type { Conversation, ExtensionSettings } from '../core/types'
import { shareMdSupported } from '../platform/share-md-contract'
import { importInShareMd, shareMdError, shareMdLabel } from '../platform/share-md-export'

export function ShareMdImportButton({
  conversation,
  settings,
  locale,
  disabled,
  className = 'btn btn-outline',
  onError
}: {
  conversation: Conversation | null
  settings?: ExtensionSettings
  locale: Locale
  disabled?: boolean
  className?: string
  onError: (error: string | null) => void
}) {
  const [busy, setBusy] = useState(false)
  if (!shareMdSupported) return null
  return (
    <button
      type="button"
      className={className}
      disabled={disabled || busy || !conversation}
      aria-busy={busy}
      onClick={async () => {
        if (!conversation || busy) return
        setBusy(true)
        onError(null)
        try {
          await importInShareMd(conversation, settings)
        } catch (error) {
          onError(shareMdError(locale, error))
        } finally {
          setBusy(false)
        }
      }}
    >
      {shareMdLabel(locale)}
    </button>
  )
}
