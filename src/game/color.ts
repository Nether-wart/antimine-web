export function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '')
  const value = clean.length === 3
    ? clean.split('').map((char) => char + char).join('')
    : clean.padStart(6, '0').slice(0, 6)
  return [
    Number.parseInt(value.slice(0, 2), 16),
    Number.parseInt(value.slice(2, 4), 16),
    Number.parseInt(value.slice(4, 6), 16),
  ]
}

export function relativeLuminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map((channel) => {
    const value = channel / 255
    return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

export function contrastColor(hex: string): string {
  return relativeLuminance(hex) > 0.42 ? '#1a1a1a' : '#ffffff'
}

export function mixColor(a: string, b: string, amount: number): string {
  const [ar, ag, ab] = hexToRgb(a)
  const [br, bg, bb] = hexToRgb(b)
  const mix = (x: number, y: number) => Math.round(x + (y - x) * amount)
  return `rgb(${mix(ar, br)}, ${mix(ag, bg)}, ${mix(ab, bb)})`
}

export function tint(hex: string, amount: number): string {
  return mixColor(hex, relativeLuminance(hex) > 0.4 ? '#000000' : '#ffffff', amount)
}

export function isLight(hex: string): boolean {
  return relativeLuminance(hex) > 0.42
}
