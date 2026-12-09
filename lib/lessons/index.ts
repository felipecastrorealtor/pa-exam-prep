import { U1_QUESTION_SECTIONS } from './u01-question-sections'
import { U2_QUESTION_SECTIONS } from './u02-question-sections'
import { U3_QUESTION_SECTIONS } from './u03-question-sections'
import { U4_QUESTION_SECTIONS } from './u04-question-sections'
import { U5_QUESTION_SECTIONS } from './u05-question-sections'
import { U6_QUESTION_SECTIONS } from './u06-question-sections'
import { U7_QUESTION_SECTIONS } from './u07-question-sections'
import { U8_QUESTION_SECTIONS } from './u08-question-sections'
import { U9_QUESTION_SECTIONS } from './u09-question-sections'
import { U10_QUESTION_SECTIONS } from './u10-question-sections'
import { U11_QUESTION_SECTIONS } from './u11-question-sections'
import { U12_QUESTION_SECTIONS } from './u12-question-sections'
import { U13_QUESTION_SECTIONS } from './u13-question-sections'
import { U14_QUESTION_SECTIONS } from './u14-question-sections'
import { U15_QUESTION_SECTIONS } from './u15-question-sections'
import { U16_QUESTION_SECTIONS } from './u16-question-sections'
import { U17_QUESTION_SECTIONS } from './u17-question-sections'
import { U18_QUESTION_SECTIONS } from './u18-question-sections'
import { U19_QUESTION_SECTIONS } from './u19-question-sections'
import { U20_QUESTION_SECTIONS } from './u20-question-sections'
import { U21_QUESTION_SECTIONS } from './u21-question-sections'
import { U22_QUESTION_SECTIONS } from './u22-question-sections'

/**
 * Lessons (read + listen) per unit. Beta: units are added one at a time.
 *
 * The lesson text and the audio live in the private Supabase Storage bucket
 * `lesson-content`, never in this repository, so paid content is only served
 * to signed-in students (see lib/lessons/storage.ts).
 */

export interface LessonSection {
  id: string
  titleEn: string
  titleEs: string
}

export interface LessonUnit {
  unitId: number
  sections: LessonSection[]
  /** question id → section id */
  questionSections: Record<string, string>
}

export const LESSON_BUCKET = 'lesson-content'

export const LESSONS: Record<number, LessonUnit> = {
  1: {
    unitId: 1,
    sections: [
      { id: '1.1', titleEn: 'Land, real estate, real property',  titleEs: 'Land, real estate, real property' },
      { id: '1.2', titleEn: 'The bundle of rights',              titleEs: 'El bundle of rights' },
      { id: '1.3', titleEn: 'Surface, subsurface, air, water',   titleEs: 'Superficie, subsuelo, aire, agua' },
      { id: '1.4', titleEn: 'Real vs. personal property',        titleEs: 'Propiedad real y personal' },
      { id: '1.5', titleEn: 'Fixtures and trade fixtures',       titleEs: 'Fixtures y trade fixtures' },
      { id: '1.6', titleEn: 'Characteristics of land',           titleEs: 'Características de la tierra' },
      { id: '1.7', titleEn: 'The law and the licensee',          titleEs: 'La ley y el licenciado' },
      { id: '1.8', titleEn: 'Coal country: mine subsidence',     titleEs: 'Zona de carbón: hundimiento por minas' },
    ],
    questionSections: U1_QUESTION_SECTIONS,
  },
  2: {
    unitId: 2,
    sections: [
      { id: '2.1', titleEn: 'Who controls land use',                 titleEs: 'Quién controla el uso del suelo' },
      { id: '2.2', titleEn: 'Zoning and its tools',                  titleEs: 'La zonificación y sus herramientas' },
      { id: '2.3', titleEn: 'Nonconforming use, variance, conditional use', titleEs: 'Uso no conforme, variance, uso condicional' },
      { id: '2.4', titleEn: 'Building codes and permits',            titleEs: 'Códigos de construcción y permisos' },
      { id: '2.5', titleEn: 'Eminent domain and escheat',            titleEs: 'Eminent domain y escheat' },
      { id: '2.6', titleEn: 'Subdivision and development',           titleEs: 'Subdivisión y desarrollo' },
      { id: '2.7', titleEn: 'Interstate Land Sales Act',             titleEs: 'Ley de venta interestatal de terrenos' },
      { id: '2.8', titleEn: 'Deed restrictions and CC&Rs',           titleEs: 'Deed restrictions y CC&Rs' },
    ],
    questionSections: U2_QUESTION_SECTIONS,
  },
  3: {
    unitId: 3,
    sections: [
      { id: '3.1', titleEn: "The licensee's role",                titleEs: 'El papel del licenciado' },
      { id: '3.2', titleEn: 'Lead-based paint',                   titleEs: 'Pintura con plomo' },
      { id: '3.3', titleEn: 'Asbestos',                           titleEs: 'Asbestos (amianto)' },
      { id: '3.4', titleEn: 'Radon',                              titleEs: 'Radón' },
      { id: '3.5', titleEn: 'Other indoor hazards',               titleEs: 'Otros peligros dentro de la casa' },
      { id: '3.6', titleEn: 'Water, wetlands and flood zones',    titleEs: 'Agua, humedales e inundaciones' },
      { id: '3.7', titleEn: 'Underground storage tanks',          titleEs: 'Tanques subterráneos' },
      { id: '3.8', titleEn: 'CERCLA, Superfund and brownfields',  titleEs: 'CERCLA, Superfund y brownfields' },
    ],
    questionSections: U3_QUESTION_SECTIONS,
  },
  4: {
    unitId: 4,
    sections: [
      { id: '4.1', titleEn: 'Why a legal description',            titleEs: 'Por qué una descripción legal' },
      { id: '4.2', titleEn: 'Metes and bounds',                   titleEs: 'Metes and bounds' },
      { id: '4.3', titleEn: 'The rectangular survey system',      titleEs: 'Agrimensura rectangular' },
      { id: '4.4', titleEn: 'Reading section fractions',          titleEs: 'Fracciones de sección' },
      { id: '4.5', titleEn: 'Lot and block',                      titleEs: 'Lot and block (lote y manzana)' },
      { id: '4.6', titleEn: 'Surveys',                            titleEs: 'Los surveys' },
      { id: '4.7', titleEn: 'Datum, benchmarks and air lots',     titleEs: 'Datum, benchmarks y air lots' },
      { id: '4.8', titleEn: 'Land math',                          titleEs: 'Cuentas de terrenos' },
    ],
    questionSections: U4_QUESTION_SECTIONS,
  },
  5: {
    unitId: 5,
    sections: [
      { id: '5.1', titleEn: 'Government powers',                  titleEs: 'Los poderes del gobierno' },
      { id: '5.2', titleEn: 'Fee simple estates',                 titleEs: 'Los fee simple' },
      { id: '5.3', titleEn: 'Life estates',                       titleEs: 'Los life estates' },
      { id: '5.4', titleEn: 'Leasehold estates',                  titleEs: 'Los arrendamientos' },
      { id: '5.5', titleEn: 'Encumbrances',                       titleEs: 'Los gravámenes' },
      { id: '5.6', titleEn: 'Easements: the types',               titleEs: 'Servidumbres: los tipos' },
      { id: '5.7', titleEn: 'Creating and ending easements',      titleEs: 'Crear y terminar servidumbres' },
      { id: '5.8', titleEn: 'Water rights',                       titleEs: 'Derechos de agua' },
    ],
    questionSections: U5_QUESTION_SECTIONS,
  },
  6: {
    unitId: 6,
    sections: [
      { id: '6.1', titleEn: 'Ownership in severalty',             titleEs: 'Propiedad in severalty' },
      { id: '6.2', titleEn: 'Tenancy in common',                  titleEs: 'Tenancy in common' },
      { id: '6.3', titleEn: 'Joint tenancy',                      titleEs: 'Joint tenancy' },
      { id: '6.4', titleEn: 'Tenancy by the entirety',            titleEs: 'Tenancy by the entirety' },
      { id: '6.5', titleEn: 'Trusts',                             titleEs: 'Fideicomisos (trusts)' },
      { id: '6.6', titleEn: 'Business ownership',                 titleEs: 'Propiedad por negocios' },
      { id: '6.7', titleEn: 'Condominiums',                       titleEs: 'Condominios' },
      { id: '6.8', titleEn: 'Co-ops, PUDs and time-shares',       titleEs: 'Cooperativas, PUD y time-shares' },
    ],
    questionSections: U6_QUESTION_SECTIONS,
  },
  7: {
    unitId: 7,
    sections: [
      { id: '7.1', titleEn: "Liens: the classifications", titleEs: "Los liens: cómo se clasifican" },
      { id: '7.2', titleEn: "How property taxes are set", titleEs: "Cómo se fijan los impuestos a la propiedad" },
      { id: '7.3', titleEn: "Property tax math", titleEs: "Las cuentas del impuesto a la propiedad" },
      { id: '7.4', titleEn: "Tax sales, redemption and special assessments", titleEs: "Ventas por impuestos, redención y special assessments" },
      { id: '7.5', titleEn: "Lien priority", titleEs: "La prioridad de los liens" },
      { id: '7.6', titleEn: "Mechanics' liens in Pennsylvania", titleEs: "Los mechanics' liens en Pensilvania" },
      { id: '7.7', titleEn: "Judgments and lawsuits", titleEs: "Sentencias y demandas" },
      { id: '7.8', titleEn: "Other Pennsylvania taxes and liens", titleEs: "Otros impuestos y liens de Pensilvania" },
    ],
    questionSections: U7_QUESTION_SECTIONS,
  },
  8: {
    unitId: 8,
    sections: [
      { id: '8.1', titleEn: "Who signs, who receives", titleEs: "Quién firma y quién recibe" },
      { id: '8.2', titleEn: "The parts of a deed", titleEs: "Las partes de una escritura" },
      { id: '8.3', titleEn: "The general warranty deed", titleEs: "La escritura de garantía general" },
      { id: '8.4', titleEn: "The other deeds", titleEs: "Las otras escrituras" },
      { id: '8.5', titleEn: "Transfer tax", titleEs: "El impuesto de transferencia" },
      { id: '8.6', titleEn: "Involuntary alienation", titleEs: "La transferencia involuntaria" },
      { id: '8.7', titleEn: "Adverse possession", titleEs: "La adverse possession" },
      { id: '8.8', titleEn: "Transfer at death", titleEs: "La transferencia al morir" },
    ],
    questionSections: U8_QUESTION_SECTIONS,
  },
  9: {
    unitId: 9,
    sections: [
      { id: '9.1', titleEn: "Recording", titleEs: "El registro" },
      { id: '9.2', titleEn: "Notice", titleEs: "El aviso" },
      { id: '9.3', titleEn: "The title search", titleEs: "El estudio de título" },
      { id: '9.4', titleEn: "Abstracts, opinions and certificates", titleEs: "Abstracts, opiniones y certificados" },
      { id: '9.5', titleEn: "Marketable title", titleEs: "El título comerciable" },
      { id: '9.6', titleEn: "Title insurance", titleEs: "El seguro de título" },
      { id: '9.7', titleEn: "What title insurance covers", titleEs: "Qué cubre el seguro de título" },
      { id: '9.8', titleEn: "The UCC", titleEs: "El UCC" },
    ],
    questionSections: U9_QUESTION_SECTIONS,
  },
  10: {
    unitId: 10,
    sections: [
      { id: '10.1', titleEn: "Kinds of contracts", titleEs: "Tipos de contratos" },
      { id: '10.2', titleEn: "The essential elements", titleEs: "Los elementos esenciales" },
      { id: '10.3', titleEn: "Valid, void, voidable, unenforceable", titleEs: "Válido, nulo, anulable, no exigible" },
      { id: '10.4', titleEn: "Offer and acceptance", titleEs: "Oferta y aceptación" },
      { id: '10.5', titleEn: "The agreement of sale", titleEs: "El contrato de compraventa" },
      { id: '10.6', titleEn: "Putting it in writing", titleEs: "Ponerlo por escrito" },
      { id: '10.7', titleEn: "Assignment, novation and discharge", titleEs: "Cesión, novación y terminación" },
      { id: '10.8', titleEn: "Breach and remedies", titleEs: "Incumplimiento y remedios" },
    ],
    questionSections: U10_QUESTION_SECTIONS,
  },
  11: {
    unitId: 11,
    sections: [
      { id: '11.1', titleEn: "The note and the mortgage", titleEs: "El pagaré y la hipoteca" },
      { id: '11.2', titleEn: "Who lends", titleEs: "Quién presta" },
      { id: '11.3', titleEn: "Interest, points and fees", titleEs: "Interés, puntos y cargos" },
      { id: '11.4', titleEn: "How loans are repaid", titleEs: "Cómo se pagan los préstamos" },
      { id: '11.5', titleEn: "Loan programs and borrower protections", titleEs: "Programas de préstamo y protecciones del deudor" },
      { id: '11.6', titleEn: "Mortgage clauses and the borrower's duties", titleEs: "Cláusulas de la hipoteca y obligaciones del deudor" },
      { id: '11.7', titleEn: "Foreclosure", titleEs: "La ejecución hipotecaria" },
      { id: '11.8', titleEn: "Alternatives and after the sale", titleEs: "Alternativas y después de la venta" },
    ],
    questionSections: U11_QUESTION_SECTIONS,
  },
  12: {
    unitId: 12,
    sections: [
      { id: '12.1', titleEn: 'The Commission',                     titleEs: 'La Comisión' },
      { id: '12.2', titleEn: 'When you need a license',            titleEs: 'Cuándo se necesita licencia' },
      { id: '12.3', titleEn: 'The ten license types',              titleEs: 'Los diez tipos de licencia' },
      { id: '12.4', titleEn: 'Getting and keeping the license',    titleEs: 'Obtener y mantener la licencia' },
      { id: '12.5', titleEn: 'Broker and salesperson',             titleEs: 'Broker y salesperson' },
      { id: '12.6', titleEn: 'Escrow',                             titleEs: 'Escrow (cuenta de plica)' },
      { id: '12.7', titleEn: 'Consumer Notice and advertising',    titleEs: 'Consumer Notice y publicidad' },
      { id: '12.8', titleEn: 'Discipline and the Recovery Fund',   titleEs: 'Disciplina y Recovery Fund' },
    ],
    questionSections: U12_QUESTION_SECTIONS,
  },
  13: {
    unitId: 13,
    sections: [
      { id: '13.1', titleEn: "The specializations", titleEs: "Las especialidades" },
      { id: '13.2', titleEn: "How a brokerage works", titleEs: "Cómo funciona una correduría" },
      { id: '13.3', titleEn: "Professional organizations", titleEs: "Organizaciones profesionales" },
      { id: '13.4', titleEn: "Consumer protection laws", titleEs: "Leyes de protección al consumidor" },
      { id: '13.5', titleEn: "Kinds of property", titleEs: "Tipos de propiedad" },
      { id: '13.6', titleEn: "How the market works", titleEs: "Cómo funciona el mercado" },
      { id: '13.7', titleEn: "Owning and investing", titleEs: "Ser dueño e invertir" },
      { id: '13.8', titleEn: "Insurance", titleEs: "Los seguros" },
    ],
    questionSections: U13_QUESTION_SECTIONS,
  },
  14: {
    unitId: 14,
    sections: [
      { id: '14.1', titleEn: 'How a brokerage is organized', titleEs: 'Cómo se organiza una correduría' },
      { id: '14.2', titleEn: 'Earning a commission', titleEs: 'Ganarse la comisión' },
      { id: '14.3', titleEn: 'Commission math', titleEs: 'Cálculo de comisiones' },
      { id: '14.4', titleEn: 'Antitrust', titleEs: 'Antimonopolio' },
      { id: '14.5', titleEn: 'The MLS after the 2024 settlement', titleEs: 'El MLS desde el acuerdo de 2024' },
      { id: '14.6', titleEn: 'Offers, money and ethics', titleEs: 'Ofertas, dinero y ética' },
      { id: '14.7', titleEn: 'Advertising', titleEs: 'Publicidad' },
      { id: '14.8', titleEn: 'Calls and emails', titleEs: 'Llamadas y correos' },
    ],
    questionSections: U14_QUESTION_SECTIONS,
  },
  15: {
    unitId: 15,
    sections: [
      { id: '15.1', titleEn: 'Clients, customers and kinds of agents', titleEs: 'Clientes, consumidores y clases de agentes' },
      { id: '15.2', titleEn: 'How agency is created', titleEs: 'Cómo nace una agencia' },
      { id: '15.3', titleEn: 'Fiduciary duties', titleEs: 'Deberes fiduciarios' },
      { id: '15.4', titleEn: 'The Consumer Notice and written agreements', titleEs: 'El Aviso al Consumidor y los contratos escritos' },
      { id: '15.5', titleEn: 'Dual and designated agency', titleEs: 'Agencia dual y agencia designada' },
      { id: '15.6', titleEn: 'Subagents and transaction licensees', titleEs: 'Subagentes y licenciados de transacción' },
      { id: '15.7', titleEn: 'Offers, defects and liability', titleEs: 'Ofertas, defectos y responsabilidad' },
      { id: '15.8', titleEn: 'How agency ends', titleEs: 'Cómo termina una agencia' },
    ],
    questionSections: U15_QUESTION_SECTIONS,
  },
  16: {
    unitId: 16,
    sections: [
      { id: '16.1', titleEn: 'The laws and the protected classes', titleEs: 'Las leyes y las clases protegidas' },
      { id: '16.2', titleEn: 'Illegal practices', titleEs: 'Prácticas ilegales' },
      { id: '16.3', titleEn: 'Advertising, testing and the HUD poster', titleEs: 'Publicidad, pruebas y el póster de HUD' },
      { id: '16.4', titleEn: 'Exemptions and housing for older persons', titleEs: 'Excepciones y vivienda para personas mayores' },
      { id: '16.5', titleEn: 'Disability', titleEs: 'Discapacidad' },
      { id: '16.6', titleEn: 'The Pennsylvania Human Relations Act', titleEs: 'La Ley de Relaciones Humanas de Pennsylvania' },
      { id: '16.7', titleEn: 'Enforcement', titleEs: 'Cómo se hace cumplir' },
      { id: '16.8', titleEn: "Fair lending, Megan's Law and the Code of Ethics", titleEs: 'Préstamos justos, la Ley de Megan y el Código de Ética' },
    ],
    questionSections: U16_QUESTION_SECTIONS,
  },
  17: {
    unitId: 17,
    sections: [
      { id: '17.1', titleEn: 'Kinds of listings', titleEs: 'Tipos de listado' },
      { id: '17.2', titleEn: 'Pennsylvania rules for exclusive listings', titleEs: 'Reglas de Pennsylvania para los listados exclusivos' },
      { id: '17.3', titleEn: 'What every written agreement must say', titleEs: 'Lo que todo contrato escrito tiene que decir' },
      { id: '17.4', titleEn: 'Pricing and the CMA', titleEs: 'El precio y el CMA' },
      { id: '17.5', titleEn: 'Listing math', titleEs: 'Cálculos del listado' },
      { id: '17.6', titleEn: 'How a listing ends', titleEs: 'Cómo termina un listado' },
      { id: '17.7', titleEn: 'Buyer representation agreements', titleEs: 'Contratos de representación del comprador' },
      { id: '17.8', titleEn: 'Disclosures and marketing', titleEs: 'Divulgaciones y promoción' },
    ],
    questionSections: U17_QUESTION_SECTIONS,
  },
  18: {
    unitId: 18,
    sections: [
      { id: '18.1', titleEn: 'Making the agreement', titleEs: 'Cómo se arma el contrato' },
      { id: '18.2', titleEn: 'Contingencies and special clauses', titleEs: 'Contingencias y cláusulas especiales' },
      { id: '18.3', titleEn: 'What a Pennsylvania agreement must state', titleEs: 'Lo que tiene que decir un contrato en Pennsylvania' },
      { id: '18.4', titleEn: 'Between signing and settlement', titleEs: 'Entre la firma y el cierre' },
      { id: '18.5', titleEn: 'Earnest money and escrow', titleEs: 'El depósito y el escrow' },
      { id: '18.6', titleEn: 'Options', titleEs: 'Opciones de compra' },
      { id: '18.7', titleEn: 'Installment contracts', titleEs: 'Contratos a plazos' },
      { id: '18.8', titleEn: 'Disclosure and fraud', titleEs: 'Divulgación y fraude' },
    ],
    questionSections: U18_QUESTION_SECTIONS,
  },
  19: {
    unitId: 19,
    sections: [
      { id: '19.1', titleEn: 'Qualifying the buyer', titleEs: 'Cómo se califica al comprador' },
      { id: '19.2', titleEn: 'Conventional loans', titleEs: 'Préstamos convencionales' },
      { id: '19.3', titleEn: 'Government loans', titleEs: 'Préstamos del gobierno' },
      { id: '19.4', titleEn: 'Payment plans', titleEs: 'Planes de pago' },
      { id: '19.5', titleEn: 'Special mortgages', titleEs: 'Hipotecas especiales' },
      { id: '19.6', titleEn: 'TRID and Regulation Z', titleEs: 'TRID y la Regulación Z' },
      { id: '19.7', titleEn: 'Fair lending laws', titleEs: 'Leyes de préstamos justos' },
      { id: '19.8', titleEn: 'Short sales and mortgage fraud', titleEs: 'Ventas en corto y fraude hipotecario' },
    ],
    questionSections: U19_QUESTION_SECTIONS,
  },
  20: {
    unitId: 20,
    sections: [
      { id: '20.1', titleEn: 'What value means', titleEs: 'Qué quiere decir valor' },
      { id: '20.2', titleEn: 'Principles of value', titleEs: 'Principios del valor' },
      { id: '20.3', titleEn: 'The appraisal process', titleEs: 'El proceso de tasación' },
      { id: '20.4', titleEn: 'Sales comparison approach', titleEs: 'Método de comparación de ventas' },
      { id: '20.5', titleEn: 'Cost approach', titleEs: 'Método del costo' },
      { id: '20.6', titleEn: 'Depreciation', titleEs: 'Depreciación' },
      { id: '20.7', titleEn: 'Income approach', titleEs: 'Método de ingresos' },
      { id: '20.8', titleEn: 'Who may value property in Pennsylvania', titleEs: 'Quién puede valorar propiedades en Pennsylvania' },
    ],
    questionSections: U20_QUESTION_SECTIONS,
  },
  21: {
    unitId: 21,
    sections: [
      { id: '21.1', titleEn: 'Getting to settlement', titleEs: 'Camino al cierre' },
      { id: '21.2', titleEn: 'RESPA', titleEs: 'RESPA' },
      { id: '21.3', titleEn: 'TRID: Loan Estimate and Closing Disclosure', titleEs: 'TRID: Loan Estimate y Closing Disclosure' },
      { id: '21.4', titleEn: 'Transfer tax and IRS rules', titleEs: 'Impuesto de transferencia y reglas del IRS' },
      { id: '21.5', titleEn: 'Debits and credits', titleEs: 'Débitos y créditos' },
      { id: '21.6', titleEn: 'Prorations: the basics', titleEs: 'Prorrateos: lo básico' },
      { id: '21.7', titleEn: 'Proration math', titleEs: 'Cuentas de prorrateo' },
      { id: '21.8', titleEn: "Cash to close and seller's net", titleEs: 'Efectivo para cerrar y ganancia neta del vendedor' },
    ],
    questionSections: U21_QUESTION_SECTIONS,
  },
  22: {
    unitId: 22,
    sections: [
      { id: '22.1', titleEn: 'Leasehold estates', titleEs: 'Tipos de tenencia' },
      { id: '22.2', titleEn: 'Types of leases', titleEs: 'Tipos de arrendamiento' },
      { id: '22.3', titleEn: 'Rights and duties', titleEs: 'Derechos y deberes' },
      { id: '22.4', titleEn: 'Security deposits in Pennsylvania', titleEs: 'Depósitos de seguridad en Pennsylvania' },
      { id: '22.5', titleEn: 'Notice to quit and eviction in Pennsylvania', titleEs: 'Aviso de desalojo y desalojo en Pennsylvania' },
      { id: '22.6', titleEn: 'The property manager', titleEs: 'El administrador de propiedades' },
      { id: '22.7', titleEn: 'Maintenance and risk management', titleEs: 'Mantenimiento y manejo de riesgos' },
      { id: '22.8', titleEn: 'Fair housing and the ADA in rentals', titleEs: 'Vivienda justa y la ADA en las rentas' },
    ],
    questionSections: U22_QUESTION_SECTIONS,
  },
}

export function hasLesson(unitId: number | null | undefined): boolean {
  return unitId != null && Boolean(LESSONS[unitId])
}

/** The lesson section a question points to, if its unit has a lesson. */
export function lessonSectionFor(questionId: string): { unitId: number; sectionId: string } | null {
  for (const lesson of Object.values(LESSONS)) {
    const sectionId = lesson.questionSections[questionId]
    if (sectionId) return { unitId: lesson.unitId, sectionId }
  }
  return null
}

/** Anchor id used for a section heading in the lesson text, e.g. "12.6" → "s-12-6". */
export function sectionAnchor(sectionId: string): string {
  return `s-${sectionId.replace(/\./g, '-')}`
}
