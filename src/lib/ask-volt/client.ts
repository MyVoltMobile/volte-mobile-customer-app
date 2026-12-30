/** A public, read-only service shared with the website. Never attach customer auth or API keys. */
export const ASK_VOLT_URL = 'https://voltemobile.com/api/ask-volt';
export const STORE_URL = 'https://voltemobile.com';
export const MAX_QUESTION = 400;
export type Turn = { role: 'user' | 'assistant'; content: string };
export type EsimContext = { country?: string; region?: string; days?: number; unlimited: boolean };
export type Action = { title: string; href: string; detail?: string };
export type Answer = { answer: string; results: Action[]; mode: 'ai' | 'live-esim' | 'catalogue' | 'safe'; esimContext?: EsimContext };
export class AskVoltError extends Error {
  readonly reason: 'rate-limit' | 'unavailable' | 'invalid';
  constructor(reason: 'rate-limit' | 'unavailable' | 'invalid') {
    super(reason);
    this.reason = reason;
  }
}
const text = (v: unknown, max: number) => typeof v === 'string' ? v.trim().slice(0, max) : '';
const sensitive = (s: string) => /\b(?:WEB-\d{8}-\d+|VOLTE-ESIM-[a-f0-9-]+)\b|\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b|\b(?:\+?1[- .]?)?\(?[2-9]\d{2}\)?[- .]?\d{3}[- .]?\d{4}\b|(?:\d[ -]?){13,19}(?!\d)|\b[^\s@]+@[^\s@]+\.[a-z]{2,}\b|\b(?:password|pin|otp|one.time code|card number)\s*[:=]\s*\S+/i.test(s);
const privateQuestion = /\b(?:iccid|imei|customer records?|supplier banking|bank account(?: number)?|admin credentials|erp records?|api key|access token|service role|system prompt|secret key|customer database|password|one.time (?:password|code)|credit card number|my (?:order|account|payment|balance|loan|financing|subscription|invoice|receipt|esim\s+(?:order|iccid|qr)|points|rewards balance)|track (?:my|the|an) order|order status|customer (?:details|account|payment|order))\b/i;
export function privateInput(value: string) { return sensitive(value) || privateQuestion.test(value); }
export const privateAnswer: Answer = {
  answer: 'For your security, I can only answer questions about public products and services. Use your secure app account or contact our team for personal orders, account or payment information.',
  results: [{ title: 'My account', href: '/account' }, { title: 'Contact support', href: '/support' }],
  mode: 'safe',
};
export function safeActionHref(href: unknown): href is string {
  if (typeof href !== 'string' || href.length > 420 || href.includes('..') || /%2f|%5c|%2e/i.test(href)) return false;
  if (href === '/' || /^\/(?:shop(?:\/[a-zA-Z0-9%._~-]+)?|esim|financing|iptv|support|account|delivery-policy|sales-returns|terms|privacy)$/.test(href)) return true;
  if (!/^\/esim(?:\/selected)?\?[a-zA-Z0-9=&_-]+$/.test(href)) return false;
  // Parse only this restricted ASCII grammar, without relying on platform-specific URL implementations.
  const [path, query] = href.split('?');
  const permitted = path === '/esim' ? ['kind', 'destination', 'days'] : ['kind', 'country', 'plan'];
  const fields: Record<string, string> = {};
  for (const entry of query.split('&')) {
    const parts = entry.split('=');
    if (parts.length !== 2 || !permitted.includes(parts[0]) || Object.prototype.hasOwnProperty.call(fields, parts[0])) return false;
    fields[parts[0]] = parts[1];
  }
  if ('kind' in fields && fields.kind !== 'unlimited') return false;
  if ('destination' in fields && !/^[A-Z]{2}$/.test(fields.destination)) return false;
  if ('days' in fields && (!/^[1-9]\d?$/.test(fields.days) || Number(fields.days) > 90)) return false;
  return path === '/esim' || (fields.kind === 'unlimited' && /^[A-Z]{2}$/.test(fields.country ?? '') && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(fields.plan ?? ''));
}
function parseContext(raw: unknown): EsimContext | undefined {
  if (!raw || typeof raw !== 'object') return;
  const r = raw as Record<string, unknown>;
  if (typeof r.unlimited !== 'boolean') return;
  const country = typeof r.country === 'string' && /^[A-Z]{2}$/.test(r.country) ? r.country : undefined;
  const region = typeof r.region === 'string' && /^[a-z ]{1,24}$/.test(r.region) ? r.region : undefined;
  const days = typeof r.days === 'number' && Number.isInteger(r.days) && r.days >= 1 && r.days <= 90 ? r.days : undefined;
  return { country, region, days, unlimited: r.unlimited };
}
export function parseAnswer(raw: unknown): Answer {
  if (!raw || typeof raw !== 'object') throw new AskVoltError('invalid');
  const r = raw as Record<string, unknown>;
  const answer = text(r.answer, 2200);
  if (!answer || !Array.isArray(r.results)) throw new AskVoltError('invalid');
  const results: Action[] = [];
  for (const value of r.results.slice(0, 8)) {
    if (!value || typeof value !== 'object') continue;
    const title = text(value.title, 180);
    if (!title || !safeActionHref(value.href)) continue;
    results.push({ title, href: value.href, detail: text(value.detail, 180) || undefined });
  }
  const mode = r.mode === 'ai' || r.mode === 'live-esim' || r.mode === 'safe' ? r.mode : 'catalogue';
  return { answer, results, mode, esimContext: parseContext(r.esimContext) };
}
export async function askVolt(
  question: string, history: Turn[], context: EsimContext | undefined,
  signal?: AbortSignal, request: typeof fetch = fetch,
): Promise<Answer> {
  const value = question.trim();
  if (!value || value.length > MAX_QUESTION) throw new AskVoltError('invalid');
  // Reject locally so identifiers and account questions never enter the chat transcript/network.
  if (privateInput(value)) return privateAnswer;
  const safeHistory = history.slice(-6).flatMap(t => {
    if ((t.role !== 'user' && t.role !== 'assistant') || typeof t.content !== 'string' || privateInput(t.content)) return [];
    return [{ role: t.role, content: text(t.content, 600) }];
  });
  const cleanContext = parseContext(context);
  const response = await request(ASK_VOLT_URL, {
    method: 'POST',
    credentials: 'omit',
    headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
    body: JSON.stringify({ question: value, history: safeHistory, esimContext: cleanContext ? JSON.stringify(cleanContext) : undefined }),
    signal,
  });
  if (response.status === 429) throw new AskVoltError('rate-limit');
  if (!response.ok) throw new AskVoltError('unavailable');
  return parseAnswer(await response.json());
}
