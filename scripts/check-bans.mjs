/**
 * Policy gate: art-direction, motion, icon and content bans
 * (PLAN.md Step 8 · PHASING.md cross-cutting constraints · DESIGN.md 9-10).
 *
 * Exits 1 and prints every violation when any of these hold:
 *
 *   1. `Inter` or `gradient(` appears in built CSS (dist/assets/*.css). The
 *      shipped type system is Space Grotesk, Instrument Serif and JetBrains
 *      Mono only, so Inter in the bundle means a banned font was bundled. The
 *      built sheet is also the only place a *compiled* gradient becomes
 *      visible: Tailwind v4's `bg-linear-to-<dir>` utilities emit a real
 *      `linear-gradient(...)` while the authored class holds no paren at all.
 *      That direction is written with a placeholder on purpose — Tailwind
 *      scans this file too, so spelling a live utility here would compile the
 *      very gradient this check bans into the sheet it checks.
 *   2. `gradient(`, `<linearGradient`, `<radialGradient` or `feGaussianBlur`
 *      appears in an authored source file, anywhere in `public/**`, or in the
 *      root `index.html`. The ban is unqualified — no gradients at all, flat
 *      fills only — so it reaches the assets that ship verbatim instead of
 *      stopping at `src/`: the Vite scaffold favicon was blurred purple
 *      gradients sitting in `public/`, invisible to a src-only gate. Scanned
 *      extensions: .ts .tsx .js .jsx .mts .cts .mjs .cjs .css .html .svg
 *      (content JSON is data, not authored styling).
 *   3. An Extended Pictographic character appears in component or page code
 *      (src/components/** and src/pages/**, .tsx only). The ban is emoji used
 *      as icons, so content JSON is excluded on purpose, and comments are
 *      stripped before scanning: \p{Extended_Pictographic} also matches
 *      text-presentation symbols such as arrows (U+2194 and friends), which
 *      are legitimate in prose comments and can never be rendered icons.
 *   4. A page-level class string centers the page (src/pages/**): a horizontal
 *      auto margin together with `text-center`, in either order and however
 *      they are spaced or composed; a full-height container (`min-h-screen`,
 *      `min-h-svh`, `h-screen`) that also carries `place-items-center`,
 *      `place-content-center`, or `items-center` with `justify-center`; or a
 *      `textAlign: 'center'` style. Every window's primary axis is off-center.
 *      The two sanctioned uses sit outside this scope by design: the 1440px
 *      container cap `mx-auto` in `src/components/Shell.tsx` and the route
 *      wipe panel's `place-items-center` in `src/layouts/RootLayout.tsx`.
 *   5. A known placeholder/stock host appears anywhere in src, in `public/**`,
 *      or in the root `index.html`. Conservative registrable-domain list (any
 *      subdomain matches):
 *        placehold.co, placeholder.com, dummyimage.com, loremflickr.com,
 *        picsum.photos, placekitten.com, placebear.com, randomuser.me,
 *        pravatar.cc — placeholder services
 *        unsplash.com, pexels.com, pixabay.com, shutterstock.com,
 *        istockphoto.com, gettyimages.com, depositphotos.com, freepik.com,
 *        staticflickr.com — stock libraries
 *      Stock and placeholder imagery is banned; imagery is owner-made or
 *      served from the CMS CDN (cdn.sanity.io).
 *   6. An inline motion timing appears in src/components/**, src/layouts/** or
 *      src/pages/**: a numeric `duration:`, `delay:`, `stiffness:`, `damping:`,
 *      `mass:` or `repeatDelay:`; an inline `ease:` tuple; or a Tailwind
 *      `duration-*`, `delay-*` or `ease-[...]` utility. Timing belongs to
 *      `src/lib/motion.ts`, which is why `src/lib` is deliberately outside this
 *      scope — a literal there is the definition, a literal here is a value
 *      beyond the reach of a global tempo change and beyond the reach of
 *      review. Identifier references (`duration: dur.sm`) are the whole point.
 *   7. The icon contract breaks anywhere in src: an import from an icon set
 *      other than lucide-react, a `strokeWidth` literal other than 1.25, or a
 *      numeric `size` outside {16, 20, 24} in a file that imports
 *      lucide-react. Sizes carried by a Tailwind class (`size-4`) come from the
 *      token scale, not from a literal, and are left alone.
 *   8. A file under src other than `src/content/index.ts` imports a `.json`
 *      file. Content reaches pages and components through that one module, so a
 *      direct JSON import is the mechanically detectable form of hardcoding
 *      identity or copy outside `src/content`.
 *
 * Checks 2-8 read authored and shipped files; check 1 reads dist and fails
 * closed when the build output is missing — run `npm run build` first
 * (deployment checks never run before dist exists). Walks are sorted so
 * reports are deterministic; paths are joined, never shell-globbed, so the
 * script is Windows-safe.
 */
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import path from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'
import ts from 'typescript'

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const srcDir = path.join(repoRoot, 'src')
const publicDir = path.join(repoRoot, 'public')
const rootHtmlFile = path.join(repoRoot, 'index.html')
const assetsDir = path.join(repoRoot, 'dist', 'assets')

/** Authored-code extensions scanned for gradient markup (check 2). */
const SOURCE_EXTENSIONS = new Set([
  '.ts',
  '.tsx',
  '.js',
  '.jsx',
  '.mts',
  '.cts',
  '.mjs',
  '.cjs',
  '.css',
  '.html',
  '.svg',
])

/**
 * Extensions read as text outside src — `public/**` and the root `index.html`.
 * Fonts and imagery ship as bytes: a host or a gradient hidden in a binary is
 * not something a substring scan can honestly claim to find, and reading
 * megabytes of woff2 to prove that costs the gate its speed.
 */
const SHIPPED_TEXT_EXTENSIONS = new Set([
  ...SOURCE_EXTENSIONS,
  '.json',
  '.txt',
  '.xml',
  '.webmanifest',
])

/** Built CSS is the compiled truth about fonts and gradients (check 1). */
const BUILT_CSS_BANS = [
  ['Inter', "'Inter' in built CSS — the shipped type system excludes it"],
  ['gradient(', "compiled 'gradient(' in built CSS — gradient utilities are banned too"],
]

/** Gradient and blur markup, banned in authored *and* shipped files (check 2). */
const GRADIENT_NEEDLES = [
  ['gradient(', "'gradient(' — the art direction is flat"],
  ['<linearGradient', "'<linearGradient' — the art direction is flat"],
  ['<radialGradient', "'<radialGradient' — the art direction is flat"],
  ['feGaussianBlur', "'feGaussianBlur' — flat fills only, no blur filters"],
]

/** Placeholder/stock hosts banned in src and in shipped assets (check 5). */
const STOCK_HOSTS = [
  'placehold.co',
  'placeholder.com',
  'dummyimage.com',
  'loremflickr.com',
  'picsum.photos',
  'placekitten.com',
  'placebear.com',
  'randomuser.me',
  'pravatar.cc',
  'unsplash.com',
  'pexels.com',
  'pixabay.com',
  'shutterstock.com',
  'istockphoto.com',
  'gettyimages.com',
  'depositphotos.com',
  'freepik.com',
  'staticflickr.com',
]

/** Where animations are composed; `src/lib/motion.ts` owns the numbers (check 6). */
const MOTION_SCOPES = ['src/components', 'src/layouts', 'src/pages']

/** The one sanctioned icon set (check 7). */
const LUCIDE_PACKAGE = 'lucide-react'

/** Icon sets that are not lucide-react, so importing one is a violation (check 7). */
const BANNED_ICON_PACKAGES = [
  '@phosphor-icons/react',
  'react-icons',
  '@heroicons/react',
  '@tabler/icons-react',
  'feather-icons',
  '@radix-ui/react-icons',
]

/** The icon contract: stroke 1.25, sizes 16/20/24 (PLAN Step 1, PHASING icons). */
const ICON_STROKE_WIDTH = 1.25
const ICON_SIZES = new Set([16, 20, 24])

/** A JS numeric literal, including `.5`, `1e3` and a leading sign. */
const NUMERIC_LITERAL = String.raw`[-+]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[-+]?\d+)?`

/** An object key may be quoted; `'duration': 0.3` hides nothing. */
const OPTIONAL_QUOTE = '["\'`]?'

/**
 * Timing properties that may only reference `src/lib/motion.ts` (check 6).
 * The leading `(?<![\w$.-])` is what keeps `animation-duration` and
 * `--tw-duration` out of the report while catching `{ duration: 0.3 }`.
 */
const TIMING_PROPERTIES = ['duration', 'delay', 'stiffness', 'damping', 'mass', 'repeatDelay']
const TIMING_LITERAL_PATTERN = new RegExp(
  `(?<![\\w$.-])${OPTIONAL_QUOTE}(${TIMING_PROPERTIES.join('|')})${OPTIONAL_QUOTE}\\s*:\\s*${NUMERIC_LITERAL}(?![\\w$.])`,
  'g',
)

/** `ease: [0.4, 0, 0.2, 1]` — a bezier spelled out where it cannot be reviewed. */
const INLINE_EASE_PATTERN = new RegExp(
  `(?<![\\w$.-])${OPTIONAL_QUOTE}ease${OPTIONAL_QUOTE}\\s*:\\s*\\[`,
  'g',
)

/** The same sin in class form: `duration-300`, `delay-[120ms]`, `ease-[...]`. */
const TIMING_UTILITY_PATTERN =
  /(?<![\w-])(?:(?:duration|delay)-(?:\d+|\[[^\]\s]*\])|ease-\[[^\]\s]*\])/g

/** `strokeWidth={2}`, `strokeWidth: 2`, `strokeWidth="2"` (check 7). */
const STROKE_WIDTH_PATTERN = new RegExp(
  `(?<![\\w-])strokeWidth\\s*[:=]\\s*\\{?\\s*["']?(${NUMERIC_LITERAL})`,
  'g',
)

/** A numeric `size` prop; `data-size={size}` and the `size-4` class are not (check 7). */
const ICON_SIZE_PATTERN = /(?<![\w-])size\s*=\s*\{?\s*["']?(\d+)/g

/** `textAlign: 'center'` in a page style object (check 4). */
const TEXT_ALIGN_CENTER_PATTERN = new RegExp(
  `(?<![\\w$.-])${OPTIONAL_QUOTE}textAlign${OPTIONAL_QUOTE}\\s*:\\s*(["'\`])center\\1`,
  'g',
)

/** Every syntax that pulls a `.json` module in (check 8). */
const JSON_IMPORT_PATTERNS = [
  /\bfrom\s*(["'])([^"']+\.json)\1/g,
  /\bimport\s*\(\s*(["'])([^"']+\.json)\1/g,
  /\bimport\s+(["'])([^"']+\.json)\1/g,
  /\brequire\s*\(\s*(["'])([^"']+\.json)\1/g,
]

/** The only module allowed to read a content seed (check 8). */
const CONTENT_BOUNDARY = 'src/content/index.ts'

/** Recursive file walk with sorted entries, so report order is stable. */
const walk = (dir) => {
  const entries = readdirSync(dir, { withFileTypes: true }).sort((a, b) =>
    a.name < b.name ? -1 : a.name > b.name ? 1 : 0,
  )
  const files = []
  for (const entry of entries) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) files.push(...walk(full))
    else if (entry.isFile()) files.push(full)
  }
  return files
}

/** Repo-relative path with forward slashes for readable, stable output. */
const display = (file) => path.relative(repoRoot, file).split(path.sep).join('/')

/**
 * Line-start offsets for a text, computed once per file so every reported
 * match is O(log n) to locate. Rescanning the file per match makes a
 * PR-controlled source with many occurrences quadratic in CI (measured:
 * ~77 s for 100k occurrences in 1 MB) — an availability stall.
 */
const lineStarts = (text) => {
  const starts = [0]
  for (let i = 0; i < text.length; i += 1) {
    if (text.charCodeAt(i) === 10) starts.push(i + 1)
  }
  return starts
}

/** 1-based line number of a string offset, via binary search over line starts. */
const lineOf = (index, starts) => {
  let lo = 0
  let hi = starts.length - 1
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1
    if (starts[mid] <= index) lo = mid
    else hi = mid - 1
  }
  return lo + 1
}

/** Text files that ship verbatim: `public/**` plus the root HTML entry. */
const shippedTextFiles = () => {
  const files = existsSync(publicDir) && statSync(publicDir).isDirectory() ? walk(publicDir) : []
  if (existsSync(rootHtmlFile)) files.push(rootHtmlFile)
  return files.filter((file) => SHIPPED_TEXT_EXTENSIONS.has(path.extname(file).toLowerCase()))
}

const SCRIPT_KINDS = {
  '.ts': ts.ScriptKind.TS,
  '.tsx': ts.ScriptKind.TSX,
  '.js': ts.ScriptKind.JS,
  '.jsx': ts.ScriptKind.JSX,
  '.mts': ts.ScriptKind.TS,
  '.cts': ts.ScriptKind.TS,
  '.mjs': ts.ScriptKind.JS,
  '.cjs': ts.ScriptKind.JS,
}

/**
 * A parsed source file with parent pointers, or null for markup and stylesheets
 * TypeScript cannot read. Parents are required: comment ranges and node
 * positions below both resolve through them.
 */
const parseScript = (file, source) => {
  const scriptKind = SCRIPT_KINDS[path.extname(file).toLowerCase()]
  if (scriptKind === undefined) return null
  return ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true, scriptKind)
}

/**
 * Replaces comments with spaces while preserving every UTF-16 offset and
 * newline. TypeScript's parser handles regex literals, strings, and template
 * interpolation; CSS/markup use their unambiguous comment delimiters.
 *
 * Two traversal details matter. Comments attach to tokens, not only to the
 * nodes `forEachChild` yields, so a comment sitting alone before a closing
 * brace — or a JSX comment expression — is reachable only through
 * `getChildren`. And comment scanning is purely lexical, so comment-looking
 * punctuation inside JSX *text* would otherwise be masked away, hiding the
 * rendered characters that follow it.
 */
const stripComments = (file, source) => {
  const sourceFile = parseScript(file, source)
  const ranges = []

  if (sourceFile !== null) {
    const jsxTextSpans = []
    const collectJsxText = (node) => {
      if (node.kind === ts.SyntaxKind.JsxText) jsxTextSpans.push(node)
      ts.forEachChild(node, collectJsxText)
    }
    collectJsxText(sourceFile)
    const startsInsideJsxText = (position) =>
      jsxTextSpans.some((span) => position >= span.pos && position < span.end)

    const seen = new Set()
    const collect = (comments) => {
      for (const comment of comments ?? []) {
        if (startsInsideJsxText(comment.pos)) continue
        const key = `${comment.pos}:${comment.end}`
        if (seen.has(key)) continue
        seen.add(key)
        ranges.push(comment)
      }
    }
    const visit = (node) => {
      if (node.kind !== ts.SyntaxKind.JsxText) {
        collect(ts.getLeadingCommentRanges(source, node.pos))
        collect(ts.getTrailingCommentRanges(source, node.end))
      }
      for (const child of node.getChildren(sourceFile)) visit(child)
    }
    visit(sourceFile)
  } else {
    const commentPattern = /\/\*[\s\S]*?\*\/|<!--[\s\S]*?-->/g
    for (const match of source.matchAll(commentPattern)) {
      ranges.push({ pos: match.index, end: match.index + match[0].length })
    }
  }

  // TypeScript ranges use UTF-16 offsets, so split into code units rather than
  // code points; the latter shifts every index after an astral character.
  const chars = source.split('')
  for (const { pos, end } of ranges) {
    for (let index = pos; index < end; index += 1) {
      if (chars[index] !== '\n' && chars[index] !== '\r') chars[index] = ' '
    }
  }
  return chars.join('')
}

const STRING_LIKE_KINDS = new Set([
  ts.SyntaxKind.StringLiteral,
  ts.SyntaxKind.NoSubstitutionTemplateLiteral,
  ts.SyntaxKind.TemplateHead,
  ts.SyntaxKind.TemplateMiddle,
  ts.SyntaxKind.TemplateTail,
])

const CLASS_ATTRIBUTE_NAMES = new Set(['className', 'class'])

/**
 * Class mergers whose arguments all land in the *same* class attribute. `cva`
 * is deliberately absent: its variant strings are alternatives to each other,
 * so merging them would convict two mutually exclusive variants of combining.
 */
const CLASS_HELPERS = new Set(['cn', 'clsx', 'classNames', 'twMerge', 'twJoin'])

/** A Tailwind token stripped of variant prefixes and `!` importance. */
const utilityOf = (token) => token.slice(token.lastIndexOf(':') + 1).replace(/^!+|!+$/g, '')

/**
 * The class-token sets that can reach one element, so the combination rules in
 * check 4 are order- and whitespace-independent without being file-wide:
 * `cn('grid', wide && 'text-center', 'mx-auto')` is one class string and must
 * read as one, while two unrelated literals stay apart — otherwise a caption's
 * `text-center` would convict a container's `mx-auto` three screens away.
 *
 * Groups are built from the AST of the *original* source, so a class string
 * inside a comment is not a node and never reaches a group.
 */
const classTokenGroups = (file, source) => {
  const sourceFile = parseScript(file, source)
  if (sourceFile === null) return []
  const groups = []
  const isGroupRoot = (node) =>
    (ts.isJsxAttribute(node) && CLASS_ATTRIBUTE_NAMES.has(node.name.getText(sourceFile))) ||
    (ts.isCallExpression(node) && CLASS_HELPERS.has(node.expression.getText(sourceFile)))
  const visit = (node, group) => {
    let current = group
    if (current === undefined && isGroupRoot(node)) {
      current = { tokens: new Set(), index: node.getStart(sourceFile) }
      groups.push(current)
    }
    if (STRING_LIKE_KINDS.has(node.kind)) {
      // A literal outside every root is its own group: a lone
      // `'mx-auto text-center'` const is as centered as the attribute is.
      const target = current ?? { tokens: new Set(), index: node.getStart(sourceFile) }
      if (target !== current) groups.push(target)
      for (const token of node.text.split(/\s+/)) {
        if (token !== '') target.tokens.add(utilityOf(token))
      }
    }
    ts.forEachChild(node, (child) => visit(child, current))
  }
  visit(sourceFile, undefined)
  return groups
}

/** Horizontal auto margins, single utility or matched pair (check 4). */
const AUTO_MARGIN_PAIRS = [
  ['ml-auto', 'mr-auto'],
  ['ms-auto', 'me-auto'],
]
const FULL_HEIGHT_UTILITIES = ['min-h-screen', 'min-h-svh', 'h-screen']
const GRID_CENTERING_UTILITIES = ['place-items-center', 'place-content-center']

const violations = []

/** Every occurrence of `needle`, reported with file and 1-based line. */
const reportOccurrences = (file, text, needle, message) => {
  const starts = lineStarts(text)
  let index = text.indexOf(needle)
  while (index !== -1) {
    violations.push(`${display(file)}:${lineOf(index, starts)}: ${message}`)
    index = text.indexOf(needle, index + 1)
  }
}

/**
 * Every match of `pattern`, reported with file and 1-based line. `describe`
 * returns the message, or null when the match turns out to be compliant — a
 * `strokeWidth` of exactly 1.25 is a match that is not a violation.
 */
const reportMatches = (file, text, pattern, describe) => {
  const starts = lineStarts(text)
  for (const match of text.matchAll(pattern)) {
    const message = describe(match)
    if (message === null) continue
    violations.push(`${display(file)}:${lineOf(match.index, starts)}: ${message}`)
  }
}

/** Check 1: `Inter` and compiled gradients in built CSS (dist/assets/*.css). */
const checkBuiltCss = () => {
  if (!existsSync(assetsDir) || !statSync(assetsDir).isDirectory()) {
    violations.push('dist/assets/ not found — run `npm run build` before this gate')
    return
  }
  const cssFiles = readdirSync(assetsDir)
    .filter((name) => name.endsWith('.css'))
    .sort()
  if (cssFiles.length === 0) {
    console.log('[check:bans] note: no built CSS under dist/assets — built-CSS checks are vacuous')
    return
  }
  for (const name of cssFiles) {
    const file = path.join(assetsDir, name)
    const text = readFileSync(file, 'utf8')
    for (const [needle, message] of BUILT_CSS_BANS) {
      reportOccurrences(file, text, needle, message)
    }
  }
}

/** Check 2: gradient/blur markup in src and shipped assets (comments excluded). */
const checkGradients = (files) => {
  for (const file of files) {
    if (!SOURCE_EXTENSIONS.has(path.extname(file).toLowerCase())) continue
    const stripped = stripComments(file, readFileSync(file, 'utf8'))
    for (const [needle, message] of GRADIENT_NEEDLES) {
      reportOccurrences(file, stripped, needle, message)
    }
  }
}

/** Check 3: Extended Pictographic in component/page .tsx (comments stripped). */
const checkPictographs = () => {
  for (const scope of ['src/components', 'src/pages']) {
    const dir = path.join(repoRoot, scope)
    if (!existsSync(dir)) continue
    for (const file of walk(dir)) {
      if (!file.endsWith('.tsx')) continue
      const stripped = stripComments(file, readFileSync(file, 'utf8'))
      const starts = lineStarts(stripped)
      const pictographs = /\p{Extended_Pictographic}/gu
      for (const match of stripped.matchAll(pictographs)) {
        const codePoint = `U+${match[0].codePointAt(0).toString(16).toUpperCase()}`
        violations.push(
          `${display(file)}:${lineOf(match.index, starts)}: Extended Pictographic ${codePoint} — emoji as icons are banned`,
        )
      }
    }
  }
}

/** Check 4: centered page compositions in src/pages/**.tsx. */
const checkCenteredPages = () => {
  const dir = path.join(repoRoot, 'src', 'pages')
  if (!existsSync(dir)) return
  for (const file of walk(dir)) {
    if (!file.endsWith('.tsx')) continue
    const source = readFileSync(file, 'utf8')
    const starts = lineStarts(source)
    for (const { tokens, index } of classTokenGroups(file, source)) {
      const margin = tokens.has('mx-auto')
        ? 'mx-auto'
        : (AUTO_MARGIN_PAIRS.find(([start, end]) => tokens.has(start) && tokens.has(end))?.join(
            ' ',
          ) ?? null)
      if (margin !== null && tokens.has('text-center')) {
        violations.push(
          `${display(file)}:${lineOf(index, starts)}: '${margin}' with 'text-center' — centered page compositions are banned`,
        )
      }
      const height = FULL_HEIGHT_UTILITIES.find((utility) => tokens.has(utility))
      const centering =
        GRID_CENTERING_UTILITIES.find((utility) => tokens.has(utility)) ??
        (tokens.has('items-center') && tokens.has('justify-center')
          ? 'items-center justify-center'
          : undefined)
      if (height !== undefined && centering !== undefined) {
        violations.push(
          `${display(file)}:${lineOf(index, starts)}: '${centering}' on a '${height}' container — full-page centering is banned`,
        )
      }
    }
    reportMatches(
      file,
      stripComments(file, source),
      TEXT_ALIGN_CENTER_PATTERN,
      () => "textAlign: 'center' — centered page compositions are banned",
    )
  }
}

/** Check 5: placeholder/stock hosts in src and shipped assets (case-insensitive). */
const checkStockHosts = (files) => {
  for (const file of files) {
    const text = readFileSync(file, 'utf8')
    const starts = lineStarts(text)
    for (const host of STOCK_HOSTS) {
      // Case-insensitive regex on the original text keeps offsets (and so
      // line numbers) exact where lowercasing could shift non-ASCII text.
      const hostPattern = new RegExp(host.replaceAll('.', '\\.'), 'gi')
      for (const match of text.matchAll(hostPattern)) {
        violations.push(
          `${display(file)}:${lineOf(match.index, starts)}: placeholder/stock host '${host}' — imagery is owner-made or served from the CMS CDN`,
        )
      }
    }
  }
}

/** Check 6: inline motion timing in components, layouts and pages. */
const checkInlineTiming = () => {
  for (const scope of MOTION_SCOPES) {
    const dir = path.join(repoRoot, scope)
    if (!existsSync(dir)) continue
    for (const file of walk(dir)) {
      if (!SOURCE_EXTENSIONS.has(path.extname(file).toLowerCase())) continue
      const stripped = stripComments(file, readFileSync(file, 'utf8'))
      reportMatches(
        file,
        stripped,
        TIMING_LITERAL_PATTERN,
        (match) =>
          `inline timing '${match[0].replaceAll(/\s+/g, ' ')}' — timing comes from src/lib/motion.ts`,
      )
      reportMatches(
        file,
        stripped,
        INLINE_EASE_PATTERN,
        () => "inline 'ease' tuple — easings come from src/lib/motion.ts",
      )
      reportMatches(
        file,
        stripped,
        TIMING_UTILITY_PATTERN,
        (match) => `timing utility '${match[0]}' — timing comes from src/lib/motion.ts`,
      )
    }
  }
}

/** Check 7: the icon contract — lucide-react only, stroke 1.25, sizes 16/20/24. */
const checkIcons = (srcFiles) => {
  const modulePattern = (specifier) =>
    new RegExp(`(["'\`])${specifier.replaceAll('.', '\\.')}(?:/[^"'\`]*)?\\1`, 'g')
  for (const file of srcFiles) {
    if (!SOURCE_EXTENSIONS.has(path.extname(file).toLowerCase())) continue
    const stripped = stripComments(file, readFileSync(file, 'utf8'))
    for (const specifier of BANNED_ICON_PACKAGES) {
      reportMatches(
        file,
        stripped,
        modulePattern(specifier),
        () => `icon import from '${specifier}' — ${LUCIDE_PACKAGE} is the only icon set`,
      )
    }
    reportMatches(file, stripped, STROKE_WIDTH_PATTERN, (match) =>
      Number.parseFloat(match[1]) === ICON_STROKE_WIDTH
        ? null
        : `strokeWidth ${match[1]} — the icon contract is stroke width ${ICON_STROKE_WIDTH}`,
    )
    if (!modulePattern(LUCIDE_PACKAGE).test(stripped)) continue
    // Icons are routinely aliased (`const Icon = dark ? Sun : Moon`, or a
    // `Record<kind, LucideIcon>` map), so the element a numeric `size` sits on
    // cannot be resolved statically. Any numeric `size` in an icon file is
    // therefore held to the icon scale — a size literal off that scale has no
    // legitimate home in this codebase anyway.
    reportMatches(file, stripped, ICON_SIZE_PATTERN, (match) =>
      ICON_SIZES.has(Number.parseInt(match[1], 10))
        ? null
        : `icon size ${match[1]} — the icon contract is 16, 20 or 24`,
    )
  }
}

/** Check 8: JSON imports outside the single content boundary. */
const checkContentBoundary = (srcFiles) => {
  for (const file of srcFiles) {
    if (display(file) === CONTENT_BOUNDARY) continue
    if (!SOURCE_EXTENSIONS.has(path.extname(file).toLowerCase())) continue
    const stripped = stripComments(file, readFileSync(file, 'utf8'))
    for (const pattern of JSON_IMPORT_PATTERNS) {
      reportMatches(
        file,
        stripped,
        pattern,
        (match) => `imports '${match[2]}' — content reaches src through ${CONTENT_BOUNDARY} only`,
      )
    }
  }
}

const main = () => {
  if (!existsSync(srcDir) || !statSync(srcDir).isDirectory()) {
    console.error('[check:bans] error: src/ not found — run from the site package root')
    process.exitCode = 1
    return
  }
  const srcFiles = walk(srcDir)
  const shippedFiles = shippedTextFiles()
  const authoredFiles = [...srcFiles, ...shippedFiles]
  checkBuiltCss()
  checkGradients(authoredFiles)
  checkPictographs()
  checkCenteredPages()
  checkStockHosts(authoredFiles)
  checkInlineTiming()
  checkIcons(srcFiles)
  checkContentBoundary(srcFiles)
  if (violations.length > 0) {
    for (const violation of violations) console.error(`[check:bans] error: ${violation}`)
    console.error(`[check:bans] ${violations.length} violation(s)`)
    process.exitCode = 1
    return
  }
  console.log(
    '[check:bans] ok — no Inter or compiled gradients in built CSS, no gradient or blur markup in src/public/index.html, no emoji icons, no centered pages, no stock hosts, no inline motion timing, icons lucide-only at stroke 1.25 and size 16/20/24, no JSON imports outside src/content/index.ts',
  )
}

main()
