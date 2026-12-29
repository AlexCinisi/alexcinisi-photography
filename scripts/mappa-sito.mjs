#!/usr/bin/env node
/**
 * Controlla i link nel testo delle pagine, su tutto il sito.
 *
 *   npm run mappa:sito                            il sito online, dopo un push
 *   npm run mappa:sito -- http://localhost:3000   il sito acceso su questo Mac
 *
 * È la stessa lettura della voce «Mappa» nello Studio: qui serve a terminale, senza accesso.
 * Non scrive file. Esce con 1 se un link porta a un errore o la sitemap propone una pagina che non va.
 */

import { findProblems, readSite } from '../src/sanity/site-map/read-site.ts'

const base = (process.argv[2] ?? 'https://alexcinisiphotography.com').replace(/\/+$/, '')
const pages = await readSite(base)
const { broken, detours, orphans, hidden } = findProblems(pages)

const list = (title, rows) => console.log(`${rows.length ? '✖' : '✔'} ${title}: ${rows.length || 'nessuno'}${rows.map((row) => `\n    ${row}`).join('')}`)
const answer = (page) => (page.status ? `errore ${page.status}` : 'non risponde')

console.log(`${base}: ${pages.filter((page) => page.inSitemap).length} pagine nella sitemap, ${pages.length} lette\n`)
list('Link rotti', broken.map(({ from, to }) => `${from.path} → ${to.path} (${answer(to)})`))
list('Pagine nella sitemap che non vanno', hidden.map((page) => `${page.path} (${page.noindex ? 'noindex' : page.redirectsTo ? `rimanda a ${page.redirectsTo}` : answer(page)})`))
list('Link che passano da un rimando', detours.map(({ from, to }) => `${from.path} → ${to.path} → ${to.redirectsTo}`))
list('Pagine che nessun\'altra linka nel testo', orphans.map((page) => page.path))
process.exitCode = broken.length || hidden.length ? 1 : 0
