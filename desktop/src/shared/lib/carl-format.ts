import {
  Angry,
  CornerDownRight,
  Layers,
  type LucideIcon,
  MapPin,
  Meh,
  Scale,
  ShieldAlert,
  ShieldCheck,
  Smile,
  Tag
} from 'lucide-react'

export const CARL_FIELD_LABELS = {
  domaine: 'Domaine',
  sous_domaine: 'Sous-domaine',
  motif: 'Motif',
  integrite_physique: 'Intégrité physique',
  lieu: 'Lieu',
  obligation_reglementaire: 'Obligation',
  ton: 'Ton'
} as const

export type CarlField = keyof typeof CARL_FIELD_LABELS
export type CarlBadgeTone = 'destructive' | 'warning' | 'secondary' | null

const ICONS: Partial<Record<CarlField, LucideIcon>> = {
  domaine: Layers,
  sous_domaine: CornerDownRight,
  lieu: MapPin,
  obligation_reglementaire: Scale,
  motif: Tag
}

const TONES: Partial<Record<CarlField, Record<string, CarlBadgeTone>>> = {
  integrite_physique: { atteinte: 'destructive', menacee: 'warning' },
  ton: { agressif: 'destructive', insatisfait: 'warning' }
}

const LABELS: Record<string, string> = {
  tranquillite_residentielle: 'Tranquillité résidentielle',
  hors_perimetre: 'Hors périmètre',
  menacee: 'Menacée',
  toit_facade: 'Toit / façade',
  chez_voisin: 'Chez un voisin',
  indetermine: 'Indéterminé',
  indeterminee: 'Indéterminée',
  electricite: 'Électricité',
  securite_incendie: 'Sécurité incendie',
  surete: 'Sûreté',
  revetements: 'Revêtements',
  acces: 'Accès',
  proprete: 'Propreté',
  exterieurs: 'Extérieurs',
  entree_sortie: 'Entrée / sortie',
  vulnerabilite: 'Vulnérabilité',
  rendez_vous: 'Rendez-vous'
}

export function isCarlField(col: string): col is CarlField {
  return col.trim().toLowerCase() in CARL_FIELD_LABELS
}

export function carlFieldIcon(field: CarlField, raw: string): LucideIcon {
  const k = field.trim().toLowerCase() as CarlField
  const v = raw.trim().toLowerCase()
  if (k === 'integrite_physique')
    return v === 'atteinte' || v === 'menacee' ? ShieldAlert : ShieldCheck
  if (k === 'ton') return v === 'agressif' ? Angry : v === 'insatisfait' ? Meh : Smile
  return ICONS[k] ?? Tag
}

export function formatCarlValue(raw: string): string {
  const t = raw.trim()
  if (!t) return ''
  const hit = LABELS[t.toLowerCase()]
  if (hit) return hit
  const s = t.replaceAll('_', ' ')
  return s.charAt(0).toLocaleUpperCase('fr-FR') + s.slice(1)
}

export function carlBadgeTone(field: CarlField, raw: string): CarlBadgeTone {
  return TONES[field]?.[raw.trim().toLowerCase()] ?? null
}
