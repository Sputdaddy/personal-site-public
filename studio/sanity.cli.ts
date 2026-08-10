import { defineCliConfig } from 'sanity/cli'

/**
 * CLI config for the independently hosted Studio. The same two public
 * identifiers feed every `sanity` command (`dev`, `deploy`, schema tooling);
 * no token or secret belongs here.
 */
export default defineCliConfig({
  api: {
    projectId: process.env.SANITY_STUDIO_PROJECT_ID,
    dataset: process.env.SANITY_STUDIO_DATASET ?? 'production',
  },
})
