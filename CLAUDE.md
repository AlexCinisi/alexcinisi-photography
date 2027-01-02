# CLAUDE.md — alexcinisi-photography

Sito luxury wedding photography, pubblico USA/UK/AU. Custom CSS (NO Tailwind). Studio su /studio. Il contesto strategico vive nel vault Obsidian (`../vault/Home.md`).

## Regole non negoziabili
1. Task atomici: un concern, un commit. Prove, commit e push seguono la Scheda in `../CLAUDE.md`.
2. Mai upgrade major automatici (next, sanity, @sanity/client, @next/third-parties): task dedicato.
3. GTM (GTM-TF7NV8F) unico entry point tag terzi. Uniche eccezioni, già nel layout: @vercel/analytics e @vercel/speed-insights.
4. Una pagina con menu e piè di pagina va in `src/app/(site)/`; fuori da lì nasce spoglia, come la guida. Canonical: ogni nuova route indicizzabile dichiara il suo nei metadata. Il layout non ne mette uno.
5. JSON-LD con <script> nativo, mai <Script> Next.
6. Redirect in next.config.ts, NON in vercel.json (vercel.json = headers + cron).
7. Env var Vercel senza virgolette (UrlError).
8. Contact form 5 livelli (CSRF → Upstash 3/h/IP → Zod → honeypot → Turnstile): non toccare senza task dedicato.
9. Prima di cambi slug: audit href raw in seoContent + redirect 301 nello stesso commit.
10. Check NEXT_PUBLIC_VERCEL_ENV === 'production' per non caricare GTM su preview.
11. Letture da Sanity in `src/lib/sanity/queries.ts`, con `defineQuery`. Cambiata una lettura o uno schema: `npm run typegen`, e `types.generated.ts` va nello stesso commit. Niente `any`.
12. `.env.local` contiene le chiavi vere: non si apre e non si stampa. Per cercare nel repo si usano `rg` o `git grep`, che lo saltano; `grep -r` lo legge. In locale i moduli inviano davvero: nelle prove si intercettano `/api/contact` e `/api/subscribe`.

## Design system
Palette **chiusa a 12 token** in `:root`: non aggiungerne. `--error`, un rosso scuro, serve solo agli errori dei moduli, insieme al bordo a 2px e alla frase. Font: Jost 300 testo corrente, Red Hat Display per il display, Bodoni Moda italic è l'unico corsivo, caricato solo al peso 400. 3:4 dominante; proporzioni per componente, hover e movimento (§10) in `../vault/03-Resources/design-system.md`; heroTextDark per hero chiari; `.hero` vuole un'immagine Sanity reale. Titoli sezione: SectionHead/.sec-title. `.ads-h2` è deprecata, tranne nella landing della guida; le altre classi `ads-*` restano.

**Componenti:** quello che serve in due posti e deve restare uguale si scrive una volta, in `src/components/ui/` o `src/lib/`. Ci sono già `Button` (quattro tipi), `SectionHead` per i titoli nuovi, `JsonLd` con `lib/schema.ts` per i dati per Google, `HeroImage`, `useFormErrors`, `ColorShift` per il fondo che cambia colore scorrendo, `BarBack` per il fondo delle barre fisse. ESLint ferma pulsanti e dati per Google scritti a mano. I titoli vecchi con `.h2-lg` e le landing `/ads` spente restano come sono.

> I fatti sul CSS non si leggono qui: `npm run ds:check` li interroga, e questa riga è solo un orientamento. Se le due cose divergono, vince il CSS.

## Copy
Silent luxury: specificità, non aggettivi. Bandite: beautiful, stunning, gorgeous, lovely, perfect, breathtaking, amazing; elenco completo in `../vault/03-Resources/brand-voice-e-copy.md` §2. Bride-first; ads gender-inclusive. Alt text: EN, 120–150 char (hero 100–130), no "A photo of", zero duplicati, mai speculativi.
