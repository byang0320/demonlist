export const backgroundPatterns = [
  { value: 'none', label: 'None' },
  { value: 'diamonds', label: 'Diamonds' },
  { value: 'triangles', label: 'Triangle mesh' },
  { value: 'cubes', label: 'Isometric blocks' },
  { value: 'octagons', label: 'Octagons and squares' },
  { value: 'pinwheels', label: 'Pinwheels' },
  { value: 'checker', label: 'Checker plates' },
] as const

export type BackgroundPattern = (typeof backgroundPatterns)[number]['value']
export const defaultBackgroundPattern: BackgroundPattern = 'diamonds'

export function isBackgroundPattern(value: unknown): value is BackgroundPattern {
  return backgroundPatterns.some((pattern) => pattern.value === value)
}
