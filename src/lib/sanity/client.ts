import { createClient, type QueryParams } from "@sanity/client";

const sanity = createClient({
  projectId: process.env.NEXT_PUBLIC_SANITY_PROJECT_ID,
  dataset: process.env.NEXT_PUBLIC_SANITY_DATASET,
  apiVersion: "2024-01-01",
  // Le pagine si costruiscono una volta e restano salvate: chi le costruisce deve leggere
  // il testo appena pubblicato, che il CDN di Sanity può dare in ritardo. Nessuna lettura
  // parte dal browser, quindi le visite non consumano richieste.
  useCdn: false,
});

/** L'etichetta che ogni lettura lascia sulla sua pagina: /api/revalidate le ritrova così. */
export const SANITY_TAG = 'sanity';

export const client = {
  fetch: <const Query extends string>(query: Query, params: QueryParams = {}) =>
    sanity.fetch(query, params, { next: { tags: [SANITY_TAG] } }),
};
