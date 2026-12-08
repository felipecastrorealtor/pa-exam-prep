import Image from 'next/image'
import type { CSSProperties, ReactNode } from 'react'

/**
 * Professor Ollie — the study-coach mascot.
 *
 * Images live in /public/mascot (386×386 WebP, transparent, edges cleaned).
 * Messages are NEVER baked into the image: every line Ollie "says" is plain
 * text beside him, so it can be localised EN/ES.
 *
 * Rules (from the mascot kit):
 *  - No sad pose for students: a wrong answer or low score uses
 *    'encouraging' or 'determined'. The sad file is deliberately not shipped.
 *  - No mascot during mock-exam questions, admin or settings.
 *  - Does not imply any affiliation with the PA Real Estate Commission.
 */
export type OlliePose =
  | 'achievement' | 'agency' | 'calendar' | 'checklist' | 'closing'
  | 'correct' | 'determined' | 'encouraging' | 'error' | 'financing'
  | 'graduation' | 'headset' | 'hint' | 'house' | 'inspection'
  | 'key' | 'law' | 'math' | 'neutral' | 'premium'
  | 'protection' | 'reading' | 'review' | 'search' | 'sleeping'
  | 'streak' | 'surprised' | 'survey' | 'taxes' | 'teaching'
  | 'thinking' | 'timer' | 'trophy' | 'welcome' | 'whiteboard'

/** Soft halo behind Ollie. Needed on the dark theme, where his navy blazer
 *  otherwise sinks into the background. */
const GLOW: Record<string, string> = {
  accent:  'rgba(79, 142, 247, 0.38)',
  success: 'rgba(34, 197, 94, 0.35)',
  warm:    'rgba(245, 158, 11, 0.32)',
  gold:    'rgba(245, 166, 35, 0.38)',
  violet:  'rgba(124, 92, 252, 0.35)',
}
export type OllieGlow = keyof typeof GLOW

interface OllieProps {
  pose: OlliePose
  /** Rendered width and height in px. The source is 386px, so keep ≤ 190 for
   *  crisp 2× screens. */
  size?: number
  glow?: OllieGlow | false
  /** Empty by default: Ollie is decorative next to his text. Pass a short
   *  description only where the image carries meaning on its own. */
  alt?: string
  priority?: boolean
  className?: string
  style?: CSSProperties
}

export default function Ollie({
  pose, size = 96, glow = 'accent', alt = '', priority, className, style,
}: OllieProps) {
  return (
    <div
      className={className}
      style={{ position: 'relative', width: size, height: size, flexShrink: 0, ...style }}
    >
      {glow && (
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: '9%',
            borderRadius: '50%',
            background: `radial-gradient(circle, ${GLOW[glow]}, transparent 70%)`,
          }}
        />
      )}
      <Image
        src={`/mascot/ollie-${pose}.webp`}
        alt={alt}
        width={size}
        height={size}
        priority={priority}
        style={{ position: 'relative', width: size, height: size, objectFit: 'contain' }}
      />
    </div>
  )
}

/**
 * Ollie beside a short message — the standard card used on Home and in
 * empty states. Theme-aware through the app's CSS variables.
 */
export function OllieCard({
  pose, title, children, glow = 'accent', size = 104, tint, priority, compact,
}: {
  pose: OlliePose
  title?: ReactNode
  children?: ReactNode
  glow?: OllieGlow | false
  size?: number
  /** rgba() used for the card's gradient and border. Defaults to violet. */
  tint?: string
  priority?: boolean
  /** No card chrome — for use inside an existing card or empty state. */
  compact?: boolean
}) {
  const t = tint ?? 'rgba(124, 92, 252, 0.35)'
  return (
    <div
      className={compact ? undefined : 'card'}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 6,
        padding: compact ? 0 : '8px 14px 8px 4px',
        ...(compact ? {} : {
          background: `linear-gradient(135deg, ${t.replace(/[\d.]+\)$/, '0.16)')}, var(--surface) 70%)`,
          border: `1px solid ${t}`,
        }),
        textAlign: 'left',
      }}
    >
      <Ollie pose={pose} size={size} glow={glow} priority={priority} />
      <div style={{ flex: 1, minWidth: 0 }}>
        {title && (
          <div style={{ fontSize: '1rem', fontWeight: 800, color: 'var(--text)', marginBottom: 3 }}>
            {title}
          </div>
        )}
        {children && (
          <div style={{ fontSize: '0.82rem', lineHeight: 1.45, color: 'var(--text2)' }}>
            {children}
          </div>
        )}
      </div>
    </div>
  )
}
