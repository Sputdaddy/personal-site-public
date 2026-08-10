import {defineField, defineType} from 'sanity'

const pursuitKinds = ['make', 'move', 'read', 'listen', 'collect']
const pursuitWeights = [1, 2, 3]

// Mirrors src/content/types.ts Pursuit (image resolves to ImageRef at pull time).
export const pursuitType = defineType({
  name: 'pursuit',
  title: 'Pursuit',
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
        list: pursuitKinds,
        layout: 'radio',
      },
      validation: (rule) => rule.required().valid(pursuitKinds),
    }),
    defineField({
      name: 'blurb',
      title: 'Blurb',
      type: 'text',
      rows: 3,
      description: '60–160 characters.',
      validation: (rule) => rule.required().min(60).max(160),
    }),
    defineField({
      name: 'weight',
      title: 'Weight',
      type: 'number',
      description: 'Grid prominence: 1, 2, or 3.',
      options: {list: pursuitWeights},
      validation: (rule) => rule.required().integer().valid(pursuitWeights),
    }),
    defineField({
      name: 'href',
      title: 'Link',
      type: 'url',
      description: 'Optional.',
      validation: (rule) => rule.uri({scheme: ['http', 'https']}),
    }),
    defineField({
      name: 'image',
      title: 'Image',
      type: 'image',
      description: 'Optional. lqip metadata is required by the content pull script.',
      options: {hotspot: true, metadata: ['lqip']},
      fields: [
        defineField({
          name: 'alt',
          title: 'Alt text',
          type: 'string',
          validation: (rule) => rule.required(),
        }),
      ],
    }),
  ],
  preview: {
    select: {title: 'title', subtitle: 'kind', media: 'image'},
  },
})
