'use strict';
// Pricing › Listings queue. The shared copy is listing-board.json in the
// returns-sync folder (Google Drive). This computer also keeps a local copy
// so the Queue still works when the folder is off. Jobs merge by jobId;
// the newer updatedAt wins, and chat messages from both copies are kept.
// Grok Bot writes progress into the same file.

const fs = require('node:fs');
const path = require('node:path');

const STATUSES = new Set(['working', 'needs_review', 'in_review', 'done', 'error']);
const ACTIVE = new Set(['working', 'needs_review']);
const FILE = 'listing-board.json';

let userDataDir = '';

function configure({ userData }) {
  userDataDir = String(userData || '');
}

function localPath() {
  return path.join(userDataDir, FILE);
}

function sharedPath(folder) {
  const dir = String(folder || '').trim();
  return dir ? path.join(dir, FILE) : '';
}

function nowIso() {
  return new Date().toISOString();
}

function cleanMsg(raw, i) {
  if (!raw || typeof raw !== 'object') return null;
  const role = raw.role === 'user' ? 'user' : 'bot';
  const text = String(raw.text || '').trim().slice(0, 4000);
  const fileName = path.basename(String(raw.fileName || '').trim()).slice(0, 180);
  if (!text && !fileName) return null;
  return {
    id: String(raw.id || `m${i}`).trim().slice(0, 80) || `m${i}`,
    role,
    text,
    at: String(raw.at || '').trim() || nowIso(),
    station: String(raw.station || '').trim().slice(0, 40),
    fileName,
    drivePath: String(raw.drivePath || '').trim().slice(0, 400),
  };
}

function cleanDraft(raw) {
  if (!raw) return null;
  if (typeof raw === 'string') {
    const name = path.basename(raw.trim());
    return name ? { name, driveFileId: '', drivePath: '', relativePath: '' } : null;
  }
  if (typeof raw !== 'object') return null;
  const name = path.basename(String(raw.name || raw.fileName || '').trim());
  if (!name) return null;
  return {
    name,
    driveFileId: String(raw.driveFileId || '').trim().slice(0, 120),
    drivePath: String(raw.drivePath || '').trim().slice(0, 400),
    relativePath: String(raw.relativePath || '').trim().slice(0, 400),
  };
}

// the same words, whatever the quotes, stars and spaces around them
function plain(t) {
  return String(t || '').replace(/[^a-z0-9$.%]+/gi, ' ').trim().toLowerCase();
}

const isSyn = (m) => String(m.id).startsWith('syn-');

// what an older job, or a bot that writes only `question`, has not said in messages
function synthMessages(job) {
  const at = job.updatedAt || job.requestedAt || nowIso();
  const has = (text) => job.messages.some((m) => plain(m.text) === plain(text));
  const add = (id, role, text) => ({ id, role, text, at, station: role === 'user' ? job.station || '' : '', fileName: '', drivePath: '' });
  const out = [];
  if (!job.messages.length && job.statusText && job.statusText !== job.question && !/^(Grok Bot is checking|Sent to Grok Bot)/.test(job.statusText)) out.push(add(`syn-status-${job.jobId}`, 'bot', job.statusText));
  // only while it is asked: once answered it would come after the answer
  if (job.question && !job.waiting && (job.status === 'needs_review' || !job.messages.length) && !has(job.question)) out.push(add(`syn-q-${job.jobId}-${plain(job.question).length}-${at}`, 'bot', job.question));
  if (job.lastReply && !job.messages.length) out.push(add(`syn-reply-${job.jobId}`, 'user', job.lastReply));
  return out;
}

// one message in both copies of the file, or once with its file and once without
function sameTalk(a, b) {
  if (a.role !== b.role || plain(a.text) !== plain(b.text)) return false;
  if (a.fileName && b.fileName && a.fileName !== b.fileName) return false;
  return isSyn(a) || isSyn(b) || Math.abs(Date.parse(a.at) - Date.parse(b.at)) < 60000;
}

function mergeMessages(a, b) {
  const out = [];
  for (const m of [...(a || []), ...(b || [])]) {
    if (!m) continue;
    const byId = out.findIndex((x) => x.id && m.id && x.id === m.id);
    if (byId >= 0) { out[byId] = isSyn(m) ? { ...m, at: out[byId].at } : m; continue; }
    const twin = out.findIndex((x) => sameTalk(x, m));
    if (twin >= 0) {
      const was = out[twin], keep = isSyn(was) && !isSyn(m) ? m : was, other = keep === m ? was : m;
      out[twin] = { ...keep, fileName: keep.fileName || other.fileName || '', drivePath: keep.drivePath || other.drivePath || '' };
      continue;
    }
    out.push(m);
  }
  return out.sort((x, y) => String(x.at).localeCompare(String(y.at)));
}

// questions Grok Bot sends one by one, each with its answers: [{ text, options }]
function cleanQuestions(raw) {
  return (Array.isArray(raw) ? raw : []).map((q) => ({
    text: String((q && q.text) || (typeof q === 'string' ? q : '')).trim().slice(0, 400),
    options: (q && Array.isArray(q.options) ? q.options : []).map((o) => String(o || '').trim().slice(0, 60)).filter(Boolean).slice(0, 4),
  })).filter((q) => q.text).slice(0, 8);
}

function cleanJob(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const jobId = String(raw.jobId || '').trim();
  if (!jobId) return null;
  const status = STATUSES.has(raw.status) ? raw.status : 'working';
  const marketplace = ['walmart', 'ebay', 'temu'].includes(raw.marketplace) ? raw.marketplace : 'ebay';
  const skus = Array.isArray(raw.skus) ? raw.skus.map((s) => ({
    sku: String((s && s.sku) || s || '').trim(),
    stock: Number(s && s.stock) || 0,
    cost: Number(s && s.cost) || 0,
    ...(Number(s && s.suggestedPrice) > 0 ? { suggestedPrice: Number(s.suggestedPrice) } : {}),
  })).filter((s) => s.sku) : [];
  const step = Math.max(0, Math.min(6, Math.round(Number(raw.step) || 0)));
  const job = {
    jobId,
    marketplace,
    title: String(raw.title || '').trim() || defaultTitle(marketplace, skus),
    detail: String(raw.detail || raw.productTitle || raw.product || '').trim().slice(0, 200),
    status,
    step,
    steps: 6,
    statusText: String(raw.statusText || '').trim(),
    question: String(raw.question || '').trim(),
    questions: cleanQuestions(raw.questions),
    lastReply: String(raw.lastReply || '').trim().slice(0, 2000),
    waiting: !!raw.waiting,
    skus,
    station: String(raw.station || '').trim(),
    requestedAt: String(raw.requestedAt || raw.updatedAt || nowIso()),
    updatedAt: String(raw.updatedAt || raw.requestedAt || nowIso()),
    draftFile: cleanDraft(raw.draftFile),
    messages: Array.isArray(raw.messages) ? raw.messages.map(cleanMsg).filter(Boolean) : [],
  };
  job.messages = mergeMessages(job.messages, synthMessages(job));
  if (!job.draftFile) {
    const hit = [...job.messages].reverse().find((m) => m.fileName);
    if (hit) job.draftFile = cleanDraft({ name: hit.fileName, drivePath: hit.drivePath });
  }
  return job;
}

function defaultTitle(marketplace, skus) {
  const mk = { walmart: 'Walmart', ebay: 'eBay', temu: 'Temu' }[marketplace] || marketplace;
  if (!skus.length) return mk;
  if (skus.length === 1) return `${mk} ${skus[0].sku}`;
  return `${mk} ${skus[0].sku} + ${skus.length - 1}`;
}

function readFile(fp) {
  if (!fp) return [];
  try {
    const raw = JSON.parse(fs.readFileSync(fp, 'utf8'));
    const list = Array.isArray(raw) ? raw : (raw && Array.isArray(raw.jobs) ? raw.jobs : []);
    return list.map(cleanJob).filter(Boolean);
  } catch {
    return [];
  }
}

function writeFile(fp, jobs) {
  if (!fp) return false;
  const body = JSON.stringify({ jobs, updatedAt: nowIso() }, null, 2);
  try {
    fs.mkdirSync(path.dirname(fp), { recursive: true });
    const tmp = `${fp}.${process.pid}.tmp`;
    fs.writeFileSync(tmp, body, 'utf8');
    try {
      fs.renameSync(tmp, fp);
    } catch {
      // Windows cannot rename over a file that is already there
      try { fs.unlinkSync(fp); } catch { /* first write */ }
      try { fs.renameSync(tmp, fp); }
      catch {
        fs.writeFileSync(fp, body, 'utf8');
        try { fs.unlinkSync(tmp); } catch { /* leftover tmp */ }
      }
    }
    return true;
  } catch {
    try { fs.writeFileSync(fp, body, 'utf8'); return true; }
    catch { return false; }
  }
}

function mergeOne(was, job) {
  const newer = !was || String(job.updatedAt) >= String(was.updatedAt) ? job : was;
  const older = newer === job ? was : job;
  if (!older) return newer;
  return {
    ...newer,
    messages: mergeMessages(older.messages, newer.messages),
    draftFile: newer.draftFile || older.draftFile,
    detail: newer.detail || older.detail,
    lastReply: newer.lastReply || older.lastReply,
    question: newer.question || older.question,
  };
}

function mergeJobs(lists) {
  const by = new Map();
  for (const list of lists) {
    for (const job of list) {
      by.set(job.jobId, mergeOne(by.get(job.jobId), job));
    }
  }
  return [...by.values()].sort((a, b) => {
    const ar = a.status === 'needs_review' ? 0 : 1;
    const br = b.status === 'needs_review' ? 0 : 1;
    if (ar !== br) return ar - br;
    return String(b.updatedAt).localeCompare(String(a.updatedAt));
  });
}

function read(folder) {
  const jobs = mergeJobs([readFile(localPath()), readFile(sharedPath(folder))]);
  return { ok: true, jobs, active: jobs.filter((j) => ACTIVE.has(j.status)).length };
}

function persist(folder, jobs) {
  const clean = jobs.map(cleanJob).filter(Boolean);
  writeFile(localPath(), clean);
  const shared = sharedPath(folder);
  if (shared) writeFile(shared, clean);
  return clean;
}

function upsert(folder, job) {
  const next = cleanJob(job);
  if (!next) return { ok: false, error: 'That listing job is missing an id.' };
  const cur = read(folder).jobs.filter((j) => j.jobId !== next.jobId);
  const jobs = persist(folder, [next, ...cur]);
  return { ok: true, job: next, jobs, active: jobs.filter((j) => ACTIVE.has(j.status)).length };
}

function patch(folder, jobId, fields) {
  const cur = read(folder).jobs;
  const was = cur.find((j) => j.jobId === jobId);
  if (!was) return { ok: false, error: 'That listing job is gone.' };
  const next = { ...was, ...fields, jobId, updatedAt: nowIso() };
  if (fields && Array.isArray(fields.messages)) next.messages = mergeMessages(was.messages, fields.messages);
  else if (was.messages) next.messages = was.messages;
  return upsert(folder, next);
}

function addMessage(folder, jobId, msg) {
  const cur = read(folder).jobs;
  const was = cur.find((j) => j.jobId === jobId);
  if (!was) return { ok: false, error: 'That listing job is gone.' };
  const nextMsg = cleanMsg(msg, (was.messages || []).length);
  if (!nextMsg) return { ok: false, error: 'That message is empty.' };
  return patch(folder, jobId, {
    messages: [...(was.messages || []), nextMsg],
    lastReply: nextMsg.role === 'user' ? nextMsg.text : was.lastReply,
  });
}

module.exports = {
  configure, read, upsert, patch, addMessage, cleanJob, mergeJobs, mergeMessages, defaultTitle, ACTIVE, FILE,
};
