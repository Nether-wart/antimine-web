import React, { useMemo, useState } from 'react'
import { DeleteIcon } from '../components/AppIcons'
import { useApp } from '../store/AppContext'
import { Card, Modal, Screen, TextButton, TopBar } from '../components/ui'
import { formatTime } from '../game/logic'
import type { DifficultyId, StatsEvent } from '../types'

interface StatsSummary {
  key: string
  title: string
  games: number
  mines: number
  totalTime: number
  averageTime: number
  shortestTime: number
  openAreas: number
  victories: number
  defeats: number
  performance: number
}

function summarize(events: StatsEvent[], key: string, title: string): StatsSummary {
  const games = events.length
  const wins = events.filter((event) => event.victory)
  const victoryTime = wins.reduce((sum, event) => sum + event.duration, 0)
  return {
    key,
    title,
    games,
    mines: events.reduce((sum, event) => sum + event.mines, 0),
    totalTime: events.reduce((sum, event) => sum + event.duration, 0),
    averageTime: wins.length > 0 ? Math.round(victoryTime / wins.length) : 0,
    shortestTime: wins.length > 0 ? Math.min(...wins.map((event) => event.duration)) : 0,
    openAreas: events.reduce((sum, event) => sum + event.openAreas, 0),
    victories: wins.length,
    defeats: games - wins.length,
    performance: games > 0 ? Math.round((wins.length / games) * 100) : 0,
  }
}

const GROUP_ORDER: DifficultyId[] = [
  'STANDARD',
  'FIXED_SIZE',
  'LEGEND',
  'MASTER',
  'EXPERT',
  'INTERMEDIATE',
  'BEGINNER',
  'CUSTOM',
]

function StatsRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="stats-row">
      <span className="stats-row__label">{label}</span>
      <span className="stats-row__value">{value}</span>
    </div>
  )
}

export function StatsScreen() {
  const { stats, deleteAllStats, navigate, t } = useApp()
  const [deleteOpen, setDeleteOpen] = useState(false)

  const groups = useMemo(() => {
    if (stats.length === 0) return []
    const result: StatsSummary[] = [summarize(stats, 'general', t('general'))]
    for (const id of GROUP_ORDER) {
      const subset = stats.filter((event) => event.difficulty === id)
      if (subset.length > 0) {
        result.push(summarize(subset, id, t(`difficulty_${id}`)))
      }
    }
    return result
  }, [stats, t])

  return (
    <Screen className="sub-screen stats-screen">
      <TopBar
        title={t('statistics')}
        onBack={() => navigate('main')}
        right={
          stats.length > 0 ? (
            <button
              type="button"
              className="icon-button"
              onClick={() => setDeleteOpen(true)}
              aria-label={t('deleteAllStats')}
              title={t('deleteAllStats')}
            >
              <DeleteIcon size={21} />
            </button>
          ) : undefined
        }
      />
      <div className="screen-body">
        {groups.length === 0 ? (
          <p className="empty-text">{t('empty')}</p>
        ) : (
          groups.map((group) => (
            <Card className="stats-card" key={group.key}>
              <h2 className="stats-card__title">{group.title}</h2>
              <StatsRow label={t('games')} value={group.games} />
              <StatsRow label={t('mines')} value={group.mines} />
              <StatsRow label={t('totalTime')} value={formatTime(group.totalTime)} />
              <StatsRow
                label={t('averageTime')}
                value={formatTime(group.averageTime)}
              />
              <StatsRow
                label={t('shortestTime')}
                value={group.shortestTime > 0 ? formatTime(group.shortestTime) : '-'}
              />
              <StatsRow label={t('openAreas')} value={group.openAreas} />
              <StatsRow label={t('performance')} value={`${group.performance}%`} />
              <StatsRow label={t('victories')} value={group.victories} />
              <StatsRow label={t('defeats')} value={group.defeats} />
            </Card>
          ))
        )}
      </div>

      <Modal
        open={deleteOpen}
        closeButton={false}
        title={t('deleteAllStats')}
        onClose={() => setDeleteOpen(false)}
        actions={
          <>
            <TextButton onClick={() => setDeleteOpen(false)}>{t('cancel')}</TextButton>
            <TextButton
              className="text-button--danger"
              onClick={() => {
                deleteAllStats()
                setDeleteOpen(false)
              }}
            >
              {t('deleteAll')}
            </TextButton>
          </>
        }
      >
        <p>{t('deleteAllStatsMessage')}</p>
      </Modal>
    </Screen>
  )
}

