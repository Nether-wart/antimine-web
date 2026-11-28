import React, { useEffect, useMemo, useRef } from 'react'
import { createPortal } from 'react-dom'
import { BackIcon, CloseIcon } from './AppIcons'
import { useApp } from '../store/AppContext'

export function Screen({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return <div className={`screen ${className}`}>{children}</div>
}

export function TopBar({
  title,
  onBack,
  right,
  transparent = false,
}: {
  title?: React.ReactNode
  onBack?: () => void
  right?: React.ReactNode
  transparent?: boolean
}) {
  const { t } = useApp()
  return (
    <header className={`top-bar ${transparent ? 'top-bar--transparent' : ''}`}>
      <div className="top-bar__side">
        {onBack ? (
          <button type="button" className="icon-button" onClick={onBack} aria-label={t('back')}>
            <BackIcon size={24} />
          </button>
        ) : null}
      </div>
      <div className="top-bar__title">{title}</div>
      <div className="top-bar__side top-bar__side--end">{right}</div>
    </header>
  )
}

export function Card({
  children,
  className = '',
  outlined = false,
  as: Component = 'section',
}: {
  children: React.ReactNode
  className?: string
  outlined?: boolean
  as?: React.ElementType
}) {
  return <Component className={`card ${outlined ? 'card--outlined' : ''} ${className}`}>{children}</Component>
}

export function SectionTitle({ children }: { children: React.ReactNode }) {
  return <h2 className="section-title">{children}</h2>
}

export function ListRow({
  icon,
  title,
  subtitle,
  meta,
  onClick,
  selected = false,
  className = '',
  disabled = false,
  trailing,
}: {
  icon?: React.ReactNode
  title: React.ReactNode
  subtitle?: React.ReactNode
  meta?: React.ReactNode
  onClick?: () => void
  selected?: boolean
  className?: string
  disabled?: boolean
  trailing?: React.ReactNode
}) {
  const content = (
    <>
      {icon ? <span className="list-row__icon">{icon}</span> : null}
      <span className="list-row__text">
        <span className="list-row__title">{title}</span>
        {subtitle ? <span className="list-row__subtitle">{subtitle}</span> : null}
      </span>
      {meta !== undefined ? <span className="list-row__meta">{meta}</span> : null}
      {trailing ? <span className="list-row__trailing">{trailing}</span> : null}
    </>
  )
  if (onClick) {
    return (
      <button
        type="button"
        className={`list-row ${selected ? 'list-row--selected' : ''} ${className}`}
        onClick={onClick}
        disabled={disabled}
      >
        {content}
      </button>
    )
  }
  return <div className={`list-row ${selected ? 'list-row--selected' : ''} ${className}`}>{content}</div>
}

export function Toggle({
  label,
  checked,
  onChange,
  description,
}: {
  label: React.ReactNode
  checked: boolean
  onChange: (value: boolean) => void
  description?: React.ReactNode
}) {
  return (
    <label className="toggle-row">
      <span className="toggle-row__text">
        <span>{label}</span>
        {description ? <span className="toggle-row__description">{description}</span> : null}
      </span>
      <input
        type="checkbox"
        className="visually-hidden"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
      />
      <span className={`switch ${checked ? 'switch--on' : ''}`} aria-hidden="true">
        <span className="switch__thumb" />
      </span>
    </label>
  )
}

export function Slider({
  label,
  value,
  min,
  max,
  step = 1,
  onChange,
  emphasized = false,
}: {
  label: React.ReactNode
  value: number
  min: number
  max: number
  step?: number
  onChange: (value: number) => void
  emphasized?: boolean
}) {
  const progress = ((value - min) / (max - min)) * 100
  return (
    <label className={`slider-row ${emphasized ? 'slider-row--emphasized' : ''}`}>
      <span className="slider-row__header">{label}</span>
      <input
        className="slider"
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        style={{ '--slider-progress': `${progress}%` } as React.CSSProperties}
      />
    </label>
  )
}

export function Modal({
  open,
  title,
  children,
  actions,
  onClose,
  wide = false,
  closeButton = true,
  variant = 'default',
  illustration,
  leadingAction,
}: {
  open: boolean
  title?: React.ReactNode
  children?: React.ReactNode
  actions?: React.ReactNode
  onClose: () => void
  wide?: boolean
  closeButton?: boolean
  variant?: 'default' | 'result'
  illustration?: React.ReactNode
  leadingAction?: React.ReactNode
}) {
  const { t } = useApp()
  const dialogRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    dialogRef.current?.focus()
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = previousOverflow
    }
  }, [open, onClose])

  if (!open) return null
  return createPortal(
    <div className="modal-overlay" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <div
        className={`modal ${wide ? 'modal--wide' : ''} ${variant === 'result' ? 'modal--result' : ''}`}
        role="dialog"
        aria-modal="true"
        tabIndex={-1}
        ref={dialogRef}
        onMouseDown={(event) => event.stopPropagation()}
      >
        {variant === 'result' ? (
          <>
            <div className="modal__top modal__top--result">
              {leadingAction ?? <span />}
              {closeButton ? (
                <button type="button" className="icon-button icon-button--small" onClick={onClose} aria-label={t('close')}>
                  <CloseIcon size={20} />
                </button>
              ) : (
                <span />
              )}
            </div>
            {illustration ? <div className="modal__illustration">{illustration}</div> : null}
            {title ? <h1 className="modal__title">{title}</h1> : null}
            {children ? <div className="modal__content">{children}</div> : null}
            {actions ? <div className="modal__actions modal__actions--stacked">{actions}</div> : null}
          </>
        ) : (
          <>
            <div className="modal__top">
              {title ? <h1 className="modal__title">{title}</h1> : <span />}
              {closeButton ? (
                <button type="button" className="icon-button icon-button--small" onClick={onClose} aria-label={t('close')}>
                  <CloseIcon size={20} />
                </button>
              ) : null}
            </div>
            {children ? <div className="modal__content">{children}</div> : null}
            {actions ? <div className="modal__actions">{actions}</div> : null}
          </>
        )}
      </div>
    </div>,
    document.body,
  )
}

export function TextButton({
  children,
  onClick,
  className = '',
  type = 'button',
}: {
  children: React.ReactNode
  onClick?: () => void
  className?: string
  type?: 'button' | 'submit'
}) {
  return (
    <button type={type} className={`text-button ${className}`} onClick={onClick}>
      {children}
    </button>
  )
}

export function FilledButton({
  children,
  onClick,
  className = '',
  disabled = false,
}: {
  children: React.ReactNode
  onClick?: () => void
  className?: string
  disabled?: boolean
}) {
  return (
    <button type="button" className={`filled-button ${className}`} onClick={onClick} disabled={disabled}>
      {children}
    </button>
  )
}

export function ToastHost() {
  const { toasts, dismissToast } = useApp()
  if (toasts.length === 0) return null
  return createPortal(
    <div className="toast-stack" role="status" aria-live="polite">
      {toasts.map((toast) => (
        <div className="toast" key={toast.id}>
          <span>{toast.text}</span>
          {toast.action ? (
            <button
              type="button"
              className="toast__action"
              onClick={() => {
                toast.action?.run()
                dismissToast(toast.id)
              }}
            >
              {toast.action.label}
            </button>
          ) : null}
        </div>
      ))}
    </div>,
    document.body,
  )
}

export function Confetti() {
  const pieces = useMemo(
    () =>
      Array.from({ length: 70 }, (_, index) => {
        const left = Math.random() * 100
        const delay = Math.random() * 1.2
        const duration = 2.6 + Math.random() * 2.4
        const drift = (Math.random() - 0.5) * 180
        const rotate = Math.random() * 720 - 360
        const size = 6 + Math.random() * 8
        const colors = ['#ffb4ab', '#d0bcff', '#99cbff', '#c1d02c', '#ffb77b', '#f48fb1', '#ffe16e']
        return {
          id: index,
          style: {
            left: `${left}%`,
            animationDelay: `${delay}s`,
            animationDuration: `${duration}s`,
            '--drift': `${drift}px`,
            '--rotate': `${rotate}deg`,
            width: `${size}px`,
            height: `${size * (0.6 + Math.random() * 0.8)}px`,
            background: colors[index % colors.length],
          } as React.CSSProperties,
        }
      }),
    [],
  )
  return (
    <div className="confetti" aria-hidden="true">
      {pieces.map((piece) => (
        <span key={piece.id} className="confetti__piece" style={piece.style} />
      ))}
    </div>
  )
}
