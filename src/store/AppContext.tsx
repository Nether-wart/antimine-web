import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import type {
  AppTheme,
  GameConfig,
  Preferences,
  RouteName,
  SavedGame,
  StatsEvent,
  ToastMessage,
} from '../types'
import { createThemes } from '../data/themes'
import { getSkin } from '../data/skins'
import { translate, type Language } from '../data/i18n'

const PREFS_KEY = 'antimine.prefs.v1'
const SAVE_KEY = 'antimine.save.v1'
const HISTORY_KEY = 'antimine.history.v1'
const STATS_KEY = 'antimine.stats.v1'
const REQUEST_KEY = 'antimine.request.v1'

export const DEFAULT_PREFERENCES: Preferences = {
  themeId: 0,
  skinId: 0,
  controlStyle: 'SwitchMarkOpen',
  switchAction: 'open',
  useQuestionMark: false,
  flagAssistant: true,
  dimNumbers: true,
  showTimer: true,
  noGuess: true,
  allowTapOnNumbers: true,
  letNumbersAutoFlag: true,
  haptic: true,
  hapticLevel: 100,
  sound: true,
  music: true,
  showWindows: true,
  openOnGame: false,
  immersive: false,
  touchSensitivity: 5,
  longPress: 500,
  doubleClick: 250,
  useHint: true,
  highlightUnsolved: false,
  language: typeof navigator !== 'undefined' && navigator.language.toLowerCase().startsWith('zh') ? 'zh' : 'en',
  hints: 5,
  progressive: 0,
  tutorialSeen: false,
}

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return fallback
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

function writeJson(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Storage quota can be tight with large boards. Drop the oldest history.
    try {
      const history = readJson<SavedGame[]>(HISTORY_KEY, [])
      localStorage.setItem(HISTORY_KEY, JSON.stringify(history.slice(0, Math.max(1, history.length - 2))))
    } catch {
      // Ignore storage failures; the game still works in-memory.
    }
  }
}

export interface GameRequest {
  config?: GameConfig
  save?: SavedGame
  review?: boolean
  /** Cell index to open automatically, used by Retry from the history list. */
  autoOpen?: number
}

interface AppContextValue {
  prefs: Preferences
  updatePrefs: (patch: Partial<Preferences>) => void
  resetPrefs: () => void
  themes: AppTheme[]
  theme: AppTheme
  skin: ReturnType<typeof getSkin>
  systemDark: boolean
  currentSave: SavedGame | null
  history: SavedGame[]
  stats: StatsEvent[]
  saveCurrent: (save: SavedGame | null) => void
  addFinishedGame: (save: SavedGame, event: StatsEvent) => void
  removeFinishedGame: (id: string) => void
  deleteAllStats: () => void
  deleteAllHistory: () => void
  deleteHistoryGame: (id: string) => void
  addStats: (event: StatsEvent) => void
  removeLastStats: (gameId?: string) => void
  gameRequest: GameRequest | null
  beginGame: (config: GameConfig, autoOpen?: number) => void
  continueGame: () => void
  reviewGame: (save: SavedGame) => void
  clearGameRequest: () => void
  route: RouteName
  navigate: (route: RouteName) => void
  t: (key: string, vars?: Record<string, string | number>) => string
  toasts: ToastMessage[]
  showToast: (text: string, action?: ToastMessage['action']) => void
  dismissToast: (id: number) => void
  language: Language
}

const AppContext = createContext<AppContextValue | null>(null)

export function useApp(): AppContextValue {
  const value = useContext(AppContext)
  if (!value) throw new Error('useApp must be used inside AppProvider')
  return value
}

function parseRoute(): RouteName {
  const path = window.location.hash.replace(/^#\/?/, '').split('?')[0]
  const known: RouteName[] = [
    'main',
    'game',
    'themes',
    'controls',
    'settings',
    'stats',
    'history',
    'tutorial',
    'language',
    'about',
  ]
  return (known.includes(path as RouteName) ? path : 'main') as RouteName
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [prefs, setPrefs] = useState<Preferences>(() => ({
    ...DEFAULT_PREFERENCES,
    ...readJson<Partial<Preferences>>(PREFS_KEY, {}),
  }))
  const [currentSave, setCurrentSave] = useState<SavedGame | null>(() => readJson<SavedGame | null>(SAVE_KEY, null))
  const [history, setHistory] = useState<SavedGame[]>(() => readJson<SavedGame[]>(HISTORY_KEY, []))
  const [stats, setStats] = useState<StatsEvent[]>(() => readJson<StatsEvent[]>(STATS_KEY, []))
  const [route, setRoute] = useState<RouteName>(() => parseRoute())
  const [gameRequest, setGameRequest] = useState<GameRequest | null>(() =>
    readJson<GameRequest | null>(REQUEST_KEY, null),
  )
  const [toasts, setToasts] = useState<ToastMessage[]>([])
  const toastId = useRef(0)
  const systemDarkQuery = useRef<MediaQueryList | null>(null)
  const [systemDark, setSystemDark] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.matchMedia('(prefers-color-scheme: dark)').matches : true,
  )
  const initialized = useRef(false)

  useEffect(() => {
    const query = window.matchMedia('(prefers-color-scheme: dark)')
    systemDarkQuery.current = query
    const onChange = (event: MediaQueryListEvent) => setSystemDark(event.matches)
    setSystemDark(query.matches)
    query.addEventListener('change', onChange)
    return () => query.removeEventListener('change', onChange)
  }, [])

  useEffect(() => {
    const onHash = () => setRoute(parseRoute())
    window.addEventListener('hashchange', onHash)
    if (!window.location.hash) {
      window.location.hash = '#/main'
    }
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  useEffect(() => {
    writeJson(PREFS_KEY, prefs)
  }, [prefs])

  useEffect(() => {
    writeJson(SAVE_KEY, currentSave)
  }, [currentSave])

  useEffect(() => {
    writeJson(HISTORY_KEY, history.slice(0, 16))
  }, [history])

  useEffect(() => {
    writeJson(STATS_KEY, stats.slice(0, 500))
  }, [stats])

  useEffect(() => {
    writeJson(REQUEST_KEY, gameRequest)
  }, [gameRequest])

  const themes = useMemo(() => createThemes(systemDark), [systemDark])
  const theme = useMemo(() => themes.find((entry) => entry.id === prefs.themeId) ?? themes[0], [themes, prefs.themeId])
  const skin = useMemo(() => getSkin(prefs.skinId), [prefs.skinId])

  const navigate = useCallback((next: RouteName) => {
    if (window.location.hash !== `#/${next}`) {
      window.location.hash = `#/${next}`
    }
    setRoute(next)
  }, [])

  const updatePrefs = useCallback((patch: Partial<Preferences>) => {
    setPrefs((previous) => ({ ...previous, ...patch }))
  }, [])

  const resetPrefs = useCallback(() => {
    setPrefs({ ...DEFAULT_PREFERENCES })
  }, [])

  const showToast = useCallback((text: string, action?: ToastMessage['action']) => {
    toastId.current += 1
    const id = toastId.current
    setToasts((previous) => [...previous.slice(-2), { id, text, action }])
    window.setTimeout(() => {
      setToasts((previous) => previous.filter((toast) => toast.id !== id))
    }, action ? 6500 : 3200)
  }, [])

  const dismissToast = useCallback((id: number) => {
    setToasts((previous) => previous.filter((toast) => toast.id !== id))
  }, [])

  const saveCurrent = useCallback((save: SavedGame | null) => setCurrentSave(save), [])

  const addFinishedGame = useCallback((save: SavedGame, event: StatsEvent) => {
    setHistory((previous) => [save, ...previous.filter((entry) => entry.id !== save.id)].slice(0, 16))
    setStats((previous) => [event, ...previous.filter((entry) => entry.gameId !== event.gameId)].slice(0, 500))
    setCurrentSave(null)
  }, [])

  const removeFinishedGame = useCallback((id: string) => {
    setHistory((previous) => previous.filter((entry) => entry.id !== id))
    setStats((previous) => previous.filter((entry) => entry.gameId !== id))
  }, [])

  const deleteAllStats = useCallback(() => setStats([]), [])
  const deleteAllHistory = useCallback(() => {
    setHistory([])
  }, [])
  const deleteHistoryGame = useCallback((id: string) => {
    setHistory((previous) => previous.filter((entry) => entry.id !== id))
    setStats((previous) => previous.filter((entry) => entry.gameId !== id))
  }, [])
  const addStats = useCallback((event: StatsEvent) => {
    setStats((previous) => [event, ...previous.filter((entry) => entry.gameId !== event.gameId)].slice(0, 500))
  }, [])
  const removeLastStats = useCallback((gameId?: string) => {
    setStats((previous) => (gameId ? previous.filter((entry) => entry.gameId !== gameId) : previous.slice(1)))
  }, [])

  const beginGame = useCallback(
    (config: GameConfig, autoOpen?: number) => {
      setGameRequest({ config, autoOpen })
      setCurrentSave(null)
      navigate('game')
    },
    [navigate],
  )

  const continueGame = useCallback(() => {
    if (currentSave) {
      setGameRequest({ save: currentSave })
      navigate('game')
    }
  }, [currentSave, navigate])

  const reviewGame = useCallback(
    (save: SavedGame) => {
      setGameRequest({ save, review: true })
      navigate('game')
    },
    [navigate],
  )

  const clearGameRequest = useCallback(() => setGameRequest(null), [])

  const language = prefs.language as Language
  const t = useCallback(
    (key: string, vars?: Record<string, string | number>) => translate(language, key, vars),
    [language],
  )

  useEffect(() => {
    if (initialized.current) return
    initialized.current = true
    if (prefs.openOnGame && currentSave && currentSave.status === 'ongoing' && route === 'main') {
      setGameRequest({ save: currentSave })
      navigate('game')
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const value: AppContextValue = {
    prefs,
    updatePrefs,
    resetPrefs,
    themes,
    theme,
    skin,
    systemDark,
    currentSave,
    history,
    stats,
    saveCurrent,
    addFinishedGame,
    removeFinishedGame,
    deleteAllStats,
    deleteAllHistory,
    deleteHistoryGame,
    addStats,
    removeLastStats,
    gameRequest,
    beginGame,
    continueGame,
    reviewGame,
    clearGameRequest,
    route,
    navigate,
    t,
    toasts,
    showToast,
    dismissToast,
    language,
  }

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}
