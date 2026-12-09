'use client'

import { useEffect, useId, useState } from 'react'

/**
 * Renders a Mermaid diagram from the lesson text. Mermaid is large, so it is
 * loaded only on the lesson page and only once a diagram is on screen.
 * If rendering fails, the diagram's labels are shown as a plain list instead
 * of an error.
 */
let mermaidReady: Promise<typeof import('mermaid').default> | null = null

function loadMermaid() {
  if (!mermaidReady) {
    mermaidReady = import('mermaid').then((m) => {
      m.default.initialize({
        startOnLoad: false,
        securityLevel: 'strict',
        theme: 'base',
        themeVariables: {
          fontFamily: 'system-ui, -apple-system, Segoe UI, sans-serif',
          fontSize: '14px',
          primaryColor: '#EEF0FF',
          primaryBorderColor: '#7C5CFC',
          primaryTextColor: '#1F2340',
          lineColor: '#7C5CFC',
          secondaryColor: '#FFF4E5',
          tertiaryColor: '#F4F6FB',
        },
        flowchart: { htmlLabels: false, curve: 'basis' },
      })
      return m.default
    })
  }
  return mermaidReady
}

function fallbackLabels(code: string): string[] {
  const labels = new Set<string>()
  const re = /[\[{]([^\]}]+)[\]}]/g
  let m: RegExpExecArray | null
  while ((m = re.exec(code)) !== null) labels.add(m[1].trim())
  return Array.from(labels)
}

export default function Mermaid({ code }: { code: string }) {
  const id = 'mmd-' + useId().replace(/[^a-zA-Z0-9]/g, '')
  const [svg, setSvg] = useState<string | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let cancelled = false
    loadMermaid()
      .then((mermaid) => mermaid.render(id, code))
      .then(({ svg }) => { if (!cancelled) setSvg(svg) })
      .catch(() => { if (!cancelled) setFailed(true) })
    return () => { cancelled = true }
  }, [code, id])

  if (failed) {
    return (
      <ul style={{ margin: '8px 0', paddingLeft: 20, color: 'var(--text2)', fontSize: '0.85rem' }}>
        {fallbackLabels(code).map((l) => <li key={l}>{l}</li>)}
      </ul>
    )
  }

  return (
    <div
      style={{
        background: '#FFFFFF',
        border: '1px solid var(--border)',
        borderRadius: 12,
        padding: 12,
        margin: '12px 0',
        overflowX: 'auto',
        minHeight: svg ? undefined : 80,
      }}
      // Mermaid output with securityLevel 'strict' (labels are escaped). The
      // source is our own lesson text from private storage, not user input.
      dangerouslySetInnerHTML={svg ? { __html: svg } : undefined}
    />
  )
}
