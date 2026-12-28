function mount(selector: string, init: (el: HTMLElement) => (() => void) | void) {
  for (const el of document.querySelectorAll<HTMLElement>(selector)) init(el)
}

const SVG_NS = 'http://www.w3.org/2000/svg'
const CYCLE_MS = 6400

// 3 configurations visuelles des curseurs (seuils · délais · ton) qui montrent que les actions varient selon vos process
const PRESETS = [
  { color: '#3BE38E', knobs: ['18%', '68%', '24%'] },
  { color: '#47D6FF', knobs: ['74%', '28%', '76%'] },
  { color: '#FFD94A', knobs: ['46%', '78%', '50%'] }
] as const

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

function initCoreIntelligencePlate(root: HTMLElement): () => void {
  const stageEl = root.querySelector<HTMLElement>('[data-ci-stage]')
  const svgRef = root.querySelector<SVGSVGElement>('[data-ci-rails]')
  const intelBox = root.querySelector<HTMLElement>('[data-ci-intel-box]')
  const humanBox = root.querySelector<HTMLElement>('[data-ci-human-box]')
  const dialsBtn = root.querySelector<HTMLButtonElement>('[data-ci-dials]')
  const pierreEl = root.querySelector<HTMLElement>('[data-ci-pierre]')

  if (!stageEl || !svgRef || !intelBox || !humanBox) return () => {}
  const stage = stageEl
  const svg = svgRef
  const iBox = intelBox
  const hBox = humanBox

  const segs = Array.from(root.querySelectorAll<HTMLElement>('[data-ci-seg]'))
  const cols = Array.from(root.querySelectorAll<HTMLElement>('[data-ci-col]'))
  const inCards = Array.from(root.querySelectorAll<HTMLElement>('[data-ci-in]'))
  const knobs = Array.from(root.querySelectorAll<HTMLElement>('[data-ci-knob]'))
  const bricks = Array.from(root.querySelectorAll<HTMLElement>('[data-ci-brick]'))
  const actCards = Array.from(root.querySelectorAll<HTMLElement>('[data-ci-act]'))

  const rails = new Map<string, HorizontalRail>()
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches

  let presetIdx = 0
  let elapsed = 0
  let hoveredCol: number | null = null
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

  function applyPreset(idx: number) {
    const pr = PRESETS[idx % PRESETS.length]
    if (!pr) return
    presetIdx = idx % PRESETS.length
    root.dataset['preset'] = String(presetIdx)
    knobs.forEach((k, i) => {
      const pos = pr.knobs[i]
      if (pos) k.style.left = pos
    })
    for (let i = 0; i < 3; i++) setRailColor(`out-${i}`, pr.color)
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

    const rI = rel(iBox, base)
    const rH = rel(hBox, base)
    const rIns = inCards.map((c) => rel(c, base))
    const rActs = actCards.map((c) => rel(c, base))
    const pr = PRESETS[presetIdx] ?? PRESETS[0]

    // 1. 01 -> 02 : 3 rails horizontaux tout droit
    const inColors = ['#C8D3E8', '#47D6FF', '#C4FF3D']
    rIns.forEach((ri, idx) => {
      addHorizontalRail(`in-${idx}`, ri.r, rI.l, ri.cy, inColors[idx] ?? '#47D6FF')
    })

    // 2. 02 -> 03 : 3 rails horizontaux tout droit (teintés par le réglage actif)
    rActs.forEach((ra, idx) => {
      addHorizontalRail(`out-${idx}`, rI.r, ra.l, ra.cy, pr.color)
    })

    // 3. 03 -> 04 : 1 rail horizontal central tout droit vers PIERRE / autre IA
    const midAct = rActs[1]
    if (midAct) {
      addHorizontalRail('human', midAct.r, rH.l, midAct.cy, '#3BE38E')
    }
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

  function renderAt(u: number) {
    const finale = u >= 0.84
    const step = u < 0.22 ? 0 : u < 0.5 ? 1 : u < 0.72 ? 2 : 3
    const lp =
      step === 0
        ? u / 0.22
        : step === 1
          ? (u - 0.22) / 0.28
          : step === 2
            ? (u - 0.5) / 0.22
            : finale
              ? 1
              : (u - 0.72) / 0.12

    segs.forEach((sg, idx) => {
      const p = finale ? 1 : idx < step ? 1 : idx === step ? lp : 0
      sg.style.transform = `scaleX(${p.toFixed(3)})`
    })

    cols.forEach((c, i) => {
      c.classList.toggle('is-active', finale || i === step)
      c.classList.toggle('is-done', !finale && i < step)
    })

    inCards.forEach((card, i) => {
      const t = step === 0 ? clamp01((lp - i * 0.12) / 0.72) : -1
      card.classList.toggle('is-hot', step === 0 || finale)
      setRail(`in-${i}`, step === 0 ? 0.9 : 0.3, t)
    })

    iBox.classList.toggle('is-hot', step === 1 || finale)
    bricks.forEach((b, i) => {
      b.classList.toggle(
        'is-lit',
        step > 1 || finale || (step === 1 && lp >= (i + 0.25) / bricks.length)
      )
    })

    for (let i = 0; i < 3; i++) {
      let bt = -1
      if (step === 1 && lp > 0.65) bt = clamp01((lp - 0.65 - i * 0.05) / 0.35)
      else if (step === 2 && lp < 0.32) bt = clamp01(0.6 + lp * 1.4)
      setRail(`out-${i}`, step >= 1 ? (step === 2 || finale ? 0.9 : 0.38) : 0.14, bt)
    }

    actCards.forEach((card, i) => {
      card.classList.toggle('is-lit', step > 2 || finale || (step === 2 && lp >= i / 3.4))
    })

    const humanT = step === 3 && !finale && lp < 0.55 ? clamp01(lp / 0.5) : -1
    const humanHit = (step === 3 && lp >= 0.42) || finale
    setRail('human', step === 3 || finale ? 0.92 : 0.16, humanT)
    hBox.classList.toggle('is-hot', humanHit)
    if (pierreEl) {
      const bounce = step === 3 && !finale && lp >= 0.42 && lp < 0.85 && !reduced ? -3 : 0
      pierreEl.style.transform = `translateY(${bounce}px)`
    }
  }

  function tick(ts: number) {
    if (lastTs !== null && inView && hoveredCol === null) {
      elapsed += Math.min(50, ts - lastTs)
      if (elapsed >= CYCLE_MS) {
        elapsed -= CYCLE_MS
        applyPreset(presetIdx + 1)
      }
    }
    lastTs = ts
    renderAt(
      hoveredCol !== null
        ? ([0.11, 0.38, 0.62, 0.92][hoveredCol] ?? elapsed / CYCLE_MS)
        : elapsed / CYCLE_MS
    )
    raf = requestAnimationFrame(tick)
  }

  function scheduleBuild() {
    cancelAnimationFrame(resizeRaf)
    resizeRaf = requestAnimationFrame(() => {
      buildRails()
      renderAt(reduced ? 0.92 : elapsed / CYCLE_MS)
    })
  }

  const offs: Array<() => void> = []
  cols.forEach((col, idx) => {
    function enter() {
      hoveredCol = idx
    }
    function leave() {
      hoveredCol = null
    }
    col.addEventListener('mouseenter', enter)
    col.addEventListener('mouseleave', leave)
    offs.push(() => {
      col.removeEventListener('mouseenter', enter)
      col.removeEventListener('mouseleave', leave)
    })
  })

  if (dialsBtn) {
    function onDials() {
      applyPreset(presetIdx + 1)
      elapsed = reduced ? CYCLE_MS * 0.92 : CYCLE_MS * 0.22
      renderAt(elapsed / CYCLE_MS)
    }
    dialsBtn.addEventListener('click', onDials)
    offs.push(() => dialsBtn.removeEventListener('click', onDials))
  }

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

  applyPreset(0)
  buildRails()
  if (reduced) {
    renderAt(0.92)
  } else {
    renderAt(0)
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

mount('[data-core-intelligence-plasma]', initCoreIntelligencePlate)
