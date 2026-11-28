import React, { useRef, useState } from 'react'
import type { AppSkin, AppTheme, Area, ControlStyle } from '../types'
import { actionsFor } from '../game/control'
import { contrastColor, mixColor } from '../game/color'
import { publicUrl } from '../assets'

interface CellProps {
  area: Area
  width: number
  field: Area[]
  theme: AppTheme
  skin: AppSkin
  cellSize: number
  controlStyle: ControlStyle
  longPressMs: number
  doubleClickMs: number
  interactive: boolean
  highlightUnsolved: boolean
  gestureBlockedRef?: React.MutableRefObject<boolean>
  onAction: (id: number, action: 'single' | 'long' | 'double') => void
  onFeedback: (kind: 'press' | 'long') => void
}

function markGroup(area: Area): number {
  return area.mark === 'flag' || area.mark === 'question' ? 1 : 0
}

const atlasKeys: Record<AppSkin['style'], string> = {
  standard: 'standard',
  classic: 'classic',
  square: 'square',
  square2: 'square-2',
  square3: 'square-3',
  glass: 'glass',
  stone: 'stone',
  stone2: 'stone-2',
  oldschool: 'oldschool',
  oldschool2: 'oldschool2',
}

function markUrl(skin: AppSkin, name: string): string {
  return publicUrl(`marks/${atlasKeys[skin.style]}-${name}.png`)
}

function cornerRadius(skin: AppSkin, cellSize: number): number {
  switch (skin.style) {
    case 'standard':
      return cellSize * 0.23
    case 'square':
      return cellSize * 0.09
    case 'square2':
      return cellSize * 0.17
    case 'square3':
      return 0
    case 'classic':
      return cellSize * 0.035
    case 'glass':
      return cellSize * 0.13
    case 'stone':
    case 'stone2':
      return cellSize * 0.17
    case 'oldschool':
    case 'oldschool2':
      return 0
    default:
      return cellSize * 0.12
  }
}

function coveredBackground(theme: AppTheme, skin: AppSkin): React.CSSProperties {
  const base = theme.palette.covered
  const style: React.CSSProperties = {}
  if (skin.canTint) {
    style.backgroundColor = base
  } else if (skin.style === 'oldschool2') {
    style.backgroundColor = skin.forceBackground ?? '#7f8773'
  } else {
    style.backgroundColor = '#dedede'
  }
  if (skin.style === 'stone' || skin.style === 'stone2') {
    style.backgroundImage = `url(./skins/${skin.id === 8 ? 'stone-2' : 'stone'}.webp)`
    style.backgroundSize = 'cover'
    style.backgroundPosition = 'center'
    if (skin.canTint) {
      style.backgroundColor = base
      style.backgroundBlendMode = 'color'
    }
  }
  return style
}

function BoardCell({
  area,
  width,
  field,
  theme,
  skin,
  cellSize,
  controlStyle,
  longPressMs,
  doubleClickMs,
  interactive,
  highlightUnsolved,
  gestureBlockedRef,
  onAction,
  onFeedback,
}: CellProps) {
  const actions = actionsFor(controlStyle, area)
  const [pressed, setPressed] = useState(false)
  const longTimer = useRef<number | null>(null)
  const singleTimer = useRef<number | null>(null)
  const longFired = useRef(false)
  const startPoint = useRef<{ x: number; y: number } | null>(null)

  const clearLong = () => {
    if (longTimer.current !== null) {
      window.clearTimeout(longTimer.current)
      longTimer.current = null
    }
  }

  const clearSingle = () => {
    if (singleTimer.current !== null) {
      window.clearTimeout(singleTimer.current)
      singleTimer.current = null
    }
  }

  const noActions = !actions.single && !actions.double && !actions.long

  const handlePointerDown = (event: React.PointerEvent<HTMLButtonElement>) => {
    if (!interactive || noActions || gestureBlockedRef?.current) return
    event.preventDefault()
    startPoint.current = { x: event.clientX, y: event.clientY }
    longFired.current = false
    setPressed(true)
    onFeedback('press')
    if (actions.long) {
      clearLong()
      longTimer.current = window.setTimeout(() => {
        longFired.current = true
        setPressed(false)
        if (gestureBlockedRef?.current) return
        onFeedback('long')
        onAction(area.id, 'long')
      }, longPressMs)
    }
  }

  const handlePointerUp = (event: React.PointerEvent<HTMLButtonElement>) => {
    if (!interactive || noActions || gestureBlockedRef?.current) return
    clearLong()
    setPressed(false)
    if (longFired.current) {
      longFired.current = false
      startPoint.current = null
      return
    }
    if (startPoint.current) {
      const dx = Math.abs(event.clientX - startPoint.current.x)
      const dy = Math.abs(event.clientY - startPoint.current.y)
      startPoint.current = null
      if (dx > 12 || dy > 12) return
    }
    if (actions.double) {
      if (singleTimer.current !== null) {
        clearSingle()
        onAction(area.id, 'double')
      } else if (actions.single) {
        singleTimer.current = window.setTimeout(() => {
          singleTimer.current = null
          if (gestureBlockedRef?.current) return
          onAction(area.id, 'single')
        }, doubleClickMs)
      }
    } else if (actions.single) {
      onAction(area.id, 'single')
    }
  }

  const handlePointerCancel = () => {
    clearLong()
    setPressed(false)
    longFired.current = false
    startPoint.current = null
  }

  const handleContextMenu = (event: React.MouseEvent) => {
    event.preventDefault()
    if (!interactive || noActions) return
    if (actions.long) {
      onAction(area.id, 'long')
    } else if (area.covered) {
      onAction(area.id, 'single')
    }
  }

  const top = area.y > 0 ? field[area.id - width] : undefined
  const bottom = area.y < field.length / width - 1 ? field[area.id + width] : undefined
  const left = area.x > 0 ? field[area.id - 1] : undefined
  const right = area.x < width - 1 ? field[area.id + 1] : undefined
  const group = markGroup(area)
  const canJoin = (neighbor: Area | undefined) =>
    Boolean(neighbor && neighbor.covered && markGroup(neighbor) === group)

  const radius = cornerRadius(skin, cellSize)
  let radii = `${radius}px ${radius}px ${radius}px ${radius}px`
  if (area.covered && skin.joinAreas) {
    const tl = canJoin(top) || canJoin(left) ? 0 : radius
    const tr = canJoin(top) || canJoin(right) ? 0 : radius
    const br = canJoin(bottom) || canJoin(right) ? 0 : radius
    const bl = canJoin(bottom) || canJoin(left) ? 0 : radius
    radii = `${tl}px ${tr}px ${br}px ${bl}px`
  }

  const covered = area.covered
  const boardBackground = skin.forceBackground ?? theme.palette.background
  const isOdd = area.y % 2 === 0 ? area.x % 2 !== 0 : area.x % 2 === 0
  const showOpenTile = skin.openTile !== 'none' && (skin.backgroundOnAll || !isOdd)
  const openTileColor = !skin.canTint
    ? '#ffffff'
    : theme.isDark
      ? mixColor(boardBackground, theme.palette.covered, 0.035)
      : mixColor(boardBackground, '#262626', 0.1)
  const pressedOverlay = theme.isDark
    ? 'rgba(255, 255, 255, 0.25)'
    : 'rgba(38, 38, 38, 0.25)'
  const openTileStyle: React.CSSProperties =
    skin.openTile === 'square'
      ? { borderRadius: 0, inset: '6%' }
      : skin.openTile === 'octagon'
        ? {
            borderRadius: 0,
            inset: '6%',
            clipPath: 'polygon(16% 0, 84% 0, 100% 16%, 100% 84%, 84% 100%, 16% 100%, 0 84%, 0 16%)',
          }
        : { borderRadius: '16%', inset: '6%' }

  const style: React.CSSProperties = {
    width: cellSize,
    height: cellSize,
    borderRadius: radii,
  }

  let faceStyle: React.CSSProperties = {}
  if (covered) {
    faceStyle = {
      ...coveredBackground(theme, skin),
      borderRadius: radii,
      inset: skin.joinAreas ? -0.5 : Math.max(0.6, cellSize * 0.025),
    }
    if (skin.style === 'oldschool' || skin.style === 'oldschool2') {
      const bevel = Math.max(1, cellSize * 0.08)
      faceStyle.boxShadow =
        `inset ${bevel}px ${bevel}px 0 rgba(255,255,255,0.55), ` +
        `inset -${bevel}px -${bevel}px 0 rgba(0,0,0,0.42)`
    } else if (skin.style === 'glass') {
      faceStyle.backgroundImage =
        'linear-gradient(150deg, rgba(255,255,255,0.28), rgba(255,255,255,0) 48%)'
    }
    if (area.mark === 'flag' || area.mark === 'question') {
      faceStyle.filter = 'brightness(0.6)'
    }
  } else if (area.hasMine) {
    faceStyle = {
      backgroundColor: '#c45252',
      borderRadius: skin.joinAreas ? 0 : `${Math.max(0, radius - 1)}px`,
      inset: skin.joinAreas ? -0.5 : Math.max(0.6, cellSize * 0.025),
    }
  } else if (pressed) {
    faceStyle = {
      ...openTileStyle,
      backgroundColor: pressedOverlay,
    }
  } else if (showOpenTile) {
    faceStyle = {
      ...openTileStyle,
      backgroundColor: area.mistake ? mixColor(openTileColor, '#c62828', 0.5) : openTileColor,
    }
  } else {
    faceStyle = {
      backgroundColor: area.mistake ? mixColor(boardBackground, '#c62828', 0.35) : 'transparent',
      inset: 0,
    }
  }

  const coverColor = skin.canTint || skin.style === 'oldschool2'
    ? (skin.style === 'oldschool2' ? (skin.forceBackground ?? '#7f8773') : theme.palette.covered)
    : '#dedede'
  const iconColor = contrastColor(coverColor)
  const numberColor = theme.palette.numbers[Math.max(0, Math.min(7, area.minesAround - 1))]
  const iconSize = Math.max(3, cellSize * 0.8)
  const classicMarks = skin.style === 'classic'

  const mark = (name: 'flag' | 'question' | 'mine', size: number, color: string, opacity = 1) =>
    classicMarks ? (
      <img
        className="cell__mark"
        src={markUrl(skin, name)}
        width={size}
        height={size}
        alt=""
        style={{ width: size, height: size, opacity }}
        draggable={false}
      />
    ) : (
      <span
        className="cell__mark"
        style={{
          width: size,
          height: size,
          opacity,
          backgroundColor: color,
          ['--glyph' as string]: `url(${markUrl(skin, name)})`,
        }}
      />
    )

  const number = (value: number) => (
    <span
      className={`cell__glyph ${highlightUnsolved && !area.dimNumber ? 'cell__glyph--highlight' : ''}`}
      style={{
        width: cellSize,
        height: cellSize,
        color: numberColor,
        backgroundColor: numberColor,
        ['--glyph' as string]: `url(${markUrl(skin, `n${value}`)})`,
      }}
    />
  )

  const classNames = [
    'cell',
    covered ? 'cell--covered' : 'cell--open',
    pressed ? 'cell--pressed' : '',
    area.mistake ? 'cell--mistake' : '',
    area.revealed ? 'cell--hint' : '',
    area.dimNumber ? 'cell--dim' : '',
    `cell--skin-${skin.style}`,
    !skin.joinAreas ? 'cell--separated' : '',
    !interactive || noActions ? 'cell--inactive' : '',
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <button
      type="button"
      className={classNames}
      style={style}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerCancel}
      onPointerLeave={handlePointerCancel}
      onContextMenu={handleContextMenu}
      aria-label={
        covered
          ? area.mark === 'flag'
            ? 'flag'
            : area.mark === 'question'
              ? 'question'
              : 'covered'
          : area.hasMine
            ? 'mine'
            : String(area.minesAround)
      }
      tabIndex={-1}
    >
      <span className="cell__face" style={faceStyle} aria-hidden="true" />
      {covered ? (
        <span className="cell__content">
          {area.mark === 'flag' ? (
            mark('flag', iconSize, iconColor, 0.8)
          ) : area.mark === 'question' ? (
            mark('question', iconSize, iconColor, 0.8)
          ) : area.revealed ? (
            mark('mine', iconSize, iconColor, 0.52)
          ) : null}
        </span>
      ) : (
        <span className="cell__content">
          {area.hasMine ? (
            mark('mine', iconSize, iconColor)
          ) : area.minesAround > 0 ? (
            number(area.minesAround)
          ) : null}
        </span>
      )}
    </button>
  )
}

export function Board({
  field,
  width,
  height,
  cellSize,
  theme,
  skin,
  controlStyle,
  longPressMs,
  doubleClickMs,
  interactive,
  highlightUnsolved,
  gestureBlockedRef,
  onAction,
  onFeedback,
}: {
  field: Area[]
  width: number
  height: number
  cellSize: number
  theme: AppTheme
  skin: AppSkin
  controlStyle: ControlStyle
  longPressMs: number
  doubleClickMs: number
  interactive: boolean
  highlightUnsolved: boolean
  gestureBlockedRef?: React.MutableRefObject<boolean>
  onAction: (id: number, action: 'single' | 'long' | 'double') => void
  onFeedback: (kind: 'press' | 'long') => void
}) {
  return (
    <div
      className={`board board--${skin.style} ${skin.joinAreas ? 'board--joined' : 'board--separated'}`}
      style={{
        gridTemplateColumns: `repeat(${width}, ${cellSize}px)`,
        gridTemplateRows: `repeat(${height}, ${cellSize}px)`,
        backgroundColor: skin.forceBackground ?? theme.palette.background,
        '--cell-size': `${cellSize}px`,
        '--skin-bg': skin.forceBackground ?? theme.palette.background,
      } as React.CSSProperties}
      onContextMenu={(event) => event.preventDefault()}
    >
      {field.map((area) => (
        <BoardCell
          key={area.id}
          area={area}
          width={width}
          field={field}
          theme={theme}
          skin={skin}
          cellSize={cellSize}
          controlStyle={controlStyle}
          longPressMs={longPressMs}
          doubleClickMs={doubleClickMs}
          interactive={interactive}
          highlightUnsolved={highlightUnsolved}
          gestureBlockedRef={gestureBlockedRef}
          onAction={onAction}
          onFeedback={onFeedback}
        />
      ))}
    </div>
  )
}
