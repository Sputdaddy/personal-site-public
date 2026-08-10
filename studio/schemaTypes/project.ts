import {defineArrayMember, defineField, defineType} from 'sanity'
import {roleWordCount} from './rules'

// Mirrors src/content/types.ts Project.
export const projectType = defineType({
  name: 'project',
  title: 'Project',
  type: 'document',
  fields: [
    defineField({
      name: 'slug',
      title: 'Slug',
      type: 'slug',
      options: {source: 'title', maxLength: 96},
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'title',
      title: 'Title',
      type: 'string',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'org',
      title: 'Organization',
      type: 'string',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'role',
      title: 'Role',
      type: 'string',
      description: '2–8 words.',
      validation: roleWordCount,
    }),
    defineField({
      name: 'period',
      title: 'Period',
      type: 'string',
      description: 'e.g. 2024 — Present',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'summary',
      title: 'Summary',
      type: 'text',
      rows: 3,
      description: '100–240 characters, factual.',
      validation: (rule) => rule.required().min(100).max(240),
    }),
    defineField({
      name: 'impact',
      title: 'Impact',
      type: 'array',
      description: '1–4 factual impact items.',
      of: [defineArrayMember({type: 'string'})],
      validation: (rule) => rule.required().min(1).max(4),
    }),
    defineField({
      name: 'stack',
      title: 'Stack',
      type: 'array',
      of: [defineArrayMember({type: 'string'})],
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'href',
      title: 'Link',
      type: 'url',
      description: 'Optional. Rendered as VIEW PROJECT only when set.',
      validation: (rule) => rule.uri({scheme: ['http', 'https']}),
    }),
  ],
  preview: {
    select: {title: 'title', subtitle: 'org'},
  },
})
