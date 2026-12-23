// Pixel art for the memory cards. The outline and the shade along the bottom are added when drawing.

const SPRITES = {
  check: ['.......ww', '......www', 'ww...www.', 'www.www..', '.wwwww...', '..www....', '...w.....'],
  cross: ['ww...ww', 'www.www', '.wwwww.', '..www..', '.wwwww.', 'www.www', 'ww...ww'],
  flip: ['..w........', '.ww........', 'wwwwwwwww..', '.ww........', '..w.....w..', '........ww.', '..wwwwwwwww', '........ww.', '........w..'],
  undo: ['...w.....', '..ww.....', '.wwwwww..', 'wwwwwwww.', '.wwwwwwww', '..ww...ww', '...w...ww', '......ww.'],
  decks: ['www.www', 'www.www', 'www.www', '.......', 'www.www', 'www.www', 'www.www'],
  coin: ['..llll..', '.lyyyyd.', 'lyylkyyd', 'lyylkyyd', 'lyylkyyd', 'lyylkyyd', '.yyyyyd.', '..dddd..'],
  star: ['..w..', '..w..', 'wwwww', '..w..', '..w..'],
  cloud: ['........wwwww...........', '......wwwwwwwww..www....', '...ww.wwwwwwwwwwwwwww...', '..wwwwwwwwwwwwwwwwwwwww.', '.wwwwwwwwwwwwwwwwwwwwwww', 'wwwwwwwwwwwwwwwwwwwwwwww', '..wwwwwwwwwwwwwwwwwww...'],
  cloudlet: ['....www.......', '..wwwwwwwww...', '.wwwwwwwwwwww.', 'wwwwwwwwwwwwww', '...wwwwwwww...'],
  book: ['.wwww...wwww.', 'wwwwww.wwwwww', 'wsssww.wwsssw', 'wwwwww.wwwwww', 'wsssww.wwsssw', 'wwwwww.wwwwww', 'wsssww.wwsssw', 'wwwwwwwwwwwww', '.ssss.w.ssss.'],
  bulb: ['...yyyyy...', '..yllyyyy..', '.yllyyyyyd.', '.ylyyyyyyd.', '.yyyyyyyyd.', '..yyyyyyd..', '...yyyyd...', '....yyd....', '....www....', '....ggg....', '.....g.....'],
  disc: ['....wwwwww....', '..wwwwwwwwww..', '.wwwwwwwwwwww.', '.wwwwwwwwwwww.', 'wwwwwwwwwwwwww', 'wwwwwwwwwwwwww', 'wwwwwwwwwwwwww', 'wwwwwwwwwwwwww', 'wwwwwwwwwwwwww', 'wwwwwwwwwwwwww', '.wwwwwwwwwwww.', '.wwwwwwwwwwww.', '..wwwwwwwwww..', '....wwwwww....'],
}
const COLORS: Record<string, string> = { w: '#fff', l: '#fff3a6', y: '#ffc91f', d: '#c97a00', k: '#a35c00', s: '#b9c6ee', g: '#8d98c9' }
const OUTLINE = '#0b0d2b'
const SHADE = '#c9d2f2'
const NEIGHBOURS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]

export type SpriteName = keyof typeof SPRITES
type SpriteOptions = { color?: string; shade?: string; outline?: boolean }

/** An SVG of the sprite, `width` pixels wide. Only the white pixels take `color` and `shade`. */
export function sprite(name: SpriteName, width: number, { color = COLORS.w, outline = true, shade = outline ? SHADE : color }: SpriteOptions = {}): string {
  const rows: string[] = SPRITES[name]
  const [columns, height] = [rows[0].length, rows.length]
  const filled = (x: number, y: number) => (rows[y]?.[x] ?? '.') !== '.'
  const colorAt = (x: number, y: number) => {
    if (rows[y][x] !== 'w') return COLORS[rows[y][x]]
    return filled(x, y + 1) ? color : shade
  }
  const margin = outline ? 1 : 0
  let pixels = ''
  for (let y = -margin; y < height + margin; y++) {
    for (let x = -margin; x < columns + margin; x++) {
      const onEdge = outline && !filled(x, y) && NEIGHBOURS.some(([dx, dy]) => filled(x + dx, y + dy))
      if (!filled(x, y) && !onEdge) continue
      // Slightly oversized, so that no hairline shows between neighbouring pixels.
      pixels += `<rect x="${x}" y="${y}" width="1.02" height="1.02" fill="${onEdge ? OUTLINE : colorAt(x, y)}"/>`
    }
  }
  return `<svg class="sprite" viewBox="${-margin} ${-margin} ${columns + 2 * margin} ${height + 2 * margin}" width="${width}" shape-rendering="crispEdges" aria-hidden="true">${pixels}</svg>`
}

export const CHECK_COLORS = { color: '#5cf29c', shade: '#0f9a57' }
export const CROSS_COLORS = { color: '#ff7384', shade: '#b81f40' }
