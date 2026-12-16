// Sleeper Hunter relay v2 — Cloudflare Worker (the free plan is plenty)
// Same relay as TRIPWIRE, plus /fetch so the app can reach Reverb, Discogs and
// GSA Auctions even when they refuse a web page's direct request.
// It holds your eBay keys so they never sit in the web page.
//
// Set these in Worker > Settings > Variables and Secrets:
//   EBAY_CLIENT_ID      eBay "App ID" (production)
//   EBAY_CLIENT_SECRET  eBay "Cert ID" (production)  -> add as a Secret
//   SCAN_KEY            any password you make up; the app sends it
//   ALLOW_ORIGIN        optional, e.g. https://7itb7.github.io
//
// If you already made a TRIPWIRE relay, paste this over its code. Nothing else changes.

let cached = null;

// /fetch only goes to these hosts, so nobody can use your relay for anything else.
const ALLOWED = ['api.reverb.com', 'api.discogs.com', 'api.gsa.gov'];

export default {
  async fetch(req, env) {
    const cors = {
      'Access-Control-Allow-Origin': env.ALLOW_ORIGIN || '*',
      'Access-Control-Allow-Headers': 'x-scan-key',
      'Access-Control-Allow-Methods': 'GET,OPTIONS',
    };
    const json = (obj, status = 200) =>
      new Response(JSON.stringify(obj), { status, headers: { ...cors, 'content-type': 'application/json' } });

    if (req.method === 'OPTIONS') return new Response(null, { headers: cors });
    if (env.SCAN_KEY && req.headers.get('x-scan-key') !== env.SCAN_KEY) return json({ error: 'Wrong access key' }, 401);

    const url = new URL(req.url);
    try {
      if (url.pathname === '/ping') {
        let ebay = 'no eBay keys set';
        if (env.EBAY_CLIENT_ID) { await getToken(env); ebay = 'eBay token OK'; }
        return json({ ok: true, v: 2, msg: 'Relay v2 up, ' + ebay });
      }

      if (url.pathname === '/fetch') {
        const target = new URL(url.searchParams.get('u') || '');
        if (target.protocol !== 'https:' || !ALLOWED.includes(target.hostname)) return json({ error: 'Host not allowed' }, 400);
        const headers = { Accept: 'application/json', 'User-Agent': 'SleeperHunter/2.0' };
        if (target.hostname === 'api.reverb.com') { headers['Accept'] = 'application/hal+json'; headers['Accept-Version'] = '3.0'; }
        const r = await fetch(target, { headers });
        return new Response(await r.text(), { status: r.status, headers: { ...cors, 'content-type': 'application/json' } });
      }

      if (url.pathname !== '/search') return json({ error: 'Not found' }, 404);

      const token = await getToken(env);
      const api = new URL('https://api.ebay.com/buy/browse/v1/item_summary/search');
      for (const k of ['q', 'category_ids', 'sort', 'limit', 'offset', 'filter', 'aspect_filter']) {
        const v = url.searchParams.get(k);
        if (v) api.searchParams.set(k, v);
      }
      const r = await fetch(api, {
        headers: { Authorization: 'Bearer ' + token, 'X-EBAY-C-MARKETPLACE-ID': 'EBAY_US', Accept: 'application/json' },
      });
      if (r.status === 401) cached = null; // token expired early; the next call refreshes it
      return new Response(await r.text(), { status: r.status, headers: { ...cors, 'content-type': 'application/json' } });
    } catch (e) {
      return json({ error: String(e.message || e) }, 500);
    }
  },
};

async function getToken(env) {
  if (cached && cached.exp > Date.now() + 60000) return cached.tok;
  if (!env.EBAY_CLIENT_ID || !env.EBAY_CLIENT_SECRET) throw new Error('EBAY_CLIENT_ID / EBAY_CLIENT_SECRET not set on the Worker');
  const r = await fetch('https://api.ebay.com/identity/v1/oauth2/token', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      Authorization: 'Basic ' + btoa(env.EBAY_CLIENT_ID + ':' + env.EBAY_CLIENT_SECRET),
    },
    body: 'grant_type=client_credentials&scope=' + encodeURIComponent('https://api.ebay.com/oauth/api_scope'),
  });
  const j = await r.json();
  if (!j.access_token) throw new Error('eBay token refused: ' + JSON.stringify(j));
  cached = { tok: j.access_token, exp: Date.now() + j.expires_in * 1000 };
  return cached.tok;
}
