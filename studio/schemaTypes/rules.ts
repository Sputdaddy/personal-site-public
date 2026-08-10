import type {StringRule} from 'sanity'

// Copy contract: `role` is 2–8 words (applies to both Profile and Project).
export const roleWordCount = (rule: StringRule) =>
  rule.required().custom((value) => {
    if (typeof value !== 'string') return true
    const words = value.trim().split(/\s+/).filter(Boolean).length
    return words >= 2 && words <= 8 ? true : 'Role must be 2–8 words'
  })
