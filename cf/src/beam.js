// Beam Checkout payment links.
// BEAM_MODE: 'mock' (no network, for local tests and the test event), 'playground', or 'live'.
// Secrets (entered by Nath with `wrangler secret put`, never in the repo): BEAM_MERCHANT, BEAM_KEY, BEAM_WEBHOOK_KEY.
// BEAM_UNIT: 'satang' (amount x100) or 'baht'. Beam's charge/transaction APIs report satang; check one
// playground link before going live and set this to match.

const BASE = { live: 'https://api.beamcheckout.com', playground: 'https://playground.api.beamcheckout.com' };

function base(env) {
  return env.BEAM_API || BASE[env.BEAM_MODE] || BASE.playground;
}
const auth = env => 'Basic ' + btoa(`${env.BEAM_MERCHANT}:${env.BEAM_KEY}`);

export async function beamCreate(env, { no, amt, exp, desc, redirect, origin, ev }) {
  if (env.BEAM_MODE === 'mock') return { id: 'mock_' + no, url: `${origin}/mock/pay?ev=${ev}&no=${encodeURIComponent(no)}` };
  if (!env.BEAM_MERCHANT || !env.BEAM_KEY) throw new Error('Beam keys not set');
  const unit = env.BEAM_UNIT === 'baht' ? 1 : 100;
  const r = await fetch(base(env) + '/api/v1/payment-links', {
    method: 'POST',
    headers: { authorization: auth(env), 'content-type': 'application/json' },
    body: JSON.stringify({
      order: { netAmount: amt * unit, currency: 'THB', description: desc, referenceId: no },
      redirectUrl: redirect,
      expiresAt: new Date(exp).toISOString(),
      collectDeliveryAddress: false,
      linkSettings: {
        card: { isEnabled: true }, qrPromptPay: { isEnabled: true },
        eWallets: { isEnabled: true }, mobileBanking: { isEnabled: true },
      },
    }),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || !j.url) throw new Error(`Beam ${r.status} ${JSON.stringify(j).slice(0, 200)}`);
  return { id: j.id, url: j.url };
}

export async function beamGet(env, id) {
  if (env.BEAM_MODE === 'mock') return null; // mock orders are paid with the testPay call
  const r = await fetch(`${base(env)}/api/v1/payment-links/${encodeURIComponent(id)}`, { headers: { authorization: auth(env) } });
  if (!r.ok) throw new Error('Beam ' + r.status);
  return await r.json();
}

// X-Beam-Signature = base64(HMAC-SHA256(raw body, base64-decoded webhook key))
export async function beamVerify(env, raw, sig) {
  if (!env.BEAM_WEBHOOK_KEY || !sig) return false;
  return (await beamSign(env.BEAM_WEBHOOK_KEY, raw)) === sig.trim();
}

export async function beamSign(keyB64, raw) {
  const keyBytes = Uint8Array.from(atob(keyB64), c => c.charCodeAt(0));
  const k = await crypto.subtle.importKey('raw', keyBytes, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const mac = new Uint8Array(await crypto.subtle.sign('HMAC', k, new TextEncoder().encode(raw)));
  return btoa(String.fromCharCode(...mac));
}
