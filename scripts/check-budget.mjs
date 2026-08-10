/**
 * Performance budget gate (PLAN.md, Step 8):
 *
 *   - every site JS chunk (dist/assets/*.js) must stay <= 180 kB gzipped
 *   - total initial CSS must stay <= 28 kB gzipped, where "initial" means the
 *     stylesheets dist/index.html links with rel="stylesheet"
 *
 * kB is SI (1000 bytes) — the stricter reading of the plan's thresholds.
 * Sizes are zlib gzip at the default level; Node writes no filename or
 * timestamp into the gzip header, so a fixed build measures deterministically.
 *
 * Fails closed — exit 1 — when dist/index.html or dist/assets is missing, or
 * when an index.html-linked stylesheet cannot be read: run `npm run build`
 * first (deployment checks never run before dist exists). Every measured size
 * is printed. Dependency-free and Windows-safe (paths joined, never
 * shell-globbed).
 */
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import path from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'
import { gzipSync } from 'node:zlib'

const JS_CHUNK_MAX_KB = 180
const INITIAL_CSS_MAX_KB = 28
const KB = 1000

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const distDir = path.join(repoRoot, 'dist')
const assetsDir = path.join(distDir, 'assets')
const indexFile = path.join(distDir, 'index.html')

const violations = []

const gzipSize = (file) => gzipSync(readFileSync(file)).length

const formatKb = (bytes) => `${(bytes / KB).toFixed(1)} kB`

/** Repo-relative path with forward slashes for readable, stable output. */
const display = (file) => path.relative(repoRoot, file).split(path.sep).join('/')

/** Stylesheet hrefs linked from dist/index.html — the "initial CSS" set. */
const linkedStylesheets = (html) => {
  const hrefs = []
  for (const tag of html.matchAll(/<link\b[^>]*>/gi)) {
    if (!/\brel\s*=\s*["']stylesheet["']/i.test(tag[0])) continue
    const href = /\bhref\s*=\s*["']([^"']+)["']/i.exec(tag[0])?.[1]
    if (href !== undefined) hrefs.push(href)
  }
  return hrefs
}

/** Resolves an index.html href to a file inside dist; null when external. */
const resolveHref = (href) => {
  const clean = href.split('?')[0].split('#')[0]
  if (/^[a-z][a-z0-9+.-]*:/i.test(clean)) return null
  return path.join(distDir, clean.replace(/^\/+/, ''))
}

const failClosed = (message) => {
  console.error(`[check:budget] error: ${message}`)
  process.exitCode = 1
}

const main = () => {
  if (!existsSync(indexFile) || !statSync(indexFile).isFile()) {
    failClosed('dist/index.html not found — run `npm run build` before this gate')
    return
  }
  if (!existsSync(assetsDir) || !statSync(assetsDir).isDirectory()) {
    failClosed('dist/assets/ not found — run `npm run build` before this gate')
    return
  }

  // JS chunk budget: each emitted chunk on its own, smallest to largest name.
  const jsChunks = readdirSync(assetsDir)
    .filter((name) => name.endsWith('.js'))
    .sort()
  if (jsChunks.length === 0) {
    violations.push('dist/assets/ contains no JS chunks — the build output looks incomplete')
  }
  for (const name of jsChunks) {
    const file = path.join(assetsDir, name)
    const raw = statSync(file).size
    const gzipped = gzipSize(file)
    console.log(
      `[check:budget] js assets/${name}: ${formatKb(gzipped)} gzipped (${formatKb(raw)} raw, limit ${JS_CHUNK_MAX_KB} kB)`,
    )
    if (gzipped > JS_CHUNK_MAX_KB * KB) {
      violations.push(
        `assets/${name} is ${formatKb(gzipped)} gzipped — exceeds the ${JS_CHUNK_MAX_KB} kB per-chunk JS budget`,
      )
    }
  }

  // Initial CSS budget: the summed gzip of stylesheets index.html links.
  const hrefs = linkedStylesheets(readFileSync(indexFile, 'utf8'))
  if (hrefs.length === 0) {
    console.log('[check:budget] note: dist/index.html links no stylesheets — initial CSS measures 0.0 kB')
  }
  let cssTotal = 0
  const seen = new Set()
  for (const href of hrefs) {
    const file = resolveHref(href)
    if (file === null) {
      violations.push(`index.html links external stylesheet '${href}' — initial CSS must be self-hosted`)
      continue
    }
    if (seen.has(file)) continue
    seen.add(file)
    if (!existsSync(file) || !statSync(file).isFile()) {
      violations.push(`index.html links '${href}' but ${display(file)} is missing from the build`)
      continue
    }
    const gzipped = gzipSize(file)
    cssTotal += gzipped
    console.log(`[check:budget] css ${display(file)}: ${formatKb(gzipped)} gzipped (initial)`)
  }
  console.log(`[check:budget] initial css total: ${formatKb(cssTotal)} gzipped (limit ${INITIAL_CSS_MAX_KB} kB)`)
  if (cssTotal > INITIAL_CSS_MAX_KB * KB) {
    violations.push(
      `initial CSS totals ${formatKb(cssTotal)} gzipped across ${seen.size} file(s) — exceeds the ${INITIAL_CSS_MAX_KB} kB budget`,
    )
  }

  if (violations.length > 0) {
    for (const violation of violations) console.error(`[check:budget] error: ${violation}`)
    console.error(`[check:budget] ${violations.length} violation(s)`)
    process.exitCode = 1
    return
  }
  console.log('[check:budget] ok — all JS chunks and initial CSS within budget')
}

main()
