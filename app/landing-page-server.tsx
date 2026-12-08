import type { Metadata } from 'next'
import LandingContent from '@/components/landing/LandingContent'

export const metadata: Metadata = {
  title: 'Real Estate PA Exam — Get Ready to Pass',
  description:
    'Master the Pennsylvania Real Estate exam with 1,320 practice questions, bilingual (EN/ES) flashcards, AI-powered explanations and Professor Ollie, your study coach. $20/month — cancel anytime.',
}

export default function LandingPage() {
  return <LandingContent />
}
