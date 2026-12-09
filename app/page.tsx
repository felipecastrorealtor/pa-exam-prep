import type { Metadata } from 'next'
import LandingContent from '@/components/landing/LandingContent'

export const metadata: Metadata = {
  title: 'Real Estate PA Exam — Get Ready to Pass',
  description:
    'Master the Pennsylvania Real Estate exam with 1,320 practice questions, written and audio lessons for all 22 units, bilingual (EN/ES) flashcards and AI-powered explanations. $20/month — cancel anytime.',
}

export default function LandingPage() {
  return <LandingContent />
}
