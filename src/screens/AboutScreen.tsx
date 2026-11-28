import React from 'react'
import { OpenInNewIcon } from '../components/AppIcons'
import { useApp } from '../store/AppContext'
import { Screen, TopBar } from '../components/ui'
import { MineIcon } from '../components/GameIcons'

const LINKS = {
  music: 'https://open.spotify.com/artist/5Z1PXKko20wSH0yFr9HtNr',
  source: 'https://github.com/lucasnlm/antimine-android',
  translation: 'https://crowdin.com/project/antimine-android',
  license: 'https://www.gnu.org/licenses/gpl-3.0',
}

function openLink(url: string) {
  window.open(url, '_blank', 'noopener,noreferrer')
}

export function AboutScreen() {
  const { t, navigate } = useApp()

  return (
    <Screen className="sub-screen about-screen">
      <TopBar title={t('about')} onBack={() => navigate('main')} />
      <div className="about-body">
        <div className="about-head">
          <span className="about-head__logo">
            <MineIcon size={96} color="var(--on-bg)" />
          </span>
          <h1 className="about-head__name">{t('appName')}</h1>
          <p className="about-head__version">{t('version', { 1: '17.7.0' })}</p>
        </div>

        <div className="card about-music">
          <button type="button" className="about-music__button" onClick={() => openLink(LINKS.music)}>
            <span>{t('musicBy', { 1: 'Tatyana Jacques' })}</span>
            <OpenInNewIcon size={20} />
          </button>
        </div>

        <div className="about-actions">
          <button type="button" className="about-action" onClick={() => openLink(LINKS.license)}>
            {t('licenses')}
          </button>
          <button type="button" className="about-action" onClick={() => openLink(LINKS.translation)}>
            {t('translation')}
          </button>
          <button type="button" className="about-action" onClick={() => openLink(LINKS.source)}>
            {t('sourceCode')}
          </button>
        </div>
      </div>
    </Screen>
  )
}
