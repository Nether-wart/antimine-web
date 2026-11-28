import React, { useEffect, useMemo, useState } from 'react'
import { useApp } from '../store/AppContext'
import { Card, ListRow, Modal, Screen, TextButton } from '../components/ui'
import { MineIcon } from '../components/GameIcons'
import {
  ControlsIcon,
  CustomIcon,
  FixedSizeIcon,
  HistoryIcon,
  InfoIcon,
  PlusIcon,
  PlayIcon,
  ProgressiveIcon,
  SettingsIcon,
  StatsIcon,
  ThemesIcon,
  TranslateIcon,
  TutorialIcon,
} from '../components/AppIcons'
import {
  FIXED_LEVELS,
  createConfig,
  fixedSizeMinefield,
  formatLevel,
  levelFor,
  standardMinefield,
  validateCustomLevel,
} from '../data/levels'
import type { DifficultyId } from '../types'

function useViewportRevision() {
  const [revision, setRevision] = useState(0)
  useEffect(() => {
    const update = () => setRevision((value) => value + 1)
    window.addEventListener('resize', update)
    return () => window.removeEventListener('resize', update)
  }, [])
  return revision
}

interface CustomForm {
  width: string
  height: string
  mines: string
  seed: string
}

function LevelField({
  label,
  value,
  onChange,
}: {
  label: string
  value: string
  onChange: (value: string) => void
}) {
  return (
    <label className="level-field">
      <input
        className="level-field__input"
        inputMode="numeric"
        placeholder=" "
        value={value}
        onChange={(event) => onChange(event.target.value.replace(/[^0-9]/g, ''))}
      />
      <span className="level-field__label">{label}</span>
    </label>
  )
}

export function MainScreen() {
  const { t, navigate, prefs, updatePrefs, currentSave, beginGame, continueGame, showToast } = useApp()
  const revision = useViewportRevision()
  const [showLevels, setShowLevels] = useState(false)
  const [customOpen, setCustomOpen] = useState(false)
  const [form, setForm] = useState<CustomForm>(() => {
    const base = standardMinefield()
    return { width: String(base.width), height: String(base.height), mines: String(base.mines), seed: '' }
  })

  const sizes = useMemo(
    () => ({
      progressive: standardMinefield(prefs.progressive),
      fixed: fixedSizeMinefield(prefs.progressive),
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [revision, prefs.progressive],
  )

  const width = Number.parseInt(form.width, 10)
  const height = Number.parseInt(form.height, 10)
  const mines = Number.parseInt(form.mines, 10)
  const numbersValid = [width, height, mines].every((value) => Number.isFinite(value))
  const validation = numbersValid
    ? validateCustomLevel(width, height, mines)
    : { valid: false, error: 'min' as const }

  const errorText = (() => {
    if (validation.valid) return ''
    switch (validation.error) {
      case 'min':
        return t('minValue', { 1: 5 })
      case 'max':
        return t('maxValue', { 1: 100 })
      case 'mines':
        return t('minValue', { 1: 3 })
      case 'safe':
        return t('safeCells')
      case 'proportion':
        return t('proportionTooHigh')
      default:
        return ''
    }
  })()

  const start = (difficulty: DifficultyId, size = levelFor(difficulty, prefs.progressive)) => {
    updatePrefs({ tutorialSeen: true })
    beginGame(createConfig(difficulty, size))
  }

  const startCustom = () => {
    if (!validation.valid) return
    const seedValue = Number.parseInt(form.seed, 10)
    updatePrefs({ tutorialSeen: true })
    beginGame(
      createConfig('CUSTOM', { width, height, mines }, Number.isFinite(seedValue) && seedValue > 0 ? seedValue : undefined),
    )
  }

  const ongoing = currentSave && currentSave.status === 'ongoing' ? currentSave : null

  return (
    <Screen className="main-screen">
      <header className="app-header">
        <span className="app-header__logo">
          <MineIcon size={20} color="var(--on-surface-variant)" />
        </span>
        <span className="app-header__name">{t('appName')}</span>
      </header>

      <Card className="new-game-card">
        <button
          type="button"
          className="continue-button"
          onClick={ongoing ? continueGame : () => start('BEGINNER')}
        >
          <PlayIcon size={20} />
          <span className="continue-button__label">{ongoing ? t('continueGame') : t('start')}</span>
        </button>

        <button
          type="button"
          className="new-game-toggle"
          onClick={() => setShowLevels((value) => !value)}
          aria-expanded={showLevels}
        >
          <PlusIcon size={20} />
          <span>{t('newGame')}</span>
        </button>

        {showLevels ? (
          <div className="difficulty-panel">
            <div className="difficulty-group">
              <button
                type="button"
                className="difficulty-row difficulty-row--with-icon"
                onClick={() => start('STANDARD', sizes.progressive)}
              >
                <span className="difficulty-row__icon"><ProgressiveIcon size={20} /></span>
                <span className="difficulty-row__label">{t('progressive')}</span>
                <span className="difficulty-row__meta">{formatLevel(sizes.progressive)}</span>
              </button>
              <button
                type="button"
                className="difficulty-row difficulty-row--with-icon"
                onClick={() => start('FIXED_SIZE', sizes.fixed)}
              >
                <span className="difficulty-row__icon"><FixedSizeIcon size={20} /></span>
                <span className="difficulty-row__label">{t('fixedSize')}</span>
                <span className="difficulty-row__meta">{formatLevel(sizes.fixed)}</span>
              </button>
            </div>
            <div className="difficulty-group">
              {FIXED_LEVELS.map((level) => (
                <button
                  type="button"
                  className="difficulty-row"
                  key={level.id}
                  onClick={() => start(level.id, levelFor(level.id, prefs.progressive))}
                >
                  <span className="difficulty-row__label">{t(level.labelKey)}</span>
                  <span className="difficulty-row__meta">{formatLevel(level)}</span>
                </button>
              ))}
            </div>
            <div className="difficulty-group">
              <button
                type="button"
                className="difficulty-row difficulty-row--with-icon"
                onClick={() => setCustomOpen(true)}
              >
                <span className="difficulty-row__icon"><CustomIcon size={20} /></span>
                <span className="difficulty-row__label">{t('custom')}</span>
              </button>
            </div>
          </div>
        ) : null}
      </Card>

      <Card className="menu-card">
        <ListRow
          className="menu-row"
          icon={<ThemesIcon size={20} />}
          title={t('themes')}
          onClick={() => navigate('themes')}
        />
        <ListRow
          className="menu-row"
          icon={<ControlsIcon size={20} />}
          title={t('controls')}
          onClick={() => navigate('controls')}
        />
        <ListRow
          className="menu-row"
          icon={<SettingsIcon size={20} />}
          title={t('settings')}
          onClick={() => navigate('settings')}
        />
      </Card>

      <Card className="menu-card">
        <ListRow
          className="menu-row"
          icon={<StatsIcon size={20} />}
          title={t('statistics')}
          onClick={() => navigate('stats')}
        />
        <ListRow
          className="menu-row"
          icon={<HistoryIcon size={20} />}
          title={t('previousGames')}
          onClick={() => navigate('history')}
        />
      </Card>

      <Card className="menu-card">
        <ListRow
          className="menu-row"
          icon={<TutorialIcon size={20} />}
          title={t('tutorial')}
          onClick={() => navigate('tutorial')}
        />
        <ListRow
          className="menu-row"
          icon={<TranslateIcon size={20} />}
          title={t('language')}
          onClick={() => navigate('language')}
        />
        <ListRow
          className="menu-row"
          icon={<InfoIcon size={20} />}
          title={t('about')}
          onClick={() => navigate('about')}
        />
      </Card>

      <Modal
        open={customOpen}
        closeButton={false}
        title={t('newGame')}
        onClose={() => setCustomOpen(false)}
        actions={
          <>
            <TextButton onClick={() => setCustomOpen(false)}>{t('cancel')}</TextButton>
            <TextButton
              className="text-button--primary"
              onClick={startCustom}
            >
              {t('start')}
            </TextButton>
          </>
        }
      >
        <div className="custom-form">
          <div className="custom-form__row">
            <LevelField
              label={t('width')}
              value={form.width}
              onChange={(value) => setForm({ ...form, width: value })}
            />
            <span className="custom-form__times">x</span>
            <LevelField
              label={t('height')}
              value={form.height}
              onChange={(value) => setForm({ ...form, height: value })}
            />
          </div>
          <div className="custom-form__row">
            <LevelField
              label={t('mines')}
              value={form.mines}
              onChange={(value) => setForm({ ...form, mines: value })}
            />
            <span className="custom-form__times custom-form__times--blank" />
            <LevelField
              label={t('seed')}
              value={form.seed}
              onChange={(value) => setForm({ ...form, seed: value })}
            />
          </div>
          {errorText ? <div className="custom-form__hint custom-form__hint--error">{errorText}</div> : null}
        </div>
      </Modal>
    </Screen>
  )
}
