import type { ContactFormData } from '@/lib/contact-schema';
import { escapeHtml } from '@/lib/escape-html';
import { cleanName } from '@/lib/client-email';

// L'email "New Wedding Enquiry" ad Alex. Sotto il riassunto la legge l'AIOS, che crea la lead:
// - ogni riga resta <p><strong>Etichetta:</strong> valore</p>, senza style né altri tag;
// - <h3>Vision / Story:</h3> e <strong>TRACKING DATA</strong> non cambiano;
// - una riga nuova va prima di "Vision / Story" o dopo "Submitted at", con un'etichetta nuova;
// - il riassunto in alto non usa mai <p><strong>: di due etichette uguali l'AIOS legge la prima.
// L'aspetto delle righe sta nel <style> in testa: chi lo toglie vede l'email di prima.

export interface OwnerEmailContext {
  city: string;
  region: string;
  country: string;
  /** Nome IANA del fuso, da x-vercel-ip-timezone. */
  timeZone: string | null;
  device: string;
  browserLang: string;
  /** Falso se il conteggio degli invii non ha risposto o è spento. */
  rateLimitChecked: boolean;
  now: Date;
}

const HOME_TIME_ZONE = 'Europe/Rome';
const DAY_MS = 86_400_000;

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const MONTH =
  '(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\\.?';
const WEEKDAY = '(?:(?:mon|tues?|wed(?:nes)?|thu(?:rs)?|fri|sat(?:ur)?|sun)(?:day)?,?\\s+)?';
const DAY_FIRST = new RegExp(`^${WEEKDAY}(\\d{1,2})(?:st|nd|rd|th)?\\s+(?:of\\s+)?${MONTH},?\\s+(\\d{4})$`, 'i');
const MONTH_FIRST = new RegExp(`^${WEEKDAY}${MONTH}\\s+(\\d{1,2})(?:st|nd|rd|th)?,?\\s+(\\d{4})$`, 'i');

// Solo un giorno preciso. "June 2028", "June 14" e "06/07/2028" (giugno o luglio?) danno null:
// in quel caso si mostra quello che ha scritto la coppia.
function parseWeddingDate(value: string): Date | null {
  const text = value.replace(/\s+/g, ' ').trim();
  let day = 0, month = 0, year = 0;
  let match: RegExpMatchArray | null;

  if ((match = text.match(DAY_FIRST))) {
    [day, month, year] = [Number(match[1]), MONTHS.indexOf(match[2].slice(0, 3).toLowerCase()) + 1, Number(match[3])];
  } else if ((match = text.match(MONTH_FIRST))) {
    [day, month, year] = [Number(match[2]), MONTHS.indexOf(match[1].slice(0, 3).toLowerCase()) + 1, Number(match[3])];
  } else if ((match = text.match(/^(\d{4})-(\d{2})-(\d{2})$/))) {
    [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])];
  } else if ((match = text.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/))) {
    const [a, b] = [Number(match[1]), Number(match[2])];
    if (a <= 12 && b <= 12 && a !== b) return null;
    [day, month] = b > 12 ? [b, a] : [a, b];
    year = Number(match[3]);
  } else {
    return null;
  }

  const date = new Date(Date.UTC(year, month - 1, day));
  const exists = date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
  return exists ? date : null;
}

function describeWeddingDate(value: string, now: Date): string {
  const date = parseWeddingDate(value);
  if (!date) return value;
  const label = date.toLocaleDateString('it-IT', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC',
  });
  // "Oggi" è quello di Alex, non quello del server
  const today = new Date(`${now.toLocaleDateString('en-CA', { timeZone: HOME_TIME_ZONE })}T00:00:00Z`);
  const days = Math.round((date.getTime() - today.getTime()) / DAY_MS);
  if (days < 0) return `${label} · data già passata`;
  if (days === 0) return `${label} · oggi`;
  return `${label} · ${days === 1 ? 'domani' : `fra ${days} giorni`}`;
}

function minutesFromUtc(timeZone: string, now: Date): number {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone, hourCycle: 'h23',
    year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric',
  }).formatToParts(now);
  const get = (type: string) => Number(parts.find((part) => part.type === type)?.value);
  const local = Date.UTC(get('year'), get('month') - 1, get('day'), get('hour'), get('minute'));
  return Math.round((local - now.getTime()) / 60_000);
}

function describeTimeDifference(timeZone: string | null, now: Date): string {
  if (!timeZone) return '';
  try {
    const diff = minutesFromUtc(timeZone, now) - minutesFromUtc(HOME_TIME_ZONE, now);
    if (diff === 0) return 'stessa ora tua';
    const hours = Math.floor(Math.abs(diff) / 60);
    const minutes = Math.abs(diff) % 60;
    const amount = [hours && (hours === 1 ? '1 ora' : `${hours} ore`), minutes && `${minutes} minuti`]
      .filter(Boolean)
      .join(' e ');
    return `${amount} ${diff < 0 ? 'indietro' : 'avanti'} rispetto a te`;
  } catch {
    // Fuso sconosciuto: la riga resta senza differenza
    return '';
  }
}

// Solo il percorso: l'indirizzo intero resta in "Submitted from", la campagna ha la sua riga.
function describePage(pageUrl: string): string {
  try {
    const { pathname } = new URL(pageUrl);
    return pathname === '/' ? 'Home' : pathname;
  } catch {
    return '';
  }
}

// La campagna si legge dall'indirizzo della pagina del modulo, già in "Submitted from".
function describeCampaign(pageUrl: string): string {
  let params: URLSearchParams;
  try {
    params = new URL(pageUrl).searchParams;
  } catch {
    return '';
  }
  const utm = ['utm_source', 'utm_medium', 'utm_campaign'].map((key) => params.get(key)?.trim()).filter(Boolean);
  if (utm.length) return utm.join(' / ');
  if (['gclid', 'gbraid', 'wbraid'].some((key) => params.has(key))) return 'Google Ads';
  // fbclid c'è anche sui link normali, non solo sugli annunci
  if (params.has('fbclid')) return 'Facebook or Instagram link';
  return '';
}

function contactLinks(data: ContactFormData): [string, string][] {
  const links: [string, string][] = [
    [`mailto:${encodeURIComponent(data.email).replace('%40', '@')}`, 'Email'],
  ];

  // "+44 (0)7700…": lo zero tra parentesi non si compone con il prefisso
  const phone = data.phone.replace(/\(0\)/g, '').trim();
  const digits = phone.replace(/\D/g, '');
  const international = /^(\+|00)/.test(phone);
  const number = phone.startsWith('00') ? digits.slice(2) : digits;
  if (number.length >= 6 && number.length <= 15) {
    if (international) links.push([`https://wa.me/${number}`, 'WhatsApp']);
    links.push([`tel:${international ? '+' : ''}${number}`, 'Chiama']);
  }

  const handle = data.instagram
    .replace(/^(https?:\/\/)?(www\.)?instagram\.com\//i, '')
    .replace(/[/?].*$/, '')
    .replace(/^@/, '');
  if (/^[a-z0-9._]{1,30}$/i.test(handle) && !/^(no|none|na)$/i.test(handle)) {
    links.push([`https://www.instagram.com/${handle}`, 'Instagram']);
  }
  return links;
}

const known = (value: string) => (value && value !== 'Unknown' ? value : '');

export function ownerEmail(data: ContactFormData, context: OwnerEmailContext) {
  const { city, region, country, now } = context;
  const name = cleanName(data.name) ?? data.name;
  const partner = cleanName(data.partnerName);

  const timestamp = now.toLocaleString('en-GB', {
    timeZone: HOME_TIME_ZONE,
    day: '2-digit', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit', timeZoneName: 'short',
  });

  const place = [known(city), known(country)].filter(Boolean).join(', ');
  const summary: [string, string][] = [
    [data.serviceType === 'Proposal' ? 'Proposta' : 'Matrimonio', describeWeddingDate(data.weddingDate, now)],
    ['Dove', data.location || 'non indicato'],
    ['Scrivono da', [place, describeTimeDifference(context.timeZone, now)].filter(Boolean).join(' · ')],
    ['Pagina del modulo', describePage(data.pageUrl)],
    ['Come ti hanno trovato', data.howFound],
  ];
  const summaryRows = summary
    .filter(([, value]) => value)
    .map(([label, value]) => `<div style="margin:0 0 10px;"><span style="color:#7a6c56;">${label}</span><br>${escapeHtml(value)}</div>`)
    .join('\n');
  const buttons = contactLinks(data)
    .map(([href, label]) => `<a href="${escapeHtml(href)}" style="display:inline-block;margin:0 8px 8px 0;padding:11px 18px;border:1px solid #1e1d1b;color:#1e1d1b;text-decoration:none;font-size:15px;line-height:1.2;">${label}</a>`)
    .join('');
  const campaign = describeCampaign(data.pageUrl);

  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="color-scheme" content="light only">
<style>.dati p{margin:0 0 6px}.dati h2{display:none}.dati h3{margin:14px 0 6px}.dati br{display:none}</style></head>
<body style="margin:0;padding:0;background:#ffffff;">
<div style="max-width:600px;padding:16px 0;font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;word-break:break-word;overflow-wrap:anywhere;">
<div style="font-size:16px;line-height:1.45;color:#1e1d1b;padding:0 0 14px;border-bottom:1px solid #dedbd6;margin:0 0 18px;">
<div style="font-size:24px;line-height:1.25;margin:0 0 14px;">${escapeHtml(partner ? `${name} & ${partner}` : name)}</div>
${summaryRows}
<div style="margin:16px 0 0;">${buttons}</div>
</div>
<div class="dati" style="font-size:14px;line-height:1.5;color:#3a3835;">
      <h2>New Wedding Enquiry</h2>
      ${data.serviceType ? `<p><strong>Service Type:</strong> ${escapeHtml(data.serviceType)}</p>` : ''}
      <p><strong>Name:</strong> ${escapeHtml(data.name)}</p>
      <p><strong>Partner's Name:</strong> ${escapeHtml(partner ? data.partnerName : 'Not provided')}</p>
      <p><strong>Email:</strong> ${escapeHtml(data.email)}</p>
      <p><strong>Phone:</strong> ${escapeHtml(data.phone || 'Not provided')}</p>
      <p><strong>Wedding Date:</strong> ${escapeHtml(data.weddingDate || 'Not provided')}</p>
      <p><strong>Location/Venue:</strong> ${escapeHtml(data.location || 'Not provided')}</p>
      <p><strong>Instagram:</strong> ${escapeHtml(data.instagram || 'Not provided')}</p>
      <p><strong>Partner's Instagram:</strong> ${escapeHtml(data.partnerInstagram || 'Not provided')}</p>
      <p><strong>Planner:</strong> ${escapeHtml(data.planner || 'Not provided')}</p>
      ${data.howFound ? `<p><strong>How they found you:</strong> ${escapeHtml(data.howFound)}</p>` : ''}
      <br/>
      <h3>Vision / Story:</h3>
      <p style="white-space: pre-wrap;">${escapeHtml(data.vision || 'No details provided.')}</p>
      <br/>
      <p>────────────────────────</p>
      <p><strong>TRACKING DATA</strong></p>
      <p>────────────────────────</p>
      <p><strong>Client location:</strong> ${escapeHtml(`${city}, ${region}, ${country}`)}</p>
      <p><strong>Submitted from:</strong> ${escapeHtml(data.pageUrl || 'unknown')}</p>
      <p><strong>Came from:</strong> ${escapeHtml(data.referrer || 'unknown')}</p>
      <p><strong>Device:</strong> ${escapeHtml(context.device)}</p>
      <p><strong>Browser language:</strong> ${escapeHtml(context.browserLang || 'unknown')}</p>
      <p><strong>Time on page before submitting:</strong> ${Number(data.timeOnPage) || 0} seconds</p>
      <p><strong>Submitted at:</strong> ${timestamp}</p>
      ${campaign ? `<p><strong>Campaign:</strong> ${escapeHtml(campaign)}</p>` : ''}
      <p><strong>Security:</strong> Turnstile ✓ · Honeypot ✓ · ${context.rateLimitChecked ? 'Rate limit ✓' : 'Rate limit not checked'} · Zod ✓ · CSRF ✓</p>
</div>
</div>
</body></html>`;

  return {
    subject: `New Wedding Enquiry — ${data.name} & ${partner ? data.partnerName : 'Partner'} · ${data.location || 'Unknown Location'}`,
    html,
    timestamp,
  };
}
