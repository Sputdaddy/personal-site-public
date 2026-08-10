import type {SchemaTypeDefinition} from 'sanity'
import {profileType} from './profile'
import {projectType} from './project'
import {pursuitType} from './pursuit'
import {mindNodeType} from './mindNode'
import {contactLinkType} from './contactLink'

export const schemaTypes: SchemaTypeDefinition[] = [
  profileType,
  projectType,
  pursuitType,
  mindNodeType,
  contactLinkType,
]
