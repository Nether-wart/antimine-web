import type { Area, ControlStyle } from '../types'

export type CellAction = 'open' | 'switchMark' | 'question' | 'openNeighbors' | 'openOrMark'

export interface CellActions {
  single: CellAction | null
  double: CellAction | null
  long: CellAction | null
}

const NONE: CellActions = { single: null, double: null, long: null }

export function actionsFor(controlStyle: ControlStyle, area: Area): CellActions {
  if (area.covered) {
    switch (controlStyle) {
      case 'Standard':
        return { single: 'open', double: null, long: 'switchMark' }
      case 'FastFlag':
        return { single: 'switchMark', double: null, long: 'open' }
      case 'DoubleClick':
        return { single: 'switchMark', double: 'open', long: null }
      case 'DoubleClickInverted':
        return { single: 'open', double: 'switchMark', long: null }
      case 'SwitchMarkOpen':
      default:
        return { single: 'openOrMark', double: null, long: null }
    }
  }
  if (area.minesAround > 0 || area.hasMine) {
    switch (controlStyle) {
      case 'Standard':
        return { single: null, double: null, long: 'openNeighbors' }
      case 'FastFlag':
      case 'DoubleClick':
      case 'DoubleClickInverted':
      case 'SwitchMarkOpen':
      default:
        return { single: 'openNeighbors', double: null, long: null }
    }
  }
  return NONE
}

export function describeControls(controlStyle: ControlStyle): { first: string; second: string } {
  switch (controlStyle) {
    case 'Standard':
      return { first: 'singleTap:open', second: 'longTap:flag' }
    case 'FastFlag':
      return { first: 'singleTap:flag', second: 'longTap:open' }
    case 'DoubleClick':
      return { first: 'singleTap:flag', second: 'doubleTap:open' }
    case 'DoubleClickInverted':
      return { first: 'singleTap:open', second: 'doubleTap:flag' }
    case 'SwitchMarkOpen':
    default:
      return { first: 'switchControlDesc', second: '' }
  }
}
