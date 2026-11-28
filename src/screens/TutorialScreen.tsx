import React from 'react'
import { useApp } from '../store/AppContext'
import { Screen, TopBar } from '../components/ui'
import { createConfig, levelFor } from '../data/levels'

const STEPS = [
  { image: './tutorial/1.webp', textKey: 'tutorial1' },
  { image: './tutorial/2.webp', textKey: 'tutorial2' },
  { image: './tutorial/3.webp', textKey: 'tutorial3' },
  { image: './tutorial/4.webp', textKey: 'tutorial4' },
]

export function TutorialScreen() {
  const { t, navigate, beginGame, updatePrefs } = useApp()

  const start = () => {
    updatePrefs({ tutorialSeen: true })
    beginGame(createConfig('BEGINNER', levelFor('BEGINNER')))
  }

  return (
    <Screen className="sub-screen tutorial-screen">
      <TopBar title={t('tutorial')} onBack={() => navigate('main')} />
      <div className="screen-body tutorial-body">
        <p className="tutorial-lead">{t('tutorialBasic')}</p>
        {STEPS.map((step) => (
          <section className="tutorial-step" key={step.textKey}>
            <div className="tutorial-step__image">
              <img src={step.image} alt="" loading="lazy" draggable={false} />
            </div>
            <p>{t(step.textKey)}</p>
          </section>
        ))}
      </div>
      <div className="tutorial-footer">
        <button type="button" className="tutorial-start" onClick={start}>
          {t('start')}
        </button>
      </div>
    </Screen>
  )
}
