import React, { useCallback, useRef, useState } from 'react'

interface Point {
  x: number
  y: number
}

interface Gesture {
  zoom: number
  pan: Point
  distance: number
  midpoint: Point
}

interface Options {
  areaRef: React.RefObject<HTMLElement>
  zoom: number
  setZoom: (value: number | ((previous: number) => number)) => void
  boardWidth: number
  boardHeight: number
}

const MIN_ZOOM = 0.7
const MAX_ZOOM = 3

function clampZoom(value: number) {
  return Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, value))
}

function distanceBetween(a: Point, b: Point) {
  return Math.hypot(a.x - b.x, a.y - b.y)
}

/**
 * Touch/mouse gesture support for the minefield. Pinching zooms around the
 * gesture centre, and dragging pans the board once it is larger than the
 * viewport. Cell taps are suppressed while a gesture is in progress so a
 * two-finger zoom never opens a tile.
 */
export function usePanZoom({ areaRef, zoom, setZoom, boardWidth, boardHeight }: Options) {
  const [currentPan, setCurrentPan] = useState<Point>({ x: 0, y: 0 })
  const zoomRef = useRef(zoom)
  const panRef = useRef({ ...currentPan })
  const pointers = useRef(new Map<number, Point>())
  const gesture = useRef<Gesture | null>(null)
  const moved = useRef(false)
  /** Cells read this ref and ignore pointer events while panning/pinching. */
  const gestureBlocked = useRef(false)

  zoomRef.current = zoom
  panRef.current = currentPan

  const clampPan = useCallback(
    (value: Point, scale: number): Point => {
      const element = areaRef.current
      if (!element) return { x: 0, y: 0 }
      const overflowX = Math.max(0, (boardWidth * scale - element.clientWidth) / 2 + 8)
      const overflowY = Math.max(0, (boardHeight * scale - element.clientHeight) / 2 + 8)
      return {
        x: Math.min(overflowX, Math.max(-overflowX, value.x)),
        y: Math.min(overflowY, Math.max(-overflowY, value.y)),
      }
    },
    [areaRef, boardHeight, boardWidth],
  )

  const relativePoint = useCallback((clientX: number, clientY: number): Point => {
    const element = areaRef.current
    if (!element) return { x: 0, y: 0 }
    const rect = element.getBoundingClientRect()
    return {
      x: clientX - rect.left - rect.width / 2,
      y: clientY - rect.top - rect.height / 2,
    }
  }, [areaRef])

  const beginGesture = useCallback(() => {
    const points = [...pointers.current.values()]
    if (points.length === 0) {
      gesture.current = null
      return
    }
    const midpoint = points.reduce(
      (sum, point) => ({ x: sum.x + point.x / points.length, y: sum.y + point.y / points.length }),
      { x: 0, y: 0 },
    )
    gesture.current = {
      zoom: zoomRef.current,
      pan: { ...panRef.current },
      distance: points.length > 1 ? distanceBetween(points[0], points[1]) : 1,
      midpoint: points.length > 1 ? midpoint : points[0],
    }
  }, [])

  const onPointerDownCapture = useCallback(
    (event: React.PointerEvent<HTMLElement>) => {
      if (event.pointerType === 'mouse' && event.button !== 0) return
      pointers.current.set(event.pointerId, relativePoint(event.clientX, event.clientY))
      if (pointers.current.size > 1) {
        moved.current = true
        gestureBlocked.current = true
      } else {
        moved.current = false
        gestureBlocked.current = false
      }
      beginGesture()
    },
    [beginGesture, relativePoint],
  )

  const onPointerMoveCapture = useCallback(
    (event: React.PointerEvent<HTMLElement>) => {
      if (!pointers.current.has(event.pointerId)) return
      pointers.current.set(event.pointerId, relativePoint(event.clientX, event.clientY))
      const active = gesture.current
      if (!active) return
      const points = [...pointers.current.values()]

      if (points.length > 1) {
        const midpoint = {
          x: (points[0].x + points[1].x) / 2,
          y: (points[0].y + points[1].y) / 2,
        }
        const distance = distanceBetween(points[0], points[1])
        const nextZoom = clampZoom(active.zoom * (distance / Math.max(1, active.distance)))
        const ratio = nextZoom / active.zoom
        const nextPan = {
          x: midpoint.x - (active.midpoint.x - active.pan.x) * ratio,
          y: midpoint.y - (active.midpoint.y - active.pan.y) * ratio,
        }
        if (Math.abs(distance - active.distance) > 3 || Math.abs(midpoint.x - active.midpoint.x) > 3 || Math.abs(midpoint.y - active.midpoint.y) > 3) {
          moved.current = true
          gestureBlocked.current = true
        }
        setZoom(nextZoom)
        setCurrentPan(clampPan(nextPan, nextZoom))
        return
      }

      if (zoomRef.current <= 1.01) return
      const point = points[0]
      const dx = point.x - active.midpoint.x
      const dy = point.y - active.midpoint.y
      if (Math.abs(dx) > 4 || Math.abs(dy) > 4) {
        moved.current = true
        gestureBlocked.current = true
      }
      setCurrentPan(clampPan({ x: active.pan.x + dx, y: active.pan.y + dy }, zoomRef.current))
    },
    [clampPan, relativePoint, setZoom],
  )

  const endPointer = useCallback(
    (event: React.PointerEvent<HTMLElement>) => {
      if (!pointers.current.has(event.pointerId)) return
      pointers.current.delete(event.pointerId)
      if (pointers.current.size > 0) {
        // A finger was lifted during a pinch: keep suppressing taps and let
        // the remaining finger continue panning from the current position.
        if (moved.current) gestureBlocked.current = true
        beginGesture()
        return
      }
      gesture.current = null
      if (moved.current) {
        // The cell pointerup handler runs after this capture handler; defer
        // clearing the flag until after it has had a chance to skip the tap.
        window.setTimeout(() => {
          gestureBlocked.current = false
          moved.current = false
        }, 0)
      } else {
        gestureBlocked.current = false
      }
    },
    [beginGesture],
  )

  const onWheel = useCallback(
    (event: React.WheelEvent<HTMLElement>) => {
      event.preventDefault()
      const previous = zoomRef.current
      const next = clampZoom(previous + (event.deltaY > 0 ? -0.15 : 0.15))
      if (next === previous) return
      const point = relativePoint(event.clientX, event.clientY)
      const ratio = next / previous
      const nextPan = {
        x: point.x - (point.x - panRef.current.x) * ratio,
        y: point.y - (point.y - panRef.current.y) * ratio,
      }
      gestureBlocked.current = true
      window.setTimeout(() => {
        gestureBlocked.current = false
      }, 0)
      setZoom(next)
      setCurrentPan(clampPan(nextPan, next))
    },
    [clampPan, relativePoint, setZoom],
  )

  const reset = useCallback(() => {
    setZoom(1)
    setCurrentPan({ x: 0, y: 0 })
  }, [setZoom])

  return {
    pan: currentPan,
    gestureBlocked,
    reset,
    handlers: {
      onPointerDownCapture,
      onPointerMoveCapture,
      onPointerUpCapture: endPointer,
      onPointerCancelCapture: endPointer,
      onWheel,
    },
  }
}
