/**
 * Small "BETA" seal for features still being tested with students.
 * Pure SVG so it stays crisp at any size and needs no image file.
 */
export default function BetaBadge({
  lang = 'en',
  size = 'sm',
}: {
  lang?: 'en' | 'es'
  size?: 'sm' | 'md'
}) {
  const h = size === 'md' ? 22 : 18
  const w = Math.round(h * 2.9)
  const title = lang === 'es' ? 'Beta: todavía en prueba' : 'Beta: still in testing'
  return (
    <svg
      width={w}
      height={h}
      viewBox="0 0 58 20"
      role="img"
      aria-label={title}
      style={{ display: 'inline-block', verticalAlign: 'middle', flexShrink: 0 }}
    >
      <title>{title}</title>
      <defs>
        <linearGradient id="beta-grad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#F97316" />
        </linearGradient>
      </defs>
      <rect x="0.5" y="0.5" width="57" height="19" rx="9.5" fill="url(#beta-grad)" />
      {/* flask: "in testing" */}
      <path
        d="M8.2 5h3.6M9 5v3.2L6.4 13.4a1.2 1.2 0 0 0 1.1 1.8h5a1.2 1.2 0 0 0 1.1-1.8L11 8.2V5"
        fill="none"
        stroke="#fff"
        strokeWidth="1.3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M7.6 11.6h4.8l1.2 2.3a.6.6 0 0 1-.5.9H6.9a.6.6 0 0 1-.5-.9z" fill="#fff" opacity="0.9" />
      <text
        x="35"
        y="14"
        textAnchor="middle"
        fontFamily="system-ui, -apple-system, Segoe UI, sans-serif"
        fontSize="10.5"
        fontWeight="800"
        letterSpacing="1"
        fill="#fff"
      >
        BETA
      </text>
    </svg>
  )
}
