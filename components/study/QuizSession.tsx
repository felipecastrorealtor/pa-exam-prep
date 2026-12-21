'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import { useRouter } from 'next/navigation'
import clsx from 'clsx'
import ReportErrorButton from '@/components/study/ReportErrorButton'
import LessonLinks from '@/components/lesson/LessonLinks'
import ListenButton from '@/components/ui/ListenButton'
import { stopSpeaking, type SpeechSegment } from '@/lib/speech'
import { track } from '@/lib/analytics'
import Ollie, { type OlliePose, type OllieGlow } from '@/components/ui/Ollie'
import { currentLevel, levelIndex } from '@/lib/levels'

// ── Types ────────────────────────────────────────────────────────────────────

export interface SerializedQuestion {
  id: string
  legacyId: number
  questionEn: string
  optionAEn: string
  optionBEn: string
  optionCEn: string
  optionDEn: string
  correct: 'A' | 'B' | 'C' | 'D'
  explanationEn: string
  pageRef: number | null
  questionEs: string | null
  optionAEs: string | null
  optionBEs: string | null
  optionCEs: string | null
  optionDEs: string | null
  explanationEs: string | null
  mastery: number
  attempts: number
}

interface Props {
  /** null = an all-units session. Never 0: there is no unit 0. */
  unitId: number | null
  unitTitleEn: string
  unitTitleEs: string | null
  questions: SerializedQuestion[]
  initialLang: 'en' | 'es'
  mode: 'quiz' | 'review' | 'exam'
}

type AnswerLetter = 'A' | 'B' | 'C' | 'D'
const LETTERS: AnswerLetter[] = ['A', 'B', 'C', 'D']

/** PSI's cut score for the Pennsylvania salesperson exam. */
const PASS_MARK = 75

// ── Helpers ──────────────────────────────────────────────────────────────────

function formatTime(sec: number) {
  const m = Math.floor(sec / 60)
  const s = sec % 60
  return `${m}:${s.toString().padStart(2, '0')}`
}

function MasteryDots({ level }: { level: number }) {
  return (
    <div className="flex gap-1" aria-label={`Mastery level ${level} of 3`}>
      {[1, 2, 3].map((i) => (
        <div
          key={i}
          className={clsx(
            'w-2 h-2 rounded-full transition-colors',
            i <= level
              ? 'bg-emerald-500'
              : 'bg-gray-200 dark:bg-gray-700'
          )}
        />
      ))}
    </div>
  )
}

// ── Main component ───────────────────────────────────────────────────────────

export default function QuizSession({
  unitId,
  unitTitleEn,
  unitTitleEs,
  questions: rawQuestions,
  initialLang,
  mode,
}: Props) {
  const router = useRouter()
  const sessionStart = useRef(Date.now())
  const timerRef    = useRef<ReturnType<typeof setInterval> | null>(null)

  // Sort review mode: unseen / wrong first, mastered last
  const [questions] = useState<SerializedQuestion[]>(() =>
    mode === 'review'
      ? [...rawQuestions].sort((a, b) => a.mastery - b.mastery)
      : rawQuestions
  )

  const [lang, setLang]         = useState<'en' | 'es'>(initialLang)
  const [idx, setIdx]           = useState(0)
  const [selected, setSelected] = useState<AnswerLetter | null>(null)
  const [revealed, setRevealed] = useState(false)   // feedback shown?
  const [elapsed, setElapsed]   = useState(0)
  const [submitting, setSubmitting] = useState(false)
  const [done, setDone]         = useState(false)

  // Session counters
  const [answered, setAnswered]         = useState(0)
  const [correct, setCorrect]           = useState(0)
  const [sessionXP, setSessionXP]       = useState(0)
  const [achievements, setAchievements] = useState<string[]>([])
  const [xpToast, setXpToast]           = useState<{ xp: number; k: number } | null>(null)
  // Shown when an answer pushes total XP across a level threshold (lib/levels ladder).
  const [levelUp, setLevelUp]           = useState<{ n: number; en: string; es: string; k: number } | null>(null)

  // Per-question mastery (local mirror so UI updates instantly)
  const [masteryMap, setMasteryMap] = useState<Record<string, number>>(() => {
    const m: Record<string, number> = {}
    for (const q of rawQuestions) m[q.id] = q.mastery
    return m
  })

  // Exam mode: collect all answers, submit at the end
  const [examAnswers, setExamAnswers] = useState<Record<string, AnswerLetter>>({})
  const [examResults, setExamResults] = useState<Record<string, boolean>>({}) // questionId → correct
  const [reviewWrongOnly, setReviewWrongOnly] = useState(false)
  // True while the answers are being written to the server after the exam.
  const [grading, setGrading]         = useState(false)
  const [confirmFinish, setConfirmFinish] = useState(false)
  // Guards a second grading pass — the Finish button and the final answer can
  // both fire, and each one would spend the attempts again.
  const gradingRef = useRef(false)

  // ── Timer ──────────────────────────────────────────────────────────────────
  useEffect(() => {
    timerRef.current = setInterval(
      () => setElapsed(Math.floor((Date.now() - sessionStart.current) / 1000)),
      1000
    )
    return () => { if (timerRef.current) clearInterval(timerRef.current) }
  }, [])

  const stopTimer = useCallback(() => {
    if (timerRef.current) { clearInterval(timerRef.current); timerRef.current = null }
  }, [])

  // ── Derived ────────────────────────────────────────────────────────────────
  const q        = questions[idx]
  const progress = ((idx + (revealed ? 1 : 0)) / questions.length) * 100
  const unitTitle = lang === 'es' ? (unitTitleEs || unitTitleEn) : unitTitleEn

  function qText(q: SerializedQuestion) {
    return lang === 'es' && q.questionEs ? q.questionEs : q.questionEn
  }
  function optText(q: SerializedQuestion, l: AnswerLetter) {
    if (lang === 'es') {
      const map = { A: q.optionAEs, B: q.optionBEs, C: q.optionCEs, D: q.optionDEs }
      if (map[l]) return map[l]!
    }
    const map = { A: q.optionAEn, B: q.optionBEn, C: q.optionCEn, D: q.optionDEn }
    return map[l]
  }
  function expText(q: SerializedQuestion) {
    return lang === 'es' && q.explanationEs ? q.explanationEs : q.explanationEn
  }

  // ── Read-aloud ─────────────────────────────────────────────────────────────
  // Each piece carries the language its text is actually in: a question with
  // no Spanish translation is shown in English, and must be read in English.
  function questionSpeech(q: SerializedQuestion): SpeechSegment[] {
    const esMap = { A: q.optionAEs, B: q.optionBEs, C: q.optionCEs, D: q.optionDEs }
    return [
      { text: qText(q), lang: lang === 'es' && q.questionEs ? 'es' : 'en' },
      // One piece per option, so the voice pauses between them.
      ...LETTERS.map((l): SpeechSegment => ({
        text: `${l}. ${optText(q, l)}`,
        lang: lang === 'es' && esMap[l] ? 'es' : 'en',
      })),
    ]
  }
  function answerSpeech(q: SerializedQuestion): SpeechSegment[] {
    const esMap = { A: q.optionAEs, B: q.optionBEs, C: q.optionCEs, D: q.optionDEs }
    const optionLang = lang === 'es' && esMap[q.correct] ? 'es' : 'en'
    const out: SpeechSegment[] = [
      {
        text: lang === 'es' ? `La respuesta correcta es la ${q.correct}.` : `The correct answer is ${q.correct}.`,
        lang,
      },
      { text: optText(q, q.correct), lang: optionLang },
    ]
    const explanation = expText(q)
    if (explanation) {
      out.push({ text: explanation, lang: lang === 'es' && q.explanationEs ? 'es' : 'en' })
    }
    return out
  }
  function trackAudio(q: SerializedQuestion, part: 'question' | 'answer') {
    track('question_audio_played', {
      question_id: q.id,
      unit_id: unitId ?? null,
      part,
      session_mode: mode,
      language: lang,
      source: 'device',
    })
  }

  // One start event per session — the ref is what keeps React Strict Mode's
  // double mount from sending it twice.
  const startTracked = useRef(false)
  useEffect(() => {
    if (startTracked.current) return
    startTracked.current = true
    track('study_session_started', {
      session_mode: mode,
      unit_id: unitId ?? null,
      questions: questions.length,
      language: lang as 'en' | 'es',
    })
    if (mode === 'exam') {
      track('practice_exam_started', {
        exam_type: unitId ? `unit-${unitId}` : 'full',
        questions: questions.length,
      })
    }
  }, [mode, unitId, questions.length, lang])

  // ── Submit a single answer ────────────────────────────────────────────────
  const submitAnswer = useCallback(async (
    question: SerializedQuestion,
    letter: AnswerLetter
  ) => {
    const isCorrect = letter === question.correct
    setSubmitting(true)
    try {
      const res = await fetch('/api/progress', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          questionId: question.id,
          unitId,
          correct: isCorrect,
          answer: letter,
          lang,
        }),
      })
      if (res.ok) {
        // Only now, with the answer persisted, is it a real event — clicking
        // an option is not the same as answering one.
        track('question_answered', {
          question_id: question.id,
          unit_id: unitId ?? null,
          is_correct: isCorrect,
          session_mode: mode,
          language: lang as 'en' | 'es',
        })
        const data = await res.json()
        if (typeof data.newMastery === 'number') {
          setMasteryMap((prev) => ({ ...prev, [question.id]: data.newMastery }))
        }
        if (typeof data.xp === 'number' && data.xp > 0) {
          setSessionXP((prev) => prev + data.xp)
          setXpToast({ xp: data.xp, k: Date.now() })
          setTimeout(() => setXpToast(null), 2000)
        }
        if (typeof data.totalXP === 'number' && typeof data.xp === 'number' && data.xp > 0) {
          const before = currentLevel(data.totalXP - data.xp)
          const after  = currentLevel(data.totalXP)
          if (after.min > before.min) {
            setLevelUp({ n: levelIndex(after), en: after.en, es: after.es, k: Date.now() })
            setTimeout(() => setLevelUp(null), 4500)
          }
        }
        if (Array.isArray(data.newAchievements) && data.newAchievements.length > 0) {
          setAchievements((prev) => [...prev, ...data.newAchievements])
          for (const a of data.newAchievements) {
            track('achievement_unlocked', { achievement_id: String(a?.id ?? a) })
          }
        }
      }
    } catch {
      // non-critical — continue
    } finally {
      setSubmitting(false)
    }
    return isCorrect
  }, [unitId, lang])

  // ── Submit the whole session record ───────────────────────────────────────
  const submitSession = useCallback(async (
    finalAnswered: number,
    finalCorrect: number,
  ) => {
    const durationSec = Math.floor((Date.now() - sessionStart.current) / 1000)
    const score = finalAnswered > 0 ? Math.round((finalCorrect / finalAnswered) * 100) : null

    track('study_session_completed', {
      session_mode: mode,
      unit_id: unitId ?? null,
      questions_answered: finalAnswered,
      score,
      duration_seconds: durationSec,
      language: lang as 'en' | 'es',
    })
    if (mode === 'exam' && score != null) {
      track('practice_exam_completed', {
        exam_type: unitId ? `unit-${unitId}` : 'full',
        score,
        questions_answered: finalAnswered,
        duration_seconds: durationSec,
        passed: score >= 75,
      })
    }

    try {
      await fetch('/api/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          unitId,
          sessionType: mode,
          questionsAnswered: finalAnswered,
          correct: finalCorrect,
          durationSec,
          lang,
        }),
      })
    } catch { /* non-critical */ }
  }, [unitId, mode, lang])

  // ── Finish the exam ───────────────────────────────────────────────────────
  // The score is known locally the moment the answers are in, so the result
  // shows at once and the writing to the server happens behind it. An exam
  // that cannot be graded because the network dropped is still a graded exam
  // to the student in front of it.
  const finishExam = useCallback(async (
    answersArg?: Record<string, AnswerLetter>,
  ) => {
    if (gradingRef.current) return
    gradingRef.current = true

    const answers = answersArg ?? examAnswers
    stopTimer()

    let finalCorrect = 0
    const results: Record<string, boolean> = {}
    for (const [qId, letter] of Object.entries(answers)) {
      const question = questions.find((x) => x.id === qId)
      if (!question) continue
      const isCorrect = letter === question.correct
      results[qId] = isCorrect
      if (isCorrect) finalCorrect += 1
    }
    const finalAnswered = Object.keys(results).length

    setExamResults(results)
    setAnswered(finalAnswered)
    setCorrect(finalCorrect)
    setGrading(true)
    setDone(true)

    await Promise.allSettled(
      Object.entries(answers).map(([qId, letter]) => {
        const question = questions.find((x) => x.id === qId)
        return question ? submitAnswer(question, letter) : Promise.resolve(false)
      }),
    )
    await submitSession(finalAnswered, finalCorrect)
    setGrading(false)
  }, [examAnswers, questions, stopTimer, submitAnswer, submitSession])

  // ── Answer handler (quiz / review) ────────────────────────────────────────
  const handleAnswer = useCallback(async (letter: AnswerLetter) => {
    if (revealed || submitting) return

    // Answering ends the read-aloud of the question: nobody wants the options
    // still being read out over the feedback.
    stopSpeaking()
    setSelected(letter)

    if (mode === 'exam') {
      // Exam: record locally, no feedback, auto-advance.
      const answers = { ...examAnswers, [q.id]: letter }
      setExamAnswers(answers)

      const isLast = idx + 1 >= questions.length
      // Brief highlight, then move on — or grade, if that was the last one.
      setTimeout(() => {
        if (isLast) {
          void finishExam(answers)
        } else {
          setIdx(idx + 1)
          setSelected(null)
        }
      }, 350)
      return
    }

    // Quiz / review: show feedback immediately
    setRevealed(true)
    const isCorrect = await submitAnswer(q, letter)
    setAnswered((prev) => prev + 1)
    if (isCorrect) setCorrect((prev) => prev + 1)
  }, [revealed, submitting, mode, q, idx, questions.length, examAnswers, finishExam, submitAnswer])

  // ── Advance to next / finish ───────────────────────────────────────────────
  const handleNext = useCallback(async () => {
    const nextIdx = idx + 1

    if (nextIdx >= questions.length) {
      stopTimer()

      if (mode === 'exam') {
        await finishExam()
        return
      }

      await submitSession(answered, correct)
      setDone(true)
    } else {
      setIdx(nextIdx)
      setSelected(null)
      setRevealed(false)
    }
  }, [idx, questions.length, mode, answered, correct, stopTimer, finishExam, submitSession])

  // ── Restart ────────────────────────────────────────────────────────────────
  const restart = useCallback(() => {
    sessionStart.current = Date.now()
    setIdx(0)
    setSelected(null)
    setRevealed(false)
    setElapsed(0)
    setDone(false)
    setAnswered(0)
    setCorrect(0)
    setSessionXP(0)
    setAchievements([])
    setExamAnswers({})
    setExamResults({})
    setGrading(false)
    setConfirmFinish(false)
    gradingRef.current = false
    timerRef.current = setInterval(
      () => setElapsed(Math.floor((Date.now() - sessionStart.current) / 1000)),
      1000
    )
  }, [])

  // ── Keyboard shortcuts ────────────────────────────────────────────────────
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (done) return
      const numMap: Record<string, AnswerLetter> = { '1': 'A', '2': 'B', '3': 'C', '4': 'D' }
      if (!revealed && numMap[e.key]) { handleAnswer(numMap[e.key]); return }
      if (!revealed && e.key.toUpperCase() in { A: 1, B: 1, C: 1, D: 1 }) {
        handleAnswer(e.key.toUpperCase() as AnswerLetter)
        return
      }
      if (revealed && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault()
        handleNext()
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [done, revealed, handleAnswer, handleNext])

  // ── Level-up banner (quiz screen and result screen) ───────────────────────
  const levelUpBanner = levelUp && (
    <div
      key={levelUp.k}
      role="status"
      aria-live="polite"
      className="fixed top-4 left-1/2 z-50 pointer-events-none"
      style={{ transform: 'translateX(-50%)', width: 'min(92vw, 380px)' }}
    >
      <div style={{
        display: 'flex', alignItems: 'center', gap: 4, padding: '6px 16px 6px 4px',
        animation: 'levelUpIn 4.5s ease forwards',
        borderRadius: 16, background: 'var(--surface)', border: '1px solid rgba(245,166,35,0.55)',
        boxShadow: '0 10px 30px rgba(0,0,0,0.35)',
      }}>
        <Ollie pose="graduation" size={76} glow="gold" />
        <div>
          <div style={{ fontSize: '1rem', fontWeight: 800, color: 'var(--text)' }}>
            {lang === 'es' ? '¡Subiste de nivel!' : 'Level up!'}
          </div>
          <div style={{ fontSize: '0.84rem', color: 'var(--text2)' }}>
            {lang === 'es' ? 'Nivel' : 'Level'} {levelUp.n} · {lang === 'es' ? levelUp.es : levelUp.en}
          </div>
        </div>
      </div>
      <style>{`
        @keyframes levelUpIn {
          0%   { opacity: 0; transform: translateY(-16px); }
          8%   { opacity: 1; transform: translateY(0); }
          88%  { opacity: 1; transform: translateY(0); }
          100% { opacity: 0; transform: translateY(-10px); }
        }
        @media (prefers-reduced-motion: reduce) {
          @keyframes levelUpIn { 0%, 100% { opacity: 1; transform: none; } }
        }
      `}</style>
    </div>
  )

  // ── DONE SCREEN ────────────────────────────────────────────────────────────
  if (done) {
    const pct    = answered > 0 ? Math.round((correct / answered) * 100) : 0
    // Professor Ollie on the result. Never the sad pose: a low score gets
    // 'determined' (exam) or 'encouraging' (practice).
    const resultOllie: { pose: OlliePose; glow: OllieGlow } =
      mode === 'exam'
        ? (pct >= PASS_MARK ? { pose: 'trophy', glow: 'gold' } : { pose: 'determined', glow: 'accent' })
        : pct >= 80 ? { pose: 'achievement', glow: 'gold' }
        : pct >= 60 ? { pose: 'correct', glow: 'success' }
        :             { pose: 'encouraging', glow: 'accent' }
    const durationSec = elapsed

    return (
      <div className="min-h-screen bg-[var(--bg)] dark:bg-gray-950 flex items-center justify-center p-4">
        {levelUpBanner}
        <div className="w-full max-w-md space-y-4">

          {/* Result card */}
          <div className="card p-8 text-center space-y-6">
            <div className="flex justify-center -mb-2">
              <Ollie pose={resultOllie.pose} glow={resultOllie.glow} size={168} priority />
            </div>
            <div>
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                {mode === 'exam'
                  ? (lang === 'es' ? 'Simulacro completo' : 'Mock exam complete')
                  : (lang === 'es' ? 'Sesión completa' : 'Session complete')}
              </h2>
              <p className="text-sm text-gray-500 mt-1">{unitTitle}</p>

              {/* A mock exam has a passing mark; a practice round does not. */}
              {mode === 'exam' && answered > 0 && (
                <p className={clsx(
                  'text-sm font-semibold mt-2',
                  pct >= PASS_MARK ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400',
                )}>
                  {pct >= PASS_MARK
                    ? (lang === 'es' ? `Aprobado — la nota de corte es ${PASS_MARK}%` : `Passed — the cut score is ${PASS_MARK}%`)
                    : (lang === 'es' ? `Por debajo de ${PASS_MARK}% — sigue practicando` : `Below ${PASS_MARK}% — keep practising`)}
                </p>
              )}
            </div>

            {/* Circular score */}
            <div className="flex justify-center">
              <div className="relative w-32 h-32">
                <svg className="w-full h-full -rotate-90" viewBox="0 0 36 36">
                  <circle cx="18" cy="18" r="15.9" fill="none"
                    className="text-gray-200 dark:text-gray-800"
                    stroke="currentColor" strokeWidth="3" />
                  <circle
                    cx="18" cy="18" r="15.9" fill="none"
                    stroke={pct >= 80 ? '#10b981' : pct >= 60 ? '#f59e0b' : '#ef4444'}
                    strokeWidth="3"
                    strokeDasharray={`${pct} ${100 - pct}`}
                    strokeLinecap="round"
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-3xl font-bold text-gray-900 dark:text-white">{pct}%</span>
                  <span className="text-xs text-gray-500">
                    {lang === 'es' ? 'correcto' : 'correct'}
                  </span>
                </div>
              </div>
            </div>

            {/* Stats row */}
            <div className="grid grid-cols-3 gap-4 text-center">
              <div>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">
                  {mode === 'exam' ? `${answered}/${questions.length}` : answered}
                </p>
                <p className="text-xs text-gray-500">
                  {lang === 'es' ? 'respondidas' : 'answered'}
                </p>
              </div>
              <div>
                <p className="text-2xl font-bold text-emerald-500">
                  {grading ? '…' : `+${sessionXP}`}
                </p>
                <p className="text-xs text-gray-500">XP</p>
              </div>
              <div>
                <p className="text-2xl font-mono font-bold text-gray-900 dark:text-white">
                  {formatTime(durationSec)}
                </p>
                <p className="text-xs text-gray-500">
                  {lang === 'es' ? 'tiempo' : 'time'}
                </p>
              </div>
            </div>

            {/* Achievements unlocked */}
            {achievements.length > 0 && (
              <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-xl p-4">
                <div className="flex items-center justify-center gap-2 mb-2">
                  <Ollie pose="achievement" size={44} glow={false} />
                  <p className="text-sm font-semibold text-amber-700 dark:text-amber-300">
                    {lang === 'es' ? '¡Logros desbloqueados!' : 'Achievements unlocked!'}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2 justify-center">
                  {achievements.map((a) => (
                    <span key={a}
                      className="text-xs bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300 px-2 py-1 rounded-full">
                      {a}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Actions */}
            <div className="space-y-3 pt-2">
              <button onClick={restart} className="btn-primary w-full">
                {lang === 'es' ? 'Estudiar de nuevo' : 'Study again'}
              </button>
              <button
                onClick={() => router.push(`/study/${unitId ?? 'all'}?mode=review&limit=${questions.length}`)}
                className="btn-ghost w-full"
              >
                {lang === 'es' ? 'Modo repaso' : 'Review mode'}
              </button>
              <button onClick={() => router.push('/study')} className="btn-ghost w-full">
                {lang === 'es' ? 'Volver a unidades' : 'Back to units'}
              </button>
            </div>
          </div>

          {/* Exam review — every question, your answer beside the right one */}
          {mode === 'exam' && Object.keys(examResults).length > 0 && (
            <div className="card p-4 space-y-4">
              <div className="flex items-center justify-between gap-3">
                <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300">
                  {lang === 'es' ? 'Revisión de respuestas' : 'Answer review'}
                </h3>
                <button
                  onClick={() => setReviewWrongOnly((v) => !v)}
                  className="text-xs px-3 py-1.5 rounded-lg border border-gray-300 dark:border-gray-700 text-gray-600 dark:text-gray-300"
                >
                  {reviewWrongOnly
                    ? (lang === 'es' ? 'Ver todas' : 'Show all')
                    : (lang === 'es' ? 'Solo incorrectas' : 'Wrong only')}
                </button>
              </div>

              <div className="space-y-3">
                {questions.map((question, i) => {
                  const userAns    = examAnswers[question.id]
                  const wasCorrect = examResults[question.id]
                  if (reviewWrongOnly && wasCorrect) return null

                  return (
                    <div
                      key={question.id}
                      className={clsx(
                        'rounded-xl border p-4 space-y-3',
                        wasCorrect
                          ? 'border-emerald-200 dark:border-emerald-900 bg-emerald-50/50 dark:bg-emerald-900/10'
                          : 'border-red-200 dark:border-red-900 bg-red-50/50 dark:bg-red-900/10'
                      )}
                    >
                      <div className="flex items-start gap-3">
                        <span className="font-mono text-xs text-gray-500 dark:text-gray-400 mt-1 shrink-0">{i + 1}</span>
                        <p className="flex-1 text-sm text-gray-900 dark:text-gray-100 leading-relaxed">
                          {qText(question)}
                        </p>
                        <span className={clsx('shrink-0 text-sm font-bold',
                          wasCorrect ? 'text-emerald-600' : 'text-red-500')}>
                          {wasCorrect ? '✓' : '✗'}
                        </span>
                      </div>

                      {/* Every option, with yours and the right one called out */}
                      <div className="space-y-1.5">
                        {LETTERS.map((letter) => {
                          const isCorrect = question.correct === letter
                          const isYours   = userAns === letter
                          if (!isCorrect && !isYours) {
                            return (
                              <div key={letter} className="flex gap-2 text-xs text-gray-500 dark:text-gray-500 pl-1">
                                <span className="font-mono w-4 shrink-0">{letter}</span>
                                <span className="flex-1">{optText(question, letter)}</span>
                              </div>
                            )
                          }
                          return (
                            <div
                              key={letter}
                              className={clsx(
                                'flex gap-2 text-xs rounded-lg px-2 py-1.5 items-start',
                                isCorrect
                                  ? 'bg-emerald-100 dark:bg-emerald-900/40 text-emerald-900 dark:text-emerald-100'
                                  : 'bg-red-100 dark:bg-red-900/40 text-red-900 dark:text-red-100'
                              )}
                            >
                              <span className="font-mono w-4 shrink-0 font-bold">{letter}</span>
                              <span className="flex-1">{optText(question, letter)}</span>
                              <span className="shrink-0 font-semibold whitespace-nowrap">
                                {isCorrect && isYours ? (lang === 'es' ? 'tu respuesta ✓' : 'your answer ✓')
                                 : isCorrect          ? (lang === 'es' ? 'correcta' : 'correct')
                                 :                      (lang === 'es' ? 'tu respuesta' : 'your answer')}
                              </span>
                            </div>
                          )
                        })}
                        {!userAns && (
                          <p className="text-xs text-gray-500 dark:text-gray-400 pl-1 italic">
                            {lang === 'es' ? 'Sin responder' : 'Not answered'}
                          </p>
                        )}
                      </div>

                      {expText(question) && (
                        <p className="text-xs text-gray-600 dark:text-gray-400 leading-relaxed border-t border-gray-200 dark:border-gray-800 pt-2.5">
                          {expText(question)}
                        </p>
                      )}

                      {examAnswers[question.id] !== question.correct && (
                        <LessonLinks questionId={question.id} lang={lang} />
                      )}
                      <ReportErrorButton
                        questionId={question.id}
                        context={{ mode: 'exam-review', unitId, legacyId: question.legacyId, lang }}
                        lang={lang}
                      />
                    </div>
                  )
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    )
  }

  // ── QUIZ SCREEN ───────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-[var(--bg)] dark:bg-gray-950 flex flex-col">

      {/* ── Header ── */}
      <header className="sticky top-0 z-10 bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-800 px-4 py-3">
        <div className="max-w-2xl mx-auto flex items-center gap-3">

          {/* Back */}
          <button
            onClick={() => router.push('/study')}
            aria-label="Back to units"
            className="flex-shrink-0 text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 transition-colors"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </button>

          {/* Progress */}
          <div className="flex-1 min-w-0">
            <div className="flex justify-between text-xs text-gray-500 mb-1">
              <span className="truncate">{unitTitle}</span>
              <span className="flex-shrink-0 ml-2 font-mono">{idx + 1}/{questions.length}</span>
            </div>
            <div className="h-1.5 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
              <div
                className="h-full bg-blue-500 rounded-full transition-all duration-500"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>

          {/* Timer */}
          <span className="flex-shrink-0 font-mono text-sm text-gray-500 tabular-nums">
            {formatTime(elapsed)}
          </span>

          {/* XP */}
          <span className="flex-shrink-0 text-sm font-semibold text-emerald-500">
            +{sessionXP} XP
          </span>

          {/* Lang toggle */}
          <button
            onClick={() => setLang((l) => (l === 'en' ? 'es' : 'en'))}
            className="flex-shrink-0 text-xs font-bold px-2 py-1 rounded-lg bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
          >
            {lang === 'en' ? 'ES' : 'EN'}
          </button>
        </div>
      </header>

      {/* Question map — jump anywhere in a 100-question exam without
          clicking Next a hundred times. Exam mode only. */}
      {mode === 'exam' && questions.length > 1 && (
        <div className="px-4 pt-3 pb-1 border-b border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900">
          <div className="max-w-2xl mx-auto">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] text-gray-500 dark:text-gray-400">
                {Object.keys(examAnswers).length} / {questions.length}{' '}
                {lang === 'es' ? 'respondidas' : 'answered'}
              </span>
              {Object.keys(examAnswers).length < questions.length && (
                <button
                  onClick={() => {
                    const next = questions.findIndex((qq) => !examAnswers[qq.id])
                    if (next >= 0) { setIdx(next); setSelected(null); setRevealed(false) }
                  }}
                  className="text-[11px] text-blue-500 hover:underline"
                >
                  {lang === 'es' ? 'Ir a la primera sin responder' : 'Jump to first unanswered'}
                </button>
              )}
            </div>
            <div className="flex flex-wrap gap-1.5 max-h-20 overflow-y-auto pb-1">
              {questions.map((qq, i) => {
                const answered = Boolean(examAnswers[qq.id])
                const current  = i === idx
                return (
                  <button
                    key={qq.id}
                    onClick={() => { setIdx(i); setSelected(examAnswers[qq.id] ?? null); setRevealed(false) }}
                    aria-label={`${lang === 'es' ? 'Pregunta' : 'Question'} ${i + 1}${answered ? '' : ' — ' + (lang === 'es' ? 'sin responder' : 'unanswered')}`}
                    aria-current={current ? 'true' : undefined}
                    className={clsx(
                      'w-7 h-7 rounded-md text-[11px] font-semibold tabular-nums transition-colors shrink-0',
                      current
                        ? 'bg-blue-600 text-white ring-2 ring-blue-300 dark:ring-blue-800'
                        : answered
                        ? 'bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300'
                        : 'bg-gray-100 dark:bg-gray-800 text-gray-400'
                    )}
                  >
                    {i + 1}
                  </button>
                )
              })}
            </div>
          </div>
        </div>
      )}

      {/* ── Question area ── */}
      <main className="flex-1 px-4 py-6 flex flex-col items-center">
        <div className="w-full max-w-2xl space-y-4">

          {/* Meta row */}
          <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
            <div className="flex items-center gap-2">
              <span className="font-mono">#{q.legacyId}</span>
              {mode === 'exam' && (
                <span className="px-2 py-0.5 rounded-full bg-orange-100 dark:bg-orange-900/30 text-orange-600 dark:text-orange-400 font-medium">
                  {lang === 'es' ? 'Modo examen' : 'Exam mode'}
                </span>
              )}
            </div>
            <div className="flex items-center gap-1.5">
              <span>{lang === 'es' ? 'Dominio' : 'Mastery'}:</span>
              <MasteryDots level={masteryMap[q.id] ?? q.mastery} />
            </div>
          </div>

          {/* Question text */}
          <div className="card p-5 md:p-6">
            <p className="text-gray-900 dark:text-white text-base leading-relaxed">
              {qText(q)}
            </p>
            {/* Reads the question and its four options. Not in the mock exam:
                the real one is read on a screen, in silence. */}
            {mode !== 'exam' && (
              <ListenButton
                segments={questionSpeech(q)}
                lang={lang}
                onPlay={() => trackAudio(q, 'question')}
                className="mt-3"
              />
            )}
          </div>

          {/* Options */}
          <div className="space-y-2.5">
            {LETTERS.map((letter) => {
              const text      = optText(q, letter)
              const isChosen  = selected === letter
              const isCorrect = letter === q.correct

              // Color state
              let borderClass = 'border-gray-200 dark:border-gray-700'
              let bgClass     = 'bg-white dark:bg-gray-900 hover:border-blue-400 dark:hover:border-blue-500 hover:bg-blue-50 dark:hover:bg-blue-900/10'
              let circleClass = 'border-gray-300 dark:border-gray-600 text-gray-500 dark:text-gray-400'
              let dimmed      = false

              if (revealed) {
                if (isCorrect) {
                  borderClass = 'border-emerald-500'
                  bgClass     = 'bg-emerald-50 dark:bg-emerald-900/20'
                  circleClass = 'border-emerald-500 bg-emerald-500 text-white'
                } else if (isChosen) {
                  borderClass = 'border-red-400'
                  bgClass     = 'bg-red-50 dark:bg-red-900/20'
                  circleClass = 'border-red-400 bg-red-400 text-white'
                } else {
                  dimmed = true
                  bgClass = 'bg-white dark:bg-gray-900 opacity-50'
                }
              } else if (isChosen) {
                borderClass = 'border-blue-500'
                bgClass     = 'bg-blue-50 dark:bg-blue-900/20'
                circleClass = 'border-blue-500 bg-blue-500 text-white'
              }

              return (
                <button
                  key={letter}
                  onClick={() => handleAnswer(letter)}
                  disabled={revealed || submitting}
                  className={clsx(
                    'w-full text-left flex items-start gap-3 p-4 rounded-xl border-2 transition-all duration-150',
                    borderClass, bgClass,
                    revealed || submitting ? 'cursor-default' : 'cursor-pointer',
                    dimmed && 'pointer-events-none'
                  )}
                >
                  {/* Letter circle */}
                  <span className={clsx(
                    'flex-shrink-0 w-7 h-7 rounded-full border-2 flex items-center justify-center text-xs font-bold transition-colors',
                    circleClass
                  )}>
                    {letter}
                  </span>

                  {/* Option text */}
                  <span className="flex-1 text-sm text-gray-800 dark:text-gray-200 leading-relaxed pt-0.5">
                    {text}
                  </span>

                  {/* Indicator */}
                  {revealed && isCorrect && (
                    <span className="flex-shrink-0 text-emerald-500 font-bold pt-0.5">✓</span>
                  )}
                  {revealed && isChosen && !isCorrect && (
                    <span className="flex-shrink-0 text-red-400 font-bold pt-0.5">✗</span>
                  )}
                </button>
              )
            })}
          </div>

          {/* Explanation panel */}
          {revealed && (
            <div className={clsx(
              'card border-l-4 p-4 transition-all flex gap-3 items-start',
              selected === q.correct
                ? 'border-l-emerald-500 bg-emerald-50/50 dark:bg-emerald-900/10'
                : 'border-l-red-400 bg-red-50/50 dark:bg-red-900/10'
            )}>
              <Ollie
                pose={selected === q.correct ? 'correct' : 'encouraging'}
                glow={selected === q.correct ? 'success' : 'accent'}
                size={76}
                className="-ml-2 -my-1"
              />
              <div className="flex-1 min-w-0 space-y-2">
              <p className={clsx(
                'text-sm font-semibold',
                selected === q.correct
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : 'text-red-600 dark:text-red-400'
              )}>
                {selected === q.correct
                  ? (lang === 'es' ? '¡Correcto! ✓' : 'Correct! ✓')
                  : (lang === 'es' ? `Incorrecto ✗ — Respuesta: ${q.correct}` : `Incorrect ✗ — Answer: ${q.correct}`)}
              </p>
              {expText(q) && (
                <p className="text-sm text-gray-700 dark:text-gray-300 leading-relaxed">
                  {expText(q)}
                </p>
              )}
              {/* Reads the correct answer and the explanation */}
              <div>
                <ListenButton
                  segments={answerSpeech(q)}
                  lang={lang}
                  onPlay={() => trackAudio(q, 'answer')}
                />
              </div>
              {selected !== q.correct && <LessonLinks questionId={q.id} lang={lang} />}
              <ReportErrorButton
                questionId={q.id}
                context={{ mode, unitId, legacyId: q.legacyId, lang }}
                lang={lang}
              />
              </div>
            </div>
          )}

          {/* Finish — exam mode only, available from the first question */}
          {mode === 'exam' && !done && (() => {
            const left = questions.length - Object.keys(examAnswers).length
            if (confirmFinish && left > 0) {
              return (
                <div className="card p-4 space-y-3 border-amber-300 dark:border-amber-800">
                  <p className="text-sm text-gray-700 dark:text-gray-300">
                    {lang === 'es'
                      ? `Te quedan ${left} pregunta${left === 1 ? '' : 's'} sin responder. Contarán como incorrectas.`
                      : `${left} question${left === 1 ? '' : 's'} still unanswered. They will count as wrong.`}
                  </p>
                  <div className="flex gap-2">
                    <button onClick={() => setConfirmFinish(false)} className="btn-ghost flex-1">
                      {lang === 'es' ? 'Seguir respondiendo' : 'Keep answering'}
                    </button>
                    <button onClick={() => void finishExam()} className="btn-primary flex-1">
                      {lang === 'es' ? 'Entregar igual' : 'Hand it in'}
                    </button>
                  </div>
                </div>
              )
            }
            return (
              <button
                onClick={() => (left > 0 ? setConfirmFinish(true) : void finishExam())}
                className={left > 0 ? 'btn-ghost w-full' : 'btn-primary w-full'}
              >
                {left > 0
                  ? (lang === 'es' ? `Terminar simulacro (${left} sin responder)` : `Finish exam (${left} unanswered)`)
                  : (lang === 'es' ? 'Ver resultados →' : 'See results →')}
              </button>
            )
          })()}

          {/* Next button — shown after answering in quiz/review */}
          {revealed && (
            <button onClick={handleNext} className="btn-primary w-full">
              {idx + 1 >= questions.length
                ? (lang === 'es' ? 'Ver resultados →' : 'See results →')
                : (lang === 'es' ? 'Siguiente →' : 'Next →')}
            </button>
          )}

          {/* Keyboard hint */}
          {!revealed && (
            <p className="text-center text-xs text-gray-500 dark:text-gray-400">
              {lang === 'es'
                ? 'Tecla 1–4 o A–D para responder · Enter para siguiente'
                : 'Press 1–4 or A–D to answer · Enter to advance'}
            </p>
          )}
        </div>
      </main>

      {levelUpBanner}

      {/* XP toast */}
      {xpToast && (
        <div
          key={xpToast.k}
          style={{ animation: 'fadeUpOut 2s ease forwards' }}
          className="fixed bottom-24 right-4 z-50 bg-emerald-500 text-white px-4 py-2 rounded-full text-sm font-bold shadow-lg pointer-events-none"
        >
          +{xpToast.xp} XP
        </div>
      )}

      <style jsx global>{`
        @keyframes fadeUpOut {
          0%   { opacity: 1; transform: translateY(0); }
          70%  { opacity: 1; transform: translateY(-12px); }
          100% { opacity: 0; transform: translateY(-20px); }
        }
      `}</style>
    </div>
  )
}
