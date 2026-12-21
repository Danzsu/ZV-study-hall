const glyphs = {
  overview: 'M1 1h14v14H1zm2 2v3h4V3zm6 0v3h4V3zM3 8v5h4V8zm6 0v5h4V8z',
  books: 'M1 2h3v12H1zm5 0h3v12H6zm4 1 3-1 3 11-3 1z',
  entry: 'M3 2h2v2h3v2h3v2h3v2h-3v2H8v2H5v2H3z',
  back: 'M6 2h3v2H7v2H5v1h10v2H5v1h2v2h2v2H6v-2H4v-2H2V6h2V4h2z',
  next: 'M7 2h3v2h2v2h2v4h-2v2h-2v2H7v-2h2v-2h2V9H1V7h10V6H9V4H7z',
  flag: 'M2 1h2v1h10v2h-2v2h-2v2h2v2H4v5H2zm2 3v4h5V6h2V4z',
  pause: 'M3 2h4v12H3zm6 0h4v12H9z',
  replay: 'M5 2h5v2H5zm5 1h2v2h-2zm2-2h2v6H8V5h4zM3 3h2v2H3zM2 5h2v6H2zm1 6h2v2H3zm2 1h6v2H5zm6-1h2v2h-2zm1-2h2v2h-2z',
  end: 'M2 2h2v1h2v2h2v2h2v2H8v2H6v2H4v1H2zm9 0h3v12h-3z',
  list: 'M2 2h3v3H2zm5 0h7v3H7zM2 7h3v3H2zm5 0h7v3H7zm-5 5h3v3H2zm5 0h7v3H7z',
} as const

// Pixel Icon Library by Gerrit Halfmann, from the Pixel Arcade Kit. See pixel-icons.LICENSE.
const kitGlyphs = {
  search: 'M22 22h-2v-2h2v2Zm-2-2h-2v-2h2v2Zm-6-2H6v-2h8v2Zm4 0h-2v-2h2v2ZM6 16H4v-2h2v2Zm10 0h-2v-2h2v2ZM4 14H2V6h2v8Zm14 0h-2V6h2v8ZM6 6H4V4h2v2Zm10 0h-2V4h2v2Zm-2-2H6V2h8v2Z',
  close: 'M7 19H5V17H7V19ZM19 19H17V17H19V19ZM9 15V17H7V15H9ZM17 17H15V15H17V17ZM11 15H9V13H11V15ZM15 15H13V13H15V15ZM13 13H11V11H13V13ZM11 11H9V9H11V11ZM15 11H13V9H15V11ZM9 9H7V7H9V9ZM17 9H15V7H17V9ZM7 7H5V5H7V7ZM19 7H17V5H19V7Z',
  check: 'M10 18H8v-2h2v2Zm-2-2H6v-2h2v2Zm4-2v2h-2v-2h2Zm-6 0H4v-2h2v2Zm8 0h-2v-2h2v2Zm2-2h-2v-2h2v2Zm2-2h-2V8h2v2Zm2-2h-2V6h2v2Z',
  play: 'M15 11h-2V9h2zm0 4h-2v-2h2zm-2 2h-2v-2h2zm0-8h-2V7h2zm-2-2H9V5h2zM9 21H7V3h2zm6-8h2v-2h-2zm-6 4h2v2H9z',
} as const

export function PixelIcon({ name, size = 18, className }: {
  name: keyof typeof glyphs | keyof typeof kitGlyphs; size?: number; className?: string
}) {
  const kit = name === 'search' || name === 'close' || name === 'check' || name === 'play'
  return <svg className={className} width={size} height={size} viewBox={kit ? '0 0 24 24' : '0 0 16 16'}
    aria-hidden="true" focusable="false" shapeRendering="crispEdges">
    <path d={kit ? kitGlyphs[name] : glyphs[name]} fill="currentColor" fillRule={kit ? 'nonzero' : 'evenodd'} />
  </svg>
}
