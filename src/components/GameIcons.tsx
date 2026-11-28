import React from 'react'

interface IconProps {
  size?: number | string
  className?: string
  color?: string
  opacity?: number
}

export function MineIcon({ size = 24, className, color = 'currentColor', opacity = 1 }: IconProps) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 67.73333 67.73333"
      aria-hidden="true"
      style={{ opacity }}
    >
      <path
        fill={color}
        d="m31.7163,3.3631a30.548,30.548 0,0 0,-7.1333 1.4111l-0.9592,11.3107 -11.1812,-3.8699a30.548,30.548 0,0 0,-4.265 5.3445l6.93,9.8402 -11.5519,4.4136a30.548,30.548 0,0 0,-0.066 2.0088,30.548 30.548,45 0,0 0.3378,4.531l12.0292,3.1888 -6.053,10.8791a30.548,30.548 0,0 0,4.5152 4.7331l11.2016,-5.2602 2.2807,11.8329a30.548,30.548 0,0 0,6.2356 0.6433,30.548,30.548 0,0,0 0.562,-0.0054l4.9793,-10.7525 8.825,7.169a30.548,30.548 45,0 0,5.9559 -4.1513l-2.9082,-10.7376 10.721,-0.1702a30.548,30.548 0,0 0,2.0719 -7.3458l-8.6599,-6.0293 7.8568,-6.8079a30.548,30.548 45,0 0,-3.046 -7.1587l-10.3516,0.9334 1.6656,-10.4093a30.548,30.548 135,0 0,-6.7353 -3.6055l-7.5517,7.5928z"
      />
      <path
        fill={color}
        d="m33.8667,33.8667m-25.1566,0a25.1566,25.1566 0,1 1,50.3131 0,25.1566,25.1566 0,1 1 -50.3131,0"
      />
    </svg>
  )
}

export function FlagIcon({ size = 24, className, color = 'currentColor', opacity = 1 }: IconProps) {
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" style={{ opacity }}>
      <path
        fill={color}
        d="M14.4 6l-.24-1.2c-.09-.46-.5-.8-.98-.8H6c-.55 0-1 .45-1 1v15c0 .55.45 1 1 1s1-.45 1-1v-6h5.6l.24 1.2c.09.47.5.8.98.8H19c.55 0 1-.45 1-1V7c0-.55-.45-1-1-1h-4.6z"
      />
    </svg>
  )
}

export function QuestionIcon({ size = 24, className, color = 'currentColor', opacity = 1 }: IconProps) {
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" style={{ opacity }}>
      <path
        fill={color}
        d="M7.92 7.54c-.8-.34-1.14-1.33-.66-2.05C8.23 4.05 9.85 3 11.99 3c2.35 0 3.96 1.07 4.78 2.41.7 1.15 1.11 3.3.03 4.9-1.2 1.77-2.35 2.31-2.97 3.45-.15.27-.24.49-.3.94-.09.73-.69 1.3-1.43 1.3-.87 0-1.58-.75-1.48-1.62.06-.51.18-1.04.46-1.54.77-1.39 2.25-2.21 3.11-3.44.91-1.29.4-3.7-2.18-3.7-1.17 0-1.93.61-2.4 1.34-.39.68-1.12.86-1.73.61zM14 20c0 1.1-.9 2-2 2s-2-.9-2-2c0-1.1.9-2 2-2s2 .9 2 2z"
      />
    </svg>
  )
}

export function TimerIcon({ size = 24, className, color = 'currentColor', opacity = 1 }: IconProps) {
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" style={{ opacity }}>
      <path
        fill={color}
        d="M11.99 2C6.47 2 2 6.48 2 12s4.47 10 9.99 10C17.52 22 22 17.52 22 12S17.52 2 11.99 2zM12 20c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8zm.5-13H11v6l5.25 3.15.75-1.23-4.5-2.67z"
      />
    </svg>
  )
}

export function HintIcon({ size = 24, className, color = 'currentColor', opacity = 1 }: IconProps) {
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" style={{ opacity }}>
      <path
        fill={color}
        d="M12 3c-.46 0-.93.04-1.4.14C7.84 3.67 5.64 5.9 5.12 8.66c-.48 2.61.48 5.01 2.22 6.56.43.38.66.91.66 1.47V19c0 1.1.9 2 2 2h.28c.35.6.98 1 1.72 1s1.38-.4 1.72-1H14c1.1 0 2-.9 2-2v-2.31c0-.55.22-1.09.64-1.46C18.09 13.95 19 12.08 19 10c0-3.87-3.13-7-7-7zm.5 11h-1v-2.59L9.67 9.59l.71-.71L12 10.5l1.62-1.62.71.71-1.83 1.83V14zm1 5c-.01 0-.02-.01-.03-.01V19h-2.94v-.01c-.01 0-.02.01-.03.01-.28 0-.5-.22-.5-.5s.22-.5.5-.5c.01 0 .02.01.03.01V18h2.94v.01c.01 0 .02-.01.03-.01.28 0 .5.22.5.5s-.22.5-.5.5zm0-2h-3c-.28 0-.5-.22-.5-.5s.22-.5.5-.5h3c.28 0 .5.22.5.5s-.22.5-.5.5z"
      />
    </svg>
  )
}

export function RetryIcon({ size = 24, className, color = 'currentColor', opacity = 1 }: IconProps) {
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" style={{ opacity }}>
      <path
        fill={color}
        d="M12 5V2.21c0-.45-.54-.67-.85-.35l-3.8 3.79c-.2.2-.2.51 0 .71l3.79 3.79c.32.31.86.09.86-.36V7c3.73 0 6.68 3.42 5.86 7.29-.47 2.27-2.31 4.1-4.57 4.57-3.57.75-6.75-1.7-7.23-5.01-.07-.48-.49-.85-.98-.85-.6 0-1.08.53-1 1.13.62 4.39 4.8 7.64 9.53 6.72 3.12-.61 5.63-3.12 6.24-6.24C20.84 9.48 16.94 5 12 5z"
      />
    </svg>
  )
}

export function TouchIcon({ size = 24, className, color = 'currentColor', opacity = 1 }: IconProps) {
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" style={{ opacity }}>
      <path
        fill={color}
        d="M8.79 9.24V5.5c0-1.38 1.12-2.5 2.5-2.5s2.5 1.12 2.5 2.5v3.74c1.21-.81 2-2.18 2-3.74 0-2.49-2.01-4.5-4.5-4.5s-4.5 2.01-4.5 4.5c0 2.06.79 3.43 2 4.24zm5.5 2.47c-.28-.14-.58-.21-.89-.21h-.61v-6c0-.83-.67-1.5-1.5-1.5s-1.5.67-1.5 1.5v10.74l-3.44-.72c-.37-.08-.76.04-1.03.31-.43.44-.43 1.14 0 1.58l4.01 4.01c.38.37.89.58 1.42.58h6.1c1 0 1.84-.73 1.98-1.72l.63-4.47c.12-.85-.32-1.69-1.09-2.07l-4.08-2.03z"
      />
    </svg>
  )
}

export function AntimineLogo({ size = 26, color = 'currentColor' }: IconProps) {
  return <MineIcon size={size} color={color} />
}
