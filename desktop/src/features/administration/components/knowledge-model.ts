import { intakeTableNameFromOriginalName } from '@pierre/shared/intakes'
import {
  isKnowledgeSourceAssigned,
  isKnowledgeSourceConfigured,
  type KnowledgeBuild,
  type KnowledgeData,
  type KnowledgeProfile,
  type KnowledgeSource
} from '@pierre/shared/knowledge'

export { isKnowledgeSourceAssigned }
export type KnowledgeItemState =
  'absent' | 'unconfigured' | 'unassigned' | 'pending' | 'running' | 'succeeded' | 'failed'
export type KnowledgeAssignmentSummary = {
  chatbots: string[]
  modules: string[]
  other: string[]
}

export function buildKnowledgeBuckets(
  sources: readonly KnowledgeSource[],
  coreDataTables: KnowledgeData['coreDataTables'],
  query = ''
) {
  const coreByTable = new Map(
    sources.filter((s) => s.coreDataTable !== null).map((s) => [s.coreDataTable!, s])
  )
  const q = query.trim().toLocaleLowerCase('fr')
  const nonCore = sources.filter(
    (s) =>
      s.coreDataTable === null &&
      (!q ||
        [s.originalName, s.sheetName ?? '', s.title].some((v) =>
          v.toLocaleLowerCase('fr').includes(q)
        ))
  )
  return {
    coreData: coreDataTables.map((contract) => ({
      contract,
      source: coreByTable.get(contract.table) ?? null
    })),
    intakes: nonCore
      .filter((s) => s.fileType === 'intake')
      .toSorted(
        (a, b) =>
          a.title.localeCompare(b.title, 'fr') || a.originalName.localeCompare(b.originalName, 'fr')
      ),
    other: nonCore
      .filter((s) => s.fileType !== 'intake')
      .toSorted(
        (a, b) =>
          a.originalName.localeCompare(b.originalName, 'fr') ||
          (a.sheetName ?? a.title).localeCompare(b.sheetName ?? b.title, 'fr')
      )
  }
}

export function knowledgeAssignmentSummary(
  source: Pick<KnowledgeSource, 'profileIds'>,
  profiles: ReadonlyArray<Pick<KnowledgeProfile, 'id' | 'label' | 'kind'>>
): KnowledgeAssignmentSummary {
  const byId = new Map(profiles.map((p) => [p.id, p]))
  const out: KnowledgeAssignmentSummary = {
    chatbots: [],
    modules: [],
    other: []
  }
  for (const id of source.profileIds) {
    const p = byId.get(id)
    if (p?.kind === 'chatbot') out.chatbots.push(p.label)
    else if (p?.kind === 'skill') out.modules.push(p.label)
    else out.other.push(id)
  }
  return out
}

export function knowledgeItemState(
  source: KnowledgeSource | null,
  build: KnowledgeBuild | null,
  needsRebuild: boolean
): KnowledgeItemState {
  if (!source) return 'absent'
  if (!isKnowledgeSourceConfigured(source)) return 'unconfigured'
  if (!isKnowledgeSourceAssigned(source)) return 'unassigned'
  if (build?.status === 'queued' || build?.status === 'running') return 'running'
  const status = build?.items.find(({ key }) => key === source.id)?.status
  if (build?.status === 'failed' && status === 'failed') return 'failed'
  return needsRebuild ? 'pending' : (status ?? 'pending')
}

export function knowledgeFileKind(
  fileType: KnowledgeSource['fileType'] | undefined
): 'table' | 'document' {
  return fileType === 'md' || fileType === 'docx' ? 'document' : 'table'
}
export function knowledgeRowTitle(source: KnowledgeSource | null, coreData?: { filename: string }) {
  return coreData ? coreData.filename : (source?.title ?? '')
}
export function knowledgeRowDescription(
  source: KnowledgeSource | null,
  coreData?: { label: string }
) {
  return coreData
    ? coreData.label
    : !source
      ? ''
      : source.fileType === 'intake'
        ? (intakeTableNameFromOriginalName(source.originalName) ?? source.originalName)
        : source.originalName
}
