import { copyFile, mkdir, mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const BRAND_DIR = join(import.meta.dir, '..')
const REPO_ROOT = join(BRAND_DIR, '..')
const SPRITES_DIR = join(BRAND_DIR, 'sprites')
const MASTER_SVG = join(SPRITES_DIR, 'pierre.svg')
const ICONS_DIR = join(REPO_ROOT, 'desktop', 'src', 'assets', 'icons')
const MACOS_DIR = join(ICONS_DIR, 'macos')
const WINDOWS_DIR = join(ICONS_DIR, 'windows')
const LINUX_DIR = join(ICONS_DIR, 'linux', 'icons')
const SERVER_ICONS_DIR = join(REPO_ROOT, 'server', 'assets', 'icons')
const DOCS_PUBLIC_DIR = join(REPO_ROOT, 'docs', 'public')
const DOCS_BRAND_DIR = join(DOCS_PUBLIC_DIR, 'brand')
const TERMINAL_SPRITES_PATH = join(REPO_ROOT, 'shared', 'terminal-sprites.ts')

const TERMINAL_SPRITES: ReadonlyArray<readonly [string, string]> = [
  ['pierre.svg', 'PIERRE_SPRITE'],
  ['otto.svg', 'OTTO_SPRITE']
]
const SPRITE_INDEX_CHARS = '0123456789abcdefghijklmnopqrstuvwxyz'
const XTERM_CUBE_LEVELS = [0, 95, 135, 175, 215, 255] as const

type SpriteGrid = Array<Array<string | null>>
type PaletteEntry = readonly [number, number, number, number]

const MACOS_SIZES = [16, 32, 64, 128, 256, 512, 1024] as const
const WINDOWS_SIZES = [16, 32, 48, 64, 128, 256] as const
const LINUX_SIZES = [16, 32, 48, 64, 128, 256, 512] as const

const CANVAS_SIZE = 512
const GRID_SIZE = 16
const CELL_SIZE = CANVAS_SIZE / GRID_SIZE
const CANONICAL_SVG_OPEN = `<svg xmlns="http://www.w3.org/2000/svg" width="${CANVAS_SIZE}" height="${CANVAS_SIZE}" viewBox="0 0 ${CANVAS_SIZE} ${CANVAS_SIZE}" fill="none" shape-rendering="crispEdges">`
const CANONICAL_SVG_CLOSE = '</svg>'
const RECT_LINE_RE =
  /^ {2}<rect x="(\d+)" y="(\d+)" width="(\d+)" height="32" fill="(#[0-9A-F]{6})" \/>$/
const CANONICAL_EYE_INK = '#111827'
const FORBIDDEN_DARK_INKS = new Set(['#0E1426', '#111626', '#11162B'])

const LIMESTONE_TILE_FILL = '#f8f1e5'
const LIMESTONE_TILE_BORDER = '#e2d7c3'
const MACOS_SQUIRCLE_PATH =
  'M335 100h354c170.5 0 235 64.5 235 235v354c0 170.5-64.5 235-235 235H335c-170.5 0-235-64.5-235-235V335c0-170.5 64.5-235 235-235z'
const MACOS_SQUIRCLE_INSET_PATH =
  'M335 103h354c168.5 0 232 63.5 232 232v354c0 168.5-63.5 232-232 232H335c-168.5 0-232-63.5-232-232V335c0-168.5 63.5-232 232-232z'

const SERVER_TRANSPARENT_PNGS: ReadonlyArray<readonly [string, number]> = [
  ['icon-192.png', 192],
  ['icon-512.png', 512]
]

const ICONSET_ENTRIES: ReadonlyArray<readonly [string, number]> = [
  ['icon_16x16.png', 16],
  ['icon_16x16@2x.png', 32],
  ['icon_32x32.png', 32],
  ['icon_32x32@2x.png', 64],
  ['icon_128x128.png', 128],
  ['icon_128x128@2x.png', 256],
  ['icon_256x256.png', 256],
  ['icon_256x256@2x.png', 512],
  ['icon_512x512.png', 512],
  ['icon_512x512@2x.png', 1024]
]

async function run(cmd: string[]): Promise<void> {
  const proc = Bun.spawn(cmd, { stdout: 'pipe', stderr: 'pipe' })
  const [code, stderr] = await Promise.all([proc.exited, new Response(proc.stderr).text()])
  if (code !== 0) {
    throw new Error(`${cmd.join(' ')} failed (${code}): ${stderr.trim()}`)
  }
}

function requireBinary(name: string): string {
  const bin = Bun.which(name)
  if (!bin) throw new Error(`Required binary not found in PATH: ${name}`)
  return bin
}

function validateSpriteSvg(filename: string, raw: string): SpriteGrid {
  const lines = raw.trimEnd().split('\n')
  if (lines[0] !== CANONICAL_SVG_OPEN) {
    throw new Error(`${filename}: expected canonical <svg> header "${CANONICAL_SVG_OPEN}"`)
  }
  if (lines.at(-1) !== CANONICAL_SVG_CLOSE) {
    throw new Error(`${filename}: expected closing "${CANONICAL_SVG_CLOSE}"`)
  }

  const grid: SpriteGrid = Array.from({ length: GRID_SIZE }, () =>
    Array.from({ length: GRID_SIZE }, () => null)
  )
  let minX = GRID_SIZE
  let maxX = 0
  let minY = GRID_SIZE
  let maxY = 0
  let prevY = -1
  let prevEndX = -1
  let prevFill = ''
  let hasEyeInk = false

  for (let index = 1; index < lines.length - 1; index++) {
    const line = lines[index] ?? ''
    const match = RECT_LINE_RE.exec(line)
    if (!match) {
      throw new Error(`${filename}:${index + 1}: invalid <rect> line "${line}"`)
    }
    const xPx = Number(match[1])
    const yPx = Number(match[2])
    const widthPx = Number(match[3])
    const fill = match[4] ?? ''

    if (
      xPx % CELL_SIZE !== 0 ||
      yPx % CELL_SIZE !== 0 ||
      widthPx % CELL_SIZE !== 0 ||
      widthPx < CELL_SIZE
    ) {
      throw new Error(`${filename}:${index + 1}: coordinates must align on ${CELL_SIZE}px grid`)
    }

    const x = xPx / CELL_SIZE
    const y = yPx / CELL_SIZE
    const width = widthPx / CELL_SIZE
    const endX = x + width

    if (x < 0 || endX > GRID_SIZE || y < 0 || y >= GRID_SIZE) {
      throw new Error(`${filename}:${index + 1}: rect outside 16x16 canvas`)
    }
    if (y < prevY) {
      throw new Error(`${filename}:${index + 1}: rects must be sorted by ascending y`)
    }
    if (y === prevY) {
      if (x < prevEndX) {
        throw new Error(`${filename}:${index + 1}: overlapping or unsorted rect on row ${y}`)
      }
      if (x === prevEndX && fill === prevFill) {
        throw new Error(`${filename}:${index + 1}: adjacent same-color rects must be merged`)
      }
    }

    if (FORBIDDEN_DARK_INKS.has(fill)) {
      throw new Error(
        `${filename}:${index + 1}: use canonical eye ink ${CANONICAL_EYE_INK}, not ${fill}`
      )
    }
    if (fill === CANONICAL_EYE_INK) hasEyeInk = true

    for (let col = x; col < endX; col++) {
      grid[y]![col] = fill
    }

    if (x < minX) minX = x
    if (endX > maxX) maxX = endX
    if (y < minY) minY = y
    if (y + 1 > maxY) maxY = y + 1

    prevY = y
    prevEndX = endX
    prevFill = fill
  }

  if (minX !== 0 || maxX !== GRID_SIZE || minY !== 0 || maxY !== GRID_SIZE) {
    throw new Error(
      `${filename}: bounding box must be exact full-bleed 16x16 ([0..16)x[0..16)), got [${minX}..${maxX})x[${minY}..${maxY})`
    )
  }
  if (!hasEyeInk) {
    throw new Error(`${filename}: missing canonical eye ink ${CANONICAL_EYE_INK}`)
  }
  return grid
}

const XTERM_256_PALETTE: ReadonlyArray<readonly [number, number, number, number]> = (() => {
  const entries: Array<readonly [number, number, number, number]> = []
  for (let r = 0; r < 6; r++) {
    for (let g = 0; g < 6; g++) {
      for (let b = 0; b < 6; b++) {
        entries.push([
          16 + 36 * r + 6 * g + b,
          XTERM_CUBE_LEVELS[r]!,
          XTERM_CUBE_LEVELS[g]!,
          XTERM_CUBE_LEVELS[b]!
        ])
      }
    }
  }
  for (let i = 0; i < 24; i++) {
    const gray = 8 + i * 10
    entries.push([232 + i, gray, gray, gray])
  }
  return entries
})()

function hexToPaletteEntry(hex: string): PaletteEntry {
  const r = Number.parseInt(hex.slice(1, 3), 16)
  const g = Number.parseInt(hex.slice(3, 5), 16)
  const b = Number.parseInt(hex.slice(5, 7), 16)
  let bestIndex = 16
  let bestDistance = Number.POSITIVE_INFINITY
  for (const [index, cr, cg, cb] of XTERM_256_PALETTE) {
    const dr = r - cr
    const dg = g - cg
    const db = b - cb
    const rMean = (r + cr) / 2
    const distance = (2 + rMean / 256) * dr * dr + 4 * dg * dg + (2 + (255 - rMean) / 256) * db * db
    if (distance < bestDistance) {
      bestDistance = distance
      bestIndex = index
    }
  }
  return [r, g, b, bestIndex]
}

function buildTerminalSpritesSource(grids: ReadonlyMap<string, SpriteGrid>): string {
  const blocks: string[] = [
    '// Generated by brand/scripts/generate-icons.ts from brand/sprites/*.svg.',
    '',
    'export type TerminalSprite = {',
    '  palette: ReadonlyArray<readonly [number, number, number, number]>',
    '  rows: readonly string[]',
    '}'
  ]

  for (const [filename, exportName] of TERMINAL_SPRITES) {
    const grid = grids.get(filename)
    if (!grid) {
      throw new Error(`Missing required terminal sprite ${filename} in ${SPRITES_DIR}`)
    }
    const indexByHex = new Map<string, string>()
    const palette: PaletteEntry[] = []
    const rows: string[] = []
    for (const row of grid) {
      let encoded = ''
      for (const cell of row) {
        if (cell === null) {
          encoded += '.'
          continue
        }
        let code = indexByHex.get(cell)
        if (code === undefined) {
          const nextIdx = palette.length
          code = SPRITE_INDEX_CHARS[nextIdx]
          if (!code) throw new Error(`${filename}: exceeds ${SPRITE_INDEX_CHARS.length} colors`)
          indexByHex.set(cell, code)
          palette.push(hexToPaletteEntry(cell))
        }
        encoded += code
      }
      rows.push(encoded)
    }

    blocks.push('')
    blocks.push(`export const ${exportName}: TerminalSprite = {`)
    blocks.push('  palette: [')
    for (let i = 0; i < palette.length; i++) {
      const [r, g, b, ansi256] = palette[i]!
      const comma = i < palette.length - 1 ? ',' : ''
      blocks.push(`    [${r}, ${g}, ${b}, ${ansi256}]${comma}`)
    }
    blocks.push('  ],')
    blocks.push('  rows: [')
    for (let i = 0; i < rows.length; i++) {
      const comma = i < rows.length - 1 ? ',' : ''
      blocks.push(`    '${rows[i]!}'${comma}`)
    }
    blocks.push('  ]')
    blocks.push('}')
  }

  return `${blocks.join('\n')}\n`
}

async function listAndValidateSprites(): Promise<Map<string, SpriteGrid>> {
  const spriteGlob = new Bun.Glob('*.svg')
  const filenames = [...spriteGlob.scanSync({ cwd: SPRITES_DIR })].toSorted()
  if (filenames.length === 0) {
    throw new Error(`No SVG sprites found in ${SPRITES_DIR}`)
  }
  const entries = await Promise.all(
    filenames.map(async (filename): Promise<[string, SpriteGrid]> => {
      const raw = await Bun.file(join(SPRITES_DIR, filename)).text()
      return [filename, validateSpriteSvg(filename, raw)]
    })
  )
  return new Map(entries)
}

function nestMasterSvg(masterSvg: string, x: number, y: number, size: number): string {
  const viewBox = /\bviewBox="([^"]+)"/.exec(masterSvg)?.[1]
  if (!viewBox) throw new Error('Master SVG is missing a viewBox attribute')
  return masterSvg.replace(
    /<svg\b[^>]*>/,
    `<svg x="${x}" y="${y}" width="${size}" height="${size}" viewBox="${viewBox}" fill="none" shape-rendering="crispEdges">`
  )
}

function buildMacosCanvasSvg(masterSvg: string): string {
  // Apple HIG macOS icon grid: 824x824 limestone squircle centered on a 1024x1024
  // transparent canvas with a subtle Dock drop shadow (avoids macOS 26 Tahoe squircle jail).
  // 640x640 = 16 * 40px exact integer pixel blocks.
  const nestedSvg = nestMasterSvg(masterSvg, 192, 192, 640)

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" width="1024" height="1024" fill="none">
  <defs>
    <filter id="macos-dock-shadow" filterUnits="userSpaceOnUse" x="0" y="0" width="1024" height="1024">
      <feDropShadow dx="0" dy="14" stdDeviation="16" flood-color="#000000" flood-opacity="0.28" />
    </filter>
    <clipPath id="macos-squircle">
      <path d="${MACOS_SQUIRCLE_PATH}" />
    </clipPath>
  </defs>
  <g filter="url(#macos-dock-shadow)">
    <g clip-path="url(#macos-squircle)">
      <rect x="100" y="100" width="824" height="824" fill="${LIMESTONE_TILE_FILL}" />
      ${nestedSvg}
    </g>
    <path d="${MACOS_SQUIRCLE_INSET_PATH}" stroke="${LIMESTONE_TILE_BORDER}" stroke-width="6" />
  </g>
</svg>
`
}

function buildTouchIconSvg(masterSvg: string): string {
  // iOS / Safari apple-touch-icon fills transparency with black and applies its own mask,
  // so render directly at 180x180 on a full-bleed limestone square:
  // 144x144 = 16 * 9px exact integer pixel blocks with 18px (10%) padding on all sides.
  const nestedSvg = nestMasterSvg(masterSvg, 18, 18, 144)

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 180" width="180" height="180" fill="none">
  <rect width="180" height="180" fill="${LIMESTONE_TILE_FILL}" />
  ${nestedSvg}
</svg>
`
}

async function rasterize(
  rsvg: string,
  svgPath: string,
  size: number,
  outPath: string
): Promise<void> {
  await run([rsvg, '-w', String(size), '-h', String(size), svgPath, '-o', outPath])
}

async function main(): Promise<void> {
  const checkOnly = Bun.argv.includes('--check')
  const sprites = await listAndValidateSprites()
  const spriteFilenames = [...sprites.keys()]
  const terminalSpritesSource = buildTerminalSpritesSource(sprites)
  if (checkOnly) {
    const file = Bun.file(TERMINAL_SPRITES_PATH)
    const current = (await file.exists()) ? await file.text() : ''
    if (current !== terminalSpritesSource) {
      throw new Error('shared/terminal-sprites.ts is out of date; run "bun run --cwd brand icons"')
    }
    console.log(
      `Validated ${spriteFilenames.length} sprites in brand/sprites/: exact 16x16 full-bleed grammar + shared/terminal-sprites.ts`
    )
    return
  }

  await Bun.write(TERMINAL_SPRITES_PATH, terminalSpritesSource)

  const rsvg = requireBinary('rsvg-convert')
  const magick = requireBinary('magick')
  const iconutil = process.platform === 'darwin' ? requireBinary('iconutil') : null

  const masterSvg = await Bun.file(MASTER_SVG).text()

  await Promise.all([
    mkdir(MACOS_DIR, { recursive: true }),
    mkdir(WINDOWS_DIR, { recursive: true }),
    mkdir(LINUX_DIR, { recursive: true }),
    mkdir(SERVER_ICONS_DIR, { recursive: true }),
    mkdir(DOCS_PUBLIC_DIR, { recursive: true }),
    mkdir(DOCS_BRAND_DIR, { recursive: true })
  ])

  const workDir = await mkdtemp(join(tmpdir(), 'pierre-icons-'))
  try {
    const macosSvgPath = join(workDir, 'icon-macos.svg')
    const touchSvgPath = join(workDir, 'icon-touch.svg')
    await Promise.all([
      Bun.write(macosSvgPath, buildMacosCanvasSvg(masterSvg)),
      Bun.write(touchSvgPath, buildTouchIconSvg(masterSvg))
    ])

    // Desktop master SVG copy & root 1024x1024 transparent PNG
    await copyFile(MASTER_SVG, join(ICONS_DIR, 'icon.svg'))
    await rasterize(rsvg, MASTER_SVG, 1024, join(ICONS_DIR, 'icon.png'))

    // Windows transparent PNGs + multi-resolution .ico
    const winPngs: string[] = []
    for (const size of WINDOWS_SIZES) {
      const out = join(WINDOWS_DIR, `${size}x${size}.png`)
      await rasterize(rsvg, MASTER_SVG, size, out)
      winPngs.push(out)
    }
    const windowsIco = join(WINDOWS_DIR, 'icon.ico')
    await run([magick, ...winPngs, windowsIco])

    // Linux transparent PNGs
    for (const size of LINUX_SIZES) {
      await rasterize(rsvg, MASTER_SVG, size, join(LINUX_DIR, `${size}x${size}.png`))
    }

    // macOS HIG-padded limestone squircle PNGs + .icns
    for (const size of MACOS_SIZES) {
      await rasterize(rsvg, macosSvgPath, size, join(MACOS_DIR, `${size}x${size}.png`))
    }

    if (iconutil) {
      const iconsetDir = join(workDir, 'icon.iconset')
      await mkdir(iconsetDir, { recursive: true })
      for (const [filename, size] of ICONSET_ENTRIES) {
        await rasterize(rsvg, macosSvgPath, size, join(iconsetDir, filename))
      }
      await run([iconutil, '-c', 'icns', iconsetDir, '-o', join(MACOS_DIR, 'icon.icns')])
    }

    // Server default branding & PWA icons (overridable via Admin > Agents conversationnels)
    await copyFile(MASTER_SVG, join(SERVER_ICONS_DIR, 'icon.svg'))
    await copyFile(windowsIco, join(SERVER_ICONS_DIR, 'favicon.ico'))
    await rasterize(rsvg, touchSvgPath, 180, join(SERVER_ICONS_DIR, 'apple-touch-icon.png'))
    for (const [filename, size] of SERVER_TRANSPARENT_PNGS) {
      await rasterize(rsvg, MASTER_SVG, size, join(SERVER_ICONS_DIR, filename))
    }

    // Docs favicons & canonical brand kit (SVG + 512x512 transparent PNG)
    await copyFile(MASTER_SVG, join(DOCS_PUBLIC_DIR, 'favicon.svg'))
    await copyFile(windowsIco, join(DOCS_PUBLIC_DIR, 'favicon.ico'))

    for (const filename of spriteFilenames) {
      const srcSvg = join(SPRITES_DIR, filename)
      const destSvg = join(DOCS_BRAND_DIR, filename)
      const outPng = join(DOCS_BRAND_DIR, filename.replace(/\.svg$/, '.png'))
      await copyFile(srcSvg, destSvg)
      const raw = await Bun.file(srcSvg).text()
      if (raw.includes('currentColor')) {
        const inkPath = join(workDir, filename)
        await Bun.write(inkPath, raw.replaceAll('currentColor', '#0c0a09'))
        await rasterize(rsvg, inkPath, 512, outPng)
      } else {
        await rasterize(rsvg, srcSvg, 512, outPng)
      }
    }
  } finally {
    await rm(workDir, { recursive: true, force: true })
  }

  console.log('Generated desktop, server, and docs icons from brand/sprites/')
}

await main()
