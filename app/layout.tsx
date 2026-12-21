import type { Metadata, Viewport } from 'next'
import './globals.css'
import ThemeSync from '@/components/theme/ThemeSync'
import { themeInitScript } from '@/lib/theme'

export const metadata: Metadata = {
  title: {
    default: 'Real Estate PA Exam',
    template: '%s | Real Estate PA Exam',
  },
  description:
    'Master the Pennsylvania Real Estate exam with 1,320 practice questions, flashcards, and AI-powered explanations. Available in English and Spanish.',
  keywords: ['PA real estate exam', 'Pennsylvania real estate license', 'real estate practice test'],
  robots: { index: true, follow: true },
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#0f1117',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    // data-theme="dark" is only the server's default. The script below swaps
    // in the theme saved on this device before the first paint — which is why
    // <html> carries suppressHydrationWarning.
    <html lang="en" data-theme="dark" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="antialiased" style={{ background: 'var(--bg)', color: 'var(--text)', minHeight: '100dvh' }}>
        <ThemeSync />
        {children}
      </body>
    </html>
  )
}
