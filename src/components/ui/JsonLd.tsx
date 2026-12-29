/**
 * Dati strutturati per Google. <script> nativo, mai <Script> di Next.
 * Il segno < diventa \u003c: un testo di Sanity non può chiudere lo script.
 */
export default function JsonLd({ id, data }: { id?: string; data: object }) {
    return (
        <script
            id={id}
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\\u003c') }}
        />
    );
}
