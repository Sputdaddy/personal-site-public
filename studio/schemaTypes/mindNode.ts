import {defineArrayMember, defineField, defineType} from 'sanity'

const mindNodeKinds = ['idea', 'tool', 'habit', 'question']

// Mirrors src/content/types.ts MindNode. x/y are normalized 0–1 coordinates
// authored here so the graph layout is deterministic at build and runtime.
export const mindNodeType = defineType({
  name: 'mindNode',
  title: 'Mind Node',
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
      name: 'kind',
      title: 'Kind',
      type: 'string',
      options: {
        list: mindNodeKinds,
        layout: 'radio',
      },
      validation: (rule) => rule.required().valid(mindNodeKinds),
    }),
    defineField({
      name: 'body',
      title: 'Body',
      type: 'text',
      rows: 4,
      description: '100–500 characters.',
      validation: (rule) => rule.required().min(100).max(500),
    }),
    defineField({
      name: 'connections',
      title: 'Connections',
      type: 'array',
      description: 'Slugs of other mind nodes. The pull script warns on missing targets.',
      of: [defineArrayMember({type: 'string'})],
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'x',
      title: 'X',
      type: 'number',
      description: 'Normalized 0–1 horizontal position.',
      validation: (rule) => rule.required().min(0).max(1),
    }),
    defineField({
      name: 'y',
      title: 'Y',
      type: 'number',
      description: 'Normalized 0–1 vertical position.',
      validation: (rule) => rule.required().min(0).max(1),
    }),
  ],
  preview: {
    select: {title: 'title', subtitle: 'kind'},
  },
})
