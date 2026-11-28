import React, { useState } from 'react'
import { DeleteIcon, ViewIcon } from '../components/AppIcons'
import { RetryIcon } from '../components/GameIcons'
import { useApp } from '../store/AppContext'
import { Card, Modal, Screen, TextButton, TopBar } from '../components/ui'
import { FlagIcon } from '../components/GameIcons'
import { createConfig } from '../data/levels'
import type { SavedGame } from '../types'

export function HistoryScreen() {
  const { history, reviewGame, beginGame, deleteHistoryGame, deleteAllHistory, navigate, t } = useApp()
  const [deleteTarget, setDeleteTarget] = useState<SavedGame | null>(null)
  const [deleteAllOpen, setDeleteAllOpen] = useState(false)

  const retry = (save: SavedGame) => {
    beginGame(createConfig(save.difficulty, save.config, save.seed), save.firstOpen ?? undefined)
  }

  return (
    <Screen className="sub-screen">
      <TopBar
        title={t('previousGames')}
        onBack={() => navigate('main')}
        right={
          history.length > 0 ? (
            <button
              type="button"
              className="icon-button"
              onClick={() => setDeleteAllOpen(true)}
              aria-label={t('deleteAll')}
              title={t('deleteAll')}
            >
              <DeleteIcon size={21} />
            </button>
          ) : undefined
        }
      />
      <div className="screen-body">
        {history.length === 0 ? null : (
          <div className="history-list">
            {history.map((save) => (
              <Card className="history-card" key={save.id}>
                <span className={`history-card__badge history-card__badge--${save.status}`}>
                  <FlagIcon size={32} color="var(--primary)" />
                </span>
                <span className="history-card__text">
                  <span className="history-card__title">{t(`difficulty_${save.difficulty}`)}</span>
                  <span className="history-card__meta">
                    {save.config.width} × {save.config.height} - {t('minesCount', { 1: save.config.mines })}
                  </span>
                </span>
                <span className="history-card__actions">
                  <button
                    type="button"
                    className="icon-button icon-button--tonal"
                    onClick={() => reviewGame(save)}
                    aria-label={t('review')}
                    title={t('review')}
                  >
                    <ViewIcon size={22} />
                  </button>
                  <button
                    type="button"
                    className="icon-button icon-button--tonal"
                    onClick={() => retry(save)}
                    aria-label={t('retry')}
                    title={t('retry')}
                  >
                    <RetryIcon size={22} />
                  </button>
                  <button
                    type="button"
                    className="icon-button icon-button--ghost"
                    onClick={() => setDeleteTarget(save)}
                    aria-label={t('deleteGame')}
                    title={t('deleteGame')}
                  >
                    <DeleteIcon size={17} />
                  </button>
                </span>
              </Card>
            ))}
          </div>
        )}
      </div>

      <Modal
        open={deleteTarget !== null}
        closeButton={false}
        title={t('deleteGame')}
        onClose={() => setDeleteTarget(null)}
        actions={
          <>
            <TextButton onClick={() => setDeleteTarget(null)}>{t('cancel')}</TextButton>
            <TextButton
              className="text-button--danger"
              onClick={() => {
                if (deleteTarget) deleteHistoryGame(deleteTarget.id)
                setDeleteTarget(null)
              }}
            >
              {t('deleteGame')}
            </TextButton>
          </>
        }
      >
        <p>{t('deleteGameMessage')}</p>
      </Modal>

      <Modal
        open={deleteAllOpen}
        closeButton={false}
        title={t('deleteAll')}
        onClose={() => setDeleteAllOpen(false)}
        actions={
          <>
            <TextButton onClick={() => setDeleteAllOpen(false)}>{t('cancel')}</TextButton>
            <TextButton
              className="text-button--danger"
              onClick={() => {
                deleteAllHistory()
                setDeleteAllOpen(false)
              }}
            >
              {t('deleteAll')}
            </TextButton>
          </>
        }
      >
        <p>{t('deleteAllGamesMessage')}</p>
      </Modal>
    </Screen>
  )
}
