/**
 * 打給來公衛｜課程完成紀錄
 * 貼到 Google 試算表的「擴充功能 → Apps Script」，並把 CLIENT_ID 換成你的 OAuth 用戶端 ID。
 * 部署方式：部署 → 新增部署作業 → 網頁應用程式；執行身分「我」，存取權「所有人」。
 */
const CLIENT_ID = '貼上你的 OAuth 用戶端 ID';
const SHEET_NAME = '完成紀錄';

function doPost(e) {
  let d;
  try { d = JSON.parse(e.postData.contents); } catch (err) { return out({ ok: false, error: 'bad request' }); }
  const info = verify(d.idToken);
  if (!info) return out({ ok: false, error: 'not signed in' });
  const sh = sheet();
  const rows = sh.getLastRow() > 1 ? sh.getRange(2, 1, sh.getLastRow() - 1, 5).getValues() : [];

  if (d.action === 'complete') {
    const dup = rows.some(r => r[2] === info.email && Number(r[3]) === Number(d.lesson));
    if (!dup) sh.appendRow([new Date(d.time || Date.now()), String(d.name || '').slice(0, 50), info.email, Number(d.lesson), String(d.title || '').slice(0, 50)]);
    return out({ ok: true });
  }
  if (d.action === 'progress') {
    const done = {};
    rows.forEach(r => { if (r[2] === info.email) done[Number(r[3]) - 1] = new Date(r[0]).toISOString(); });
    return out({ ok: true, done: done });
  }
  return out({ ok: false, error: 'unknown action' });
}

// 向 Google 確認登入憑證是真的，而且是發給這個課程的
function verify(token) {
  if (!token) return null;
  const r = UrlFetchApp.fetch('https://oauth2.googleapis.com/tokeninfo?id_token=' + encodeURIComponent(token), { muteHttpExceptions: true });
  if (r.getResponseCode() !== 200) return null;
  const i = JSON.parse(r.getContentText());
  if (i.aud !== CLIENT_ID || String(i.email_verified) !== 'true') return null;
  return i;
}

function sheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(SHEET_NAME);
  if (!sh) {
    sh = ss.insertSheet(SHEET_NAME);
    sh.appendRow(['完成時間', '姓名', 'Google 帳號', '單元', '單元名稱']);
    sh.setFrozenRows(1);
  }
  return sh;
}

function out(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
