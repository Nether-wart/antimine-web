import React, { useState } from 'react'
import { FlagIcon, RetryIcon, TouchIcon } from '../components/GameIcons'
import { useApp } from '../store/AppContext'
import { Card, Modal, Screen, SectionTitle, Slider, TextButton, TopBar } from '../components/ui'
import { playSound } from '../game/feedback'
import type { ControlStyle } from '../types'

const CONTROL_STYLES: Array<{ id: ControlStyle; first: [string, string]; second?: [string, string] }> = [
  { id: 'Standard', first: ['singleTap', 'open'], second: ['longTap', 'flag'] },
  { id: 'FastFlag', first: ['singleTap', 'flag'], second: ['longTap', 'open'] },
  { id: 'DoubleClick', first: ['singleTap', 'flag'], second: ['doubleTap', 'open'] },
  { id: 'DoubleClickInverted', first: ['singleTap', 'open'], second: ['doubleTap', 'flag'] },
  { id: 'SwitchMarkOpen', first: ['switchControl', ''] },
]

export function ControlsScreen() {
  const { prefs, updatePrefs, navigate, t, showToast } = useApp()
  const [resetOpen, setResetOpen] = useState(false)

  const selectStyle = (style: ControlStyle) => {
    updatePrefs({ controlStyle: style })
    playSound('click', prefs.sound)
  }

  const reset = () => {
    updatePrefs({
      touchSensitivity: 5,
      longPress: 500,
      doubleClick: 250,
    })
    setResetOpen(false)
    showToast(t('resetDone'))
  }

  const showReset =
    prefs.touchSensitivity !== 5 || prefs.longPress !== 500 || prefs.doubleClick !== 250
  const showLongPress = prefs.controlStyle === 'Standard' || prefs.controlStyle === 'FastFlag'
  const showDoubleClick =
    prefs.controlStyle === 'DoubleClick' || prefs.controlStyle === 'DoubleClickInverted'

  return (
    <Screen className="sub-screen controls-screen">
      <TopBar
        title={t('controls')}
        onBack={() => navigate('main')}
        right={
          showReset ? (
            <button
              type="button"
              className="icon-button"
              onClick={() => setResetOpen(true)}
              aria-label={t('resetControls')}
              title={t('resetControls')}
            >
              <RetryIcon size={21} />
            </button>
          ) : null
        }
      />
      <div className="screen-body">
        <Card className="settings-card settings-card--styles">
          <SectionTitle>{t('controlTypes')}</SectionTitle>
          <div className="control-options" role="radiogroup" aria-label={t('controlTypes')}>
            {CONTROL_STYLES.map((style) => {
              const selected = prefs.controlStyle === style.id
              return (
                <button
                  type="button"
                  key={style.id}
                  className={`control-option ${selected ? 'control-option--selected' : ''} ${
                    style.second ? '' : 'control-option--simple'
                  }`}
                  onClick={() => selectStyle(style.id)}
                  aria-pressed={selected}
                >
                  {style.second ? (
                    <>
                      <span className="control-option__column">
                        <span className="control-option__action">{t(style.first[0])}</span>
                        <span className="control-option__meaning">{t(style.first[1])}</span>
                      </span>
                      <span className="control-option__column">
                        <span className="control-option__action">{t(style.second[0])}</span>
                        <span className="control-option__meaning">{t(style.second[1])}</span>
                      </span>
                    </>
                  ) : (
                    <span className="control-option__simple">{t('switchControlDesc')}</span>
                  )}
                </button>
              )
            })}
          </div>
        </Card>

        <Card className="settings-card settings-card--settings">
          <SectionTitle>{t('controlSettings')}</SectionTitle>
          <div className="slider-list">
            <Slider
              label={t('touchSensitivity')}
              min={0}
              max={15}
              value={prefs.touchSensitivity}
              onChange={(value) => updatePrefs({ touchSensitivity: value })}
              emphasized
            />
            <Slider
              label={t('hapticFeedback')}
              min={0}
              max={200}
              step={5}
              value={prefs.hapticLevel}
              onChange={(value) => updatePrefs({ hapticLevel: value })}
            />
            {showLongPress ? (
              <Slider
                label={t('longTapDuration')}
                min={0}
                max={2000}
                step={5}
                value={prefs.longPress}
                onChange={(value) => updatePrefs({ longPress: value })}
              />
            ) : null}
            {showDoubleClick ? (
              <Slider
                label={t('doubleTapDuration')}
                min={100}
                max={700}
                step={5}
                value={prefs.doubleClick}
                onChange={(value) => updatePrefs({ doubleClick: value })}
              />
            ) : null}
          </div>
        </Card>

        {prefs.controlStyle === 'SwitchMarkOpen' ? (
          <Card className="settings-card settings-card--default">
            <SectionTitle>{t('defaultButton')}</SectionTitle>
            <div className="switch-preview">
              <div className="switch-control switch-control--inline" role="group" aria-label={t('switchControlDesc')}>
                <button
                  type="button"
                  className={`switch-control__button${prefs.switchAction === 'flag' ? ' is-selected' : ''}`}
                  onClick={() => updatePrefs({ switchAction: 'flag' })}
                  aria-label={t('flag')}
                >
                  <FlagIcon size={24} color="currentColor" />
                </button>
                <button
                  type="button"
                  className={`switch-control__button${prefs.switchAction === 'open' ? ' is-selected' : ''}`}
                  onClick={() => updatePrefs({ switchAction: 'open' })}
                  aria-label={t('open')}
                >
                  <TouchIcon size={24} color="currentColor" />
                </button>
              </div>
            </div>
          </Card>
        ) : null}
      </div>

      <Modal
        open={resetOpen}
        closeButton={false}
        title={t('resetControls')}
        onClose={() => setResetOpen(false)}
        actions={
          <>
            <TextButton onClick={() => setResetOpen(false)}>{t('cancel')}</TextButton>
            <TextButton className="text-button--primary" onClick={reset}>
              {t('reset')}
            </TextButton>
          </>
        }
      >
        <p>{t('resetControlsMessage')}</p>
      </Modal>
    </Screen>
  )
}
