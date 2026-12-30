'use client'

import { defineConfig } from 'sanity'
import { structureTool } from 'sanity/structure'
import { schemaTypes } from './src/sanity/schemas'
import { PAGES, pagePath } from './src/sanity/page-paths'
import { draftsTool } from './src/sanity/drafts'
import { siteMapTool } from './src/sanity/site-map'
import { SETTINGS, structure } from './src/sanity/structure'

// Tipi di cui esiste UN documento solo: sono pagine, non collezioni. Il sito
// li legge con `*[_type == "..."][0]`, quindi un secondo documento non e' una
// copia — e' un ballottaggio che il codice risolve a caso.
const SINGLETON_TYPES = [...Object.keys(PAGES), SETTINGS[0]]

export default defineConfig({
    name: 'default',
    title: 'Alex Cinisi Photography',

    // Ensure these are defined in your .env.local
    projectId: process.env.NEXT_PUBLIC_SANITY_PROJECT_ID || 'th9rzv5a',
    dataset: process.env.NEXT_PUBLIC_SANITY_DATASET || 'production',

    basePath: '/studio',

    plugins: [structureTool({ structure })],
    tools: [siteMapTool, draftsTool],

    schema: {
        types: schemaTypes,
    },

    document: {
        // Via "Duplicate" dai tipi a documento unico: e' la strada piu' corta
        // per ritrovarsi due pagine dove il sito ne legge una. Restano tutte le
        // altre azioni, cancellazione compresa.
        actions: (prev, { schemaType }) =>
            SINGLETON_TYPES.includes(schemaType)
                ? prev.filter((action) => action.action !== 'duplicate')
                : prev,

        // Via anche dal «+» in alto. Nel suo elenco si puo' ancora crearlo: la Guida
        // gratuita, per esempio, un documento non l'ha mai avuto.
        newDocumentOptions: (prev, { creationContext }) =>
            creationContext.type === 'global'
                ? prev.filter(({ templateId }) => !SINGLETON_TYPES.includes(templateId))
                : prev,

        productionUrl: async (prev, { document }) => {
            const path = pagePath(document._type, (document.slug as { current?: string } | undefined)?.current)
            return path ? `https://alexcinisiphotography.com${path}` : prev
        },
    },
})
