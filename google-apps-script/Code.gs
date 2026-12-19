/**
 * COMCAMP 25TH — Staff Nickname Badge System (Google Apps Script Backend)
 * Attach this script inside Google Sheet: สำรองรายชื่อ
 * Sheet ID: 1-2urxOVc8cmqx1xmbFyXKDS6PuL9nw4af94UEhnY3Mg
 * Source (read-only via IMPORTRANGE): สตาฟงานComcamp (1yIXWLoIy_5EwNcF-A3NyvSzFnGt34wZkm17lZfsQBVU)
 *
 * Step 1: In สำรองรายชื่อ -> tab "ชีต1", cell A1 put:
 *   =IMPORTRANGE("1yIXWLoIy_5EwNcF-A3NyvSzFnGt34wZkm17lZfsQBVU", "ชีต1!B8:N80")
 *   Then click "Allow access" once.
 *
 * Step 2: Extensions -> Apps Script -> paste this file -> Deploy -> New deployment -> Web app
 *   Execute as: Me
 *   Who has access: Anyone
 *
 * Step 3: Copy the Web App URL into D:\Staff-CustomName\.env as:
 *   VITE_APPS_SCRIPT_URL=https://script.google.com/macros/s/XXXX/exec
 */

const SOURCE_SHEET_NAME = 'ชีต1';
const DB_STAFF_TAB = 'WebDB_Staff';
const DB_CONFIG_TAB = 'WebDB_Config';
const DEFAULT_PIN = 'comcamp25';
const DEFAULT_CAMP_DATE = '5–7 กุมภาพันธ์ 2570';

const ROLE_ALIASES = {
  'TA': 'TA',
  'สถานที่': 'สถานที่',
  'สันทนาการ': 'สันทนาการ',
  'ประสานงาน': 'ประสานงาน',
  'ทะเบียน': 'ลงทะเบียน',
  'ลงทะเบียน': 'ลงทะเบียน',
  'สวัสดิการ': 'สวัสดิการ',
  'STUDIO': 'STUDIO',
  'Studio': 'STUDIO',
  'studio': 'STUDIO'
};

function cleanStr_(val) {
  return String(val == null ? '' : val).replace(/\s+/g, ' ').trim();
}

function cleanId_(val) {
  const s = cleanStr_(val);
  if (!s) return '';
  if (/e/i.test(s) || /\.0$/.test(s)) {
    const n = Number(s);
    if (!isNaN(n)) return String(Math.round(n));
  }
  return s;
}

function cleanYear_(val) {
  const s = cleanStr_(val);
  if (!s) return '';
  const m = s.match(/(\d)/);
  return m ? m[1] : s;
}

function getOrCreateConfig_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(DB_CONFIG_TAB);
  if (!sh) {
    sh = ss.insertSheet(DB_CONFIG_TAB);
    sh.getRange(1, 1, 4, 2).setValues([
      ['key', 'value'],
      ['isOpen', 'TRUE'],
      ['campDate', DEFAULT_CAMP_DATE],
      ['adminPin', DEFAULT_PIN]
    ]);
  }
  const rows = sh.getDataRange().getValues();
  const cfg = { isOpen: true, campDate: DEFAULT_CAMP_DATE, adminPin: DEFAULT_PIN };
  for (let i = 1; i < rows.length; i++) {
    const k = cleanStr_(rows[i][0]);
    const v = rows[i][1];
    if (k === 'isOpen') cfg.isOpen = String(v).toUpperCase() !== 'FALSE';
    if (k === 'campDate') cfg.campDate = cleanStr_(v) || DEFAULT_CAMP_DATE;
    if (k === 'adminPin') cfg.adminPin = cleanStr_(v) || DEFAULT_PIN;
  }
  return { sh, cfg };
}

function setConfigValue_(key, value) {
  const { sh } = getOrCreateConfig_();
  const rows = sh.getDataRange().getValues();
  for (let i = 1; i < rows.length; i++) {
    if (cleanStr_(rows[i][0]) === key) {
      sh.getRange(i + 1, 2).setValue(value);
      return;
    }
  }
  sh.appendRow([key, value]);
}

function syncFromMirror_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const src = ss.getSheetByName(SOURCE_SHEET_NAME);
  if (!src) throw new Error('Missing source tab: ' + SOURCE_SHEET_NAME);

  let db = ss.getSheetByName(DB_STAFF_TAB);
  if (!db) {
    db = ss.insertSheet(DB_STAFF_TAB);
    db.getRange(1, 1, 1, 9).setValues([[
      'id', 'role', 'fullName', 'studentId', 'year', 'contact', 'duty', 'nickname', 'updatedAt'
    ]]);
  }

  // Load existing nicknames keyed by (role|studentId) AND (role|fullName) to preserve edits
  const existingRows = db.getDataRange().getValues();
  const byId = {};
  const byName = {};
  for (let i = 1; i < existingRows.length; i++) {
    const [id, role, fullName, studentId, , , , nickname, updatedAt] = existingRows[i];
    const saved = { nickname: cleanStr_(nickname), updatedAt: cleanStr_(updatedAt) };
    if (id) byId[String(id)] = saved;
    if (role && studentId) byName[role + '|SID:' + cleanId_(studentId)] = saved;
    if (role && fullName) byName[role + '|NM:' + cleanStr_(fullName)] = saved;
  }

  // Parse side-by-side blocks in ชีต1 (columns A..F and H..M, or B..G and I..N if offset)
  const vals = src.getDataRange().getValues();
  const blocks = [];
  const colSets = [
    [0, 1, 2, 3, 4, 5],
    [7, 8, 9, 10, 11, 12],
    [1, 2, 3, 4, 5, 6],
    [8, 9, 10, 11, 12, 13]
  ];
  for (let r = 0; r < vals.length; r++) {
    for (let c = 0; c < colSets.length; c++) {
      const cols = colSets[c];
      const title = cleanStr_(vals[r][cols[0]]);
      if (ROLE_ALIASES[title]) {
        blocks.push({ r, role: ROLE_ALIASES[title], cols });
      }
    }
  }

  const out = [];
  const seen = {};
  for (let b = 0; b < blocks.length; b++) {
    const blk = blocks[b];
    let nextR = vals.length;
    for (let b2 = 0; b2 < blocks.length; b2++) {
      if (blocks[b2].cols[0] === blk.cols[0] && blocks[b2].r > blk.r) {
        nextR = Math.min(nextR, blocks[b2].r);
      }
    }
    for (let r = blk.r + 2; r < nextR; r++) {
      const row = vals[r];
      const fullName = cleanStr_(row[blk.cols[1]]);
      if (!fullName || fullName === 'ชื่อ-สกุล') continue;
      const studentId = cleanId_(row[blk.cols[2]]);
      const year = cleanYear_(row[blk.cols[3]]) || '?';
      const contact = cleanStr_(row[blk.cols[4]]);
      const duty = cleanStr_(row[blk.cols[5]]);
      const id = blk.role + '|' + (studentId || fullName);
      if (seen[id]) continue;
      seen[id] = true;

      const prev = byId[id]
        || (studentId ? byName[blk.role + '|SID:' + studentId] : null)
        || byName[blk.role + '|NM:' + fullName]
        || { nickname: '', updatedAt: '' };

      out.push([id, blk.role, fullName, studentId, year, contact, duty, prev.nickname, prev.updatedAt]);
    }
  }

  if (out.length > 0) {
    db.clearContents();
    db.getRange(1, 1, 1, 9).setValues([[
      'id', 'role', 'fullName', 'studentId', 'year', 'contact', 'duty', 'nickname', 'updatedAt'
    ]]);
    db.getRange(2, 1, out.length, 9).setValues(out);
  }
  return out;
}

function readStaffList_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const db = ss.getSheetByName(DB_STAFF_TAB);
  if (!db) return [];
  const rows = db.getDataRange().getValues();
  const list = [];
  for (let i = 1; i < rows.length; i++) {
    const r = rows[i];
    if (!r[2]) continue;
    list.push({
      id: String(r[0]),
      role: cleanStr_(r[1]),
      fullName: cleanStr_(r[2]),
      studentId: cleanId_(r[3]),
      year: cleanYear_(r[4]) || '?',
      contact: cleanStr_(r[5]),
      duty: cleanStr_(r[6]),
      nickname: cleanStr_(r[7]),
      updatedAt: cleanStr_(r[8])
    });
  }
  return list;
}

function jsonOut_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function doGet() {
  try {
    syncFromMirror_();
    const { cfg } = getOrCreateConfig_();
    return jsonOut_({
      ok: true,
      isOpen: cfg.isOpen,
      campDate: cfg.campDate,
      lastSyncedAt: new Date().toISOString(),
      staff: readStaffList_()
    });
  } catch (err) {
    return jsonOut_({ ok: false, error: String(err) });
  }
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const body = JSON.parse((e.postData && e.postData.contents) || '{}');
    const action = body.action || 'updateNickname';
    const { cfg } = getOrCreateConfig_();

    if (action === 'verifyPin') {
      if (cleanStr_(body.pin) !== cfg.adminPin) {
        return jsonOut_({ ok: false, error: 'รหัสแอดมินไม่ถูกต้อง' });
      }
      return jsonOut_({ ok: true, isOpen: cfg.isOpen });
    }

    if (action === 'toggleLock') {
      if (cleanStr_(body.pin) !== cfg.adminPin) {
        return jsonOut_({ ok: false, error: 'รหัสแอดมินไม่ถูกต้อง' });
      }
      const nextOpen = Boolean(body.isOpen);
      setConfigValue_('isOpen', nextOpen ? 'TRUE' : 'FALSE');
      return jsonOut_({ ok: true, isOpen: nextOpen });
    }

    if (action === 'syncNow') {
      syncFromMirror_();
      return jsonOut_({
        ok: true,
        isOpen: cfg.isOpen,
        campDate: cfg.campDate,
        lastSyncedAt: new Date().toISOString(),
        staff: readStaffList_()
      });
    }

    if (action === 'updateNickname') {
      if (!cfg.isOpen) {
        return jsonOut_({ ok: false, error: 'แอดมินปิดรับแก้ไขชื่อเล่นแล้ว' });
      }
      const targetId = cleanStr_(body.id);
      const nickname = cleanStr_(body.nickname).slice(0, 24);
      if (!targetId) return jsonOut_({ ok: false, error: 'ไม่พบข้อมูลรายการสตาฟ' });

      const ss = SpreadsheetApp.getActiveSpreadsheet();
      const db = ss.getSheetByName(DB_STAFF_TAB);
      if (!db) syncFromMirror_();
      const sheet = ss.getSheetByName(DB_STAFF_TAB);
      const rows = sheet.getDataRange().getValues();
      const nowIso = new Date().toISOString();

      for (let i = 1; i < rows.length; i++) {
        if (String(rows[i][0]) === targetId) {
          sheet.getRange(i + 1, 8).setValue(nickname);
          sheet.getRange(i + 1, 9).setValue(nowIso);
          return jsonOut_({ ok: true, id: targetId, nickname, updatedAt: nowIso });
        }
      }
      return jsonOut_({ ok: false, error: 'ไม่พบรายชื่อนี้ในฐานข้อมูลสำรองรายชื่อ' });
    }

    return jsonOut_({ ok: false, error: 'Unknown action: ' + action });
  } catch (err) {
    return jsonOut_({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}
