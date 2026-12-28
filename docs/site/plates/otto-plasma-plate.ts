function mount(selector: string, init: (el: HTMLElement) => (() => void) | void) {
  for (const el of document.querySelectorAll<HTMLElement>(selector)) init(el)
}

const SVG_NS = 'http://www.w3.org/2000/svg'
const CYCLE_MS = 9400

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v
}
function easeInOut(t: number): number {
  const x = clamp01(t)
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2
}
function easeOut(t: number): number {
  return 1 - Math.pow(1 - clamp01(t), 3)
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

function initOttoPlasma(root: HTMLElement): () => void {
  const stageEl = root.querySelector<HTMLElement>('[data-op-stage]')
  const svgRef = root.querySelector<SVGSVGElement>('[data-op-rails]')
  const frontierEl = root.querySelector<HTMLElement>('[data-op-frontier]')
  const pushEl = root.querySelector<HTMLElement>('[data-op-push]')
  const ottoSprite = root.querySelector<HTMLElement>('[data-op-otto]')
  const pierreSprite = root.querySelector<HTMLElement>('[data-op-pierre-sprite]')
  const vdropEl = root.querySelector<HTMLElement>('[data-op-vdrop]')
  const vpktEl = root.querySelector<HTMLElement>('[data-op-vpkt]')
  const matrixEl = root.querySelector<HTMLElement>('[data-op-matrix]')
  const scoreEl = root.querySelector<HTMLElement>('[data-op-score]')
  const benchEl = root.querySelector<HTMLElement>('[data-op-bench]')

  if (!stageEl || !svgRef || !matrixEl) return () => {}
  const stage = stageEl
  const svg = svgRef

  const segs = Array.from(root.querySelectorAll<HTMLElement>('[data-op-seg]'))
  const cols = Array.from(root.querySelectorAll<HTMLElement>('[data-op-col]'))
  const boxes = Array.from(root.querySelectorAll<HTMLElement>('[data-op-box]'))
  const files = Array.from(root.querySelectorAll<HTMLElement>('[data-op-file]'))
  const warts = Array.from(root.querySelectorAll<HTMLElement>('[data-op-wart]'))
  const stageBoxes = Array.from(root.querySelectorAll<HTMLElement>('[data-op-stage-box]'))
  const bars = [
    Array.from(root.querySelectorAll<HTMLElement>('[data-op-bar="0"] i')),
    Array.from(root.querySelectorAll<HTMLElement>('[data-op-bar="1"] i'))
  ]
  const rules = Array.from(root.querySelectorAll<HTMLElement>('[data-op-rule]'))
  const gates = Array.from(root.querySelectorAll<HTMLElement>('[data-op-gate]'))
  const bands = Array.from(root.querySelectorAll<HTMLElement>('[data-op-band]'))
  const agents = Array.from(root.querySelectorAll<HTMLElement>('[data-op-agent]'))

  // Matrice 10×5 ordonnée par vague diagonale
  const cells: Array<{ el: HTMLElement; idx: number; diag: number }> = []
  matrixEl.replaceChildren()
  for (let i = 0; i < 50; i++) {
    const cell = document.createElement('i')
    if (i === 49) cell.classList.add('is-miss')
    matrixEl.appendChild(cell)
    const row = Math.floor(i / 10)
    const col = i % 10
    cells.push({ el: cell, idx: i, diag: col + row * 1.4 })
  }
  const waveOrder = cells
    .filter((c) => c.idx !== 49)
    .slice()
    .toSorted((a, b) => a.diag - b.diag || a.idx - b.idx)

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
    const a0 = agents[0]
    const a1 = agents[1]
    if (!b0 || !b1 || !b2 || !a0 || !a1) return

    const r0 = rel(b0, base)
    const r1 = rel(b1, base)
    const r2 = rel(b2, base)
    const ra0 = rel(a0, base)
    const ra1 = rel(a1, base)
    const rFiles = files.map((f) => rel(f, base))
    const rStages = stageBoxes.map((s) => rel(s, base))

    const fx = (r2.r + ra0.l) / 2
    if (frontierEl) frontierEl.style.left = `${Math.round(fx)}px`
    if (pushEl) {
      pushEl.style.left = `${Math.round(fx)}px`
      pushEl.style.top = `${Math.round(ra0.cy)}px`
    }
    const rPush = pushEl ? rel(pushEl, base) : { l: fx - 34, r: fx + 34 }

    // 1. 01 -> 02 : 3 rails horizontaux tout droit depuis les 3 fichiers bruts
    const rawColors = ['#FF7A3D', '#FF3370', '#FFD94A']
    rFiles.forEach((rf, i) => {
      addHorizontalRail(`raw-${i}`, r0.r, r1.l, rf.cy, rawColors[i] ?? '#FF7A3D')
    })

    // 2. 02 -> 03 : 2 rails horizontaux tout droit depuis otto build & otto audit
    const yBuild = rStages[0]?.cy ?? r1.t + r1.h * 0.35
    const yAudit = rStages[1]?.cy ?? r1.t + r1.h * 0.78
    addHorizontalRail('otto-0', r1.r, r2.l, yBuild, '#C4FF3D')
    addHorizontalRail('otto-1', r1.r, r2.l, yAudit, '#47D6FF')

    // 3. 03 -> 04 : tout droit aussi — Core Data -> `otto push →` -> PIERRE, et Core Data -> autres agents
    addHorizontalRail('push-in', r2.r, rPush.l, ra0.cy, '#3BE38E')
    addHorizontalRail('push-out', rPush.r, ra0.l, ra0.cy, '#3BE38E')
    addHorizontalRail('direct', r2.r, ra1.l, ra1.cy, '#47D6FF')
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
      const xMid = r.x1 + span * Math.max(0, eT - 0.12)
      const xTail = r.x1 + span * Math.max(0, eT - 0.24)
      const env = Math.sin(clamp01(trainT) * Math.PI)

      r.head.setAttribute('x', String(snap2(xHead - 2)))
      r.head.setAttribute('opacity', Math.min(1, env * 2.4).toFixed(2))

      r.mid.setAttribute('x', String(snap2(xMid - 3)))
      r.mid.setAttribute('opacity', (0.95 * env).toFixed(2))

      r.tail.setAttribute('x', String(snap2(xTail - 2)))
      r.tail.setAttribute('opacity', (0.45 * env).toFixed(2))

      if (trainT > 0.82) {
        const dp = (trainT - 0.82) / 0.18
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
    const step = u < 0.21 ? 0 : u < 0.53 ? 1 : u < 0.7 ? 2 : 3
    const lp =
      step === 0
        ? u / 0.21
        : step === 1
          ? (u - 0.21) / 0.32
          : step === 2
            ? (u - 0.53) / 0.17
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
    boxes[2]?.classList.toggle('is-hot', step === 2)

    // ─── 01 · Exports bruts ERP ───
    files.forEach((f, i) => {
      const t = step === 0 ? clamp01((lp - i * 0.14) / 0.68) : -1
      f.classList.toggle('is-fire', step === 0 && t > 0.04 && t < 0.88)
      setRail(`raw-${i}`, step === 0 ? 0.88 : step >= 1 ? 0.26 : 0, t)
    })
    const activeWart = step === 0 ? Math.floor(lp * 8) % warts.length : -1
    warts.forEach((w, i) => w.classList.toggle('is-ping', i === activeWart))

    // ─── 02 · OTTO (build + audit) ───
    if (ottoSprite) {
      const hop = step === 1 && !reduced && lp < 0.58 && Math.floor(lp * 14) % 2 === 0 ? -3 : 0
      ottoSprite.style.transform = `translateY(${hop}px)`
    }

    const pBuild = step > 1 || finale ? 1 : step === 1 ? clamp01(lp / 0.56) : 0
    const pAudit = step > 1 || finale ? 1 : step === 1 ? clamp01((lp - 0.52) / 0.42) : 0
    const ps = [pBuild, pAudit]
    stageBoxes.forEach((sb, idx) => {
      const p = ps[idx] ?? 0
      sb.classList.toggle('is-running', step === 1 && p > 0.02 && p < 0.99)
      sb.classList.toggle('is-done', p >= 0.99)
      const segList = bars[idx] ?? []
      const lit = Math.round(p * segList.length)
      segList.forEach((s, si) => s.classList.toggle('is-on', si < lit))
    })

    rules.forEach((r, i) => {
      const threshold = (i + 0.45) / rules.length
      const nextT = (i + 1.15) / rules.length
      const ok = step > 1 || finale || (step === 1 && pBuild >= threshold)
      const now = step === 1 && pBuild >= threshold - 0.12 && pBuild < nextT && !ok
      r.classList.toggle('is-now', now)
      r.classList.toggle('is-ok', ok)
    })

    gates.forEach((g, i) => {
      g.classList.toggle('is-on', step > 1 || finale || (step === 1 && pAudit >= (i + 0.35) / 3))
    })

    for (let i = 0; i < 2; i++) {
      let bt = -1
      if (step === 1 && lp > 0.72) bt = clamp01((lp - 0.72 - i * 0.06) / 0.28)
      else if (step === 2 && lp < 0.3) bt = clamp01(0.65 + lp * 1.2)
      setRail(`otto-${i}`, step === 1 || step === 2 ? 0.86 : step > 2 ? 0.32 : 0, bt)
    }

    // ─── 03 · 7 CSV Core Data HLM ───
    bands.forEach((b, i) => {
      const th = i / 7.5
      const locked = step > 2 || finale || (step === 2 && lp >= th)
      const snap = step === 2 && lp >= th && lp < th + 0.12
      b.classList.toggle('is-locked', locked)
      b.classList.toggle('is-snap', snap)
    })

    // ─── 04 · Flux horizontaux droits vers PIERRE (`otto push →`) & autres agents ───
    const pushing = step === 3
    frontierEl?.classList.toggle('is-on', pushing)
    pushEl?.classList.toggle('is-on', pushing)

    const inT = pushing && !finale && lp < 0.24 ? clamp01(lp / 0.22) : -1
    const outT = pushing && !finale && lp >= 0.2 && lp < 0.46 ? clamp01((lp - 0.2) / 0.24) : -1
    const dirT = pushing && !finale && lp >= 0.08 && lp < 0.46 ? clamp01((lp - 0.08) / 0.36) : -1
    setRail('push-in', pushing ? 0.92 : 0.18, inT)
    setRail('push-out', pushing ? 0.92 : 0.18, outT)
    setRail('direct', pushing ? 0.92 : 0.18, dirT)

    const agentsHit = (pushing && lp >= 0.38) || finale
    agents[0]?.classList.toggle('is-on', agentsHit)
    agents[1]?.classList.toggle('is-on', agentsHit)
    if (pierreSprite) {
      const bounce = pushing && !finale && lp >= 0.38 && lp < 0.58 && !reduced ? -3 : 0
      pierreSprite.style.transform = `translateY(${bounce}px)`
    }

    const dropT = pushing && !finale && lp >= 0.44 && lp < 0.64 ? clamp01((lp - 0.44) / 0.18) : -1
    const benchOn = (pushing && lp >= 0.52) || finale
    vdropEl?.classList.toggle('is-on', dropT >= 0 || benchOn)
    if (vpktEl) {
      if (dropT >= 0 && !reduced) {
        vpktEl.style.opacity = '1'
        vpktEl.style.transform = `translateY(${snap2(dropT * 16)}px)`
      } else {
        vpktEl.style.opacity = '0'
      }
    }

    benchEl?.classList.toggle('is-on', benchOn)

    const filled = finale
      ? 49
      : pushing && lp >= 0.5
        ? Math.min(49, Math.round(easeOut((lp - 0.5) / 0.46) * 49))
        : 0

    if (scoreEl) scoreEl.textContent = String(filled).padStart(2, '0')

    const shimmerPos = finale && !reduced ? (elapsed / 120) % 16 : -10
    waveOrder.forEach((item, rank) => {
      const on = rank < filled
      const flash = !finale && pushing && rank >= filled - 2 && rank < filled && filled < 49
      const shimmer = finale && !reduced && Math.abs(item.diag - shimmerPos) < 0.85
      item.el.classList.toggle('is-flash', flash)
      item.el.classList.toggle('is-on', on && !flash)
      item.el.classList.toggle('is-top', on && !flash && item.idx >= 40)
      item.el.classList.toggle('is-shimmer', shimmer)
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

mount('[data-otto-plasma]', initOttoPlasma)
