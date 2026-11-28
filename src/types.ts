export type Mark = 'none' | 'flag' | 'question' | 'purposefulNone'

export type DifficultyId =
  | 'STANDARD'
  | 'BEGINNER'
  | 'INTERMEDIATE'
  | 'EXPERT'
  | 'MASTER'
  | 'LEGEND'
  | 'FIXED_SIZE'
  | 'CUSTOM'

export type ControlStyle =
  | 'Standard'
  | 'FastFlag'
  | 'DoubleClick'
  | 'DoubleClickInverted'
  | 'SwitchMarkOpen'

export type GameStatus = 'ongoing' | 'victory' | 'defeat' | 'finished'

export interface Minefield {
  width: number
  height: number
  mines: number
}

export interface Area {
  id: number
  x: number
  y: number
  minesAround: number
  hasMine: boolean
  mistake: boolean
  covered: boolean
  mark: Mark
  revealed: boolean
  dimNumber: boolean
  neighbors: number[]
}

export interface AreaPalette {
  accent: string
  background: string
  covered: string
  coveredOdd: string
  uncovered: string
  uncoveredOdd: string
  numbers: [string, string, string, string, string, string, string, string]
  highlight: string
  focus: string
}

export interface UiPalette {
  primary: string
  onPrimary: string
  primaryContainer: string
  onPrimaryContainer: string
  tertiary: string
  background: string
  onBackground: string
  surface: string
  onSurface: string
  surfaceVariant: string
  onSurfaceVariant: string
  outline: string
}

export interface AppTheme {
  id: number
  name: string
  system?: boolean
  isDark: boolean
  palette: AreaPalette
  ui: UiPalette
}

export interface AppSkin {
  id: number
  name: string
  thumb: string
  canTint: boolean
  joinAreas: boolean
  backgroundOnAll: boolean
  openTile?: 'rounded' | 'square' | 'octagon' | 'none'
  forceBackground?: string
  darkTexture?: boolean
  style: 'standard' | 'classic' | 'square' | 'square2' | 'square3' | 'glass' | 'stone' | 'stone2' | 'oldschool' | 'oldschool2'
}

export interface Preferences {
  themeId: number
  skinId: number
  controlStyle: ControlStyle
  switchAction: 'open' | 'flag'
  useQuestionMark: boolean
  flagAssistant: boolean
  dimNumbers: boolean
  showTimer: boolean
  noGuess: boolean
  allowTapOnNumbers: boolean
  letNumbersAutoFlag: boolean
  haptic: boolean
  hapticLevel: number
  sound: boolean
  music: boolean
  showWindows: boolean
  openOnGame: boolean
  immersive: boolean
  touchSensitivity: number
  longPress: number
  doubleClick: number
  useHint: boolean
  highlightUnsolved: boolean
  language: 'en' | 'zh'
  hints: number
  progressive: number
  tutorialSeen: boolean
}

export interface SavedGame {
  id: string
  difficulty: DifficultyId
  config: Minefield
  seed: number
  field: number[]
  planted: boolean
  status: GameStatus
  duration: number
  createdAt: number
  updatedAt: number
  firstOpen: number | null
  actions: number
  errorTolerance: number
  mistakes: number
  finished: boolean
  won: boolean
  hintsUsed: number
}

export interface StatsEvent {
  id: string
  gameId: string
  difficulty: DifficultyId
  width: number
  height: number
  mines: number
  duration: number
  openAreas: number
  victory: boolean
  createdAt: number
}

export interface GameConfig {
  difficulty: DifficultyId
  width: number
  height: number
  mines: number
  seed: number
}

export interface ToastMessage {
  id: number
  text: string
  action?: { label: string; run: () => void }
}

export type RouteName =
  | 'main'
  | 'game'
  | 'themes'
  | 'controls'
  | 'settings'
  | 'stats'
  | 'history'
  | 'tutorial'
  | 'language'
  | 'about'
