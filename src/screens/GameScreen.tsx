import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  Trophy,
} from 'lucide-react'
import { useApp } from '../store/AppContext'
import type { Area, GameConfig, GameStatus, SavedGame, StatsEvent } from '../types'
import { Board } from '../components/Board'
import { Confetti, Modal } from '../components/ui'
import {
  AntimineLogo,
  FlagIcon,
  HintIcon,
  MineIcon,
  QuestionIcon,
  RetryIcon,
  TimerIcon,
  TouchIcon,
} from '../components/GameIcons'
import { SettingsIcon } from '../components/AppIcons'
import {
  cloneField,
  countCoveredSafe,
  countExplodedMines,
  countMines,
  createEmptyField,
  decodeField,
  dimAllNumbers,
  dismissMistake as dismissFieldMistake,
  encodeField,
  flagAllMines,
  formatTime,
  generateGame,
  isVictory,
  openAt,
  openNeighborsOf,
  openOrFlagNeighborsOf,
  remainingMines,
  removeMarkAt,
  revealAllEmptyAreas,
  revealRandomMine,
  runFlagAssistant,
  runNumberDimmer,
  showAllMines,
  showAllWrongFlags,
  switchMarkAt,
  toggleQuestionAt,
} from '../game/logic'
import { actionsFor } from '../game/control'
import { usePanZoom } from '../hooks/usePanZoom'
import { contrastColor, mixColor } from '../game/color'
import { playSound, startMusic, stopMusic, unlockAudio, vibrate } from '../game/feedback'
import { levelFor } from '../data/levels'
import { publicUrl } from '../assets'

interface Session {
  saveId: string
  config: GameConfig
  field: Area[]
  planted: boolean
  status: GameStatus
  duration: number
  createdAt: number
  updatedAt: number
  firstOpen: number | null
  actions: number
  errorTolerance: number
  hintsUsed: number
  minesRevealed: boolean
  openAreas: number
  lastX: number | null
  lastY: number | null
}

// Mirrors Android's EndGameDialogViewModel: each result draws from its own
// emoji pool, and tapping the illustration swaps to a different one.
type ResultDialog = 'win' | 'lose' | 'finished'

const RESULT_EMOJIS: Record<ResultDialog, readonly string[]> = {
  win: [
    '1f604',
    '1f632',
    '1f920',
    '1f61b',
    '1f62c',
    '1f600',
    '1f606',
    '1f60e',
    '1f61d',
    '1f917',
    '1f973',
    '1f44f',
    '1f6a9',
  ],
  lose: [
    '1f629',
    '1f632',
    '1f4a3',
    '1f616',
    '1f622',
    '1f61e',
    '1f978',
    '1f635',
    '1f630',
    '1f92f',
    '1f915',
    '1f4a5',
    '1f605',
  ],
  finished: ['1f62c', '1f60e', '1f6a9'],
}

function randomEmoji(kind: ResultDialog, except?: string | null): string {
  const pool = RESULT_EMOJIS[kind]
  const candidates = except ? pool.filter((codepoint) => codepoint !== except) : pool.slice()
  const list = candidates.length > 0 ? candidates : pool
  return list[Math.floor(Math.random() * list.length)]
}

function decodeSave(save: SavedGame): Area[] {
  if (!save.planted) return createEmptyField(save.config.width, save.config.height)
  if (!Array.isArray(save.field) || save.field.length !== save.config.width * save.config.height) {
    return createEmptyField(save.config.width, save.config.height)
  }
  return decodeField(save.config.width, save.config.height, save.field)
}

function toSavedGame(session: Session): SavedGame {
  const over = session.status !== 'ongoing'
  const won = session.planted && isVictory(session.field)
  const status: GameStatus = over ? (won ? 'victory' : 'defeat') : 'ongoing'
  return {
    id: session.saveId,
    difficulty: session.config.difficulty,
    config: session.config,
    seed: session.config.seed,
    field: encodeField(session.field),
    planted: session.planted,
    status,
    duration: session.duration,
    createdAt: session.createdAt,
    updatedAt: Date.now(),
    firstOpen: session.firstOpen,
    actions: session.actions,
    errorTolerance: session.errorTolerance,
    mistakes: session.field.filter((area) => area.mistake).length,
    finished: session.status !== 'ongoing',
    won,
    hintsUsed: session.hintsUsed,
  }
}

function statusFromField(field: Area[], errorTolerance: number): GameStatus {
  const complete = countCoveredSafe(field) === 0
  if (isVictory(field) && errorTolerance === 0) return 'victory'
  // Once the player has continued after a mistake, clearing the board shows
  // the "finished" dialog instead of a victory (same as Android).
  if (complete && errorTolerance > 0) return 'finished'
  if (complete || countExplodedMines(field) > errorTolerance) return 'defeat'
  return 'ongoing'
}

export function GameScreen() {
  const {
    prefs,
    updatePrefs,
    theme,
    skin,
    t,
    gameRequest,
    currentSave,
    saveCurrent,
    addFinishedGame,
    removeFinishedGame,
    showToast,
    navigate,
    beginGame,
    language,
  } = useApp()

  const review = Boolean(gameRequest?.review)
  // A save in progress wins over a stale game request: refreshing the page
  // while in a game must resume it instead of starting a fresh board.
  const initialSource = gameRequest?.save ?? currentSave
  const initialConfig: GameConfig = initialSource
    ? {
        difficulty: initialSource.difficulty,
        width: initialSource.config.width,
        height: initialSource.config.height,
        mines: initialSource.config.mines,
        seed: initialSource.seed,
      }
    : (gameRequest?.config ?? {
        difficulty: 'BEGINNER',
        width: 9,
        height: 9,
        mines: 10,
        seed: Date.now(),
      })
  const initialField = initialSource ? decodeSave(initialSource) : createEmptyField(initialConfig.width, initialConfig.height)
  const initialStatus = initialSource ? initialSource.status : 'ongoing'

  const [session, setSession] = useState<Session>(() => ({
    saveId: initialSource?.id ?? `game-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
    config: initialConfig,
    field: initialField,
    planted: initialSource?.planted ?? false,
    status: initialStatus,
    duration: initialSource?.duration ?? 0,
    createdAt: initialSource?.createdAt ?? Date.now(),
    updatedAt: Date.now(),
    firstOpen: initialSource?.firstOpen ?? null,
    actions: initialSource?.actions ?? 0,
    errorTolerance: initialSource?.errorTolerance ?? 0,
    hintsUsed: initialSource?.hintsUsed ?? 0,
    minesRevealed: false,
    openAreas: 0,
    lastX: null,
    lastY: null,
  }))
  const sessionRef = useRef(session)
  sessionRef.current = session

  const [generating, setGenerating] = useState(false)
  const generatingRef = useRef(false)
  const [dialog, setDialog] = useState<ResultDialog | null>(null)
  const [resultEmoji, setResultEmoji] = useState<string>(() => randomEmoji('finished'))
  // Android changes the emoji every time the illustration is tapped.
  const changeResultEmoji = useCallback(() => {
    setResultEmoji((current) => (dialog ? randomEmoji(dialog, current) : current))
  }, [dialog])
  const [selectedMode, setSelectedMode] = useState<'open' | 'flag' | 'question'>(prefs.switchAction)
  const [zoom, setZoom] = useState(1)
  const [viewport, setViewport] = useState({ width: 360, height: 560 })
  const [showConfetti, setShowConfetti] = useState(false)
  const [reviewReturn, setReviewReturn] = useState(false)
  const boardAreaRef = useRef<HTMLDivElement>(null)
  const completionHandled = useRef(review || initialStatus !== 'ongoing')
  const autoOpenHandled = useRef(false)
  const alive = useRef(true)

  const config = session.config
  const field = session.field

  useEffect(() => {
    alive.current = true
    return () => {
      alive.current = false
    }
  }, [])

  useEffect(() => {
    if (!gameRequest && !currentSave) {
      navigate('main')
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (prefs.music) {
      const onFirstInteraction = () => {
        unlockAudio()
        startMusic(prefs.music)
        window.removeEventListener('pointerdown', onFirstInteraction)
      }
      window.addEventListener('pointerdown', onFirstInteraction, { once: true })
      return () => window.removeEventListener('pointerdown', onFirstInteraction)
    }
    stopMusic()
    return undefined
  }, [prefs.music])

  useEffect(() => {
    const element = boardAreaRef.current
    if (!element) return
    const update = () => {
      setViewport({
        width: element.clientWidth || window.innerWidth,
        height: element.clientHeight || window.innerHeight - 120,
      })
    }
    update()
    const observer = new ResizeObserver(update)
    observer.observe(element)
    window.addEventListener('resize', update)
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', update)
    }
  }, [])

  useEffect(() => {
    if (review || session.status !== 'ongoing' || !session.planted) return undefined
    const timer = window.setInterval(() => {
      setSession((previous) =>
        previous.status === 'ongoing' ? { ...previous, duration: previous.duration + 1 } : previous,
      )
    }, 1000)
    return () => window.clearInterval(timer)
  }, [review, session.status, session.planted])

  // Persist after every game action (open/flag/chord/hint/first move) so
  // progress is kept up to date instead of waiting for a debounce timer.
  useEffect(() => {
    if (review || session.status !== 'ongoing') return
    saveCurrent(toSavedGame(sessionRef.current))
  }, [
    review,
    saveCurrent,
    session.field,
    session.status,
    session.duration,
    session.planted,
    session.actions,
    session.errorTolerance,
    session.hintsUsed,
  ])

  useEffect(() => {
    if (review) return
    if (session.status === 'ongoing') {
      completionHandled.current = false
      return
    }
    if (completionHandled.current) return
    completionHandled.current = true
    const finished = sessionRef.current
    const victory = finished.status === 'victory'
    const clearedBoard = isVictory(finished.field)
    const createdEvent: StatsEvent = {
      id: `${finished.saveId}-${Date.now()}`,
      gameId: finished.saveId,
      difficulty: finished.config.difficulty,
      width: finished.config.width,
      height: finished.config.height,
      mines: countMines(finished.field),
      duration: finished.duration,
      openAreas: finished.openAreas,
      victory: clearedBoard,
      createdAt: Date.now(),
    }
    const saved = toSavedGame(finished)
    addFinishedGame(saved, createdEvent)
    saveCurrent(null)
    const progressiveMode = finished.config.difficulty === 'STANDARD' || finished.config.difficulty === 'FIXED_SIZE'
    if (progressiveMode) {
      updatePrefs({ progressive: Math.max(0, prefs.progressive + (victory ? 1 : -1)) })
    }
    if (victory) {
      const reward = Math.min(100, prefs.hints + 1)
      updatePrefs({ hints: reward })
      playSound('win', prefs.sound)
      vibrate(prefs.haptic, prefs.hapticLevel, [20, 60, 20, 60, 40])
      setShowConfetti(true)
      window.setTimeout(() => setShowConfetti(false), 6500)
    } else {
      playSound(finished.status === 'defeat' ? 'lose' : 'mine', prefs.sound)
      vibrate(prefs.haptic, prefs.hapticLevel, [30, 50, 80])
    }
    if (prefs.showWindows) {
      const kind: ResultDialog =
        finished.status === 'victory' ? 'win' : finished.status === 'defeat' ? 'lose' : 'finished'
      const timer = window.setTimeout(() => {
        setDialog(kind)
        setResultEmoji(randomEmoji(kind))
      }, victory ? 900 : 550)
      return () => window.clearTimeout(timer)
    }
    showToast(victory ? t('youWon') : finished.status === 'finished' ? t('youFinished') : t('youLost'))
    return undefined
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session.status])

  const applyAssists = useCallback(
    (nextField: Area[]) => {
      let result = nextField
      if (prefs.flagAssistant) {
        result = runFlagAssistant(result)
      }
      result = runNumberDimmer(result, prefs.dimNumbers)
      return result
    },
    [prefs.flagAssistant, prefs.dimNumbers],
  )

  const finishField = useCallback((nextField: Area[], status: GameStatus): Area[] => {
    if (status === 'victory') {
      return dimAllNumbers(showAllWrongFlags(flagAllMines(revealAllEmptyAreas(nextField))))
    }
    // Matches Android: mines stay hidden after a defeat/finished game until
    // the player closes the result dialog. Continue keeps them hidden too.
    return nextField
  }, [])

  const commitField = useCallback(
    (nextField: Area[], extra?: Partial<Session>) => {
      setSession((previous) => {
        const errorTolerance = extra?.errorTolerance ?? previous.errorTolerance
        const status = extra?.status ?? statusFromField(nextField, errorTolerance)
        const exploded = countExplodedMines(nextField)
        const finalField = status === 'ongoing' ? nextField : finishField(nextField, status)
        return {
          ...previous,
          ...extra,
          field: finalField,
          status,
          planted: true,
          openAreas: status === 'ongoing' ? previous.openAreas : Math.max(previous.openAreas, exploded),
          updatedAt: Date.now(),
        }
      })
    },
    [finishField],
  )

  const beginFirstAction = useCallback(
    (targetId: number) => {
      if (generatingRef.current) return
      generatingRef.current = true
      setGenerating(true)
      unlockAudio()
      window.setTimeout(() => {
        if (!alive.current) {
          generatingRef.current = false
          return
        }
        const generated = generateGame(config, targetId, prefs.noGuess)
        if (!alive.current) {
          generatingRef.current = false
          return
        }
        if (!generated.solvable && prefs.noGuess) {
          showToast(t('noGuessesWarning'))
        }
        let nextField = generated.field
        const opened = openAt(nextField, targetId, false, true)
        nextField = opened.field
        nextField = applyAssists(nextField)
        const status = statusFromField(nextField, sessionRef.current.errorTolerance)
        const target = nextField[targetId]
        setSession((previous) => ({
          ...previous,
          field: status === 'ongoing' ? nextField : finishField(nextField, status),
          planted: true,
          firstOpen: targetId,
          status,
          actions: previous.actions + 1,
          openAreas: status === 'ongoing' ? 0 : Math.max(0, countExplodedMines(nextField)),
          lastX: target?.x ?? null,
          lastY: target?.y ?? null,
          updatedAt: Date.now(),
        }))
        playSound(opened.exploded ? 'mine' : 'open', prefs.sound)
        generatingRef.current = false
        setGenerating(false)
      }, 30)
    },
    [applyAssists, config, finishField, prefs.noGuess, prefs.sound, showToast, t],
  )

  // Retry from the history list should reproduce the original first move,
  // like Android's retryGame(save) which replays save.firstOpen.
  useEffect(() => {
    if (autoOpenHandled.current || review) return
    const index = gameRequest?.autoOpen
    if (index == null) return
    if (sessionRef.current.planted || sessionRef.current.status !== 'ongoing') return
    autoOpenHandled.current = true
    beginFirstAction(index)
  }, [beginFirstAction, gameRequest, review])

  const performAction = useCallback(
    (id: number, kind: 'single' | 'long' | 'double') => {
      const current = sessionRef.current
      if (review || generatingRef.current || current.status !== 'ongoing') return
      const target = current.field[id]
      if (!target) return
      if (!current.planted) {
        if (target.covered) beginFirstAction(id)
        return
      }
      const action = actionsFor(prefs.controlStyle, target)[kind]
      if (!action) return

      let nextField = cloneField(current.field)
      let sound: 'open' | 'mine' | 'flag' | 'chord' | null = null
      let newActions = current.actions
      const individual = prefs.controlStyle === 'SwitchMarkOpen'

      const openTarget = (targetId: number) => {
        const result = openAt(nextField, targetId, false, true)
        nextField = result.field
        sound = result.exploded ? 'mine' : 'open'
        newActions += 1
      }

      switch (action) {
        case 'open': {
          if (target.mark !== 'none' && target.mark !== 'purposefulNone') {
            nextField = removeMarkAt(nextField, id)
            sound = 'flag'
          } else {
            openTarget(id)
          }
          break
        }
        case 'switchMark': {
          const before = nextField[id].mark
          nextField = switchMarkAt(nextField, id, prefs.useQuestionMark, individual)
          if (nextField[id].mark !== before) {
            sound = 'flag'
            newActions += 1
          }
          break
        }
        case 'openOrMark': {
          if (selectedMode === 'flag') {
            const before = nextField[id].mark
            nextField = switchMarkAt(nextField, id, false, true)
            if (nextField[id].mark !== before) {
              sound = 'flag'
              newActions += 1
            }
          } else if (selectedMode === 'question') {
            const before = nextField[id].mark
            nextField = toggleQuestionAt(nextField, id)
            if (nextField[id].mark !== before) {
              sound = 'flag'
              newActions += 1
            }
          } else if (target.mark !== 'none' && target.mark !== 'purposefulNone') {
            nextField = removeMarkAt(nextField, id)
            sound = 'flag'
          } else {
            openTarget(id)
          }
          break
        }
        case 'openNeighbors': {
          if (prefs.allowTapOnNumbers) {
            const result = prefs.letNumbersAutoFlag
              ? openOrFlagNeighborsOf(nextField, id)
              : openNeighborsOf(nextField, id)
            nextField = result.field
            sound = result.exploded ? 'mine' : 'chord'
            newActions += 1
          }
          break
        }
        case 'question':
        default:
          break
      }

      if (!sound) return
      nextField = applyAssists(nextField)
      const status = statusFromField(nextField, current.errorTolerance)
      const finalField = status === 'ongoing' ? nextField : finishField(nextField, status)
      const newOpenAreas = status === 'ongoing' ? current.openAreas : Math.max(current.openAreas, countExplodedMines(nextField))
      setSession((previous) => ({
        ...previous,
        field: finalField,
        status,
        actions: newActions,
        openAreas: newOpenAreas,
        lastX: target.x,
        lastY: target.y,
        updatedAt: Date.now(),
      }))
      if (sound) playSound(sound, prefs.sound)
      if (status === 'defeat') {
        vibrate(prefs.haptic, prefs.hapticLevel, [40, 60, 120])
      }
    },
    [
      applyAssists,
      beginFirstAction,
      finishField,
      prefs.allowTapOnNumbers,
      prefs.controlStyle,
      prefs.haptic,
      prefs.hapticLevel,
      prefs.letNumbersAutoFlag,
      prefs.sound,
      prefs.useQuestionMark,
      review,
      selectedMode,
    ],
  )

  const handleFeedback = useCallback(
    (kind: 'press' | 'long') => {
      if (kind === 'press') {
        vibrate(prefs.haptic, prefs.hapticLevel, 10)
      } else {
        vibrate(prefs.haptic, prefs.hapticLevel, 30)
        playSound('click', prefs.sound)
      }
    },
    [prefs.haptic, prefs.hapticLevel, prefs.sound],
  )

  const useHint = useCallback(() => {
    const current = sessionRef.current
    if (review || current.status !== 'ongoing') return
    if (!current.planted) {
      showToast(t('openFirst'))
      return
    }
    if (prefs.hints <= 0) {
      showToast(t('noHints'))
      return
    }
    const result = revealRandomMine(current.field, current.lastX, current.lastY)
    if (result.id === null) {
      showToast(t('impossible'))
      return
    }
    setSession((previous) => ({
      ...previous,
      field: result.field,
      hintsUsed: previous.hintsUsed + 1,
      updatedAt: Date.now(),
    }))
    updatePrefs({ hints: Math.max(0, prefs.hints - 1) })
    playSound('hint', prefs.sound)
    showToast(t('mineRevealed'))
  }, [prefs.hints, prefs.sound, review, showToast, t, updatePrefs])

  const selectSwitchMode = useCallback((next: 'open' | 'flag' | 'question') => {
    setSelectedMode(next)
    if (next !== 'question') {
      updatePrefs({ switchAction: next })
    }
    playSound('click', prefs.sound)
  }, [prefs.sound, updatePrefs])

  const handleBack = useCallback(() => {
    // The debounced save may not have fired yet when leaving immediately.
    if (!review && sessionRef.current.status === 'ongoing' && sessionRef.current.planted) {
      saveCurrent(toSavedGame(sessionRef.current))
    }
    navigate(review ? 'history' : 'main')
  }, [navigate, review, saveCurrent])

  const continueAfterLoss = useCallback(() => {
    const current = sessionRef.current
    completionHandled.current = false
    setDialog(null)
    removeFinishedGame(current.saveId)
    setSession((previous) => ({
      ...previous,
      status: 'ongoing',
      field: dismissFieldMistake(previous.field),
      errorTolerance: previous.errorTolerance + 1,
      openAreas: 0,
      updatedAt: Date.now(),
    }))
    playSound('click', prefs.sound)
  }, [prefs.sound, removeFinishedGame])

  const restart = useCallback(() => {
    setDialog(null)
    const level =
      config.difficulty === 'STANDARD' || config.difficulty === 'FIXED_SIZE'
        ? levelFor(config.difficulty, prefs.progressive)
        : {}
    const nextConfig: GameConfig = {
      ...config,
      ...level,
      seed: Math.floor(Math.random() * 2 ** 31),
    }
    const now = Date.now()
    completionHandled.current = false
    autoOpenHandled.current = false
    setZoom(1)
    // beginGame keeps the same route, so reset the mounted session directly.
    setSession({
      saveId: `game-${now}-${Math.floor(Math.random() * 10000)}`,
      config: nextConfig,
      field: createEmptyField(nextConfig.width, nextConfig.height),
      planted: false,
      status: 'ongoing',
      duration: 0,
      createdAt: now,
      updatedAt: now,
      firstOpen: null,
      actions: 0,
      errorTolerance: 0,
      hintsUsed: 0,
      minesRevealed: false,
      openAreas: 0,
      lastX: null,
      lastY: null,
    })
    beginGame(nextConfig)
  }, [beginGame, config, prefs.progressive])

  const revealFinishedMines = useCallback(() => {
    setSession((previous) => {
      if (previous.status !== 'defeat' && previous.status !== 'finished') return previous
      return {
        ...previous,
        field: showAllWrongFlags(showAllMines(previous.field)),
        minesRevealed: true,
        updatedAt: Date.now(),
      }
    })
  }, [])

  const closeResultDialog = useCallback(() => {
    revealFinishedMines()
    setDialog(null)
  }, [revealFinishedMines])

  const baseCell = useMemo(() => {
    const width = Math.max(100, viewport.width - 16)
    const height = Math.max(100, viewport.height - 20)
    return Math.min(width / config.width, height / config.height)
  }, [config.height, config.width, viewport.height, viewport.width])

  const cellSize = useMemo(() => {
    const value = baseCell * zoom
    if (value < 3) return 3
    return Math.min(140, value)
  }, [baseCell, zoom])

  const { pan, gestureBlocked, handlers: panZoomHandlers } = usePanZoom({
    areaRef: boardAreaRef,
    zoom,
    setZoom,
    boardWidth: config.width * baseCell,
    boardHeight: config.height * baseCell,
  })

  const mines = session.planted ? Math.max(0, remainingMines(field)) : config.mines
  const canContinue =
    session.status === 'defeat' &&
    !session.minesRevealed &&
    countCoveredSafe(field) > 0 &&
    remainingMines(field) > 1
  const bannerContinue = canContinue && prefs.showWindows
  const showTutorial = session.status === 'defeat' && session.actions <= 2
  const completed = session.status !== 'ongoing'
  const difficultyKey = `difficulty_${config.difficulty}`
  const boardBackground = skin.forceBackground ?? theme.palette.background
  const boardForeground = contrastColor(boardBackground)
  const barBackground = mixColor(boardBackground, boardForeground === '#ffffff' ? '#000000' : '#ffffff', 0.35)

  const resultIllustration = (
    <button
      type="button"
      className="modal__illustration-button"
      onClick={changeResultEmoji}
      aria-label={t('changeEmoji')}
    >
      <img src={publicUrl(`emoji/${resultEmoji}.png`)} alt="" />
    </button>
  )

  return (
    <div
      className="screen game-screen"
      style={
        {
          background: boardBackground,
          color: boardForeground,
          '--game-fg': boardForeground,
          '--game-bar': barBackground,
        } as React.CSSProperties
      }
    >
      <header className="game-bar">
        <div className="game-bar__side">
          <button type="button" className="icon-button" onClick={handleBack} aria-label={t('back')}>
            <svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true">
              <path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z" fill="currentColor" />
            </svg>
          </button>
        </div>
        <div className="game-hud">
          {prefs.showTimer ? (
            <span className="game-hud__item">
              <TimerIcon size={24} color="currentColor" />
              <span className="game-hud__value">{formatTime(session.duration)}</span>
            </span>
          ) : null}
          <span className="game-hud__item">
            <MineIcon size={20} color="currentColor" />
            <span className="game-hud__value">{mines}</span>
          </span>
        </div>
        <div className="game-bar__side game-bar__side--end">
          {!completed && !review && prefs.useHint ? (
            <button type="button" className="hint-button" onClick={useHint} aria-label={t('help')}>
              <span className="hint-button__count">{prefs.hints}</span>
              <HintIcon size={24} color="currentColor" />
            </button>
          ) : !review ? (
            <button
              type="button"
              className="icon-button"
              onClick={restart}
              aria-label={t('restartGame')}
              title={t('restartGame')}
            >
              <RetryIcon size={24} color="currentColor" />
            </button>
          ) : null}
        </div>
      </header>

      {review ? (
        <div className="review-banner">
          <span className={`review-banner__icon review-banner__icon--${session.status}`}>
            {session.status === 'victory' ? <Trophy size={20} /> : <MineIcon size={20} />}
          </span>
          <span>
            <strong>
              {session.status === 'victory'
                ? t('victory')
                : session.status === 'finished'
                  ? t('finished')
                  : t('defeat')}
            </strong>
            <span className="review-banner__meta">
              {t('level')}: {t(`difficulty_${config.difficulty}`)} · {formatTime(session.duration)}
            </span>
          </span>
          <button type="button" className="text-button" onClick={() => navigate('history')}>
            {t('close')}
          </button>
        </div>
      ) : null}

      <div className="game-board-area" ref={boardAreaRef} {...panZoomHandlers}>
        <div
          className="board-wrap"
          style={{ transform: `translate3d(${pan.x}px, ${pan.y}px, 0)` }}
        >
          <Board
            field={field}
            width={config.width}
            height={config.height}
            cellSize={cellSize}
            theme={theme}
            skin={skin}
            controlStyle={prefs.controlStyle}
            longPressMs={prefs.longPress}
            doubleClickMs={prefs.doubleClick}
            interactive={!review && session.status === 'ongoing' && !generating}
            highlightUnsolved={prefs.highlightUnsolved}
            gestureBlockedRef={gestureBlocked}
            onAction={performAction}
            onFeedback={handleFeedback}
          />
        </div>
        {generating ? (
          <div className="board-loading" role="status">
            <span className="spinner" />
            <span>{t('creatingGame')}</span>
          </div>
        ) : null}
        {!review && !session.planted && !generating ? (
          <div className="tap-to-begin" role="status">
            {t('tapToBegin')}
          </div>
        ) : null}
      </div>

      {!review && !completed && prefs.controlStyle === 'SwitchMarkOpen' ? (
        <div className="switch-control" role="group" aria-label={t('switchControlDesc')}>
          {prefs.useQuestionMark ? (
            <button
              type="button"
              className={`switch-control__button${selectedMode === 'question' ? ' is-selected' : ''}`}
              onClick={() => selectSwitchMode('question')}
              aria-label={t('question')}
            >
              <QuestionIcon size={24} color="currentColor" />
            </button>
          ) : null}
          <button
            type="button"
            className={`switch-control__button${selectedMode === 'flag' ? ' is-selected' : ''}`}
            onClick={() => selectSwitchMode('flag')}
            aria-label={t('flag')}
          >
            <FlagIcon size={24} color="currentColor" />
          </button>
          <button
            type="button"
            className={`switch-control__button${selectedMode === 'open' ? ' is-selected' : ''}`}
            onClick={() => selectSwitchMode('open')}
            aria-label={t('open')}
          >
            <TouchIcon size={24} color="currentColor" />
          </button>
        </div>
      ) : null}

      {!review && completed && dialog === null ? (
        <div className="result-banner">
          <span className={`result-banner__icon result-banner__icon--${session.status}`}>
            {session.status === 'victory' ? <Trophy size={20} /> : <MineIcon size={20} />}
          </span>
          <span className="result-banner__text">
            <strong>
              {session.status === 'victory'
                ? t('youWon')
                : session.status === 'finished'
                  ? t('youFinished')
                  : t('youLost')}
            </strong>
            <span>{t('genericWin', { 1: countMines(field), 2: session.duration })}</span>
          </span>
          {bannerContinue ? (
            <button type="button" className="text-button" onClick={continueAfterLoss}>
              {t('continue')}
            </button>
          ) : (
            <button type="button" className="text-button" onClick={restart}>
              {t('playAgain')}
            </button>
          )}
        </div>
      ) : null}

      {showConfetti ? <Confetti /> : null}

      <Modal
        open={dialog === 'win'}
        title={t('youWon')}
        variant="result"
        illustration={resultIllustration}
        leadingAction={
          <button
            type="button"
            className="icon-button icon-button--small"
            onClick={() => {
              setDialog(null)
              navigate('settings')
            }}
            aria-label={t('settings')}
          >
            <SettingsIcon size={20} />
          </button>
        }
        onClose={closeResultDialog}
        actions={
          <>
            <button type="button" className="result-button result-button--filled" onClick={restart}>
              {t('newGame')}
            </button>
            <button
              type="button"
              className="result-button result-button--text"
              onClick={() => {
                setDialog(null)
                navigate('stats')
              }}
            >
              {t('statistics')}
            </button>
          </>
        }
      >
        <p>{t('genericWin', { 1: countMines(field), 2: session.duration })}</p>
      </Modal>

      <Modal
        open={dialog === 'lose'}
        title={t('youLost')}
        variant="result"
        illustration={resultIllustration}
        leadingAction={
          <button
            type="button"
            className="icon-button icon-button--small"
            onClick={() => {
              setDialog(null)
              navigate('settings')
            }}
            aria-label={t('settings')}
          >
            <SettingsIcon size={20} />
          </button>
        }
        onClose={closeResultDialog}
        actions={
          <>
            {canContinue && !showTutorial ? (
              <button type="button" className="result-button result-button--filled" onClick={continueAfterLoss}>
                {t('continue')}
              </button>
            ) : null}
            <button type="button" className="result-button result-button--text" onClick={restart}>
              {t('newGame')}
            </button>
            {showTutorial ? (
              <button
                type="button"
                className="result-button result-button--text"
                onClick={() => {
                  setDialog(null)
                  navigate('tutorial')
                }}
              >
                {t('tutorial')}
              </button>
            ) : null}
          </>
        }
      >
        <p>{t('genericGameOver')}</p>
      </Modal>

      <Modal
        open={dialog === 'finished'}
        title={t('youFinished')}
        variant="result"
        illustration={resultIllustration}
        leadingAction={
          <button
            type="button"
            className="icon-button icon-button--small"
            onClick={() => {
              setDialog(null)
              navigate('settings')
            }}
            aria-label={t('settings')}
          >
            <SettingsIcon size={20} />
          </button>
        }
        onClose={closeResultDialog}
        actions={
          <>
            <button type="button" className="result-button result-button--filled" onClick={restart}>
              {t('newGame')}
            </button>
            <button
              type="button"
              className="result-button result-button--text"
              onClick={() => {
                setDialog(null)
                navigate('stats')
              }}
            >
              {t('statistics')}
            </button>
          </>
        }
      >
        <p>{t('newGameRequest')}</p>
      </Modal>

    </div>
  )
}
