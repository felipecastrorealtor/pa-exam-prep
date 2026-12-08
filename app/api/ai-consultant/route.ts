import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

// The API key stays on the server. It is never sent to the browser.
const GEMINI_BASE = 'https://generativelanguage.googleapis.com/v1beta'
// Ordered fallback. The first entry is the proven model; the others cover
// transient 503s (high demand) and future deprecations without a code change.
// gemini-3.6-flash is a reasoning model: it spends ~1000 tokens thinking before
// writing, which took 18s in testing — well past Netlify's 10s function limit,
// so the function was killed and the browser got an HTML error page.
// flash-lite answers the same questions in ~1.3s.
const MODELS = (process.env.GEMINI_MODEL ?? 'gemini-3.1-flash-lite,gemini-3.5-flash-lite,gemini-3.5-flash')
  .split(',').map((m) => m.trim()).filter(Boolean)

// One budget for the WHOLE fallback chain, not per model. Netlify kills the
// function at 10s; before, a slow first model used 8s and the fallback never
// got a real chance. Each attempt now gets whatever time is left.
// On Vercel, raise AI_UPSTREAM_TIMEOUT_MS (e.g. 55000).
const TOTAL_BUDGET_MS = Number(process.env.AI_UPSTREAM_TIMEOUT_MS ?? 9000)
const MIN_ATTEMPT_MS = 1500

// Statuses that mean "this model, right now" — another model may still answer.
// 429 is per-model quota on Gemini, so a different model is worth trying.
const RETRYABLE = new Set([404, 429, 500, 502, 503, 504])

export const maxDuration = 60

const SYSTEM_PROMPT = `Eres un experto en Real Estate de Pennsylvania y Federal (USA). Tu función es ayudar a estudiantes que se preparan para el examen de licencia de bienes raíces de Pennsylvania (PSI exam).

Conoces a fondo:
- Modern Real Estate Practice (libro base del examen PA)
- Pennsylvania Real Estate Licensing and Registration Act (RELRA)
- PA Landlord-Tenant Act (68 P.S. § 250.501)
- PA Mechanic's Lien Law 1963
- PA Probate, Estates & Fiduciaries Code (20 Pa. C.S. § 2203)
- Federal Fair Housing Act (clases protegidas: raza, color, religión, sexo, origen nacional, discapacidad, estado familiar)
- RESPA / TRID / FIRREA / CERCLA / SARA / Title X
- Contratos, cierre, hipotecas, gravámenes, prioridad de gravámenes, impuestos de bienes raíces
- Tasación, valoración, tipos de propiedad
- Agency law: types of agency, disclosure requirements

Reglas:
- Responde SIEMPRE en el mismo idioma que el estudiante (español o inglés).
- Sé preciso, conciso y útil para el examen.
- Si la pregunta es de práctica, da la respuesta correcta con explicación clara.
- No inventes leyes o cifras; si no estás seguro, indícalo.
- Cuando sea relevante, menciona si aplica a nivel federal o solo a Pennsylvania.`

type Turn = { role: 'user' | 'model'; parts: { text: string }[] }

export async function POST(req: NextRequest) {
  try {
    // Only signed-in users may spend our API quota.
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    }

    const key = process.env.GEMINI_API_KEY
    if (!key) {
      console.error('[ai-consultant] GEMINI_API_KEY not configured')
      return NextResponse.json({ error: 'AI is not configured yet.' }, { status: 503 })
    }

    const { history } = (await req.json()) as { history?: Turn[] }
    if (!Array.isArray(history) || history.length === 0) {
      return NextResponse.json({ error: 'No message provided' }, { status: 400 })
    }

    // Keep the last 20 turns, and cap each message so one request can't run away.
    const contents = history.slice(-20).map((t) => ({
      role: t.role === 'model' ? 'model' : 'user',
      parts: [{ text: String(t.parts?.[0]?.text ?? '').slice(0, 2000) }],
    }))

    const payload = JSON.stringify({
      system_instruction: { parts: [{ text: SYSTEM_PROMPT }] },
      contents,
      // These are reasoning models: part of the budget is spent thinking before
      // any visible text is produced. Too low a cap returns an empty answer.
      generationConfig: { temperature: 0.4, maxOutputTokens: 1024 },
    })

    let lastStatus = 0
    const deadline = Date.now() + TOTAL_BUDGET_MS

    for (const model of MODELS) {
      const remaining = deadline - Date.now()
      if (remaining < MIN_ATTEMPT_MS) break

      const controller = new AbortController()
      const timer = setTimeout(() => controller.abort(), remaining)
      const started = Date.now()

      let res: Response
      try {
        res = await fetch(`${GEMINI_BASE}/models/${model}:generateContent?key=${key}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: payload,
          signal: controller.signal,
        })
      } catch {
        clearTimeout(timer)
        console.error('[ai-consultant]', model, 'timed out or failed to connect after', Date.now() - started, 'ms')
        lastStatus = 504
        continue
      }
      clearTimeout(timer)

      if (res.ok) {
        const json = await res.json()
        const candidate = json?.candidates?.[0]
        const text = (candidate?.content?.parts ?? [])
          .map((p: { text?: string }) => p?.text ?? '')
          .join('')
          .trim()

        if (text) {
          console.log('[ai-consultant] ok', model, Date.now() - started, 'ms')
          return NextResponse.json({ text })
        }

        console.warn('[ai-consultant] empty text from', model, 'finish:', candidate?.finishReason)
        lastStatus = 502
        continue
      }

      lastStatus = res.status
      const detail = await res.text().catch(() => '')
      console.error('[ai-consultant]', model, 'failed:', res.status, detail.slice(0, 300))

      // 400/401/403: bad key, billing, or blocked project. Retrying won't help,
      // and this needs the owner, not the student.
      if (!RETRYABLE.has(res.status)) {
        return NextResponse.json(
          { error: 'AI configuration problem.', code: 'config' },
          { status: 502 }
        )
      }
    }

    // Never surface upstream detail — it can echo key material.
    const code = lastStatus === 429 ? 'rate' : lastStatus === 504 ? 'timeout' : 'busy'
    return NextResponse.json(
      { error: 'The AI service is busy right now. Please try again in a moment.', code },
      { status: lastStatus === 429 ? 429 : 503 }
    )
  } catch (err) {
    console.error('[ai-consultant] unexpected error:', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
