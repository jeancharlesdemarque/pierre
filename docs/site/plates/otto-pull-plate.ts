function mount(selector: string, init: (el: HTMLElement) => (() => void) | void) {
  for (const el of document.querySelectorAll<HTMLElement>(selector)) init(el)
}

const SVG_NS = 'http://www.w3.org/2000/svg'
const CYCLE_MS = 8600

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

function initOttoPull(root: HTMLElement): () => void {
  const stageEl = root.querySelector<HTMLElement>('[data-ou-stage]')
  const svgRef = root.querySelector<SVGSVGElement>('[data-ou-rails]')
  const pierreEl = root.querySelector<HTMLElement>('[data-ou-pierre]')
  const ottoEl = root.querySelector<HTMLElement>('[data-ou-otto]')

  if (!stageEl || !svgRef) return () => {}
  const stage = stageEl
  const svg = svgRef

  const segs = Array.from(root.querySelectorAll<HTMLElement>('[data-ou-seg]'))
  const cols = Array.from(root.querySelectorAll<HTMLElement>('[data-ou-col]'))
  const boxes = Array.from(root.querySelectorAll<HTMLElement>('[data-ou-box]'))
  const items = Array.from(root.querySelectorAll<HTMLElement>('[data-ou-item]'))
  const barSegs = Array.from(root.querySelectorAll<HTMLElement>('[data-ou-bar="0"] i'))
  const flags = Array.from(root.querySelectorAll<HTMLElement>('[data-ou-flag]'))
  const tables = Array.from(root.querySelectorAll<HTMLElement>('[data-ou-table]'))
  const dests = Array.from(root.querySelectorAll<HTMLElement>('[data-ou-dest]'))

  const rails = new Map<string, HorizontalRail>()
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches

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

    const b0 = boxes[0]
    const b1 = boxes[1]
    const b2 = boxes[2]
    if (!b0 || !b1 || !b2) return

    const r0 = rel(b0, base)
    const r1 = rel(b1, base)
    const r2 = rel(b2, base)
    const rDests = dests.map((d) => rel(d, base))

    // 1. 01 -> 02 : 1 rail horizontal central tout droit
    addHorizontalRail('in-0', r0.r, r1.l, r0.cy, '#FF4791')

    // 2. 02 -> 03 : 1 rail horizontal central tout droit
    addHorizontalRail('mid-0', r1.r, r2.l, r1.cy, '#C4FF3D')

    // 3. 03 -> 04 : 3 rails horizontaux tout droit vers ERP, GED et Pilotage
    const destColors = ['#3BE38E', '#47D6FF', '#FFD94A']
    rDests.forEach((rd, idx) => {
      addHorizontalRail(`out-${idx}`, r2.r, rd.l, rd.cy, destColors[idx] ?? '#3BE38E')
    })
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

  let elapsed = 0
  let hoveredCol: number | null = null
  let inView = true
  let lastTs: number | null = null
  let raf = 0
  let resizeRaf = 0

  function renderAt(u: number) {
    const finale = u >= 0.85
    const step = u < 0.22 ? 0 : u < 0.5 ? 1 : u < 0.7 ? 2 : 3
    const lp =
      step === 0
        ? u / 0.22
        : step === 1
          ? (u - 0.22) / 0.28
          : step === 2
            ? (u - 0.5) / 0.2
            : finale
              ? 1
              : (u - 0.7) / 0.15

    segs.forEach((sg, idx) => {
      const p = finale ? 1 : idx < step ? 1 : idx === step ? lp : 0
      sg.style.transform = `scaleX(${p.toFixed(3)})`
    })

    cols.forEach((c, i) => {
      c.classList.toggle('is-active', finale || i === step)
      c.classList.toggle('is-done', !finale && i < step)
    })

    boxes[0]?.classList.toggle('is-hot', step === 0)
    boxes[1]?.classList.toggle('is-hot', step === 1)
    boxes[1]?.classList.toggle('is-done', step > 1 || finale)
    boxes[2]?.classList.toggle('is-hot', step === 2)

    if (pierreEl) {
      const bounce = step === 0 && !reduced && Math.floor(lp * 8) % 2 === 0 ? -2 : 0
      pierreEl.style.transform = `translateY(${bounce}px)`
    }
    const activeItem = step === 0 ? Math.floor(lp * items.length * 1.5) % items.length : -1
    items.forEach((it, i) => it.classList.toggle('is-fire', finale || i === activeItem))

    setRail(
      'in-0',
      step === 0 ? 0.92 : step >= 1 ? 0.3 : 0.14,
      step === 0 ? clamp01(lp / 0.78) : -1
    )

    if (ottoEl) {
      const hop = step === 1 && !reduced && lp < 0.78 && Math.floor(lp * 12) % 2 === 0 ? -3 : 0
      ottoEl.style.transform = `translateY(${hop}px)`
    }

    const pPull = step > 1 || finale ? 1 : step === 1 ? clamp01(lp / 0.82) : 0
    const lit = Math.round(pPull * barSegs.length)
    barSegs.forEach((s, si) => s.classList.toggle('is-on', si < lit))

    flags.forEach((f, i) => {
      f.classList.toggle('is-on', step > 1 || finale || (step === 1 && pPull >= (i + 0.3) / 3))
    })

    let midT = -1
    if (step === 1 && lp > 0.68) midT = clamp01((lp - 0.68) / 0.32)
    else if (step === 2 && lp < 0.28) midT = clamp01(0.62 + lp * 1.4)
    setRail('mid-0', step === 1 || step === 2 ? 0.9 : step > 2 ? 0.34 : 0.14, midT)

    tables.forEach((tb, i) => {
      tb.classList.toggle('is-locked', step > 2 || finale || (step === 2 && lp >= i / 5.4))
    })

    const pushing = step === 3
    for (let i = 0; i < 3; i++) {
      const t = pushing && !finale && lp < 0.52 ? clamp01((lp - i * 0.06) / 0.42) : -1
      setRail(`out-${i}`, pushing || finale ? 0.9 : 0.16, t)
    }
    dests.forEach((d, i) => {
      d.classList.toggle('is-on', finale || (pushing && lp >= 0.3 + i * 0.08))
    })
  }

  function tick(ts: number) {
    if (lastTs !== null && inView && hoveredCol === null) {
      elapsed = (elapsed + Math.min(50, ts - lastTs)) % CYCLE_MS
    }
    lastTs = ts
    renderAt(
      hoveredCol !== null
        ? ([0.11, 0.37, 0.62, 0.92][hoveredCol] ?? elapsed / CYCLE_MS)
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

mount('[data-otto-pull]', initOttoPull)
