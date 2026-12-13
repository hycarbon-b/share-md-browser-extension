import type { MessageKey } from '../../core/i18n'
/**
 * Options page hero: title, theme toggle and version.
 */

import { MoonIcon, SettingsGearIcon, SunIcon } from '../icons'
import { APP_NAME } from '../../platform/branding'
import { APP_VERSION } from './options-constants'

interface OptionsHeroProps {
  theme: 'light' | 'dark'
  T: (key: MessageKey) => string
  onToggleTheme: () => void
}

export function OptionsHero({ theme, T, onToggleTheme }: OptionsHeroProps) {
  return (
    <header className="options-hero">
      <div className="options-hero-title">
        <h1>
          <SettingsGearIcon /> {APP_NAME}
        </h1>
      </div>
      <div className="options-hero-actions">
        <button
          className="btn-icon"
          onClick={() => onToggleTheme()}
          title={T('Toggle Theme')}
          aria-label={T('Toggle Theme')}
        >
          {theme === 'dark' ? <SunIcon size={18} /> : <MoonIcon size={18} />}
        </button>
        <span className="options-version">{APP_VERSION}</span>
      </div>
    </header>
  )
}
