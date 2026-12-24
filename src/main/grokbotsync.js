'use strict';
// Optional copy of the Grok Bot webhook for other stations, kept in the
// private returns-sync Google Drive folder. The payload is encrypted with
// a key that lives beside it in that same folder, so a casual look at the
// JSON is not the URL and key. Nothing here is committed to the repo.

const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const FILE = 'grok-bot-config.json';
const KEYFILE = 'grok-bot-config.key';

function filePath(folder) {
  const dir = String(folder || '').trim();
  return dir ? path.join(dir, FILE) : '';
}

function keyPath(folder) {
  const dir = String(folder || '').trim();
  return dir ? path.join(dir, KEYFILE) : '';
}

function loadKey(folder, create) {
  const kp = keyPath(folder);
  if (!kp) return null;
  try {
    const buf = fs.readFileSync(kp);
    if (buf.length === 32) return buf;
    const b64 = Buffer.from(String(buf).trim(), 'base64');
    if (b64.length === 32) return b64;
  } catch { /* first write */ }
  if (!create) return null;
  const key = crypto.randomBytes(32);
  fs.mkdirSync(path.dirname(kp), { recursive: true });
  fs.writeFileSync(kp, key.toString('base64'), { encoding: 'utf8', mode: 0o600 });
  return key;
}

function encrypt(folder, secrets) {
  const key = loadKey(folder, true);
  if (!key) return null;
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const data = Buffer.concat([cipher.update(JSON.stringify(secrets), 'utf8'), cipher.final()]);
  return {
    v: 1,
    iv: iv.toString('base64'),
    tag: cipher.getAuthTag().toString('base64'),
    data: data.toString('base64'),
  };
}

function decrypt(folder, raw) {
  if (!raw || typeof raw !== 'object') return null;
  if (raw.webhookUrl || raw.webhookKey) {
    return {
      webhookUrl: String(raw.webhookUrl || '').trim(),
      webhookKey: String(raw.webhookKey || '').trim(),
      updatedAt: String(raw.updatedAt || ''),
      station: String(raw.station || ''),
    };
  }
  const key = loadKey(folder, false);
  if (!key || !raw.iv || !raw.tag || !raw.data) return null;
  try {
    const decipher = crypto.createDecipheriv('aes-256-gcm', key, Buffer.from(raw.iv, 'base64'));
    decipher.setAuthTag(Buffer.from(raw.tag, 'base64'));
    const text = Buffer.concat([decipher.update(Buffer.from(raw.data, 'base64')), decipher.final()]).toString('utf8');
    const secrets = JSON.parse(text);
    return {
      webhookUrl: String(secrets.webhookUrl || '').trim(),
      webhookKey: String(secrets.webhookKey || '').trim(),
      updatedAt: String(raw.updatedAt || ''),
      station: String(raw.station || ''),
    };
  } catch {
    return null;
  }
}

function read(folder) {
  const fp = filePath(folder);
  if (!fp) return null;
  try {
    return decrypt(folder, JSON.parse(fs.readFileSync(fp, 'utf8')));
  } catch {
    return null;
  }
}

function write(folder, grokBot, station) {
  const fp = filePath(folder);
  if (!fp) return { ok: false, error: 'returns-sync is off.' };
  const webhookUrl = String((grokBot && grokBot.webhookUrl) || '').trim();
  const webhookKey = String((grokBot && grokBot.webhookKey) || '').trim();
  if (!webhookUrl || !webhookKey) return { ok: false, error: 'Set the webhook URL and key first.' };
  const enc = encrypt(folder, { webhookUrl, webhookKey });
  if (!enc) return { ok: false, error: 'Could not encrypt the Grok Bot settings for Drive.' };
  const body = {
    ...enc,
    updatedAt: new Date().toISOString(),
    station: String(station || '').trim().slice(0, 40),
  };
  try {
    fs.mkdirSync(folder, { recursive: true });
    const tmp = `${fp}.${process.pid}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(body, null, 2), 'utf8');
    try { fs.renameSync(tmp, fp); }
    catch {
      try { fs.unlinkSync(fp); } catch { /* first write */ }
      fs.renameSync(tmp, fp);
    }
    return { ok: true, updatedAt: body.updatedAt };
  } catch (e) {
    return { ok: false, error: e.message || 'Could not write the Drive copy.' };
  }
}

function stamp(folder) {
  const fp = filePath(folder);
  if (!fp) return '';
  try { return String(fs.statSync(fp).mtimeMs); } catch { return ''; }
}

module.exports = { FILE, KEYFILE, read, write, stamp, filePath };
