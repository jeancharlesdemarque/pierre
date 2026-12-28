import {
  DEFAULT_INSURANCE_CONFIG,
  type InsuranceWorkflowStep,
  postalWorkflowSteps
} from '@pierre/shared/insurance'

export type SetupPiece = { id: string; done: boolean; label: string }
export type ModuleDocumentSpec = {
  id: string
  fieldId: string
  label: string
  description: string
}

export const TICKETS_JSON_EXAMPLE = `{
  "buckets": [{ "id": "non_traitees", "label": "Réclamations" }],
  "actions": { "dossier": ["Analyser le dossier"] },
  "tags": ["Urgent"]
}`
const INSURANCE_JSON_DEFAULT = JSON.stringify(DEFAULT_INSURANCE_CONFIG, null, 2)

export function jsonSyntaxError(text: string): string | null {
  try {
    JSON.parse(text)
    return null
  } catch {
    return 'JSON invalide.'
  }
}

function isStrList(v: unknown) {
  return (
    Array.isArray(v) && v.length > 0 && v.every((e) => typeof e === 'string' && e.trim().length > 0)
  )
}

export function ticketsConfigOrExample(text: string): string {
  if (jsonSyntaxError(text)) return TICKETS_JSON_EXAMPLE
  const root = JSON.parse(text) as Record<string, unknown> | null
  if (!root || typeof root !== 'object' || Array.isArray(root) || 'prompt' in root)
    return TICKETS_JSON_EXAMPLE
  const hasDefault =
    Array.isArray(root['buckets']) &&
    root['buckets'].some(
      (e) =>
        e &&
        typeof e === 'object' &&
        !Array.isArray(e) &&
        (e as { id?: unknown }).id === 'non_traitees'
    )
  const dossier =
    root['actions'] && typeof root['actions'] === 'object' && !Array.isArray(root['actions'])
      ? (root['actions'] as { dossier?: unknown }).dossier
      : undefined
  return hasDefault && isStrList(dossier) && isStrList(root['tags']) ? text : TICKETS_JSON_EXAMPLE
}

export function insuranceConfigOrDefault(text: string) {
  return text.trim() ? text : INSURANCE_JSON_DEFAULT
}

function doc(id: string, fieldId: string, label: string, description: string): ModuleDocumentSpec {
  return { id, fieldId, label, description }
}

export const TICKETS_DOCUMENTS = [
  doc(
    'tickets/letter.docx',
    'setup-document-letter',
    'Courrier',
    'Modèle Word des courriers de réclamation.'
  )
] as const
export const REPAYMENT_DOCUMENTS: readonly ModuleDocumentSpec[] = [
  doc(
    'repayment/plan.docx',
    'setup-document-plan',
    'Plan d’apurement',
    'Modèle Word du plan d’apurement.'
  ),
  doc(
    'repayment/protocole.docx',
    'setup-document-protocole',
    'Protocole de cohésion sociale',
    'Modèle Word du protocole de cohésion sociale.'
  ),
  doc(
    'repayment/diagnostic.docx',
    'setup-document-diagnostic',
    'Diagnostic social et financier',
    'Modèle Word du diagnostic social et financier.'
  ),
  doc(
    'repayment/courrier.docx',
    'setup-document-courrier',
    'Courrier standard',
    'Modèle Word du courrier postal du dossier.'
  )
]

export function insuranceDocumentsFromWorkflow(
  workflow: readonly InsuranceWorkflowStep[]
): ModuleDocumentSpec[] {
  return postalWorkflowSteps(workflow).map((s) =>
    doc(
      `insurance/letters/${s.id}.docx`,
      `setup-document-insurance-${s.id}`,
      s.label,
      s.channel === 'lrar'
        ? 'Modèle Word de la mise en demeure LRAR.'
        : 'Modèle Word du courrier postal de relance.'
    )
  )
}

const MASCULINE = new Set([
  'Plan d’apurement',
  'Protocole de cohésion sociale',
  'Diagnostic social et financier',
  'Prompt système'
])

export function recordedPhrase(label: string) {
  return label === 'Messages'
    ? 'Messages, enregistrés'
    : label.startsWith('Courrier') || label.startsWith('Modèle ') || MASCULINE.has(label)
      ? `${label}, enregistré`
      : `${label}, enregistrée`
}

function stored(texts: Record<string, string | null>, id: string) {
  return typeof texts[id] === 'string' && texts[id].trim().length > 0
}

export function setupPieces(
  entry: string,
  texts: Record<string, string | null>,
  binaries: readonly string[],
  chatbotId = 'default'
): SetupPiece[] {
  function txt(id: string, label: string): SetupPiece {
    return { id, done: stored(texts, id), label }
  }
  function bin(id: string, label: string): SetupPiece {
    return {
      id,
      done: binaries.includes(id),
      label
    }
  }
  if (entry === 'chatbots/default') {
    const id = chatbotId.trim() || 'default'
    return [
      txt(`chatbots/${id}`, 'Configuration'),
      txt(`chatbots/${id}/AGENTS.md`, 'Prompt système')
    ]
  }
  if (entry === 'tickets')
    return [txt('tickets', 'Configuration'), bin('tickets/letter.docx', 'Courrier')]
  if (entry === 'repayment') {
    return [
      txt('repayment', 'Configuration'),
      ...REPAYMENT_DOCUMENTS.map((d) => bin(d.id, d.label)),
      txt('repayment/messages', 'Messages')
    ]
  }
  if (entry === 'relocation' || entry === 'insurance')
    return [txt(entry, 'Configuration'), txt(`${entry}/messages`, 'Messages')]
  return []
}
