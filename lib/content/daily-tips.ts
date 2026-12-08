// "Consejo del día" — Professor Ollie's daily tip on Home.
//
// Every legal fact here was taken from Modern Real Estate Practice in
// Pennsylvania, 15th ed. `unit` is the source unit (and where the Practice
// button goes). 'strategy' tips state no law, so they have no unit.
//
// Adding a tip: append it (ids never reused), cite the unit, keep it short
// enough to read in one glance, and write both languages.

export type TipKind = 'fact' | 'trap' | 'strategy'

export interface DailyTip {
  id: string
  kind: TipKind
  /** Source unit in the book; also the unit the Practice link opens. */
  unit?: number
  en: string
  es: string
}

export const DAILY_TIPS: DailyTip[] = [
  // ── Unit 12 — PA licensing law (RELRA) ───────────────────────────────────
  { id: 't001', kind: 'fact', unit: 12,
    en: 'The State Real Estate Commission has 11 members: the BPOA commissioner, the Consumer Protection director, 3 public members, 5 brokers and 1 cemetery broker.',
    es: 'La Comisión Estatal tiene 11 miembros: el comisionado del BPOA, el director de Protección al Consumidor, 3 miembros del público, 5 corredores y 1 corredor de cementerio.' },
  { id: 't002', kind: 'fact', unit: 12,
    en: 'Earnest money: the salesperson hands it to the broker right away, and the broker deposits it by the end of the next business day.',
    es: 'Earnest money: el vendedor lo entrega al corredor de inmediato, y el corredor lo deposita a más tardar al final del siguiente día hábil.' },
  { id: 't003', kind: 'fact', unit: 12,
    en: 'Brokers keep transaction records for at least 3 years after the deal closes or ends.',
    es: 'El corredor guarda los registros de cada transacción al menos 3 años después de que se cierra o termina.' },
  { id: 't004', kind: 'fact', unit: 12,
    en: 'Recovery Fund: up to $20,000 per claim and $100,000 per licensee — only for fraud, deceit or misrepresentation.',
    es: 'Fondo de Recuperación: hasta $20,000 por reclamo y $100,000 por licenciatario, solo por fraude, engaño o tergiversación.' },
  { id: 't005', kind: 'fact', unit: 12,
    en: 'If the Recovery Fund pays a claim, the licensee’s license is suspended automatically until it is repaid with 10% yearly interest.',
    es: 'Si el Fondo de Recuperación paga un reclamo, la licencia se suspende automáticamente hasta devolverlo con 10% de interés anual.' },
  { id: 't006', kind: 'fact', unit: 12,
    en: 'A revoked license stays revoked at least 5 years before the person may petition the Commission.',
    es: 'Una licencia revocada dura al menos 5 años antes de poder pedirle de nuevo a la Comisión.' },
  { id: 't007', kind: 'fact', unit: 12,
    en: 'Licensees must report a criminal conviction, or discipline from another state, to the Commission within 30 days.',
    es: 'El licenciatario debe reportar a la Comisión una condena penal, o una sanción de otro estado, dentro de 30 días.' },
  { id: 't008', kind: 'fact', unit: 12,
    en: 'Broker license: age 21, 240 hours (16 credits) and 3 years as a salesperson.',
    es: 'Licencia de corredor: 21 años, 240 horas (16 créditos) y 3 años como vendedor.' },
  { id: 't009', kind: 'fact', unit: 12,
    en: 'Salesperson license: age 18, 75 hours of instruction, a high school diploma or GED, and both exam portions passed.',
    es: 'Licencia de vendedor: 18 años, 75 horas de instrucción, diploma de secundaria o GED y aprobar las dos partes del examen.' },
  { id: 't010', kind: 'fact', unit: 12,
    en: 'Brokers and salespersons need 14 hours of continuing education every 2-year license period.',
    es: 'Corredores y vendedores necesitan 14 horas de educación continua en cada periodo de licencia de 2 años.' },
  { id: 't011', kind: 'fact', unit: 12,
    en: 'An inactive license can be reactivated within 5 years with 14 hours of CE. After 5 years, the exam must be taken again.',
    es: 'Una licencia inactiva se reactiva dentro de 5 años con 14 horas de educación continua. Después de 5 años, hay que repetir el examen.' },
  { id: 't012', kind: 'fact', unit: 12,
    en: 'Every ad must show the broker’s business name. Blind ads are prohibited.',
    es: 'Todo anuncio debe mostrar el nombre comercial del corredor. Los anuncios ciegos están prohibidos.' },
  { id: 't013', kind: 'fact', unit: 12,
    en: 'Selling your own property? Disclose that you are licensed before the agreement is signed.',
    es: '¿Vendes tu propia propiedad? Revela que tienes licencia antes de firmar el acuerdo.' },
  { id: 't014', kind: 'fact', unit: 12,
    en: 'Time-share and campground membership buyers have 5 days to cancel.',
    es: 'Los compradores de tiempo compartido y de membresías de campamento tienen 5 días para cancelar.' },
  { id: 't015', kind: 'fact', unit: 12,
    en: 'Rents collected by a property manager go into a separate rental management account — not escrow, not the business account.',
    es: 'Las rentas que cobra un administrador van a una cuenta de administración aparte: ni a la de garantía ni a la del negocio.' },
  { id: 't016', kind: 'fact', unit: 12,
    en: 'A first offense of unlicensed activity is a summary offense: fine up to $500 and/or up to 3 months in jail. Repeat offenses are felonies.',
    es: 'La primera vez que alguien actúa sin licencia es una falta sumaria: multa de hasta $500 y/o hasta 3 meses de cárcel. Reincidir es delito grave.' },

  // ── Unit 15 — Agency ─────────────────────────────────────────────────────
  { id: 't017', kind: 'fact', unit: 15,
    en: 'Fiduciary duties — OLD-CAR: Obedience, Loyalty, Disclosure, Confidentiality, Accounting, Reasonable care.',
    es: 'Deberes fiduciarios — OLD-CAR: Obediencia, Lealtad, Divulgación, Confidencialidad, Rendición de cuentas, Cuidado razonable.' },
  { id: 't018', kind: 'fact', unit: 15,
    en: 'Confidentiality never expires: what you learn about a client stays confidential after the relationship ends.',
    es: 'La confidencialidad no vence: lo que sabes de un cliente sigue siendo confidencial después de terminar la relación.' },
  { id: 't019', kind: 'fact', unit: 15,
    en: 'Dual agency needs the informed, written consent of both buyer and seller.',
    es: 'La agencia dual requiere el consentimiento informado y por escrito del comprador y del vendedor.' },
  { id: 't020', kind: 'fact', unit: 15,
    en: 'The Consumer Notice goes out at the first substantive contact. It is a disclosure, not a contract.',
    es: 'La Declaración al Consumidor se entrega en el primer contacto sustantivo. Es una divulgación, no un contrato.' },
  { id: 't021', kind: 'trap', unit: 15,
    en: 'Client vs. customer: the client gets advice and fiduciary duties; the customer gets honesty and fairness.',
    es: 'Cliente vs. cliente atendido (customer): el cliente recibe asesoría y deberes fiduciarios; el customer recibe honestidad y trato justo.' },
  { id: 't022', kind: 'trap', unit: 15,
    en: 'Special vs. general agent: a listing broker is a special agent (one transaction); a property manager is a general agent.',
    es: 'Agente especial vs. general: el corredor del listado es agente especial (una transacción); el administrador de propiedades es agente general.' },
  { id: 't023', kind: 'fact', unit: 15,
    en: 'Implied agency can be created by conduct alone — even by accident. That is why the Consumer Notice matters.',
    es: 'La agencia implícita puede nacer solo por la conducta, incluso sin querer. Por eso importa la Declaración al Consumidor.' },
  { id: 't024', kind: 'fact', unit: 15,
    en: 'An agency coupled with an interest cannot be ended by the principal’s death or at will.',
    es: 'Una agencia unida a un interés (agency coupled with an interest) no termina por la muerte del principal ni a voluntad.' },
  { id: 't025', kind: 'trap', unit: 15,
    en: 'Who pays the commission does not decide who you represent: compensation and agency are separate issues.',
    es: 'Quién paga la comisión no decide a quién representas: compensación y agencia son temas separados.' },
  { id: 't026', kind: 'fact', unit: 15,
    en: 'A latent defect is a hidden defect an ordinary inspection would not reveal, threatening soundness or safety. It must be disclosed.',
    es: 'Un defecto latente es oculto, no se ve en una inspección normal y afecta la solidez o la seguridad. Debe divulgarse.' },

  // ── Unit 16 — Fair housing ───────────────────────────────────────────────
  { id: 't027', kind: 'fact', unit: 16,
    en: 'Seven federal protected classes: race, color, religion, national origin, sex, disability and familial status.',
    es: 'Siete clases protegidas federales: raza, color, religión, origen nacional, sexo, discapacidad y estado familiar.' },
  { id: 't028', kind: 'fact', unit: 16,
    en: 'The PA Human Relations Act also covers commercial property, not only housing.',
    es: 'La Ley de Relaciones Humanas de PA también cubre propiedades comerciales, no solo vivienda.' },
  { id: 't029', kind: 'fact', unit: 16,
    en: 'The Civil Rights Act of 1866 bans all racial discrimination in property — with no exemptions.',
    es: 'La Ley de Derechos Civiles de 1866 prohíbe toda discriminación racial en bienes raíces, sin excepciones.' },
  { id: 't030', kind: 'trap', unit: 16,
    en: 'Blockbusting vs. steering: blockbusting pushes owners to sell out of fear; steering channels buyers toward or away from areas.',
    es: 'Blockbusting vs. steering: el blockbusting empuja a vender por miedo; el steering dirige a compradores hacia o lejos de ciertas zonas.' },
  { id: 't031', kind: 'fact', unit: 16,
    en: 'Steering is illegal even when it is done with good intentions.',
    es: 'El steering es ilegal aunque se haga con buenas intenciones.' },
  { id: 't032', kind: 'fact', unit: 16,
    en: 'Megan’s Law in PA: you need not disclose nearby offenders, but you must give buyers the State Police website address.',
    es: 'Ley de Megan en PA: no tienes que revelar delincuentes cercanos, pero sí darle al comprador la dirección web de la Policía Estatal.' },
  { id: 't033', kind: 'fact', unit: 16,
    en: '“Adults only” or “no children” in an ad violates familial status. “Master bedroom” is acceptable.',
    es: '“Solo adultos” o “sin niños” en un anuncio viola el estado familiar. “Master bedroom” sí es aceptable.' },
  { id: 't034', kind: 'fact', unit: 16,
    en: 'A fair housing complaint must be filed with HUD within 1 year of the discriminatory act.',
    es: 'Una queja de vivienda justa se presenta ante HUD dentro de 1 año del acto discriminatorio.' },
  { id: 't035', kind: 'fact', unit: 16,
    en: 'Intent is not required: a neutral policy with a discriminatory effect (disparate impact) can violate fair housing law.',
    es: 'No hace falta intención: una política neutral con efecto discriminatorio (impacto dispar) puede violar la ley de vivienda justa.' },

  // ── Unit 21 — Closing ────────────────────────────────────────────────────
  { id: 't036', kind: 'fact', unit: 21,
    en: 'The buyer’s earnest money is a credit to the buyer on the closing statement.',
    es: 'El earnest money del comprador es un crédito al comprador en la declaración de cierre.' },
  { id: 't037', kind: 'trap', unit: 21,
    en: 'Prepaid vs. accrued: what the seller prepaid is credited to the seller; what the seller owes but the buyer will pay is credited to the buyer.',
    es: 'Prepagado vs. acumulado: lo que el vendedor ya pagó es crédito al vendedor; lo que debe y pagará el comprador es crédito al comprador.' },
  { id: 't038', kind: 'fact', unit: 21,
    en: 'The seller owns the property on the day of closing: prorations run up to and including that day.',
    es: 'El vendedor es dueño el día del cierre: los prorrateos se calculan hasta ese día, incluido.' },
  { id: 't039', kind: 'fact', unit: 21,
    en: 'On the PA exam, prorate with a 360-day year (30-day months) unless the question says otherwise.',
    es: 'En el examen de PA, prorratea con un año de 360 días (meses de 30) salvo que la pregunta diga otra cosa.' },
  { id: 't040', kind: 'fact', unit: 21,
    en: 'Loan Estimate: within 3 business days of the application. Closing Disclosure: 3 business days before settlement.',
    es: 'Loan Estimate: dentro de 3 días hábiles de la solicitud. Closing Disclosure: 3 días hábiles antes del cierre.' },
  { id: 't041', kind: 'fact', unit: 21,
    en: 'RESPA does not apply to seller financing (purchase money mortgage), installment contracts or a loan assumption.',
    es: 'RESPA no aplica al financiamiento del vendedor (purchase money mortgage), a los contratos a plazos ni a la asunción de un préstamo.' },
  { id: 't042', kind: 'fact', unit: 21,
    en: 'FIRPTA: when the seller is a foreign person, the buyer must withhold 15% of the amount realized.',
    es: 'FIRPTA: si el vendedor es una persona extranjera, el comprador debe retener el 15% del monto realizado.' },
  { id: 't043', kind: 'fact', unit: 21,
    en: 'Three bodies levy PA real estate taxes: county, municipality and school district. Most school districts run July 1 to June 30.',
    es: 'Tres entes cobran impuestos inmobiliarios en PA: condado, municipio y distrito escolar. La mayoría de los distritos usa del 1 de julio al 30 de junio.' },
  { id: 't044', kind: 'fact', unit: 21,
    en: 'Tenants’ security deposits are a credit to the buyer and a debit to the seller.',
    es: 'Los depósitos de seguridad de los inquilinos son crédito al comprador y débito al vendedor.' },

  // ── Unit 22 — Leasing ────────────────────────────────────────────────────
  { id: 't045', kind: 'fact', unit: 22,
    en: 'In PA, a lease longer than 3 years must be in writing.',
    es: 'En PA, un arrendamiento de más de 3 años debe hacerse por escrito.' },
  { id: 't046', kind: 'fact', unit: 22,
    en: 'Security deposit cap: 2 months’ rent in year one, 1 month after that. Return it within 30 days of the lease ending.',
    es: 'Depósito de seguridad: máximo 2 meses de renta el primer año y 1 mes después. Se devuelve dentro de 30 días al terminar el arrendamiento.' },
  { id: 't047', kind: 'trap', unit: 22,
    en: 'Assignment vs. sublease: assignment transfers all remaining rights; a sublease transfers part. In both, the original tenant stays liable.',
    es: 'Cesión vs. subarriendo: la cesión transfiere todos los derechos restantes; el subarriendo, solo una parte. En ambos, el inquilino original sigue siendo responsable.' },
  { id: 't048', kind: 'fact', unit: 22,
    en: 'The death of the landlord or the tenant does not end a lease: the estate is bound by it.',
    es: 'La muerte del arrendador o del inquilino no termina el arrendamiento: el patrimonio queda obligado.' },
  { id: 't049', kind: 'trap', unit: 22,
    en: 'Gross vs. net lease: in a gross lease the landlord pays the expenses; in a net lease the tenant pays some or all of them.',
    es: 'Gross vs. net lease: en el gross lease el arrendador paga los gastos; en el net lease el inquilino paga parte o todos.' },

  // ── Strategy — no legal claims ───────────────────────────────────────────
  { id: 's001', kind: 'strategy',
    en: 'Look for EXCEPT, NOT and FALSE in the question before you read the options. One word flips the answer.',
    es: 'Busca EXCEPT, NOT o FALSE en la pregunta antes de leer las opciones. Una sola palabra invierte la respuesta.' },
  { id: 's002', kind: 'strategy',
    en: 'Cross out the two options you know are wrong first, then decide between the two that are left.',
    es: 'Primero descarta las dos opciones que sabes que están mal y decide entre las dos que quedan.' },
  { id: 's003', kind: 'strategy',
    en: 'Math question? Write the formula before the numbers. Most mistakes come from setting it up, not from the arithmetic.',
    es: '¿Pregunta de cálculo? Escribe la fórmula antes de los números. La mayoría de los errores vienen del planteamiento, no de la cuenta.' },
  { id: 's004', kind: 'strategy',
    en: 'RELRA exists to protect the public. When two answers look close, ask which one protects the consumer.',
    es: 'RELRA existe para proteger al público. Si dos respuestas se parecen, pregúntate cuál protege al consumidor.' },
  { id: 's005', kind: 'strategy',
    en: 'Your mistakes are your best study plan: open Review mode and redo the questions you missed.',
    es: 'Tus errores son tu mejor plan de estudio: abre el Modo repaso y vuelve a hacer las preguntas que fallaste.' },
  { id: 's006', kind: 'strategy',
    en: 'Take one timed mock exam a week. Speed and calm come from practice under the clock.',
    es: 'Haz un simulacro cronometrado por semana. La velocidad y la calma se ganan practicando con reloj.' },
  { id: 's007', kind: 'strategy',
    en: 'Twenty minutes every day beats three hours on Sunday. Protect your streak.',
    es: 'Veinte minutos cada día rinden más que tres horas el domingo. Cuida tu racha.' },
  { id: 's008', kind: 'strategy',
    en: 'Be wary of absolute words like “always” and “never” in options — they are right only when the rule truly has no exceptions.',
    es: 'Desconfía de palabras absolutas como “siempre” y “nunca” en las opciones: solo aciertan cuando la regla de verdad no tiene excepciones.' },
  { id: 's009', kind: 'strategy',
    en: 'Explain a rule out loud in your own words. If you can teach it, you will remember it on exam day.',
    es: 'Explica una regla en voz alta con tus palabras. Si puedes enseñarla, la recordarás el día del examen.' },
  { id: 's010', kind: 'strategy',
    en: 'Learn key terms in English too: questions often hinge on one word like “latent”, “accrued” or “steering”.',
    es: 'Aprende los términos clave también en inglés: muchas preguntas dependen de una palabra como “latent”, “accrued” o “steering”.' },
]

/**
 * Today's tip: the same for every student, changing at midnight New York
 * time, and walking the whole list before any tip repeats.
 */
export function tipOfTheDay(now: Date = new Date()): DailyTip {
  // YYYY-MM-DD in America/New_York, then whole days since the epoch.
  const ymd = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit',
  }).format(now)
  const day = Math.floor(Date.parse(`${ymd}T00:00:00Z`) / 86_400_000)
  // Stepping by 23 mixes units and kinds instead of marching through the list
  // in order. It still visits every tip once per cycle as long as 23 and the
  // list length share no factor; otherwise fall back to a step of 1.
  const n = DAILY_TIPS.length
  const step = gcd(23, n) === 1 ? 23 : 1
  return DAILY_TIPS[((day * step) % n + n) % n]
}

function gcd(a: number, b: number): number {
  return b === 0 ? a : gcd(b, a % b)
}
