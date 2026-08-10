/**
 * Accepts a URL string for use in an `href` attribute and returns it unchanged
 * when it is safe to render, or null when it is not. React escapes text but
 * does not scheme-sanitize `href`, so a hostile value like
 * `javascript:alert(1)` would execute on click without this gate.
 *
 * Allowed: http(s), mailto (with a non-empty address part), and relative or
 * protocol-relative URLs, which resolve against the base and cannot execute
 * code. Rejected: empty/whitespace-only strings, unparseable values, and every
 * other scheme (javascript:, data:, vbscript:, file:, blob:, ...).
 *
 * Returns the ORIGINAL input string, never the re-serialized URL.
 *
 * Mirrors the predicate in scripts/content-pull.mjs; keep in sync.
 */
export function safeHref(value: string): string | null {
  if (value.trim().length === 0) return null

  let url: URL
  try {
    url = new URL(value, 'https://site.invalid')
  } catch {
    return null
  }

  const { protocol } = url
  if (protocol !== 'http:' && protocol !== 'https:' && protocol !== 'mailto:') return null
  // A mailto: with an empty address part ("mailto:", "mailto:?subject=x")
  // would open the mail client with nothing addressed.
  if (protocol === 'mailto:' && url.pathname === '') return null

  return value
}

/**
 * Shape-checks an email address for use in a mailto: link. After trimming:
 * length 1-254, exactly one '@', non-empty local and domain parts, a domain
 * containing at least one '.', and no whitespace, control characters, or
 * `?&#"'<>` anywhere. Shape only — it does not verify deliverability.
 *
 * Mirrors the predicate in scripts/content-pull.mjs; keep in sync.
 */
export function safeEmail(value: string): boolean {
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

/**
 * Accepts a URL string for use in an `img src` (or other resource attribute)
 * and returns it unchanged when it is safe, or null when it is not. React
 * does not scheme-sanitize `src` either; a value like `javascript:...` is
 * inert under CSP but must never enter the DOM as an executable-scheme
 * attribute. Only http(s) is allowed: `data:` images are unnecessary here
 * (Sanity serves real URLs; the LQIP stays a separate field) and every other
 * scheme is rejected.
 *
 * Returns the ORIGINAL input string, never the re-serialized URL.
 */
export function safeImageUrl(value: string): string | null {
  if (value.trim().length === 0) return null

  let url: URL
  try {
    url = new URL(value, 'https://site.invalid')
  } catch {
    return null
  }

  if (url.protocol !== 'http:' && url.protocol !== 'https:') return null
  return value
}

/**
 * Builds a mailto: href from a shape-valid email, or null when the address is
 * not safe to link. One helper so every call site agrees on the prefix.
 */
export function mailtoHref(email: string): string | null {
  return safeEmail(email) ? `mailto:${email}` : null
}
