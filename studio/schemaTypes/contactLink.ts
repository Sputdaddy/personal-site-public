import {defineField, defineType} from 'sanity'

const contactLinkKinds = ['social', 'code', 'doc']

// Mirrors src/content/types.ts ContactLink. No email here — profile.email is
// the only email source.
export const contactLinkType = defineType({
  name: 'contactLink',
  title: 'Contact Link',
  type: 'document',
  fields: [
    defineField({
      name: 'label',
      title: 'Label',
      type: 'string',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'href',
      title: 'URL',
      type: 'url',
      validation: (rule) => rule.required().uri({scheme: ['http', 'https']}),
    }),
    defineField({
      name: 'kind',
      title: 'Kind',
      type: 'string',
      options: {
        list: contactLinkKinds,
        layout: 'radio',
      },
      validation: (rule) => rule.required().valid(contactLinkKinds),
    }),
  ],
  preview: {
    select: {title: 'label', subtitle: 'href'},
  },
})
