import React from 'react'
import { useApp } from '../store/AppContext'
import { Card, Screen, TopBar } from '../components/ui'
import { skins } from '../data/skins'
import { playSound } from '../game/feedback'
import { contrastColor } from '../game/color'

export function ThemesScreen() {
  const { prefs, updatePrefs, navigate, themes, showToast, t } = useApp()

  const selectTheme = (id: number, name: string) => {
    updatePrefs({ themeId: id })
    playSound('click', prefs.sound)
    showToast(`${t('themeSelected')}: ${name === 'System' ? t('system') : name}`)
  }

  const selectSkin = (id: number) => {
    updatePrefs({ skinId: id })
    playSound('click', prefs.sound)
  }

  return (
    <Screen className="sub-screen themes-screen">
      <TopBar title={t('themes')} onBack={() => navigate('main')} />
      <div className="screen-body">
        <Card className="skin-strip-card">
          <div className="skin-strip" role="radiogroup" aria-label={t('skins')}>
            {skins.map((skin) => (
              <button
                type="button"
                key={skin.id}
                className={`skin-tile ${prefs.skinId === skin.id ? 'skin-tile--selected' : ''}`}
                onClick={() => selectSkin(skin.id)}
                aria-pressed={prefs.skinId === skin.id}
                title={skin.name}
              >
                <img src={skin.thumb} alt={skin.name} loading="lazy" draggable={false} />
              </button>
            ))}
          </div>
        </Card>

        <Card className="theme-grid-card">
          <div className="theme-grid" role="radiogroup" aria-label={t('themes')}>
            {themes.map((entry) => {
              const selected = prefs.themeId === entry.id
              return (
                <button
                  type="button"
                  key={entry.id}
                  className={`theme-swatch ${selected ? 'theme-swatch--selected' : ''}`}
                  onClick={() => selectTheme(entry.id, entry.name)}
                  aria-pressed={selected}
                  aria-label={entry.name === 'System' ? t('system') : entry.name}
                  title={entry.name === 'System' ? t('system') : entry.name}
                >
                  <span
                    className="theme-swatch__uncovered"
                    style={{ background: entry.palette.uncovered }}
                  />
                  <span
                    className="theme-swatch__covered"
                    style={{ background: entry.palette.covered }}
                  />
                  {selected ? (
                    <span
                      className="theme-swatch__label"
                      style={{ color: contrastColor(entry.palette.background) }}
                    >
                      {t('selected')}
                    </span>
                  ) : entry.system ? (
                    <span
                      className="theme-swatch__label"
                      style={{ color: contrastColor(entry.palette.background) }}
                    >
                      {t('system')}
                    </span>
                  ) : null}
                </button>
              )
            })}
          </div>
        </Card>
      </div>
    </Screen>
  )
}
