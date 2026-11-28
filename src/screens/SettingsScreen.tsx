import React, { useRef, useState } from 'react'
import { ExportIcon, ImportIcon } from '../components/AppIcons'
import { RetryIcon } from '../components/GameIcons'
import { useApp } from '../store/AppContext'
import { DEFAULT_PREFERENCES } from '../store/AppContext'
import { Card, Modal, Screen, SectionTitle, TextButton, Toggle, TopBar } from '../components/ui'
import type { Preferences } from '../types'
import { createThemes } from '../data/themes'
import { skins } from '../data/skins'

const THEME_IDS = new Set(createThemes(false).map((theme) => theme.id))
const SKIN_IDS = new Set(skins.map((skin) => skin.id))

function sanitize(input: unknown): Partial<Preferences> {
  if (!input || typeof input !== 'object') return {}
  const source = input as Record<string, unknown>
  const result: Partial<Preferences> = {}
  for (const [key, value] of Object.entries(DEFAULT_PREFERENCES)) {
    const candidate = source[key]
    if (candidate === undefined) continue
    if (typeof candidate === typeof value) {
      result[key as keyof Preferences] = candidate as never
    }
  }
  if (result.language && result.language !== 'en' && result.language !== 'zh') {
    delete result.language
  }
  if (typeof result.themeId === 'number' && !THEME_IDS.has(result.themeId)) {
    delete result.themeId
  }
  if (typeof result.skinId === 'number' && !SKIN_IDS.has(result.skinId)) {
    delete result.skinId
  }
  return result
}

export function SettingsScreen() {
  const { prefs, updatePrefs, resetPrefs, navigate, t, showToast } = useApp()
  const [resetOpen, setResetOpen] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  const exportSettings = () => {
    const blob = new Blob([JSON.stringify({ version: 1, preferences: prefs }, null, 2)], {
      type: 'application/json',
    })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = 'antimine-settings.json'
    anchor.click()
    URL.revokeObjectURL(url)
    showToast(t('exportedSuccess'))
  }

  const importFile = async (file: File | undefined) => {
    if (!file) return
    try {
      const raw = JSON.parse(await file.text()) as Record<string, unknown>
      const payload = raw && typeof raw === 'object' && 'preferences' in raw ? raw.preferences : raw
      const parsed = sanitize(payload)
      if (Object.keys(parsed).length === 0) throw new Error('empty')
      updatePrefs(parsed)
      showToast(t('importedSuccess'))
    } catch {
      showToast(t('importFailed'))
    } finally {
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  const reset = () => {
    resetPrefs()
    setResetOpen(false)
    showToast(t('resetDone'))
  }

  return (
    <Screen className="sub-screen settings-screen">
      <TopBar title={t('settings')} onBack={() => navigate('main')} />
      <div className="screen-body">
        <Card className="settings-card">
          <SectionTitle>{t('general')}</SectionTitle>
          <Toggle
            label={t('hapticFeedback')}
            checked={prefs.haptic}
            onChange={(value) => updatePrefs({ haptic: value })}
          />
          <Toggle
            label={t('soundEffects')}
            checked={prefs.sound}
            onChange={(value) => updatePrefs({ sound: value })}
          />
          <Toggle label={t('music')} checked={prefs.music} onChange={(value) => updatePrefs({ music: value })} />
          <Toggle
            label={t('showWindows')}
            checked={prefs.showWindows}
            onChange={(value) => updatePrefs({ showWindows: value })}
          />
          <Toggle
            label={t('openOnGame')}
            checked={prefs.openOnGame}
            onChange={(value) => updatePrefs({ openOnGame: value })}
          />
          <Toggle
            label={t('immersiveMode')}
            checked={prefs.immersive}
            onChange={(value) => updatePrefs({ immersive: value })}
          />
        </Card>

        <Card className="settings-card">
          <SectionTitle>{t('gameplay')}</SectionTitle>
          <Toggle
            label={t('useQuestionMark')}
            checked={prefs.useQuestionMark}
            onChange={(value) => updatePrefs({ useQuestionMark: value })}
          />
          <Toggle
            label={t('automaticFlags')}
            checked={prefs.flagAssistant}
            onChange={(value) => updatePrefs({ flagAssistant: value })}
          />
          <Toggle
            label={t('allowTapNumbers')}
            checked={prefs.allowTapOnNumbers}
            onChange={(value) => updatePrefs({ allowTapOnNumbers: value })}
          />
          <Toggle
            label={t('flagWhenTapNumbers')}
            checked={prefs.letNumbersAutoFlag}
            onChange={(value) => updatePrefs({ letNumbersAutoFlag: value })}
          />
          <Toggle
            label={t('useHintSetting')}
            checked={prefs.useHint}
            onChange={(value) => updatePrefs({ useHint: value })}
          />
          <Toggle
            label={t('highlightUnsolved')}
            checked={prefs.highlightUnsolved}
            onChange={(value) => updatePrefs({ highlightUnsolved: value })}
          />
          <Toggle
            label={t('showClock')}
            checked={prefs.showTimer}
            onChange={(value) => updatePrefs({ showTimer: value })}
          />
          <Toggle
            label={t('noGuessingMode')}
            checked={prefs.noGuess}
            onChange={(value) => updatePrefs({ noGuess: value })}
          />
        </Card>

        <div className="settings-actions">
          <button type="button" className="outlined-button" onClick={exportSettings}>
            {t('exportSettings')}
            <ExportIcon size={18} />
          </button>
          <button type="button" className="outlined-button" onClick={() => fileRef.current?.click()}>
            {t('importSettings')}
            <ImportIcon size={18} />
          </button>
          <button type="button" className="outlined-button outlined-button--danger" onClick={() => setResetOpen(true)}>
            {t('resetSettings')}
            <RetryIcon size={18} />
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            className="visually-hidden"
            onChange={(event) => void importFile(event.target.files?.[0])}
          />
        </div>

        <p className="settings-note">{t('offlineNotice')}</p>
      </div>

      <Modal
        open={resetOpen}
        closeButton={false}
        title={t('resetSettings')}
        onClose={() => setResetOpen(false)}
        actions={
          <>
            <TextButton onClick={() => setResetOpen(false)}>{t('cancel')}</TextButton>
            <TextButton className="text-button--danger" onClick={reset}>
              {t('reset')}
            </TextButton>
          </>
        }
      >
        <p>{t('resetSettingsMessage')}</p>
      </Modal>
    </Screen>
  )
}
