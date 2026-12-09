'use client'

import ReactMarkdown, { type Components } from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { Children, isValidElement, type ReactNode } from 'react'
import Mermaid from '@/components/lesson/Mermaid'
import { sectionAnchor } from '@/lib/lessons'

function plainText(node: ReactNode): string {
  if (typeof node === 'string' || typeof node === 'number') return String(node)
  if (Array.isArray(node)) return node.map(plainText).join('')
  if (isValidElement(node)) return plainText((node.props as { children?: ReactNode }).children)
  return ''
}

const components: Components = {
  h2: ({ children }) => (
    <h2 style={{ fontSize: '1.05rem', fontWeight: 800, color: 'var(--text)', margin: '22px 0 8px' }}>
      {children}
    </h2>
  ),
  h3: ({ children }) => {
    // "12.6 Escrow: …" → anchor s-12-6, so quiz links can jump straight here.
    const m = plainText(children).match(/^(\d+\.\d+)\b/)
    return (
      <h3
        id={m ? sectionAnchor(m[1]) : undefined}
        style={{
          fontSize: '1rem', fontWeight: 800, color: 'var(--text)',
          margin: '26px 0 8px', scrollMarginTop: 'calc(var(--top-h) + 12px)',
        }}
      >
        {children}
      </h3>
    )
  },
  p: ({ children }) => (
    <p style={{ margin: '8px 0', lineHeight: 1.65, color: 'var(--text2)', fontSize: '0.92rem' }}>{children}</p>
  ),
  strong: ({ children }) => <strong style={{ color: 'var(--text)', fontWeight: 700 }}>{children}</strong>,
  ul: ({ children }) => (
    <ul style={{ margin: '6px 0', paddingLeft: 20, listStyle: 'disc', color: 'var(--text2)', fontSize: '0.92rem', lineHeight: 1.6 }}>
      {children}
    </ul>
  ),
  ol: ({ children, start }) => (
    <ol start={start} style={{ margin: '6px 0', paddingLeft: 20, listStyle: 'decimal', color: 'var(--text2)', fontSize: '0.92rem', lineHeight: 1.6 }}>
      {children}
    </ol>
  ),
  li: ({ children }) => <li style={{ margin: '3px 0' }}>{children}</li>,
  hr: () => <hr style={{ border: 0, borderTop: '1px solid var(--border)', margin: '20px 0' }} />,
  blockquote: ({ children }) => (
    <blockquote style={{
      margin: '12px 0', padding: '10px 14px', borderLeft: '4px solid var(--accent)',
      background: 'var(--surface2)', borderRadius: '0 10px 10px 0',
    }}>
      {children}
    </blockquote>
  ),
  table: ({ children }) => (
    <div style={{ overflowX: 'auto', margin: '10px 0' }}>
      <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: '0.85rem' }}>{children}</table>
    </div>
  ),
  th: ({ children }) => (
    <th style={{ textAlign: 'left', padding: '6px 8px', borderBottom: '2px solid var(--border)', color: 'var(--text)' }}>
      {children}
    </th>
  ),
  td: ({ children }) => (
    <td style={{ padding: '6px 8px', borderBottom: '1px solid var(--border)', color: 'var(--text2)' }}>{children}</td>
  ),
  code: ({ className, children }) => {
    const lang = /language-(\w+)/.exec(className ?? '')?.[1]
    const code = Children.toArray(children).map(plainText).join('').replace(/\n$/, '')
    if (lang === 'mermaid') return <Mermaid code={code} />
    return (
      <code style={{
        background: 'var(--surface2)', border: '1px solid var(--border)', borderRadius: 4,
        padding: '1px 5px', fontSize: '0.86em', fontFamily: 'ui-monospace, Menlo, monospace',
      }}>
        {children}
      </code>
    )
  },
  img: ({ src, alt }) => {
    if (!src || typeof src !== 'string') return null
    return (
      <a href={src} target="_blank" rel="noopener noreferrer" style={{ display: 'block', margin: '14px 0' }}>
        <img
          src={src}
          alt={alt ?? ''}
          loading="lazy"
          style={{
            display: 'block', width: '100%', height: 'auto', borderRadius: 12,
            border: '1px solid var(--border)', background: '#fff',
          }}
        />
      </a>
    )
  },
  // A mermaid block arrives as <pre><code>; drop the <pre> so the diagram
  // isn't wrapped in a monospace box.
  pre: ({ children }) => <>{children}</>,
}

export default function LessonMarkdown({ text }: { text: string }) {
  return (
    <div className="lesson-md">
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>
        {text}
      </ReactMarkdown>
    </div>
  )
}
