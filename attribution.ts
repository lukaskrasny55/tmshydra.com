// First-touch attribution for leads (forms, bookings, calls).
//
// On the first page of a visit we remember where the visitor came from (UTM
// tags, Google Ads click id, referrer, landing page) in sessionStorage — it is
// cleared when the tab closes, nothing is written to cookies, and it is only
// ever sent to our own server together with a form the visitor submits on
// purpose. That lets the owner see "this inquiry came from Google Ads /
// campaign X / page Y" instead of just "web".

export interface Attribution {
  channel: string; // google_ads | google_organic | other_organic | facebook | instagram | referral | other | direct
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
  utm_term?: string;
  gclid?: string;
  landing_page?: string;
  referrer?: string;
}

const KEY = 'tms_attribution_v1';
const MAX = 120;

const clip = (v: string | null | undefined): string | undefined => {
  if (!v) return undefined;
  const t = v.trim();
  return t ? t.slice(0, MAX) : undefined;
};

function detectChannel(a: Omit<Attribution, 'channel'>): string {
  const medium = (a.utm_medium || '').toLowerCase();
  const source = (a.utm_source || '').toLowerCase();
  const ref = (a.referrer || '').toLowerCase();

  if (a.gclid || /^(cpc|ppc|paid|paidsearch)$/.test(medium)) return 'google_ads';
  if (/facebook|fb\b|^m\.facebook|l\.facebook/.test(source) || /facebook\.com/.test(ref)) return 'facebook';
  if (/instagram/.test(source) || /instagram\.com/.test(ref)) return 'instagram';
  if (/google\./.test(ref)) return 'google_organic';
  if (/bing\.|seznam\.|duckduckgo\.|ecosia\.|yahoo\./.test(ref)) return 'other_organic';
  if (ref) return 'referral';
  // Tagged link from somewhere we don't recognise (newsletter, QR code, ...).
  if (source || medium || a.utm_campaign) return 'other';
  return 'direct';
}

/** Call once per page view; only the first touch of the visit is stored. */
export function captureAttribution(): void {
  if (typeof window === 'undefined') return;
  try {
    if (window.sessionStorage.getItem(KEY)) return;

    const params = new URLSearchParams(window.location.search);
    let referrerHost: string | undefined;
    if (document.referrer) {
      try {
        const u = new URL(document.referrer);
        if (u.host !== window.location.host) referrerHost = u.host;
      } catch {
        // ignore malformed referrer
      }
    }

    const base = {
      utm_source: clip(params.get('utm_source')),
      utm_medium: clip(params.get('utm_medium')),
      utm_campaign: clip(params.get('utm_campaign')),
      utm_term: clip(params.get('utm_term')),
      gclid: clip(params.get('gclid')),
      landing_page: clip(window.location.pathname),
      referrer: clip(referrerHost),
    };
    const data: Attribution = { channel: detectChannel(base), ...base };
    window.sessionStorage.setItem(KEY, JSON.stringify(data));
  } catch {
    // storage blocked: attribution is best-effort only
  }
}

export function getAttribution(): Attribution | undefined {
  if (typeof window === 'undefined') return undefined;
  try {
    const raw = window.sessionStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as Attribution) : undefined;
  } catch {
    return undefined;
  }
}
