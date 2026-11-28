import React from 'react'
import { useApp } from '../store/AppContext'
import { Screen, TopBar } from '../components/ui'
import { playSound } from '../game/feedback'

const LANGUAGES = [
  { id: 'en' as const, native: 'English' },
  { id: 'zh' as const, native: '简体中文' },
]

export function LanguageScreen() {
  const { prefs, updatePrefs, navigate, t } = useApp()

  return (
    <Screen className="sub-screen">
      <TopBar title={t('language')} onBack={() => navigate('main')} />
      <div className="language-list" role="radiogroup" aria-label={t('language')}>
        {LANGUAGES.map((language) => {
          const selected = prefs.language === language.id
          return (
            <button
              type="button"
              key={language.id}
              className="language-card-row"
              onClick={() => {
                updatePrefs({ language: language.id })
                playSound('click', prefs.sound)
              }}
              aria-pressed={selected}
            >
              {language.native}
            </button>
          )
        })}
      </div>
    </Screen>
  )
}
