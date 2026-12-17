/* CampusMate: install, offline updates and on-device reminders */
{
const $ = id => document.getElementById(id);
let reg = null, deferred = null;

/* ---- service worker and updates ---- */
if ('serviceWorker' in navigator) {
  addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js').then(r => {
      reg = r;
      const show = () => { $('upd').hidden = false; };
      if (r.waiting && navigator.serviceWorker.controller) show();
      r.addEventListener('updatefound', () => {
        const w = r.installing;
        if (w) w.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) show(); });
      });
      setInterval(() => r.update().catch(() => {}), 36e5);
      setupReminders();
    }).catch(() => {});
  });
  let reloading = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (reloading) return; reloading = true; location.reload(); });
}
$('updBtn').addEventListener('click', () => { if (reg && reg.waiting) reg.waiting.postMessage('skip'); else location.reload(); });

/* ---- install button ---- */
addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferred = e; $('installBtn').hidden = false; });
$('installBtn').addEventListener('click', async () => {
  if (!deferred) return;
  deferred.prompt();
  try { await deferred.userChoice; } catch (e) {}
  deferred = null; $('installBtn').hidden = true;
});
addEventListener('appinstalled', () => { $('installBtn').hidden = true; });

/* ---- reminders (created on this device from saved data) ---- */
const RK = 'campusmate-reminders', NK = 'campusmate-notified';
const pad = n => String(n).padStart(2, '0');
const ymd = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const parseD = s => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ''); return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null; };
const get = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } };
const put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };

function dueItems() {
  const S = get('campusmate-v1', null); if (!S) return [];
  const now = new Date(), t0 = new Date(now.getFullYear(), now.getMonth(), now.getDate()), out = [];
  (S.exams || []).forEach(e => {
    const d = parseD(e.d); if (!d) return;
    const days = Math.round((d - t0) / 864e5);
    if (days === 0) out.push(['ex0-' + e.id + '-' + e.d, 'Exam today: ' + e.c, (e.t ? 'At ' + e.t : 'Today') + (e.v ? ' · ' + e.v : '') + '. Good luck!']);
    else if (days === 1) out.push(['ex1-' + e.id + '-' + e.d, 'Exam tomorrow: ' + e.c, (e.t ? 'At ' + e.t : 'Tomorrow') + (e.v ? ' · ' + e.v : '') + '. Do a final revision today.']);
  });
  (S.tasks || []).forEach(a => {
    if (a.st === 'Completed') return;
    const d = parseD(a.d); if (!d) return;
    if (/^\d{2}:\d{2}$/.test(a.t || '')) { const [h, m] = a.t.split(':').map(Number); d.setHours(h, m); } else d.setHours(23, 59);
    const hrs = (d - now) / 36e5;
    if (hrs < 0) out.push(['ov-' + a.id + '-' + ymd(t0), 'Assignment overdue: ' + a.ti, (a.c ? a.c + ' · ' : '') + 'It was due ' + d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) + '.']);
    else if (hrs <= 24) out.push(['due-' + a.id + '-' + a.d, 'Due soon: ' + a.ti, (a.c ? a.c + ' · ' : '') + 'Due ' + (a.t ? 'at ' + a.t : 'by tonight') + '.']);
  });
  (S.cal || []).forEach(e => {
    const d = parseD(e.d); if (!d) return;
    const days = Math.round((d - t0) / 864e5);
    if (e.ty === 'Personal reminder') {
      if (days !== 0) return;
      if (/^\d{2}:\d{2}$/.test(e.t || '')) { const [h, m] = e.t.split(':').map(Number); const at = new Date(t0); at.setHours(h, m); if (now < at) return; }
      out.push(['pr-' + e.id + '-' + e.d, 'Reminder: ' + e.ti, e.t ? 'Set for ' + e.t + ' today.' : 'Set for today.']);
    } else if (days === 0 || days === 1) out.push(['cal' + days + '-' + e.id + '-' + e.d, (days === 0 ? 'Today: ' : 'Tomorrow: ') + e.ti, e.ty + (e.n ? ' · ' + e.n : '')]);
  });
  (S.apps || []).forEach(a => {
    if (a.st !== 'Planning') return;
    const d = parseD(a.d); if (!d) return;
    const days = Math.round((d - t0) / 864e5);
    if (days === 0 || days === 1) out.push(['ap' + days + '-' + a.id + '-' + a.d, 'Application deadline ' + (days === 0 ? 'today' : 'tomorrow') + ': ' + a.org, a.role || a.ty || '']);
  });
  return out;
}
async function checkReminders() {
  if (!reg || get(RK, 'off') !== 'on' || !('Notification' in window) || Notification.permission !== 'granted') return;
  const sent = get(NK, {}), cutoff = Date.now() - 14 * 864e5;
  for (const k in sent) if (sent[k] < cutoff) delete sent[k];
  for (const [key, title, body] of dueItems()) {
    if (sent[key]) continue;
    try { await reg.showNotification(title, { body, tag: key, icon: 'icon-192.png', badge: 'icon-192.png' }); sent[key] = Date.now(); } catch (e) {}
  }
  put(NK, sent);
}
const BOXES = [['rmd', 'rmdTxt', 'rmdBtn'], ['rmd2', 'rmdTxt2', 'rmdBtn2']];
function paint() {
  const ok = ('Notification' in window) && reg;
  const no2 = $('rmdNo2'); if (no2) no2.hidden = !!ok;
  for (const [b, t, k] of BOXES) {
    const box = $(b); if (!box) continue;
    if (!ok) { box.hidden = true; continue; }
    box.hidden = false;
    const on = get(RK, 'off') === 'on' && Notification.permission === 'granted';
    if (Notification.permission === 'denied') { $(t).textContent = 'Notifications are blocked for CampusMate. Allow them in your browser or phone settings to get reminders.'; $(k).hidden = true; continue; }
    $(k).hidden = false;
    $(k).textContent = on ? 'Turn off reminders' : 'Turn on reminders';
    $(t).textContent = on ? 'Reminders are on. CampusMate checks when you open it and every 15 minutes while it is open. It cannot remind you while it is fully closed.' : 'Get a notification for exams, deadlines, school dates and your personal reminders. CampusMate checks when you open it and every 15 minutes while it is open.';
  }
}
async function toggle() {
  if (get(RK, 'off') === 'on' && Notification.permission === 'granted') { put(RK, 'off'); paint(); return; }
  let p = Notification.permission;
  if (p === 'default') { try { p = await Notification.requestPermission(); } catch (e) { p = 'denied'; } }
  if (p === 'granted') { put(RK, 'on'); paint(); checkReminders(); } else paint();
}
function setupReminders() {
  paint();
  for (const [, , k] of BOXES) { const el = $(k); if (el) el.addEventListener('click', toggle); }
  setTimeout(checkReminders, 3000);
  setInterval(checkReminders, 15 * 6e4);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') checkReminders(); });
}
}
