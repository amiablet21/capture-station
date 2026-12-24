'use strict';
// POSTs listing requests and replies to the Grok Bot webhook saved in
// Settings. The URL and key live only in this computer's config; nothing
// here is committed.

function text(v, n) {
  return String(v || '').trim().slice(0, n);
}

function missing(cfg) {
  const url = text(cfg && cfg.webhookUrl, 500);
  const key = text(cfg && cfg.webhookKey, 500);
  if (!url || !key) return 'Set the Grok Bot webhook URL and key in Settings › Grok Bot.';
  if (!/^https:\/\//i.test(url) && !/^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?(\/|$)/i.test(url)) {
    return 'The Grok Bot webhook URL must start with https:// (Settings › Grok Bot).';
  }
  return '';
}

async function post(cfg, body) {
  const why = missing(cfg);
  if (why) return { ok: false, error: why, needSettings: true };
  const url = text(cfg.webhookUrl, 500);
  const key = text(cfg.webhookKey, 500);
  let res;
  try {
    res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(20000),
    });
  } catch (e) {
    return { ok: false, error: e.name === 'TimeoutError' ? 'Grok Bot did not answer.' : 'Grok Bot could not be reached.' };
  }
  if (!res.ok) return { ok: false, error: `Grok Bot answered ${res.status}.`, status: res.status };
  return { ok: true, status: res.status };
}

function pingBody(station) {
  return { type: 'ping', station: text(station, 40), sentAt: new Date().toISOString() };
}

function listBody({ jobId, marketplace, station, skus }) {
  return {
    type: 'list_request',
    jobId,
    marketplace,
    station: text(station, 40),
    requestedAt: new Date().toISOString(),
    skus: (skus || []).map((s) => ({
      sku: String(s.sku || '').trim(),
      stock: Number(s.stock) || 0,
      cost: Number(s.cost) || 0,
    })),
  };
}

function replyBody({ jobId, action, message, station }) {
  return {
    type: 'reply',
    jobId,
    action: action === 'approve' ? 'approve' : 'reply',
    message: text(message, 2000) || (action === 'approve' ? 'Approved' : ''),
    station: text(station, 40),
    repliedAt: new Date().toISOString(),
  };
}

module.exports = { missing, post, pingBody, listBody, replyBody };
