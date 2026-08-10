/**
 * Build-time content pull: overwrites the committed src/content/*.json seeds
 * from Sanity. The app never fetches content at runtime — the committed seeds
 * are the offline source of truth, and this script runs in CI before
 * `vite build` when CMS credentials exist.
 *
 * Reads SANITY_PROJECT_ID (required) and SANITY_DATASET (default
 * "production") — public identifiers only. There is no read token and no
 * VITE_ variable, so nothing secret can reach the site bundle.
 *
 * Validation runs before any write: a missing project id, a missing singleton
 * profile, or an empty or malformed profile.email exits nonzero and leaves
 * the committed seeds untouched. Union fields are constrained by the Studio
 * schemas; the coercions below only fire on malformed CMS data and keep the
 * written JSON inside the src/content/types.ts interfaces. Object keys are
 * written in interface order and collections in a deterministic document
 * order, so repeated pulls produce stable diffs.
 */
import { writeFile } from 'node:fs/promises'
import path from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'

import { createClient } from '@sanity/client'
import { createImageUrlBuilder } from '@sanity/image-url'

const API_VERSION = '2026-08-02'
const IMAGE_WIDTH = 1600

const contentDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'src', 'content')

/** One GROQ query per content type, mirroring the Studio schemas. */
const queries = {
  profile: `*[_type == "profile" && _id == "profile"][0]{ name, role, oneLiner, now, location, email }`,
  projects: `*[_type == "project"] | order(_createdAt asc, _id asc){
    "slug": slug.current, title, org, role, period, summary, impact, stack, href
  }`,
  pursuits: `*[_type == "pursuit"] | order(_createdAt asc, _id asc){
    "slug": slug.current, title, kind, blurb, weight, href,
    "image": image{ ..., asset->{ url, metadata{ lqip, dimensions{ width, height } } } }
  }`,
  nodes: `*[_type == "mindNode"] | order(_createdAt asc, _id asc){
    "slug": slug.current, title, kind, body, connections, x, y
  }`,
  links: `*[_type == "contactLink"] | order(_createdAt asc, _id asc){ label, href, kind }`,
}

const text = (value) => (typeof value === 'string' ? value : '')

const textList = (value) =>
  Array.isArray(value) ? value.filter((entry) => typeof entry === 'string') : []

const list = (value) => (Array.isArray(value) ? value : [])

const oneOf = (value, allowed, fallback) => (allowed.includes(value) ? value : fallback)

/** Mind-node x/y are normalized 0–1 coordinates authored in the CMS. */
const coordinate = (value) => {
  const n = typeof value === 'number' && Number.isFinite(value) ? value : 0
  return Math.min(1, Math.max(0, n))
}

/**
 * Mirrors src/lib/url.ts; keep in sync. Accepts only http(s) and mailto URLs
 * (mailto only with a non-empty address part); relative and protocol-relative
 * URLs resolve against the base and pass. Returns the original string, never
 * the re-serialized URL, or null when the value must not become an href.
 */
const safeHref = (value) => {
  if (value.trim().length === 0) return null
  let url
  try {
    url = new URL(value, 'https://site.invalid')
  } catch {
    return null
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:' && url.protocol !== 'mailto:') {
    return null
  }
  if (url.protocol === 'mailto:' && url.pathname === '') return null
  return value
}

/**
 * Mirrors src/lib/url.ts; keep in sync. Shape check only: one '@', non-empty
 * local and domain parts, a dotted domain, length 1-254 after trimming, and
 * no whitespace, control characters, or `?&#"'<>` anywhere.
 */
const safeEmail = (value) => {
  const email = value.trim()
  if (email.length < 1 || email.length > 254) return false
  // no-control-regex forbids control characters inside a literal regex, so
  // the control check walks code points; `\s` covers the rest of whitespace.
  if (/\s/.test(email)) return false
  for (let i = 0; i < email.length; i += 1) {
    const code = email.charCodeAt(i)
    if (code < 32 || code === 127) return false
  }
  if (/[?&#"'<>]/.test(email)) return false
  const at = email.indexOf('@')
  if (at === -1 || at !== email.lastIndexOf('@')) return false
  if (at === 0 || at === email.length - 1) return false
  return email.slice(at + 1).includes('.')
}

const PURSUIT_KINDS = ['make', 'move', 'read', 'listen', 'collect']
const NODE_KINDS = ['idea', 'tool', 'habit', 'question']
const LINK_KINDS = ['social', 'code', 'doc']

/**
 * Resolves a pursuit image to an ImageRef: the URL carries
 * `?auto=format&fit=max&w=1600` (the width-only transformation honors crop,
 * but does not use hotspot), dimensions reflect the cropped source rectangle,
 * and lqip comes from asset metadata. An image without a resolvable asset or
 * valid dimensions is omitted.
 */
const mapImage = (image, urlFor) => {
  const metadata = image?.asset?.metadata
  const dimensions = metadata?.dimensions
  if (typeof image?.asset?.url !== 'string' || !dimensions?.width || !dimensions?.height) {
    return undefined
  }
  let width = dimensions.width
  let height = dimensions.height
  if (image.crop) {
    const croppedWidth = dimensions.width * (1 - image.crop.left - image.crop.right)
    const croppedHeight = dimensions.height * (1 - image.crop.top - image.crop.bottom)
    if (
      !Number.isFinite(croppedWidth) ||
      !Number.isFinite(croppedHeight) ||
      croppedWidth <= 0 ||
      croppedHeight <= 0
    ) {
      return undefined
    }
    width = Math.max(1, Math.round(croppedWidth))
    height = Math.max(1, Math.round(croppedHeight))
  }
  const ref = {
    url: urlFor(image),
    alt: text(image.alt),
    width,
    height,
  }
  const lqip = metadata.lqip
  if (typeof lqip === 'string' && lqip.length > 0) ref.lqip = lqip
  return ref
}

const mapProfile = (doc) => ({
  name: text(doc?.name),
  role: text(doc?.role),
  oneLiner: text(doc?.oneLiner),
  now: textList(doc?.now),
  location: text(doc?.location),
  email: text(doc?.email),
})

/** The pull fails — writing nothing — unless these hold. */
const validateProfile = (profile, exists) => {
  const errors = []
  if (!exists) {
    errors.push('singleton profile document not found in dataset')
  } else if (profile.email.trim().length === 0) {
    errors.push('profile.email is empty')
  } else if (!safeEmail(profile.email)) {
    errors.push('profile.email is not a valid email address')
  }
  return errors
}

const mapProject = (doc, warn) => {
  const project = {
    slug: text(doc?.slug),
    title: text(doc?.title),
    org: text(doc?.org),
    role: text(doc?.role),
    period: text(doc?.period),
    summary: text(doc?.summary),
    impact: textList(doc?.impact),
    stack: textList(doc?.stack),
  }
  const href = text(doc?.href)
  if (href) {
    if (safeHref(href) === null) {
      warn(`unsafe href dropped from "${project.slug}"`)
    } else {
      project.href = href
    }
  }
  return project
}

const mapPursuit = (doc, urlFor, warn) => {
  const pursuit = {
    slug: text(doc?.slug),
    title: text(doc?.title),
    kind: oneOf(doc?.kind, PURSUIT_KINDS, 'make'),
    blurb: text(doc?.blurb),
    weight: oneOf(doc?.weight, [1, 2, 3], 1),
  }
  const href = text(doc?.href)
  if (href) {
    if (safeHref(href) === null) {
      warn(`unsafe href dropped from "${pursuit.slug}"`)
    } else {
      pursuit.href = href
    }
  }
  const image = mapImage(doc?.image, urlFor)
  if (image) pursuit.image = image
  return pursuit
}

/**
 * Connections are slugs of other mind nodes. A connection naming a slug that
 * no fetched node has is a missing edge: it is omitted from the output and
 * reported exactly once per (node, target) pair.
 */
const mapNodes = (docs, warn) => {
  const slugs = new Set(docs.map((doc) => text(doc?.slug)))
  const warned = new Set()
  return docs.map((doc) => {
    const slug = text(doc?.slug)
    const connections = textList(doc?.connections).filter((target) => {
      if (slugs.has(target)) return true
      const key = `${slug}::${target}`
      if (!warned.has(key)) {
        warned.add(key)
        warn(`mind node "${slug}" connects to missing node "${target}" — edge omitted`)
      }
      return false
    })
    return {
      slug,
      title: text(doc?.title),
      kind: oneOf(doc?.kind, NODE_KINDS, 'idea'),
      body: text(doc?.body),
      connections,
      x: coordinate(doc?.x),
      y: coordinate(doc?.y),
    }
  })
}

const mapLink = (doc, warn) => {
  const link = {
    label: text(doc?.label),
    kind: oneOf(doc?.kind, LINK_KINDS, 'doc'),
  }
  const href = text(doc?.href)
  if (href) {
    if (safeHref(href) === null) {
      warn(`unsafe href dropped from "${link.label}"`)
    } else {
      link.href = href
    }
  }
  return link
}

/** 2-space indent plus trailing newline — `[]\n` for an empty collection. */
const serialize = (value) => `${JSON.stringify(value, null, 2)}\n`

const fail = (message) => {
  console.error(`[content:pull] error: ${message}`)
  process.exitCode = 1
}

async function main() {
  const projectId = process.env.SANITY_PROJECT_ID
  if (!projectId) {
    fail('SANITY_PROJECT_ID is not set (see .env.example) — no files written')
    return
  }
  const dataset = process.env.SANITY_DATASET ?? 'production'
  // A private dataset cannot be read anonymously. The token is a viewer-scoped
  // read credential supplied by the environment (CI secret or local .env) and
  // never reaches the bundle: this script runs at build time and writes JSON.
  const token = process.env.SANITY_READ_TOKEN
  const client = createClient({
    projectId,
    dataset,
    apiVersion: API_VERSION,
    useCdn: false,
    ...(token ? { token } : {}),
  })
  const imageUrl = createImageUrlBuilder(client)
  const urlFor = (source) =>
    imageUrl.image(source).auto('format').fit('max').width(IMAGE_WIDTH).url()

  const [profileDoc, projectDocs, pursuitDocs, nodeDocs, linkDocs] = await Promise.all([
    client.fetch(queries.profile),
    client.fetch(queries.projects),
    client.fetch(queries.pursuits),
    client.fetch(queries.nodes),
    client.fetch(queries.links),
  ])

  const profile = mapProfile(profileDoc)
  const errors = validateProfile(profile, profileDoc != null)
  if (errors.length > 0) {
    for (const error of errors) console.error(`[content:pull] error: ${error}`)
    console.error('[content:pull] no files written')
    process.exitCode = 1
    return
  }

  const warn = (message) => console.warn(`[content:pull] warning: ${message}`)

  const projects = list(projectDocs).map((doc) => mapProject(doc, warn))
  const pursuits = list(pursuitDocs).map((doc) => mapPursuit(doc, urlFor, warn))
  const nodes = mapNodes(list(nodeDocs), warn)
  const links = list(linkDocs).map((doc) => mapLink(doc, warn))

  const files = [
    ['profile.json', profile],
    ['projects.json', projects],
    ['pursuits.json', pursuits],
    ['nodes.json', nodes],
    ['links.json', links],
  ]
  await Promise.all(
    files.map(([name, value]) => writeFile(path.join(contentDir, name), serialize(value), 'utf8')),
  )
  console.log(
    `[content:pull] wrote ${files.map(([name]) => name).join(', ')} from ${projectId}/${dataset}`,
  )
}

// Exported for offline verification; nothing in the app imports this script.
export {
  mapImage,
  mapLink,
  mapNodes,
  mapProfile,
  mapProject,
  mapPursuit,
  queries,
  serialize,
  validateProfile,
}

const invokedDirectly =
  process.argv[1] !== undefined && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)

if (invokedDirectly) {
  try {
    await main()
  } catch (error) {
    fail(error instanceof Error ? error.message : String(error))
  }
}
