/** The colors the attributes guide's frame demo shows (#800), one page each. */
export const COLORS = { teal: '#0f766e', amber: '#b45309', rose: '#be123c' } as const

export function entries() {
  return Object.keys(COLORS).map((color) => ({ color }))
}

export function load({ params }: { params: { color: keyof typeof COLORS } }) {
  return { hex: COLORS[params.color] }
}
