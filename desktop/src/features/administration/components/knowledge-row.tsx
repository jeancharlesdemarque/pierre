import type { KnowledgeBuild, KnowledgeProfile, KnowledgeSource } from '@pierre/shared/knowledge'
import { FileText, Pencil, Table2, Trash2 } from 'lucide-react'

import { DirectoryRow } from '@/shared/components/directory-list'
import { IconTooltipButton } from '@/shared/components/form-fields'
import { Badge } from '@/shared/components/ui/badge'
import { Button } from '@/shared/components/ui/button'
import { FieldDescription } from '@/shared/components/ui/field'
import { Popover, PopoverContent, PopoverTrigger } from '@/shared/components/ui/popover'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/shared/components/ui/tooltip'
import { formatDateTime } from '@/shared/lib/format-fr'
import { cn } from '@/shared/lib/utils'

import {
  knowledgeAssignmentSummary,
  knowledgeFileKind,
  type KnowledgeItemState,
  knowledgeItemState,
  knowledgeRowDescription,
  knowledgeRowTitle
} from './knowledge-model'

const STATE_META: Record<
  KnowledgeItemState,
  readonly [string, string, 'default' | 'secondary' | 'destructive' | 'outline']
> = {
  absent: ['Absent', 'Aucune source ne fournit cette table.', 'outline'],
  unconfigured: ['À configurer', 'Choisissez la ligne d’en-tête de cet onglet Excel.', 'secondary'],
  unassigned: ['Non affecté', 'Cette entrée n’est affectée à aucun profil.', 'outline'],
  pending: ['À construire', 'Cette entrée n’a pas encore été construite.', 'secondary'],
  running: ['En cours', 'Reconstruction en cours.', 'secondary'],
  succeeded: ['OK', 'Dernière reconstruction réussie.', 'default'],
  failed: ['KO', 'Dernière tentative échouée — version précédente conservée.', 'destructive']
}

export function KnowledgeRow(p: {
  source: KnowledgeSource | null
  coreData?: { table: string; filename: string; label: string }
  extractedAt?: string | null
  lastBuild: KnowledgeBuild | null
  needsRebuild: boolean
  profiles: KnowledgeProfile[]
  onOpen: (source: KnowledgeSource) => void
  onDelete: (source: KnowledgeSource) => void
}) {
  const state = knowledgeItemState(p.source, p.lastBuild, p.needsRebuild)
  const [label, tooltip, variant] = STATE_META[state]
  const title = knowledgeRowTitle(p.source, p.coreData)
  const desc = knowledgeRowDescription(p.source, p.coreData)
  const assign = p.source
    ? knowledgeAssignmentSummary(p.source, p.profiles)
    : { chatbots: [], modules: [], other: [] }
  const groups = [
    ['chatbots', 'Chatbots', 'chatbot', 'chatbots', assign.chatbots],
    ['modules', 'Modules', 'module', 'modules', assign.modules],
    ['other', 'Inactifs', 'inactif', 'inactifs', assign.other]
  ].filter((g): g is [string, string, string, string, string[]] => (g[4] as string[]).length > 0)
  const ts = p.source ? (p.extractedAt ?? p.source.updatedAt) : null
  const Icon = knowledgeFileKind(p.source?.fileType) === 'table' ? Table2 : FileText
  const color =
    state === 'failed'
      ? 'text-destructive'
      : state === 'succeeded'
        ? 'text-primary'
        : 'text-muted-foreground'

  return (
    <DirectoryRow onSelect={p.source ? () => p.onOpen(p.source!) : undefined}>
      <div className="flex min-w-0 items-start gap-2 overflow-hidden">
        <Tooltip>
          <TooltipTrigger
            render={
              <span
                tabIndex={0}
                aria-label={tooltip}
                className={cn(
                  'flex h-5 w-4 shrink-0 items-center justify-center [&_svg]:size-4',
                  color
                )}
              />
            }
          >
            <Icon />
          </TooltipTrigger>
          <TooltipContent side="top">{tooltip}</TooltipContent>
        </Tooltip>
        <div className="flex min-w-0 flex-1 flex-col items-start overflow-hidden">
          <div
            className={cn(
              'block w-full min-w-0 truncate text-sm leading-5 font-medium',
              p.coreData && 'font-mono'
            )}
          >
            {title}
          </div>
          {p.source?.fileType === 'intake' ? (
            <span className="text-muted-foreground truncate font-mono text-xs leading-4">
              {desc}
            </span>
          ) : (
            <FieldDescription>{desc}</FieldDescription>
          )}
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2 text-start">
        <Badge variant={variant}>{label}</Badge>
        {groups.length > 0 ? (
          <Popover>
            <PopoverTrigger
              openOnHover
              render={
                <Button type="button" variant="inline" size="inline" className="m-0 inline" />
              }
              onClick={(e) => e.stopPropagation()}
            >
              {groups
                .map(([, , s, pl, items]) => `${items.length} ${items.length === 1 ? s : pl}`)
                .join(' · ')}
            </PopoverTrigger>
            <PopoverContent align="start" className="w-auto max-w-72">
              {groups.map(([key, heading, , , items]) => (
                <div key={key}>
                  <div className="text-sm font-medium">{heading}</div>
                  <ul className="mt-0.5 flex flex-col text-xs">
                    {items.map((n, i) => (
                      <li key={`${key}:${i}`}>{n}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </PopoverContent>
          </Popover>
        ) : null}
      </div>
      <div className="text-muted-foreground text-start text-xs tabular-nums">
        {ts ? formatDateTime(ts) : '—'}
      </div>
      <div className="flex items-center gap-1 text-start">
        {p.source ? (
          <>
            <IconTooltipButton
              label={`Modifier ${title}`}
              tooltip="Modifier"
              onClick={(e) => {
                e.stopPropagation()
                p.onOpen(p.source!)
              }}
            >
              <Pencil />
            </IconTooltipButton>
            {p.source.fileType !== 'intake' ? (
              <IconTooltipButton
                label={
                  p.source.fileType === 'xlsx'
                    ? `Retirer ${p.source.sheetName ?? title}`
                    : `Supprimer ${p.source.originalName}`
                }
                tooltip={p.source.fileType === 'xlsx' ? 'Retirer' : 'Supprimer'}
                onClick={(e) => {
                  e.stopPropagation()
                  p.onDelete(p.source!)
                }}
              >
                <Trash2 />
              </IconTooltipButton>
            ) : null}
          </>
        ) : null}
      </div>
    </DirectoryRow>
  )
}
