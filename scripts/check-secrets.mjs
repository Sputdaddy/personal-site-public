/**
 * Secret gate: fails the build if literal secret names or authorization
 * headers leak into the built assets. Runs in CI after `vite build`.
 *
 * Scans the whole dist/ tree recursively — index.html, theme-init.js and
 * every hashed asset — for the literal strings listed in PLAN.md Step 8 and
 * for well-known credential formats (GitHub, Slack, AWS, OpenAI, private
 * keys). The literals are the secret NAMES this project uses; the patterns
 * catch credentials that should never be present in any bundle.
 *
 *   AZURE_STATIC_WEB_APPS_API_TOKEN, SANITY_PROJECT_ID, SANITY_DATASET,
 *   SANITY_STUDIO_PROJECT_ID, SANITY_API_TOKEN, GITHUB_TOKEN, and `Bearer `
 *
 * Exits 1 with every offending file and matched literal/pattern when any hit
 * exists; a missing dist directory also exits nonzero with a clear message
 * (build output must exist before the gate runs). On success it prints the
 * checked scope and exits 0.
 *
 * Dependency-free; Windows-safe via path separators and URL conversions.
 */
import { readdir, readFile, stat } from 'node:fs/promises'
import path from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'

const LITERALS = [
  'AZURE_STATIC_WEB_APPS_API_TOKEN',
  'SANITY_PROJECT_ID',
  'SANITY_DATASET',
  'SANITY_STUDIO_PROJECT_ID',
  'SANITY_API_TOKEN',
  'GITHUB_TOKEN',
  'Bearer ',
]

/** Credential formats; the `name` appears in the report, the regex is the match. */
const PATTERNS = [
  { name: 'GitHub PAT', regex: /ghp_[A-Za-z0-9]{36}/ },
  { name: 'GitHub fine-grained PAT', regex: /github_pat_[A-Za-z0-9_]{22,}/ },
  { name: 'GitHub OAuth token', regex: /gho_[A-Za-z0-9]{36}/ },
  { name: 'GitHub App token', regex: /ghu_[A-Za-z0-9]{36}/ },
  { name: 'Slack token', regex: /xox[baprs]-[A-Za-z0-9-]{10,}/ },
  { name: 'AWS access key', regex: /AKIA[0-9A-Z]{16}/ },
  { name: 'OpenAI-style key', regex: /sk-[A-Za-z0-9]{20,}/ },
  { name: 'Private key block', regex: /-----BEGIN [A-Z0-9 ]*PRIVATE KEY-----/ },
]

const distDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'dist')

const fail = (message) => {
  console.error(`check-secrets: ${message}`)
  process.exit(1)
}

/** Recursively collect every file under dir, sorted for stable output. */
const collectFiles = async (dir) => {
  const entries = await readdir(dir, { withFileTypes: true })
  const nested = await Promise.all(
    entries.map((entry) => {
      const full = path.join(dir, entry.name)
      if (entry.isDirectory()) return collectFiles(full)
      return entry.isFile() ? [full] : []
    }),
  )
  return nested.flat().sort()
}

const findHits = async (files) => {
  const hits = []
  for (const file of files) {
    const content = await readFile(file, 'utf8')
    for (const literal of LITERALS) {
      if (content.includes(literal)) {
        hits.push({ file, literal })
      }
    }
    for (const { name, regex } of PATTERNS) {
      if (regex.test(content)) {
        hits.push({ file, literal: name })
      }
    }
  }
  return hits
}

async function main() {
  try {
    const info = await stat(distDir)
    if (!info.isDirectory()) {
      fail(`${distDir} exists but is not a directory`)
    }
  } catch (error) {
    if (error && error.code === 'ENOENT') {
      fail(`dist not found at ${distDir} — run "npm run build" before the secret gate`)
    }
    throw error
  }

  const files = await collectFiles(distDir)
  const hits = await findHits(files)

  if (hits.length > 0) {
    console.error('check-secrets: forbidden literals found in built output:')
    for (const hit of hits) {
      console.error(`  ${hit.file}: contains "${hit.literal}"`)
    }
    process.exit(1)
  }

  console.log(
    `check-secrets: scanned ${files.length} file(s) under ${distDir} ` +
      `for ${LITERALS.length} literals and ${PATTERNS.length} credential patterns — clean`,
  )
}

main().catch((error) => {
  console.error('check-secrets: unexpected failure')
  console.error(error)
  process.exit(1)
})
