// Legge il sito come lo vede chi lo visita: le pagine della sitemap, il titolo, la foto e i
// link nel testo. Lo usano la voce «Mappa» dello Studio e `npm run mappa:sito`.
// Contano solo i link dentro <main>: menu e piè di pagina sono uguali in ogni pagina.

const HOST = 'alexcinisiphotography.com'
const AT_ONCE = 6

export interface SitePage {
    path: string
    /** Risposta del server. Un rimando ha quella della pagina a cui porta; 0 = nessuna risposta. */
    status: number
    /** Dove porta, se l'indirizzo è un rimando: un indirizzo del sito, o un altro sito. */
    redirectsTo?: string
    inSitemap: boolean
    noindex: boolean
    title: string
    /** La prima foto della pagina, e il punto da tenere al centro (da 0 a 1). */
    photo?: { url: string; x: number; y: number }
    linksTo: string[]
    linkedFrom: string[]
}

export type SiteLink = { from: SitePage; to: SitePage }

export const isBroken = (page: SitePage) => page.status === 0 || page.status >= 400

/** L'indirizzo dentro il sito, come `/about`. Null se il link esce, è un file o un'area privata. */
export function sitePath(href: string, base: string): string | null {
    let url: URL
    let path: string
    try {
        url = new URL(href, base)
        path = decodeURI(url.pathname).replace(/\/+$/, '') || '/'
    } catch {
        return null
    }
    const host = url.host.replace(/^www\./, '')
    if (!url.protocol.startsWith('http') || (host !== HOST && host !== new URL(base).host)) return null
    return /^\/(_next|studio|api)(\/|$)|\.[a-z0-9]{2,5}$/i.test(path) ? null : path
}

const decode = (text: string) =>
    text.replace(/&#x27;|&#39;/g, "'").replace(/&quot;/g, '"').replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').trim()

export function readPage(html: string, url: string): Pick<SitePage, 'title' | 'noindex' | 'photo' | 'linksTo'> {
    const main = html.match(/<main[\s>][\s\S]*<\/main>/i)?.[0] ?? html
    const image = main.match(/<img\b[^>]*?\ssrc="([^"?]*cdn\.sanity\.io\/images\/[^"?]+)[^>]*>/i)
    const focus = image?.[0].match(/object-position:([\d.]+)% ([\d.]+)%/)
    const here = sitePath(url, url)
    const links = [...main.matchAll(/<a\b[^>]*?\shref=(?:"([^"]*)"|'([^']*)')/gi)]
        .map((link) => sitePath(decode(link[1] ?? link[2]), url))
        .filter((path) => path !== null && path !== here)
    return {
        title: decode(html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? ''),
        noindex: /noindex/i.test(html.match(/<meta[^>]+name="robots"[^>]*>/i)?.[0] ?? ''),
        photo: image ? { url: image[1], x: Number(focus?.[1] ?? 50) / 100, y: Number(focus?.[2] ?? 50) / 100 } : undefined,
        linksTo: [...new Set(links as string[])],
    }
}

async function visit(base: string, path: string): Promise<{ status: number; redirectsTo?: string; html: string }> {
    const url = base + encodeURI(path)
    const get = (redirect: RequestRedirect) =>
        fetch(url, { redirect, credentials: 'omit', cache: 'no-cache', signal: AbortSignal.timeout(15_000) })
    try {
        const first = await get('manual')
        // Il browser dice solo che è un rimando, senza la destinazione; Node dà anche quella
        const redirects = first.type === 'opaqueredirect' || (first.status >= 300 && first.status < 400)
        if (!redirects) return { status: first.status, html: first.ok ? await first.text() : '' }
        const target = first.headers.get('location')
        if (target && new URL(target, url).host !== new URL(url).host) return { status: 200, redirectsTo: target, html: '' }
        // Verso un altro sito il browser non può seguirlo: quei rimandi sono voluti, come /call
        const last = await get('follow').catch(() => null)
        if (!last) return { status: 200, redirectsTo: 'un altro sito', html: '' }
        return { status: last.status, redirectsTo: new URL(last.url).pathname, html: '' }
    } catch {
        return { status: 0, html: '' }
    }
}

/**
 * Tutte le pagine: quelle della sitemap, quelle a cui portano i link, e quelle in `extra`.
 * @param base l'indirizzo del sito, senza barra finale
 */
export async function readSite(
    base: string,
    { extra = [], onProgress }: { extra?: string[]; onProgress?: (read: number, found: number) => void } = {},
): Promise<SitePage[]> {
    const sitemap = await fetch(`${base}/sitemap.xml`, { cache: 'no-cache', signal: AbortSignal.timeout(15_000) })
    if (!sitemap.ok) throw new Error(`sitemap.xml non risponde (${sitemap.status})`)
    const xml = await sitemap.text()
    const listed = new Set([...xml.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g)].map((loc) => sitePath(decode(loc[1]), base)).filter((path) => path !== null))
    if (!listed.size) throw new Error('sitemap.xml è vuota')

    const found = new Set([...listed, ...extra])
    const queue = [...found]
    const pages = new Map<string, SitePage>()
    const worker = async () => {
        for (let path = queue.shift(); path !== undefined; path = queue.shift()) {
            const { html, ...answer } = await visit(base, path)
            const page: SitePage = { path, ...answer, inSitemap: listed.has(path), linkedFrom: [], ...readPage(html, base + encodeURI(path)) }
            pages.set(path, page)
            for (const link of page.linksTo) {
                if (found.has(link)) continue
                found.add(link)
                queue.push(link)
            }
            onProgress?.(pages.size, found.size)
        }
    }
    await Promise.all(Array.from({ length: AT_ONCE }, worker))

    for (const page of pages.values()) for (const link of page.linksTo) pages.get(link)?.linkedFrom.push(page.path)
    return [...found].map((path) => pages.get(path)!)
}

/** Quello che chiede di essere sistemato. */
export function findProblems(pages: SitePage[]) {
    const byPath = new Map(pages.map((page) => [page.path, page]))
    const links: SiteLink[] = pages.flatMap((from) => from.linksTo.map((path) => ({ from, to: byPath.get(path)! })))
    return {
        broken: links.filter(({ to }) => isBroken(to)),
        /** Funzionano, ma allungano la strada: meglio l'indirizzo d'arrivo. */
        detours: links.filter(({ to }) => !isBroken(to) && to.redirectsTo?.startsWith('/')),
        /** Sono nella sitemap, ma nessun'altra pagina della sitemap le linka nel testo. */
        orphans: pages.filter((page) => page.inSitemap && page.path !== '/' && !page.linkedFrom.some((path) => byPath.get(path)!.inSitemap)),
        /** La sitemap le propone a Google, la pagina gli dice di no. */
        hidden: pages.filter((page) => page.inSitemap && (page.noindex || isBroken(page) || page.redirectsTo)),
    }
}
