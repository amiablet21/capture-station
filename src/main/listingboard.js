'use strict';
// Pricing › Listings queue. The shared copy is listing-board.json in the
// returns-sync folder (Google Drive). This computer also keeps a local copy
// so the Queue still works when the folder is off. Jobs merge by jobId;
// the newer updatedAt wins. Grok Bot writes progress into the same file.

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
  })).filter((s) => s.sku) : [];
  const step = Math.max(0, Math.min(6, Math.round(Number(raw.step) || 0)));
  return {
    jobId,
    marketplace,
    title: String(raw.title || '').trim() || defaultTitle(marketplace, skus),
    status,
    step,
    steps: 6,
    statusText: String(raw.statusText || '').trim(),
    question: String(raw.question || '').trim(),
    skus,
    station: String(raw.station || '').trim(),
    requestedAt: String(raw.requestedAt || raw.updatedAt || nowIso()),
    updatedAt: String(raw.updatedAt || raw.requestedAt || nowIso()),
  };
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

function mergeJobs(lists) {
  const by = new Map();
  for (const list of lists) {
    for (const job of list) {
      const was = by.get(job.jobId);
      if (!was || String(job.updatedAt) >= String(was.updatedAt)) by.set(job.jobId, job);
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
  return upsert(folder, { ...was, ...fields, jobId, updatedAt: nowIso() });
}

module.exports = {
  configure, read, upsert, patch, cleanJob, mergeJobs, defaultTitle, ACTIVE, FILE,
};
