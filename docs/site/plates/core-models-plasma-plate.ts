function mount(selector: string, init: (el: HTMLElement) => (() => void) | void) {
  for (const el of document.querySelectorAll<HTMLElement>(selector)) init(el)
}

const SVG_NS = 'http://www.w3.org/2000/svg'
const MODEL_MS = 5200

type Tone = 'normal' | 'alert' | 'bridge' | 'ok'

type ModelScene = {
  id: 'carl' | 'pepin' | 'morse'
  name: string
  sprite: string
  accent: string
  chronoTarget: number
  chronoUnit: string
  spec: string
  foot: string
  noiseHead: string
  noiseTag: string
  noiseSource: string
  noiseHtml: string
  noiseMeta: string
  signalTag: string
  keys: ReadonlyArray<readonly [key: string, value: string, tone: Tone]>
  uses: readonly [
    { title: string; sub: string; tone: 'alert' | 'bridge' | 'ok' },
    { title: string; sub: string; tone: 'alert' | 'bridge' | 'ok' }
  ]
}

const SCENES: readonly ModelScene[] = [
  {
    id: 'carl',
    name: 'CARL',
    sprite: 'carl.svg',
    accent: '#FF7F32',
    chronoTarget: 50,
    chronoUnit: 'ms',
    spec: '12 clés · réclamations & travaux',
    foot: '136M · ONNX · 0 GPU · 0 €',
    noiseHead: 'Texte brut',
    noiseTag: 'Message · BPU',
    noiseSource: 'Réclamation ou bon de travaux',
    noiseHtml:
      '<span>« L’eau passe par le <mark>toit</mark> et coule au <mark>plafond de ma salle de bain</mark> ! »</span>',
    noiseMeta: 'Texte libre ou BPU ERP · aveugle aux prix',
    signalTag: '12 clés unifiées',
    keys: [
      ['domaine / theme', 'technique · enveloppe', 'normal'],
      ['motif', 'toiture_infiltration', 'normal'],
      ['metiers', 'enveloppe, platrerie', 'bridge'],
      ['lieux', 'logement, toit_facade', 'bridge'],
      ['espaces', 'salle_de_bain, toiture', 'normal'],
      ['imputations', 'bailleur', 'ok'],
      ['signaux', 'sinistre', 'alert']
    ],
    uses: [
      {
        title: 'Réclamations ↔ travaux sans pont',
        sub: 'Mêmes 12 clés sur les messages entrants et les BPU de travaux.',
        tone: 'bridge'
      },
      {
        title: 'Audits patrimoniaux & financiers',
        sub: '87-712, 87-713, IRSI, amiante SS4 et urgences en SQL pur, 0 € LLM.',
        tone: 'ok'
      }
    ]
  },
  {
    id: 'pepin',
    name: 'PÉPIN',
    sprite: 'pepin.svg',
    accent: '#FF4791',
    chronoTarget: 50,
    chronoUnit: 'ms',
    spec: '5 contrôles · assurance',
    foot: 'CPU local · 0 GPU · 0 €',
    noiseHead: 'Pièce jointe',
    noiseTag: 'PDF',
    noiseSource: 'Pièce jointe locataire',
    noiseHtml:
      '<div class="cm-attach"><svg class="cm-attach-icon" viewBox="0 0 16 16" width="44" height="44" shape-rendering="crispEdges" aria-hidden="true"><rect x="3" y="1" width="7" height="14" fill="#EEF3FF"/><rect x="10" y="4" width="3" height="11" fill="#EEF3FF"/><rect x="10" y="1" width="1" height="3" fill="#9FB3D9"/><rect x="11" y="2" width="1" height="2" fill="#9FB3D9"/><rect x="12" y="3" width="1" height="1" fill="#9FB3D9"/><rect x="5" y="4" width="4" height="1" fill="#9FB3D9"/><rect x="2" y="7" width="12" height="5" fill="#FF4791"/><rect x="4" y="9" width="2" height="1" fill="#FFF4F8"/><rect x="7" y="9" width="2" height="1" fill="#FFF4F8"/><rect x="10" y="9" width="2" height="1" fill="#FFF4F8"/><rect x="5" y="13" width="6" height="1" fill="#C8D3E8"/></svg><strong class="cm-attach-name">avis_echeance_matmut.pdf</strong><span class="cm-attach-meta">PDF · 184 Ko · 1 page</span></div>',
    noiseMeta: 'Format officiel : PDF uniquement',
    signalTag: 'Analyse + verdict',
    keys: [
      ['nature_document', 'avis_echeance', 'alert'],
      ['risques_locatifs', 'absent', 'alert'],
      ['titulaire', 'concordant', 'ok'],
      ['adresse', 'concordante', 'ok'],
      ['periode_couverture', '2026', 'normal'],
      ['attestation_valide', 'non', 'alert']
    ],
    uses: [
      {
        title: 'Verdict : non conforme',
        sub: 'Avis d’échéance rejeté automatiquement ; seule une attestation PDF valide passe.',
        tone: 'alert'
      },
      {
        title: 'Relance locataire ciblée',
        sub: 'Notifie immédiatement le locataire avec le motif précis du rejet.',
        tone: 'ok'
      }
    ]
  },
  {
    id: 'morse',
    name: 'MORSE',
    sprite: 'morse.svg',
    accent: '#47D6FF',
    chronoTarget: 100,
    chronoUnit: '% local',
    spec: 'GGUF · libtranscribe',
    foot: 'CPU local · 0 GPU · 0 €',
    noiseHead: 'Dictée vocale',
    noiseTag: 'Audio',
    noiseSource: 'Note vocale collaborateur',
    noiseHtml:
      '<div class="cm-attach"><svg class="cm-attach-icon" viewBox="0 0 16 16" width="44" height="44" shape-rendering="crispEdges" aria-hidden="true"><rect x="2" y="7" width="1" height="2" fill="#47D6FF"/><rect x="4" y="5" width="1" height="6" fill="#47D6FF"/><rect x="6" y="3" width="1" height="10" fill="#FFE066"/><rect x="8" y="2" width="1" height="12" fill="#47D6FF"/><rect x="10" y="4" width="1" height="8" fill="#FFE066"/><rect x="12" y="6" width="1" height="4" fill="#47D6FF"/><rect x="14" y="7" width="1" height="2" fill="#47D6FF"/></svg><strong class="cm-attach-name">compte_rendu_appel.wav</strong><span class="cm-attach-meta">En mémoire · 0 persistance audio</span></div>',
    noiseMeta: 'HTTPS TLS 1.3 · zéro flux sortant',
    signalTag: 'Texte transcrit',
    keys: [
      ['moteur', 'libtranscribe (ggml)', 'normal'],
      ['modele', 'morse-1.0.0 · GGUF Q8_0', 'normal'],
      ['execution', 'CPU serveur · 0 GPU', 'bridge'],
      ['audio_sortant', 'aucun (en mémoire)', 'ok'],
      ['conservation_audio', 'supprimé après lecture', 'ok'],
      ['sortie', 'texte français validable', 'ok']
    ],
    uses: [
      {
        title: 'Zéro audio sortant (RGPD)',
        sub: 'La voix ne quitte jamais le serveur : aucun sous-traitant tiers Art. 28.',
        tone: 'bridge'
      },
      {
        title: 'Notes & comptes-rendus rapides',
        sub: 'Dictée fluide pour les équipes Desktop et les formulaires locataires.',
        tone: 'ok'
      }
    ]
  }
] as const

const TONE_COLOR: Record<'alert' | 'bridge' | 'ok', string> = {
  alert: '#FF7A3D',
  bridge: '#47D6FF',
  ok: '#3BE38E'
}

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v
}
function easeInOut(t: number): number {
  const x = clamp01(t)
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2
}
function snap2(v: number): number {
  return Math.round(v / 2) * 2
}

function svgEl<K extends keyof SVGElementTagNameMap>(
  tag: K,
  attrs: Record<string, string | number> = {}
): SVGElementTagNameMap[K] {
  const n = document.createElementNS(SVG_NS, tag)
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, String(v))
  return n
}

type HorizontalRail = {
  x1: number
  x2: number
  y: number
  color: string
  activeLine: SVGLineElement
  portA: SVGRectElement
  portB: SVGRectElement
  head: SVGRectElement
  mid: SVGRectElement
  tail: SVGRectElement
  dockRing: SVGRectElement
}

function initCoreModelsFocus(root: HTMLElement): () => void {
  const stageEl = root.querySelector<HTMLElement>('[data-cm-stage]')
  const svgRef = root.querySelector<SVGSVGElement>('[data-cm-rails]')
  const noiseBox = root.querySelector<HTMLElement>('[data-cm-noise-box]')
  const noiseHead = root.querySelector<HTMLElement>('[data-cm-noise-head]')
  const noiseTag = root.querySelector<HTMLElement>('[data-cm-noise-tag]')
  const noiseSource = root.querySelector<HTMLElement>('[data-cm-noise-source]')
  const noiseQuote = root.querySelector<HTMLElement>('[data-cm-noise-quote]')
  const noiseMeta = root.querySelector<HTMLElement>('[data-cm-noise-meta]')
  const prismBox = root.querySelector<HTMLElement>('[data-cm-prism-box]')
  const spriteEl = root.querySelector<HTMLImageElement>('[data-cm-sprite]')
  const prismName = root.querySelector<HTMLElement>('[data-cm-prism-name]')
  const prismMs = root.querySelector<HTMLElement>('[data-cm-prism-ms]')
  const prismUnit = root.querySelector<HTMLElement>('[data-cm-prism-unit]')
  const prismSpec = root.querySelector<HTMLElement>('[data-cm-prism-spec]')
  const prismFoot = root.querySelector<HTMLElement>('[data-cm-prism-foot]')
  const signalBox = root.querySelector<HTMLElement>('[data-cm-signal-box]')
  const signalTag = root.querySelector<HTMLElement>('[data-cm-signal-tag]')
  const kvTable = root.querySelector<HTMLElement>('[data-cm-kv-table]')

  if (!stageEl || !svgRef || !noiseBox || !prismBox || !signalBox || !kvTable) return () => {}
  const stage = stageEl
  const svg = svgRef
  const nBox = noiseBox
  const pBox = prismBox
  const sBox = signalBox
  const kvEl = kvTable

  const tabs = Array.from(root.querySelectorAll<HTMLButtonElement>('[data-cm-tab]'))
  const tabFills = Array.from(root.querySelectorAll<HTMLElement>('[data-cm-tab-fill]'))
  const cols = Array.from(root.querySelectorAll<HTMLElement>('[data-cm-col]'))
  const barSegs = Array.from(root.querySelectorAll<HTMLElement>('[data-cm-pxbar] i'))
  const useCards = Array.from(root.querySelectorAll<HTMLElement>('[data-cm-use-card]'))
  const useDots = Array.from(root.querySelectorAll<HTMLElement>('[data-cm-use-dot]'))
  const useTitles = Array.from(root.querySelectorAll<HTMLElement>('[data-cm-use-title]'))
  const useSubs = Array.from(root.querySelectorAll<HTMLElement>('[data-cm-use-sub]'))

  const rails = new Map<string, HorizontalRail>()
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches

  let modelIdx = 0
  let renderedModel = -1
  let kvRows: HTMLElement[] = []
  let elapsed = 0
  let manualLocked = false
  let paused = false
  let inView = true
  let lastTs: number | null = null
  let raf = 0
  let resizeRaf = 0

  function setRailColor(id: string, color: string) {
    const r = rails.get(id)
    if (!r) return
    r.color = color
    r.activeLine.setAttribute('stroke', color)
    r.mid.setAttribute('fill', color)
    r.tail.setAttribute('fill', color)
    r.dockRing.setAttribute('stroke', color)
  }

  function mountScene(idx: number) {
    if (idx === renderedModel) return
    const sc = SCENES[idx]
    if (!sc) return
    renderedModel = idx
    root.dataset['model'] = sc.id

    if (noiseHead) noiseHead.textContent = sc.noiseHead
    if (noiseTag) noiseTag.textContent = sc.noiseTag
    if (noiseSource) noiseSource.textContent = sc.noiseSource
    if (noiseQuote) noiseQuote.innerHTML = sc.noiseHtml
    if (noiseMeta) noiseMeta.textContent = sc.noiseMeta
    if (spriteEl) {
      spriteEl.src = `./brand/${sc.sprite}`
      spriteEl.alt = sc.name
    }
    if (prismName) prismName.textContent = sc.name
    if (prismUnit) prismUnit.textContent = sc.chronoUnit
    if (prismSpec) prismSpec.textContent = sc.spec
    if (prismFoot) prismFoot.textContent = sc.foot
    if (signalTag) signalTag.textContent = sc.signalTag

    kvEl.replaceChildren()
    kvRows = sc.keys.map(([k, v, tone]) => {
      const row = document.createElement('div')
      row.className = 'cm-kv-row'
      row.dataset['tone'] = tone
      const kSpan = document.createElement('span')
      kSpan.className = 'cm-kv-key'
      kSpan.textContent = k
      const vSpan = document.createElement('span')
      vSpan.className = 'cm-kv-val'
      vSpan.textContent = v
      row.append(kSpan, vSpan)
      kvEl.appendChild(row)
      return row
    })

    sc.uses.forEach((u, i) => {
      const card = useCards[i]
      const titleEl = useTitles[i]
      const subEl = useSubs[i]
      const dotEl = useDots[i]
      if (card) card.dataset['tone'] = u.tone
      if (titleEl) titleEl.textContent = u.title
      if (subEl) subEl.textContent = u.sub
      if (dotEl) dotEl.dataset['tone'] = u.tone
    })

    setRailColor('p-s', sc.accent)
    setRailColor('s-u0', TONE_COLOR[sc.uses[0].tone])
    setRailColor('s-u1', TONE_COLOR[sc.uses[1].tone])

    tabs.forEach((t, i) => {
      const on = i === idx
      t.classList.toggle('is-active', on)
      t.setAttribute('aria-selected', String(on))
    })
  }

  function rel(el: Element, base: DOMRect) {
    const r = el.getBoundingClientRect()
    return {
      l: r.left - base.left,
      r: r.right - base.left,
      t: r.top - base.top,
      h: r.height,
      cy: r.top - base.top + r.height / 2
    }
  }

  function addHorizontalRail(id: string, x1: number, x2: number, y: number, color: string) {
    const ry = Math.round(y)
    const rx1 = Math.round(x1)
    const rx2 = Math.round(x2)

    svg.appendChild(
      svgEl('line', {
        x1: rx1,
        y1: ry,
        x2: rx2,
        y2: ry,
        stroke: 'rgba(164, 186, 232, 0.16)',
        'stroke-width': 2,
        'shape-rendering': 'crispEdges'
      })
    )

    const activeLine = svgEl('line', {
      x1: rx1,
      y1: ry,
      x2: rx2,
      y2: ry,
      stroke: color,
      'stroke-width': 2,
      opacity: 0,
      'shape-rendering': 'crispEdges'
    })

    function mkPort(px: number) {
      svg.appendChild(
        svgEl('rect', {
          x: px - 3,
          y: ry - 3,
          width: 6,
          height: 6,
          fill: '#090C12',
          stroke: 'rgba(164, 186, 232, 0.3)',
          'stroke-width': 1,
          'shape-rendering': 'crispEdges'
        })
      )
      return svgEl('rect', {
        x: px - 1,
        y: ry - 1,
        width: 2,
        height: 2,
        fill: 'rgba(164, 186, 232, 0.35)',
        'shape-rendering': 'crispEdges'
      })
    }

    const portA = mkPort(rx1)
    const portB = mkPort(rx2)

    const tail = svgEl('rect', {
      y: ry - 2,
      width: 4,
      height: 4,
      fill: color,
      opacity: 0,
      'shape-rendering': 'crispEdges'
    })
    const mid = svgEl('rect', {
      y: ry - 3,
      width: 6,
      height: 6,
      fill: color,
      opacity: 0,
      'shape-rendering': 'crispEdges'
    })
    const head = svgEl('rect', {
      y: ry - 2,
      width: 4,
      height: 4,
      fill: '#FFFFFF',
      opacity: 0,
      'shape-rendering': 'crispEdges'
    })
    const dockRing = svgEl('rect', {
      x: rx2 - 5,
      y: ry - 5,
      width: 10,
      height: 10,
      fill: 'none',
      stroke: color,
      'stroke-width': 1.5,
      opacity: 0,
      'shape-rendering': 'crispEdges'
    })

    svg.append(activeLine, portA, portB, tail, mid, head, dockRing)
    rails.set(id, {
      x1: rx1,
      x2: rx2,
      y: ry,
      color,
      activeLine,
      portA,
      portB,
      head,
      mid,
      tail,
      dockRing
    })
  }

  function buildRails() {
    const base = stage.getBoundingClientRect()
    svg.replaceChildren()
    rails.clear()
    if (base.width < 980) return

    const u0 = useCards[0]
    const u1 = useCards[1]
    if (!u0 || !u1) return
    const sc = SCENES[modelIdx] ?? SCENES[0]
    if (!sc) return

    const rN = rel(nBox, base)
    const rP = rel(pBox, base)
    const rS = rel(sBox, base)
    const rU0 = rel(u0, base)
    const rU1 = rel(u1, base)

    // 4 rails strictement horizontaux tout droit
    addHorizontalRail('n-p', rN.r, rP.l, rN.cy, '#FF7A3D')
    addHorizontalRail('p-s', rP.r, rS.l, rP.cy, sc.accent)
    addHorizontalRail('s-u0', rS.r, rU0.l, rU0.cy, TONE_COLOR[sc.uses[0].tone])
    addHorizontalRail('s-u1', rS.r, rU1.l, rU1.cy, TONE_COLOR[sc.uses[1].tone])
  }

  function setRail(id: string, railOp: number, trainT = -1) {
    const r = rails.get(id)
    if (!r) return
    const op = clamp01(railOp)
    r.activeLine.setAttribute('opacity', op.toFixed(2))
    const pinColor = op > 0.35 ? r.color : 'rgba(164, 186, 232, 0.35)'
    r.portA.setAttribute('fill', pinColor)
    r.portB.setAttribute('fill', pinColor)

    if (trainT >= 0 && trainT <= 1 && !reduced) {
      const span = r.x2 - r.x1
      const eT = easeInOut(trainT)
      const xHead = r.x1 + span * eT
      const xMid = r.x1 + span * Math.max(0, eT - 0.14)
      const xTail = r.x1 + span * Math.max(0, eT - 0.28)
      const env = Math.sin(clamp01(trainT) * Math.PI)

      r.head.setAttribute('x', String(snap2(xHead - 2)))
      r.head.setAttribute('opacity', Math.min(1, env * 2.4).toFixed(2))

      r.mid.setAttribute('x', String(snap2(xMid - 3)))
      r.mid.setAttribute('opacity', (0.95 * env).toFixed(2))

      r.tail.setAttribute('x', String(snap2(xTail - 2)))
      r.tail.setAttribute('opacity', (0.45 * env).toFixed(2))

      if (trainT > 0.8) {
        const dp = (trainT - 0.8) / 0.2
        const size = 6 + Math.round(dp * 3) * 2
        r.dockRing.setAttribute('x', String(Math.round(r.x2 - size / 2)))
        r.dockRing.setAttribute('y', String(Math.round(r.y - size / 2)))
        r.dockRing.setAttribute('width', String(size))
        r.dockRing.setAttribute('height', String(size))
        r.dockRing.setAttribute('opacity', (1 - dp).toFixed(2))
      } else {
        r.dockRing.setAttribute('opacity', '0')
      }
    } else {
      r.head.setAttribute('opacity', '0')
      r.mid.setAttribute('opacity', '0')
      r.tail.setAttribute('opacity', '0')
      r.dockRing.setAttribute('opacity', '0')
    }
  }

  function render(mIdx: number, p: number) {
    mountScene(mIdx)
    const sc = SCENES[mIdx] ?? SCENES[0]
    if (!sc) return

    // Barre de progression 2 px sur l’onglet actif
    tabFills.forEach((f, i) => {
      const val = manualLocked ? (i === mIdx ? p : 0) : i < mIdx ? 1 : i === mIdx ? p : 0
      f.style.transform = `scaleX(${val.toFixed(3)})`
    })

    // 4 temps nets sur MODEL_MS (5,2 s) :
    // [0.00..0.22] Entrée brute + train -> Modèle CPU
    // [0.18..0.44] Inférence CPU 00 -> 50 ms + rebond mascotte + train -> Signal
    // [0.40..0.68] Cascade des clés JSON + 2 trains horizontaux -> Actions métier
    // [0.64..1.00] Actions allumées + respiration calme
    const noiseHot = p < 0.26
    const prismP = clamp01((p - 0.18) / 0.22)
    const prismHot = p >= 0.18 && p < 0.48
    const prismDone = prismP >= 0.99
    const signalHot = p >= 0.42 && p < 0.74
    const usesHot = p >= 0.68

    cols[0]?.classList.toggle('is-active', noiseHot || p >= 0.85)
    cols[1]?.classList.toggle('is-active', prismHot || p >= 0.85)
    cols[2]?.classList.toggle('is-active', signalHot || p >= 0.85)
    cols[3]?.classList.toggle('is-active', usesHot)

    nBox.classList.toggle('is-hot', noiseHot)
    noiseQuote?.classList.toggle('is-scanned', p >= 0.05)

    pBox.classList.toggle('is-hot', prismHot)
    pBox.classList.toggle('is-done', prismDone)
    if (prismMs) prismMs.textContent = String(Math.round(prismP * sc.chronoTarget)).padStart(2, '0')

    const litSegs = Math.round(prismP * barSegs.length)
    barSegs.forEach((seg, si) => seg.classList.toggle('is-on', si < litSegs))

    if (spriteEl) {
      const hop = prismHot && !prismDone && !reduced && Math.floor(prismP * 8) % 2 === 0 ? -3 : 0
      spriteEl.style.transform = `translateY(${hop}px)`
    }

    sBox.classList.toggle('is-hot', signalHot)
    const totalKeys = kvRows.length
    kvRows.forEach((row, idx) => {
      const th = 0.42 + (idx / Math.max(1, totalKeys)) * 0.22
      row.classList.toggle('is-lit', p >= th)
    })

    useCards.forEach((card, idx) => {
      card.classList.toggle('is-hot', p >= 0.68 + idx * 0.06)
    })

    const tNp = p >= 0.06 && p < 0.24 ? (p - 0.06) / 0.18 : -1
    const tPs = p >= 0.36 && p < 0.52 ? (p - 0.36) / 0.16 : -1
    const tSu0 = p >= 0.58 && p < 0.74 ? (p - 0.58) / 0.16 : -1
    const tSu1 = p >= 0.62 && p < 0.78 ? (p - 0.62) / 0.16 : -1

    setRail('n-p', p >= 0.04 ? (noiseHot ? 0.92 : 0.3) : 0.14, tNp)
    setRail('p-s', p >= 0.36 ? (p < 0.64 ? 0.92 : 0.36) : 0.14, tPs)
    setRail('s-u0', p >= 0.58 ? 0.9 : 0.14, tSu0)
    setRail('s-u1', p >= 0.62 ? 0.9 : 0.14, tSu1)
  }

  function tick(ts: number) {
    if (lastTs !== null && inView && !paused) {
      const dt = Math.min(50, ts - lastTs)
      if (manualLocked) {
        elapsed = Math.min(MODEL_MS, elapsed + dt)
      } else {
        elapsed += dt
        if (elapsed >= MODEL_MS) {
          elapsed -= MODEL_MS
          modelIdx = (modelIdx + 1) % SCENES.length
        }
      }
    }
    lastTs = ts
    render(modelIdx, elapsed / MODEL_MS)
    if (!manualLocked || elapsed < MODEL_MS) {
      raf = requestAnimationFrame(tick)
    } else {
      raf = 0
    }
  }

  function scheduleBuild() {
    cancelAnimationFrame(resizeRaf)
    resizeRaf = requestAnimationFrame(() => {
      buildRails()
      render(modelIdx, reduced ? 1 : elapsed / MODEL_MS)
    })
  }

  const offs: Array<() => void> = []
  tabs.forEach((btn, idx) => {
    function fn() {
      manualLocked = true
      modelIdx = idx
      elapsed = reduced ? MODEL_MS : 0
      lastTs = null
      cancelAnimationFrame(raf)
      render(modelIdx, elapsed / MODEL_MS)
      if (!reduced) raf = requestAnimationFrame(tick)
    }
    btn.addEventListener('click', fn)
    offs.push(() => btn.removeEventListener('click', fn))
  })

  function onEnter() {
    paused = true
  }
  function onLeave() {
    paused = false
  }
  stage.addEventListener('mouseenter', onEnter)
  stage.addEventListener('mouseleave', onLeave)
  offs.push(() => {
    stage.removeEventListener('mouseenter', onEnter)
    stage.removeEventListener('mouseleave', onLeave)
  })

  const ro = new ResizeObserver(scheduleBuild)
  ro.observe(stage)

  const io = new IntersectionObserver(
    (entries) => {
      inView = entries[0]?.isIntersecting ?? true
      if (!inView) lastTs = null
    },
    { threshold: 0.04 }
  )
  io.observe(stage)

  mountScene(0)
  buildRails()
  if (reduced) {
    render(0, 1)
  } else {
    render(0, 0)
    raf = requestAnimationFrame(tick)
  }
  void document.fonts?.ready.then(scheduleBuild)

  return () => {
    cancelAnimationFrame(raf)
    cancelAnimationFrame(resizeRaf)
    ro.disconnect()
    io.disconnect()
    offs.forEach((off) => off())
  }
}

mount('[data-core-models-plasma]', initCoreModelsFocus)
