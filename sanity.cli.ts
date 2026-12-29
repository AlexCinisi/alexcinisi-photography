import { defineCliConfig } from 'sanity/cli'

// Serve solo a `npm run typegen`: lo Studio vive dentro il sito, su /studio.
export default defineCliConfig({
    api: { projectId: 'th9rzv5a', dataset: 'production' },
    typegen: {
        path: './src/**/*.{ts,tsx}',
        schema: './.sanity/schema.json',
        generates: './src/lib/sanity/types.generated.ts',
    },
})
