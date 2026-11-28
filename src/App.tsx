import React, { useEffect, useMemo } from 'react'
import { useApp } from './store/AppContext'
import { ToastHost } from './components/ui'
import { MainScreen } from './screens/MainScreen'
import { GameScreen } from './screens/GameScreen'
import { ThemesScreen } from './screens/ThemesScreen'
import { ControlsScreen } from './screens/ControlsScreen'
import { SettingsScreen } from './screens/SettingsScreen'
import { StatsScreen } from './screens/StatsScreen'
import { HistoryScreen } from './screens/HistoryScreen'
import { TutorialScreen } from './screens/TutorialScreen'
import { LanguageScreen } from './screens/LanguageScreen'
import { AboutScreen } from './screens/AboutScreen'

type CssVars = React.CSSProperties & Record<string, string>

export function App() {
  const { route, theme } = useApp()
  const ui = theme.ui

  const vars: CssVars = useMemo(
    () => ({
      '--primary': ui.primary,
      '--on-primary': ui.onPrimary,
      '--primary-container': ui.primaryContainer,
      '--on-primary-container': ui.onPrimaryContainer,
      '--tertiary': ui.tertiary,
      '--bg': ui.background,
      '--on-bg': ui.onBackground,
      '--surface': ui.surface,
      '--on-surface': ui.onSurface,
      '--surface-variant': ui.surfaceVariant,
      '--on-surface-variant': ui.onSurfaceVariant,
      '--outline': ui.outline,
      '--accent': theme.palette.accent,
      '--board-bg': theme.palette.background,
      '--danger': theme.isDark ? '#ffb4ab' : '#b3261e',
      '--on-danger': theme.isDark ? '#690005' : '#ffffff',
      '--scrim': theme.isDark ? 'rgba(0,0,0,0.68)' : 'rgba(28,27,31,0.4)',
    }),
    [theme.isDark, theme.palette.accent, ui],
  )

  useEffect(() => {
    const root = document.documentElement
    // Modals are portaled to <body>, so the theme variables must live on the
    // root element rather than on the .app container.
    for (const [name, value] of Object.entries(vars)) {
      root.style.setProperty(name, value)
    }
    root.style.colorScheme = theme.isDark ? 'dark' : 'light'
    document.body.style.background = theme.isDark
      ? 'color-mix(in srgb, ' + ui.background + ' 72%, #000)'
      : 'color-mix(in srgb, ' + ui.background + ' 82%, #8b8b8b)'
    const meta = document.querySelector('meta[name="theme-color"]')
    if (meta) meta.setAttribute('content', ui.background)
    document.body.classList.toggle('route-game', route === 'game')
    document.title = 'Antimine'
  }, [theme, ui.background, vars, route])

  return (
    <div className={`app ${route === 'game' ? 'app--game' : ''} ${route === 'main' ? 'app--main' : ''}`}>
      {route === 'game' ? <GameScreen /> : null}
      {route === 'main' ? <MainScreen /> : null}
      {route === 'themes' ? <ThemesScreen /> : null}
      {route === 'controls' ? <ControlsScreen /> : null}
      {route === 'settings' ? <SettingsScreen /> : null}
      {route === 'stats' ? <StatsScreen /> : null}
      {route === 'history' ? <HistoryScreen /> : null}
      {route === 'tutorial' ? <TutorialScreen /> : null}
      {route === 'language' ? <LanguageScreen /> : null}
      {route === 'about' ? <AboutScreen /> : null}
      <ToastHost />
    </div>
  )
}
