import type { DifficultyId, GameConfig, Minefield } from '../types'

export interface LevelDefinition {
  id: DifficultyId
  labelKey: string
  width: number
  height: number
  mines: number
  icon?: string
}

export const FIXED_LEVELS: LevelDefinition[] = [
  { id: 'BEGINNER', labelKey: 'beginner', width: 9, height: 9, mines: 10 },
  { id: 'INTERMEDIATE', labelKey: 'intermediate', width: 16, height: 16, mines: 40 },
  { id: 'EXPERT', labelKey: 'expert', width: 24, height: 24, mines: 99 },
  { id: 'MASTER', labelKey: 'master', width: 50, height: 50, mines: 450 },
  { id: 'LEGEND', labelKey: 'legend', width: 100, height: 100, mines: 2000 },
]

export const DEFAULT_STANDARD: Minefield = { width: 9, height: 15, mines: 24 }

/**
 * Same idea as MinefieldRepositoryImpl.baseStandardSize: derive a board
 * from the available viewport. The web layout is a little more generous
 * than the Android one, so we clamp it to keep the board pleasant.
 */
export function progressiveMinefield(progressive = 0): Minefield {
  const availableWidth = Math.max(280, Math.min(window.innerWidth, 720) - 32)
  const availableHeight = Math.max(380, window.innerHeight - 220)
  const cell = 34
  let width = Math.max(6, Math.floor(availableWidth / cell) - 1)
  let height = Math.max(9, Math.floor(availableHeight / cell) - 4)
  width = Math.min(width, 18)
  height = Math.min(height, 26)
  const area = width * height
  const mines = Math.min(Math.floor(area * 0.18) + progressive, Math.floor(area * 0.22))
  return { width, height, mines }
}

export function fixedSizeMinefield(progressive = 0): Minefield {
  const size = progressiveMinefield(progressive)
  return {
    width: size.width,
    height: size.height,
    mines: Math.min(Math.floor(size.width * size.height * 0.18) + progressive, Math.floor(size.width * size.height * 0.75)),
  }
}

export function standardMinefield(progressive = 0): Minefield {
  const size = progressiveMinefield(progressive)
  if (size.width === DEFAULT_STANDARD.width && size.height === DEFAULT_STANDARD.height) {
    return { ...DEFAULT_STANDARD, mines: DEFAULT_STANDARD.mines + progressive }
  }
  return size
}

export function formatLevel(level: { width: number; height: number; mines: number }): string {
  return `${level.width} × ${level.height} - ${level.mines}`
}

export function levelFor(id: DifficultyId, progressive = 0): Minefield {
  if (id === 'STANDARD') return standardMinefield(progressive)
  if (id === 'FIXED_SIZE') return fixedSizeMinefield(progressive)
  const fixed = FIXED_LEVELS.find((level) => level.id === id)
  if (fixed) return { width: fixed.width, height: fixed.height, mines: fixed.mines }
  return DEFAULT_STANDARD
}

export function createConfig(
  difficulty: DifficultyId,
  size: Minefield,
  seed = Math.floor(Math.random() * 2 ** 31),
): GameConfig {
  return { difficulty, width: size.width, height: size.height, mines: size.mines, seed }
}

export interface CustomLevelValidation {
  valid: boolean
  error?: 'min' | 'max' | 'mines' | 'safe' | 'proportion'
}

export function validateCustomLevel(width: number, height: number, mines: number): CustomLevelValidation {
  if (width < 5 || height < 5) return { valid: false, error: 'min' }
  if (width > 100 || height > 100) return { valid: false, error: 'max' }
  if (mines < 3) return { valid: false, error: 'mines' }
  if (width * height - mines < 9) return { valid: false, error: 'safe' }
  if (mines / (width * height) > 0.75) return { valid: false, error: 'proportion' }
  return { valid: true }
}

export function difficultyLabelKey(id: DifficultyId): string {
  switch (id) {
    case 'STANDARD':
      return 'progressive'
    case 'FIXED_SIZE':
      return 'fixedSize'
    case 'BEGINNER':
      return 'beginner'
    case 'INTERMEDIATE':
      return 'intermediate'
    case 'EXPERT':
      return 'expert'
    case 'MASTER':
      return 'master'
    case 'LEGEND':
      return 'legend'
    default:
      return 'custom'
  }
}
