import { formatMarioValue } from '@pierre/shared/mario-labels'
import type { TimelineEvent } from '@pierre/shared/timeline'
import {
  Accessibility,
  AlertTriangle,
  ClipboardCheck,
  DoorOpen,
  Hammer,
  type LucideIcon,
  MapPin,
  Package,
  ShieldAlert,
  Wrench
} from 'lucide-react'

import type { TimelineTone } from '@/shared/components/timeline/timeline-envelope'

const HEAD_LABELS = {
  corps_etat: 'Corps d’état',
  acte: 'Acte',
  lieu: 'Lieu',
  espaces: 'Espace',
  signaux: 'Signal'
} as const

type MarioHead = keyof typeof HEAD_LABELS

const ICONS: Partial<Record<MarioHead, LucideIcon>> = {
  corps_etat: Wrench,
  lieu: MapPin,
  espaces: DoorOpen
}

const ACTE_ICONS: Record<string, LucideIcon> = {
  diagnostic: ClipboardCheck,
  fourniture: Package,
  mise_en_securite: ShieldAlert,
  desamiantage: ShieldAlert
}

const SIG_TONES: Record<string, TimelineTone> = {
  risque_amiante_invasif: 'crimson',
  sinistre: 'crimson',
  surete: 'crimson',
  adaptation_pmr: 'cobalt'
}

function list(v: unknown) {
  return Array.isArray(v)
    ? v.map((x) => (typeof x === 'string' ? x.trim() : '')).filter(Boolean)
    : []
}

export function extractMarioPills(event: TimelineEvent) {
  const corps = list(event['corps_etat'])
  const actes = list(event['acte'])
  const espaces = list(event['espaces'])
  const lieux = espaces.length ? [] : list(event['lieu'])
  const rawSig = list(event['signaux'])
  const signaux =
    corps.length + actes.length + espaces.length + lieux.length
      ? rawSig.filter((s) => s.toLowerCase() !== 'inexploitable')
      : rawSig

  const groups: ReadonlyArray<readonly [MarioHead, readonly string[]]> = [
    ['corps_etat', corps],
    ['acte', actes],
    ['espaces', espaces],
    ['lieu', lieux],
    ['signaux', signaux]
  ]

  return groups.flatMap(([head, vals]) =>
    vals.flatMap((raw) => {
      const label = formatMarioValue(raw)
      if (!label) return []
      const v = raw.trim().toLowerCase()
      const icon: LucideIcon =
        ICONS[head] ??
        (head === 'acte'
          ? (ACTE_ICONS[v] ?? Hammer)
          : v === 'adaptation_pmr'
            ? Accessibility
            : AlertTriangle)
      const tone: TimelineTone | null =
        head === 'signaux'
          ? (SIG_TONES[v] ?? 'stone')
          : head === 'acte' && (v === 'desamiantage' || v === 'mise_en_securite')
            ? 'amber'
            : null
      return [
        {
          key: `${head}:${raw}`,
          head,
          raw,
          label,
          tooltip: `${HEAD_LABELS[head]} : ${label}`,
          icon,
          tone
        }
      ]
    })
  )
}
