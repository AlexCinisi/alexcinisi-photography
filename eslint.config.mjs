import next from '@next/eslint-plugin-next';
import reactHooks from 'eslint-plugin-react-hooks';
import tseslint from 'typescript-eslint';

// Senza `eslint-config-next`: tre dei suoi plugin si fermano a ESLint 9, non più supportato
// (29/12/2026). Qui restano le regole di Next, di TypeScript e degli hook di React.
export default tseslint.config(
    { ignores: ['.next/', 'node_modules/', 'ds-bundle/', '.sanity-bozze/', 'next-env.d.ts', 'src/lib/sanity/types.generated.ts'] },
    ...tseslint.configs.recommended,
    reactHooks.configs.flat.recommended,
    next.configs['core-web-vitals'],
    {
        rules: {
            // Un nome che comincia con _ è scartato apposta
            '@typescript-eslint/no-unused-vars': [
                'error',
                { argsIgnorePattern: '^_', varsIgnorePattern: '^_', ignoreRestSiblings: true },
            ],
            '@typescript-eslint/no-unused-expressions': ['error', { allowShortCircuit: true, allowTernary: true }],
            // Le pagine sono statiche: indirizzo e scorrimento si leggono nel browser, dopo il montaggio
            'react-hooks/set-state-in-effect': 'off',
        },
    },
    // Quello che si ripete ha un componente solo: qui si ferma chi lo riscrive a mano
    {
        files: ['src/**/*.tsx'],
        // Le landing spente (src/app/ads) restano come sono
        ignores: ['src/components/ui/{Button,JsonLd}.tsx', 'src/app/ads/**'],
        rules: {
            'no-restricted-syntax': ['error', {
                selector: 'JSXAttribute[name.name="className"] :matches(Literal[value=/\\bbtn-/], TemplateElement[value.raw=/\\bbtn-/])',
                message: 'Un pulsante si scrive con <Button>, da @/components/ui/Button.',
            }, {
                selector: 'JSXAttribute[name.name="type"] Literal[value="application/ld+json"]',
                message: 'I dati per Google si scrivono con <JsonLd>, da @/components/ui/JsonLd.',
            }],
        },
    },
    // Landing spente: restano come sono, senza tipi. Il banner dei cookie si tocca solo nel suo task
    {
        files: ['src/app/ads/**', 'src/components/ads/AdsForm.tsx', 'src/sanity/schemas/ads*.ts', 'src/components/CookieConsent.tsx'],
        rules: { '@typescript-eslint/no-explicit-any': 'off' },
    },
    // Nello Studio le foto sono anteprime per chi lavora, non pagine da misurare
    { files: ['src/components/ads/**', 'src/sanity/**'], rules: { '@next/next/no-img-element': 'off' } },
);
