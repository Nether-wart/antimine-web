import type { Area, GameConfig, Mark } from '../types'

export function mulberry32(seed: number) {
  let a = seed >>> 0
  return function random() {
    a += 0x6d2b79f5
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function shuffle<T>(items: T[], random: () => number): T[] {
  const copy = items.slice()
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}

export function neighborIds(width: number, height: number, x: number, y: number): number[] {
  const ids: number[] = []
  for (let dy = -1; dy <= 1; dy += 1) {
    for (let dx = -1; dx <= 1; dx += 1) {
      if (dx === 0 && dy === 0) continue
      const nx = x + dx
      const ny = y + dy
      if (nx >= 0 && ny >= 0 && nx < width && ny < height) {
        ids.push(ny * width + nx)
      }
    }
  }
  return ids
}

export function createEmptyField(width: number, height: number): Area[] {
  const field: Area[] = []
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const id = y * width + x
      field.push({
        id,
        x,
        y,
        minesAround: 0,
        hasMine: false,
        mistake: false,
        covered: true,
        mark: 'none',
        revealed: false,
        dimNumber: false,
        neighbors: neighborIds(width, height, x, y),
      })
    }
  }
  return field
}

export function cloneField(field: Area[]): Area[] {
  return field.map((area) => ({ ...area }))
}

const markToCode: Record<Mark, number> = {
  none: 0,
  flag: 1,
  question: 2,
  purposefulNone: 3,
}

const codeToMark: Mark[] = ['none', 'flag', 'question', 'purposefulNone']

export function encodeField(field: Area[]): number[] {
  return field.map((area) => {
    let value = area.minesAround & 0xf
    if (area.hasMine) value |= 1 << 4
    if (area.mistake) value |= 1 << 5
    if (area.covered) value |= 1 << 6
    value |= (markToCode[area.mark] & 0x3) << 7
    if (area.revealed) value |= 1 << 9
    if (area.dimNumber) value |= 1 << 10
    return value
  })
}

export function decodeField(width: number, height: number, encoded: number[]): Area[] {
  return encoded.map((value, id) => {
    const x = id % width
    const y = Math.floor(id / width)
    return {
      id,
      x,
      y,
      minesAround: value & 0xf,
      hasMine: (value & (1 << 4)) !== 0,
      mistake: (value & (1 << 5)) !== 0,
      covered: (value & (1 << 6)) !== 0,
      mark: codeToMark[(value >> 7) & 0x3] ?? 'none',
      revealed: (value & (1 << 9)) !== 0,
      dimNumber: (value & (1 << 10)) !== 0,
      neighbors: neighborIds(width, height, x, y),
    }
  })
}

export function plantMines(field: Area[], mineCount: number, safeId: number, seed: number): Area[] {
  const next = cloneField(field)
  next.forEach((area) => {
    area.hasMine = false
    area.minesAround = 0
  })
  const safe = next[safeId]
  if (!safe) return next
  const safeZone = new Set<number>([safeId, ...safe.neighbors])
  let candidates = next.filter((area) => !safeZone.has(area.id))
  if (candidates.length < mineCount) {
    candidates = next.filter((area) => area.id !== safeId)
  }
  const random = mulberry32(seed)
  const chosen = shuffle(candidates, random).slice(0, Math.max(0, Math.min(mineCount, candidates.length)))
  for (const mine of chosen) {
    next[mine.id].hasMine = true
  }
  for (const mine of chosen) {
    for (const neighbor of mine.neighbors) {
      next[neighbor].minesAround += 1
    }
  }
  for (const mine of chosen) {
    next[mine.id].minesAround = 0
  }
  return next
}

export function hasMines(field: Area[]): boolean {
  return field.some((area) => area.hasMine)
}

export interface OpenResult {
  field: Area[]
  exploded: boolean
  opened: number
}

export function openAt(field: Area[], index: number, passive = false, openNeighbors = true): OpenResult {
  const next = field
  let exploded = false
  let opened = 0
  const stack = [index]
  while (stack.length > 0) {
    const id = stack.pop()!
    const area = next[id]
    if (!area || !area.covered) continue
    const wasFlag = area.mark === 'flag'
    area.covered = false
    area.mark = 'none'
    area.mistake = (!passive && area.hasMine) || (!area.hasMine && wasFlag)
    opened += 1
    if (area.hasMine) {
      exploded = true
      continue
    }
    if (area.minesAround === 0 && openNeighbors) {
      for (const neighbor of area.neighbors) {
        if (next[neighbor].covered) {
          stack.push(neighbor)
        }
      }
    }
  }
  return { field: next, exploded, opened }
}

export function removeMarkAt(field: Area[], index: number): Area[] {
  const next = cloneField(field)
  if (next[index]) {
    next[index].mark = 'purposefulNone'
  }
  return next
}

export function switchMarkAt(field: Area[], index: number, useQuestionMark: boolean, individual: boolean): Area[] {
  const next = cloneField(field)
  const area = next[index]
  if (area && area.covered) {
    if (area.mark === 'none' || area.mark === 'purposefulNone') {
      area.mark = 'flag'
    } else if (area.mark === 'flag') {
      area.mark = useQuestionMark && !individual ? 'question' : 'none'
    } else {
      area.mark = 'none'
    }
  }
  return next
}

export function toggleQuestionAt(field: Area[], index: number): Area[] {
  const next = cloneField(field)
  const area = next[index]
  if (area) {
    area.mark = area.mark === 'none' ? 'question' : 'none'
  }
  return next
}

export function openOrFlagNeighborsOf(field: Area[], index: number): { field: Area[]; exploded: boolean } {
  const next = cloneField(field)
  const origin = next[index]
  if (!origin || origin.covered) return { field: next, exploded: false }
  const neighbors = origin.neighbors.map((id) => next[id])
  const flaggedCount = neighbors.filter((area) => area.mark === 'flag' || (!area.covered && area.hasMine)).length
  let exploded = false
  if (flaggedCount >= origin.minesAround) {
    for (const neighbor of neighbors) {
      if (neighbor.covered && neighbor.mark === 'none') {
        const result = openAt(next, neighbor.id, false, true)
        exploded = exploded || result.exploded
      }
    }
  } else {
    const covered = neighbors.filter((area) => area.covered)
    const mines = neighbors.filter((area) => area.hasMine && area.covered).length
    if (covered.length === mines) {
      for (const neighbor of covered) {
        if (neighbor.mark === 'none') {
          neighbor.mark = 'flag'
        }
      }
    }
  }
  return { field: next, exploded }
}

export function openNeighborsOf(field: Area[], index: number): { field: Area[]; exploded: boolean } {
  const next = cloneField(field)
  const origin = next[index]
  if (!origin || origin.covered) return { field: next, exploded: false }
  let exploded = false
  for (const neighborId of origin.neighbors) {
    const neighbor = next[neighborId]
    if (neighbor.covered && neighbor.mark === 'none') {
      const result = openAt(next, neighborId, false, true)
      exploded = exploded || result.exploded
    }
  }
  return { field: next, exploded }
}

export function runFlagAssistant(field: Area[]): Area[] {
  const next = cloneField(field)
  for (const area of next) {
    if (!area.hasMine || area.mark !== 'none') continue
    const revealedNeighbors = area.neighbors.filter((id) => {
      const neighbor = next[id]
      return !neighbor.covered || (neighbor.hasMine && neighbor.mark === 'flag')
    }).length
    if (revealedNeighbors === area.neighbors.length) {
      area.mark = 'flag'
    }
  }
  return next
}

export function runNumberDimmer(field: Area[], enabled = true): Area[] {
  const next = cloneField(field)
  for (const area of next) {
    if (area.minesAround <= 0) {
      area.dimNumber = false
      continue
    }
    const flags = area.neighbors.filter((id) => {
      const neighbor = next[id]
      return neighbor.covered && neighbor.mark === 'flag'
    }).length
    area.dimNumber = enabled && flags === area.minesAround
  }
  return next
}

export function dimAllNumbers(field: Area[]): Area[] {
  return field.map((area) => (area.minesAround > 0 ? { ...area, dimNumber: true } : area))
}

export function revealRandomMine(field: Area[], lastX: number | null, lastY: number | null): { field: Area[]; id: number | null } {
  const next = cloneField(field)
  const candidates = next.filter((area) => area.hasMine && area.mark === 'none' && !area.revealed && area.covered)
  if (candidates.length === 0) return { field: next, id: null }
  const hasOpenNeighbor = (area: Area) => area.neighbors.some((id) => !next[id].covered)
  let pool = candidates.filter(hasOpenNeighbor)
  if (pool.length === 0) pool = candidates
  let nearby: Area[] = []
  if (lastX !== null && lastY !== null) {
    nearby = pool.filter((area) => Math.abs(area.x - lastX) < 5 && Math.abs(area.y - lastY) < 5)
  }
  const target = (nearby.length > 0 ? nearby : pool)[Math.floor(Math.random() * (nearby.length > 0 ? nearby.length : pool.length))]
  if (!target) return { field: next, id: null }
  next[target.id] = { ...next[target.id], revealed: true }
  return { field: next, id: target.id }
}

export function showAllMines(field: Area[]): Area[] {
  return field.map((area) => {
    if (area.hasMine && area.mark !== 'flag') {
      return { ...area, covered: false }
    }
    return area
  })
}

export function showAllWrongFlags(field: Area[]): Area[] {
  return field.map((area) => {
    if (!area.hasMine && area.mark !== 'none' && area.mark !== 'purposefulNone') {
      return { ...area, mistake: true }
    }
    return area
  })
}

export function flagAllMines(field: Area[]): Area[] {
  return field.map((area) => (area.hasMine && area.covered ? { ...area, mark: 'flag' } : area))
}

export function revealAllEmptyAreas(field: Area[]): Area[] {
  return field.map((area) => (!area.hasMine ? { ...area, covered: false } : area))
}

export function dismissMistake(field: Area[]): Area[] {
  return field.map((area) => (area.hasMine && area.mistake ? { ...area, mistake: false } : area))
}

export function countMines(field: Area[]): number {
  return field.filter((area) => area.hasMine).length
}

export function countExplodedMines(field: Area[]): number {
  return field.filter((area) => area.hasMine && !area.covered).length
}

export function countFlags(field: Area[]): number {
  return field.filter((area) => area.mark === 'flag').length
}

export function countCoveredSafe(field: Area[]): number {
  return field.filter((area) => !area.hasMine && area.covered).length
}

export function countOpenSafe(field: Area[]): number {
  return field.filter((area) => !area.hasMine && !area.covered).length
}

export function hasAnyMineExploded(field: Area[]): boolean {
  return field.some((area) => area.hasMine && area.mistake)
}

export function isVictory(field: Area[]): boolean {
  return hasMines(field) && countCoveredSafe(field) === 0 && !hasAnyMineExploded(field)
}

export function isGameOver(field: Area[], errorTolerance: number): boolean {
  return countCoveredSafe(field) === 0 || countExplodedMines(field) > errorTolerance
}

export function remainingMines(field: Area[]): number {
  const mines = countMines(field)
  const flags = countFlags(field)
  const openMines = field.filter((area) => area.hasMine && !area.covered).length
  return mines - flags - openMines
}

function neighborsOf(field: Area[], area: Area): Area[] {
  return area.neighbors.map((id) => field[id])
}

/**
 * Deterministic no-guess solver. It repeatedly applies the two basic
 * minesweeper rules until it cannot advance. A board is accepted when every
 * mine can be flagged without opening a mine.
 */
export function trySolve(field: Area[], safeId: number): boolean {
  const next = cloneField(field)
  const initial = openAt(next, safeId, true, true)
  if (initial.exploded) return false

  for (let pass = 0; pass < 2000; pass += 1) {
    let changed = false
    const numbers = next.filter((area) => !area.covered && area.minesAround > 0)
    for (const number of numbers) {
      const neighbors = neighborsOf(next, number)
      const covered = neighbors.filter((area) => area.covered)
      if (covered.length === 0) continue
      const flags = covered.filter((area) => area.mark === 'flag').length
      if (flags === number.minesAround) {
        for (const area of covered) {
          if (area.mark === 'flag') continue
          if (area.hasMine) return false
          const result = openAt(next, area.id, true, true)
          if (result.exploded) return false
          changed = true
        }
      } else if (number.minesAround - flags === covered.length) {
        for (const area of covered) {
          if (area.mark !== 'flag') {
            next[area.id] = { ...next[area.id], mark: 'flag' }
            changed = true
          }
        }
      }
    }
    if (!changed) break
  }

  return next.filter((area) => area.hasMine).every((area) => area.mark === 'flag')
}

export interface GenerationResult {
  field: Area[]
  solvable: boolean
  attempts: number
}

export function generateGame(
  config: GameConfig,
  safeId: number,
  noGuess: boolean,
  timeBudget = 550,
): GenerationResult {
  const empty = createEmptyField(config.width, config.height)
  const start = typeof performance !== 'undefined' ? performance.now() : Date.now()
  let attempt = 0
  let last = empty
  let lastSolvable = false
  const maxAttempts = config.width * config.height > 2500 ? 12 : 80
  while (attempt < maxAttempts) {
    const seed = (config.seed + attempt * 7919) >>> 0
    const planted = plantMines(empty, config.mines, safeId, seed)
    if (!noGuess) {
      return { field: planted, solvable: true, attempts: attempt + 1 }
    }
    const solvable = trySolve(planted, safeId)
    last = planted
    lastSolvable = solvable
    if (solvable) {
      return { field: planted, solvable: true, attempts: attempt + 1 }
    }
    attempt += 1
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now()
    if (now - start > timeBudget) break
  }
  return { field: last, solvable: lastSolvable, attempts: attempt }
}

export function formatTime(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds))
  const minutes = Math.floor(safe / 60)
  const seconds = safe % 60
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
}
