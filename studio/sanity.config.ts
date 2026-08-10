import {defineConfig} from 'sanity'
import {structureTool} from 'sanity/structure'
import {visionTool} from '@sanity/vision'
import {schemaTypes} from './schemaTypes'

const projectId = process.env.SANITY_STUDIO_PROJECT_ID

const singletonTypes: Record<string, true> = {profile: true}
const singletonExcludedActions: Record<string, true> = {
  duplicate: true,
  delete: true,
}

if (!projectId) {
  throw new Error(
    'SANITY_STUDIO_PROJECT_ID is not set. Copy .env.example to .env and fill in the project ID.',
  )
}

export default defineConfig({
  name: 'default',
  title: 'Personal Site',
  projectId,
  dataset: process.env.SANITY_STUDIO_DATASET ?? 'production',
  document: {
    newDocumentOptions: (prev, {creationContext}) =>
      creationContext.type === 'global'
        ? prev.filter(({templateId}) => singletonTypes[templateId] !== true)
        : prev,
    actions: (prev, {schemaType}) =>
      singletonTypes[schemaType] === true
        ? prev.filter(({action}) => !action || singletonExcludedActions[action] !== true)
        : prev,
  },
  plugins: [
    structureTool({
      structure: (S) =>
        S.list()
          .title('Content')
          .items([
            // Profile is a singleton: a fixed document, not a collection.
            S.listItem()
              .title('Profile')
              .id('profile')
              .child(S.document().schemaType('profile').documentId('profile')),
            S.divider(),
            ...S.documentTypeListItems().filter((item) => item.getId() !== 'profile'),
          ]),
    }),
    visionTool(),
  ],
  schema: {
    types: schemaTypes,
  },
})
