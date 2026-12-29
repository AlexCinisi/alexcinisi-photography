import { createClient } from "@sanity/client";

export const client = createClient({
  projectId: process.env.NEXT_PUBLIC_SANITY_PROJECT_ID,
  dataset: process.env.NEXT_PUBLIC_SANITY_DATASET,
  apiVersion: "2024-01-01",
  // Le pagine si costruiscono una volta e restano salvate: chi le costruisce deve leggere
  // il testo appena pubblicato, che il CDN di Sanity può dare in ritardo. Nessuna lettura
  // parte dal browser, quindi le visite non consumano richieste.
  useCdn: false,
});
