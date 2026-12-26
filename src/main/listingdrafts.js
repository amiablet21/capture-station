'use strict';
// Draft listing files Grok Bot drops in returns-sync/listing-drafts.
// Open file copies the shared Drive folder's copy into this computer's
// cache, then hands it to the OS. The app only ever sees the local
// returns-sync folder; Google Drive for desktop is what fills it.

const fs = require('node:fs');
const path = require('node:path');

let userDataDir = '';

function configure({ userData }) {
  userDataDir = String(userData || '');
}

function cacheRoot() {
  return path.join(userDataDir, 'listing-drafts');
}

function inside(root, fp) {
  const base = path.resolve(root);
  const hit = path.resolve(fp);
  return hit === base || hit.startsWith(base + path.sep);
}

function safeName(name) {
  const base = path.basename(String(name || '').trim());
  if (!base || base === '.' || base === '..') return '';
  return base.slice(0, 180);
}

function draftOf(job) {
  if (!job) return null;
  if (job.draftFile && job.draftFile.name) return job.draftFile;
  const hit = [...(job.messages || [])].reverse().find((m) => m && m.fileName);
  return hit ? { name: hit.fileName, drivePath: hit.drivePath || '', relativePath: '', driveFileId: '' } : null;
}

function candidates(folder, job, draft) {
  const name = safeName(draft && draft.name);
  const jobId = String((job && job.jobId) || '').trim();
  const out = [];
  const add = (fp) => { if (fp) out.push(fp); };
  if (folder && draft) {
    const rel = String(draft.relativePath || '').replace(/\\/g, '/').replace(/^\/+/, '');
    if (rel && !rel.split('/').includes('..')) add(path.join(folder, rel));
    const drive = String(draft.drivePath || '').trim();
    if (drive) {
      if (path.isAbsolute(drive)) {
        if (inside(folder, drive)) add(drive);
      } else if (!drive.split(/[/\\]/).includes('..')) {
        add(path.join(folder, drive));
      }
    }
    if (jobId && name) add(path.join(folder, 'listing-drafts', jobId, name));
    if (name) add(path.join(folder, 'listing-drafts', name));
  }
  return out;
}

function findSource(folder, job) {
  const draft = draftOf(job);
  if (!draft) return { draft: null, source: '' };
  for (const fp of candidates(folder, job, draft)) {
    try {
      if (fs.statSync(fp).isFile() && (!folder || inside(folder, fp) || inside(cacheRoot(), fp))) {
        return { draft, source: fp };
      }
    } catch { /* not synced yet */ }
  }
  return { draft, source: '' };
}

function cachePath(jobId, name) {
  return path.join(cacheRoot(), String(jobId || 'job'), safeName(name));
}

function upToDate(source, dest) {
  try {
    const a = fs.statSync(source);
    const b = fs.statSync(dest);
    return a.size === b.size && Math.abs(a.mtimeMs - b.mtimeMs) < 2000;
  } catch {
    return false;
  }
}

function copyToCache(jobId, source, name) {
  const dest = cachePath(jobId, name);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  if (!upToDate(source, dest)) fs.copyFileSync(source, dest);
  try { fs.utimesSync(dest, fs.statSync(source).atime, fs.statSync(source).mtime); } catch { /* keep copy time */ }
  return dest;
}

function wait(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function resolveLocal(folder, job) {
  const draft = draftOf(job);
  if (!draft || !safeName(draft.name)) return { ok: false, error: 'This job has no draft file yet.' };
  const cached = cachePath(job.jobId, draft.name);
  for (const delay of [0, 400, 1200, 2500]) {
    if (delay) await wait(delay);
    const hit = findSource(folder, job);
    if (hit.source) {
      const dest = copyToCache(job.jobId, hit.source, draft.name);
      return { ok: true, path: dest, name: draft.name };
    }
    try {
      if (fs.statSync(cached).isFile()) return { ok: true, path: cached, name: draft.name };
    } catch { /* no cache yet */ }
  }
  return { ok: false, error: 'The draft is not in the returns-sync folder yet. Wait for Google Drive to finish syncing.' };
}

module.exports = { configure, draftOf, resolveLocal, cachePath, cacheRoot };
