import {defineArrayMember, defineField, defineType} from 'sanity'
import {roleWordCount} from './rules'

// Mirrors src/content/types.ts Profile. Singleton document (id 'profile');
// profile.email is the only email source — ContactLink deliberately excludes it.
export const profileType = defineType({
  name: 'profile',
  title: 'Profile',
  type: 'document',
  fields: [
    defineField({
      name: 'name',
      title: 'Name',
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
      name: 'oneLiner',
      title: 'One-liner',
      type: 'text',
      rows: 3,
      description: '60–140 characters.',
      validation: (rule) => rule.required().min(60).max(140),
    }),
    defineField({
      name: 'now',
      title: 'Now',
      type: 'array',
      description: '2–5 items, each 20–80 characters.',
      of: [
        defineArrayMember({
          type: 'string',
          validation: (rule) => rule.min(20).max(80),
        }),
      ],
      validation: (rule) => rule.required().min(2).max(5),
    }),
    defineField({
      name: 'location',
      title: 'Location',
      type: 'string',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'email',
      title: 'Email',
      type: 'string',
      validation: (rule) => rule.required().email(),
    }),
  ],
})
