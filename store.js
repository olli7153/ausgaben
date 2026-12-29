// Anmeldung, Freigabe der Handys, Verschlüsselung und Abgleich mit dem gemeinsamen Speicher.
// Beträge verlassen das Handy nur verschlüsselt. Den Schlüssel eines Bereichs öffnet dessen Passwort oder das Masterpasswort.
import * as F from './vendor/firebase.js';
import {firebaseConfig, HAUPTKONTO} from './config.js';
import {merge3, same} from './merge.js';

const $ = (id) => document.getElementById(id);
const E = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const say = (t) => { const m = $('msg'); m.textContent = t; m.style.display = 'block'; clearTimeout(say.t); say.t = setTimeout(() => { m.style.display = 'none'; }, 6000); };
const timeout = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(Object.assign(new Error('timeout'), {code: 'unavailable'})), ms))]);

// ---------- Speicher auf diesem Gerät ----------
const P = 'ma-';
const L = {
  get(k) { try { return JSON.parse(localStorage.getItem(P + k)); } catch { return null; } },
  set(k, v) { localStorage.setItem(P + k, JSON.stringify(v)); },
  del(k) { localStorage.removeItem(P + k); },
  clear(pre = '') { Object.keys(localStorage).filter((k) => k.startsWith(P + pre)).forEach((k) => localStorage.removeItem(k)); },
};
// Gemerkte Schlüssel (Passwortabfrage aus) liegen nicht auslesbar in IndexedDB
const idb = (mode, fn) => new Promise((ok, no) => {
  const o = indexedDB.open('ausgaben-schluessel', 1);
  o.onupgradeneeded = () => o.result.createObjectStore('k');
  o.onerror = () => no(o.error);
  o.onsuccess = () => {
    const db = o.result, t = db.transaction('k', mode), r = fn(t.objectStore('k'));
    t.oncomplete = () => { db.close(); ok(r?.result); };
    t.onerror = t.onabort = () => { db.close(); no(t.error); };
  };
});
const keyGet = (id) => idb('readonly', (s) => s.get(id)).catch(() => undefined);
const keySet = (id, k) => idb('readwrite', (s) => s.put(k, id));
const keyDel = (id) => idb('readwrite', (s) => (id ? s.delete(id) : s.clear())).catch(() => {});

// ---------- Verschlüsselung ----------
const C = crypto.subtle, te = new TextEncoder(), td = new TextDecoder(), rnd = (n) => crypto.getRandomValues(new Uint8Array(n));
const RSA = {name: 'RSA-OAEP', hash: 'SHA-256'}, ROUNDS = 600000, MIN = 6;
const b64 = (u) => { u = new Uint8Array(u); let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s); };
const ub = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
async function derive(pw, salt, n) {
  const m = await C.importKey('raw', te.encode(pw.normalize('NFC')), 'PBKDF2', false, ['deriveKey']);
  return C.deriveKey({name: 'PBKDF2', salt, iterations: n, hash: 'SHA-256'}, m, {name: 'AES-GCM', length: 256}, false, ['encrypt', 'decrypt']);
}
const encB = async (key, bytes) => { const iv = rnd(12); return {i: b64(iv), c: b64(await C.encrypt({name: 'AES-GCM', iv}, key, bytes))}; };
const decB = async (key, o) => new Uint8Array(await C.decrypt({name: 'AES-GCM', iv: ub(o.i)}, key, ub(o.c)));
const encJ = (key, v) => encB(key, te.encode(JSON.stringify(v)));
const decJ = async (key, o) => JSON.parse(td.decode(await decB(key, o)));
const aes = (raw) => C.importKey('raw', raw, 'AES-GCM', false, ['encrypt', 'decrypt']);
async function lockWith(pw, bytes) { const s = rnd(16), e = await encB(await derive(pw, s, ROUNDS), bytes); return {s: b64(s), n: ROUNDS, i: e.i, c: e.c}; }
const unlockWith = async (pw, o) => decB(await derive(pw, ub(o.s), o.n), o);

// ---------- Anzeige der Anmeldung ----------
const ov = document.createElement('div'); ov.id = 'lg'; document.body.append(ov);
let working = false;
function scr(html, ok) {
  if (!ov.isConnected) document.body.append(ov);
  ov.innerHTML = `<div class="lgb">${html}<div class="lge" id="lerr" role="alert"></div></div>`;
  const b = ov.querySelector('[data-ok]'); if (b) b.onclick = ok;
  ov.onkeydown = ok ? (e) => { if (e.key === 'Enter' && e.target.tagName === 'INPUT') ok(); } : null;
  ov.querySelector('input')?.focus();
}
const hide = () => { ov.onkeydown = null; ov.remove(); };
const pwIn = (id, ph, neu) => `<input id="${id}" type="password" autocomplete="${neu ? 'new' : 'current'}-password" placeholder="${ph}">`;
const FEHLER = {
  'auth/invalid-credential': 'Das Passwort stimmt nicht.', 'auth/wrong-password': 'Das Passwort stimmt nicht.',
  'auth/user-not-found': 'Das Hauptkonto ist in Firebase noch nicht angelegt.',
  'auth/too-many-requests': 'Zu viele Versuche. Bitte ein paar Minuten warten.',
  'auth/network-request-failed': 'Keine Internetverbindung.', unavailable: 'Dafür ist eine Internetverbindung nötig.',
  'permission-denied': 'Der gemeinsame Speicher hat den Zugriff abgelehnt.', OperationError: 'Falsches Passwort.',
  'resource-exhausted': 'Das Tageslimit des kostenlosen Speichers ist erreicht. Morgen geht es weiter.',
};
const fehler = (x) => FEHLER[x?.code] || FEHLER[x?.name] || `Das hat nicht geklappt (${x?.code || x?.message || 'unbekannt'}).`;
async function run(fn) {
  if (working) return; working = true;
  const er = $('lerr'), show = (t) => { if (er.isConnected) er.textContent = t; };
  show('Einen Moment …');
  try { show((await fn()) || ''); } catch (x) { show(fehler(x)); }
  working = false;
}
const chk = (a, b, min = MIN) => (a.length < min ? `Mindestens ${min} Zeichen.` : a !== b ? 'Die Passwörter stimmen nicht überein.' : '');

// ---------- Start ----------
let auth, db, main = false, dev = null, stopDev = null, leaving = false, started = false;
const ref = (...p) => F.doc(db, ...p);
const fetchDoc = async (...p) => (await timeout(F.getDocFromServer(ref(...p)), 8000)).data();

if (!firebaseConfig) scr('<h1>Ausgaben</h1><p>Der gemeinsame Speicher ist noch nicht eingerichtet.</p>');
else {
  scr('<h1>Ausgaben</h1><p>Verbinde …</p>');
  const app = F.initializeApp(firebaseConfig);
  auth = F.getAuth(app); db = F.getFirestore(app);
  if (firebaseConfig.emulator) { F.connectAuthEmulator(auth, 'http://127.0.0.1:9099', {disableWarnings: true}); F.connectFirestoreEmulator(db, '127.0.0.1', 8085); }
  F.onAuthStateChanged(auth, onUser);
}
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});

function onUser(u) {
  if (leaving) return;
  stopDev?.(); stopDev = null;
  if (!u) { ask(sessionStorage.getItem(P + 'gone') ? 'Dieses Gerät hat keinen Zugriff mehr. Du kannst ihn neu anfragen.' : ''); sessionStorage.removeItem(P + 'gone'); return; }
  main = u.email === HAUPTKONTO;
  if (main) { dev = {areas: ['b1']}; begin(); return; }
  // Ohne Internet gilt die zuletzt bekannte Freigabe
  const known = L.get('dev'); if (known) { dev = known; begin(); }
  stopDev = F.onSnapshot(ref('devices', u.uid), {includeMetadataChanges: true}, (s) => {
    if (s.metadata.fromCache || leaving) return;
    const d = s.data();
    if (d?.ok) {
      const areas = d.areas || [], old = dev?.areas || [];
      dev = {areas}; L.set('dev', dev);
      const lost = old.filter((a) => !areas.includes(a));
      if (lost.length) { Promise.all(lost.map(dropArea)).then(() => location.reload()); return; }
      if (!started) begin(); else if (!cur && areas.length !== old.length) pick();
      return;
    }
    if (dev || (!d && L.get('asked') === u.uid)) { wipe(true); return; }
    if (!d) return ask(''); // Konto da, aber noch keine Anfrage
    L.set('asked', u.uid); waiting(d.code);
  }, (x) => { if (!started) scr(`<h1>Ausgaben</h1><p>${E(fehler(x))}</p>`); });
}
async function dropArea(a) { L.clear(`d-${a}-`); L.del('k-' + a); L.del('ui-' + a); await keyDel(a); }
async function wipe(gone) {
  leaving = true; stopSync();
  L.clear(); await keyDel();
  if (gone) sessionStorage.setItem(P + 'gone', '1');
  try { await F.signOut(auth); } catch {}
  location.reload();
}

// ---------- Freigabe ----------
function ask(msg) {
  scr(`<h1>Ausgaben</h1><p>Dieses Gerät braucht eine Freigabe vom Haupthandy.</p><input id="dn" maxlength="40" placeholder="Name, z. B. Handy von …" autocomplete="off"><button class="lgp" data-ok>Zugriff anfragen</button><button class="lgs" id="lm">Das ist das Haupthandy</button>`, () => run(async () => {
    const n = $('dn').value.trim(); if (!n) return 'Bitte einen Namen eingeben.';
    const id = () => crypto.randomUUID();
    const u = auth.currentUser || (await F.createUserWithEmailAndPassword(auth, `geraet-${id()}@example.com`, id())).user;
    const code = String(1000 + crypto.getRandomValues(new Uint32Array(1))[0] % 9000);
    await timeout(F.setDoc(ref('devices', u.uid), {name: n.slice(0, 40), code, ok: false, at: Date.now()}), 10000);
  }));
  $('lerr').textContent = msg; $('lm').onclick = mainLogin;
}
function waiting(code) {
  scr(`<h1>Fast fertig</h1><p>Öffne auf dem Haupthandy „Einstellungen“, dann „Geräte und Bereiche“, und vergleiche dort diesen Code:</p><div class="code">${E(code)}</div><p>Nach der Freigabe geht es hier von selbst weiter.</p>`);
}
function mainLogin() {
  scr(`<h1>Haupthandy</h1><p>Passwort des Hauptkontos, wie in Firebase angelegt</p>${pwIn('hp', 'Passwort')}<button class="lgp" data-ok>Anmelden</button><button class="lgs" id="lb">Zurück</button>`,
    () => run(async () => { await F.signInWithEmailAndPassword(auth, HAUPTKONTO, $('hp').value); }));
  $('lb').onclick = () => ask('');
}

// ---------- Bereiche ----------
let areas = L.get('areas') || [], master = L.get('master'), cur = null, KEY = null;
async function begin() {
  if (started) return; started = true;
  navigator.storage?.persist?.().catch(() => {});
  try {
    const [a, m] = await Promise.all([fetchDoc('app', 'bereiche'), fetchDoc('app', 'master')]);
    areas = a?.list || []; master = m || null; L.set('areas', areas); L.set('master', master);
  } catch (x) {
    if (!areas.length || !master) { started = false; scr(`<h1>Ausgaben</h1><p>${E(fehler(x))}</p><button class="lgp" data-ok>Noch einmal</button>`, () => begin()); return; }
  }
  if (main && !master) return setMaster();
  if (main && !areas.length) return editAreas();
  if (!areas.length) { started = false; scr('<h1>Ausgaben</h1><p>Das Haupthandy ist noch nicht fertig eingerichtet.</p><button class="lgp" data-ok>Noch einmal</button>', () => begin()); return; }
  pick(true);
}
const mine = () => areas.filter((a) => dev.areas.includes(a.id));
async function pick(auto) {
  const locked = sessionStorage.getItem(P + 'locked'); if (auto) sessionStorage.removeItem(P + 'locked');
  const list = mine();
  if (auto && !locked && list.length === 1) return enter(list[0]);
  scr(`<h1>Ausgaben</h1><p>${list.length ? 'Welcher Bereich?' : 'Diesem Gerät ist noch kein Bereich zugeteilt. Das geht auf dem Haupthandy.'}</p>` + list.map((a, i) => `<button class="lgp" data-i="${i}">${E(a.n)}</button>`).join(''));
  ov.querySelectorAll('[data-i]').forEach((b) => { b.onclick = () => enter(list[+b.dataset.i]); });
}
async function enter(a) {
  let k = L.get('k-' + a.id);
  scr(`<h1>${E(a.n)}</h1><p>Einen Moment …</p>`);
  try { k = (await fetchDoc('schluessel', a.id)) || null; if (k) L.set('k-' + a.id, k); }
  catch (x) { if (!k) { scr(`<h1>${E(a.n)}</h1><p>${E(fehler(x))}</p><button class="lgp" data-ok>Noch einmal</button>`, () => enter(a)); return; } }
  if (!k) return firstPw(a);
  const stay = await keyGet(a.id);
  if (stay) { try { await openArea(a, stay); return; } catch (x) { if (x.code !== 'schluessel') { retry(a, x); return; } await keyDel(a.id); } }
  scr(`<h1>${E(a.n)}</h1><p>Passwort dieses Bereichs</p>${pwIn('p1', 'Passwort')}<button class="lgp" data-ok>Öffnen</button><button class="lgs" id="lf">Passwort vergessen?</button>${mine().length > 1 ? '<button class="lgs" id="lb">Zurück</button>' : ''}`, () => run(async () => {
    const raw = await unlockWith($('p1').value, k); await openArea(a, await aes(raw));
  }));
  if ($('lb')) $('lb').onclick = () => pick();
  $('lf').onclick = () => { if (main) masterReset(() => enter(a)); else $('lerr').textContent = 'Auf dem Haupthandy unter „Einstellungen“, „Geräte und Bereiche“ lässt sich ein neues Passwort festlegen.'; };
}
const retry = (a, x) => scr(`<h1>${E(a.n)}</h1><p>${E(fehler(x))}</p><button class="lgp" data-ok>Noch einmal</button>`, () => enter(a));
function firstPw(a) {
  scr(`<h1>${E(a.n)}</h1><p>Lege das Passwort für diesen Bereich fest (mindestens ${MIN} Zeichen). Auf weiteren Handys dieses Bereichs gilt dasselbe.</p>${pwIn('p1', 'Passwort', 1)}${pwIn('p2', 'Wiederholen', 1)}<button class="lgp" data-ok>Festlegen</button>`, () => run(async () => {
    const v = $('p1').value, e = chk(v, $('p2').value); if (e) return e;
    const raw = rnd(32), pub = await C.importKey('spki', ub(master.pub), RSA, false, ['encrypt']);
    const k = {v: 1, ...(await lockWith(v, raw)), m: b64(await C.encrypt({name: 'RSA-OAEP'}, pub, raw))};
    let taken = false;
    await F.runTransaction(db, async (t) => { taken = false; const s = await t.get(ref('schluessel', a.id)); if (s.exists()) taken = true; else t.set(ref('schluessel', a.id), k); });
    if (taken) { enter(a); return ''; } // ein anderes Handy war schneller
    L.set('k-' + a.id, k); await openArea(a, await aes(raw));
  }));
}

// ---------- Masterpasswort (nur Haupthandy) ----------
function setMaster() {
  scr(`<h1>Masterpasswort</h1><p>Damit lässt sich ein vergessenes Passwort jedes Bereichs zurücksetzen (mindestens 8 Zeichen). Es selbst kann niemand wiederherstellen, bitte gut aufheben.</p>${pwIn('p1', 'Masterpasswort', 1)}${pwIn('p2', 'Wiederholen', 1)}<button class="lgp" data-ok>Festlegen</button>`, () => run(async () => {
    const v = $('p1').value, e = chk(v, $('p2').value, 8); if (e) return e;
    const kp = await C.generateKey({...RSA, modulusLength: 3072, publicExponent: new Uint8Array([1, 0, 1])}, true, ['encrypt', 'decrypt']);
    const m = {v: 1, pub: b64(await C.exportKey('spki', kp.publicKey)), ...(await lockWith(v, new Uint8Array(await C.exportKey('pkcs8', kp.privateKey))))};
    await timeout(F.setDoc(ref('app', 'master'), m), 10000);
    master = m; L.set('master', m);
    if (areas.length) pick(true); else editAreas();
  }));
}
function masterReset(back) {
  scr(`<h1>Masterpasswort</h1><p>Zum Zurücksetzen eines Bereichs-Passworts</p>${pwIn('p1', 'Masterpasswort')}<button class="lgp" data-ok>Weiter</button><button class="lgs" id="lb">Zurück</button>`, () => run(async () => {
    const priv = await unlockWith($('p1').value, master); choose(priv, '');
  }));
  $('lb').onclick = back;
  function choose(priv, msg) {
    scr(`<h1>Passwort zurücksetzen</h1><p>${E(msg || 'Für welchen Bereich?')}</p>${areas.map((a, i) => `<button class="lgp" data-i="${i}">${E(a.n)}</button>`).join('')}<button class="lgs" id="lm">Masterpasswort ändern</button><button class="lgs" id="lb">Fertig</button>`);
    ov.querySelectorAll('[data-i]').forEach((b) => { b.onclick = () => run(async () => {
      const a = areas[+b.dataset.i], k = await fetchDoc('schluessel', a.id);
      if (!k) return 'Dieser Bereich hat noch kein Passwort.';
      newPw(a.n, MIN, () => choose(priv, ''), async (v) => {
        const pk = await C.importKey('pkcs8', priv, RSA, false, ['decrypt']);
        const raw = new Uint8Array(await C.decrypt({name: 'RSA-OAEP'}, pk, ub(k.m)));
        await saveKey(a.id, {v: 1, ...(await lockWith(v, raw)), m: k.m}); choose(priv, `Neues Passwort für ${a.n} gilt ab sofort.`);
      });
    }); });
    $('lm').onclick = () => newPw('Masterpasswort', 8, () => choose(priv, ''), async (v) => {
      const m = {v: 1, pub: master.pub, ...(await lockWith(v, priv))};
      await timeout(F.setDoc(ref('app', 'master'), m), 10000); master = m; L.set('master', m); choose(priv, 'Masterpasswort geändert.');
    });
    $('lb').onclick = back;
  }
}
function newPw(title, min, back, save) {
  scr(`<h1>${E(title)}</h1><p>Neues Passwort (mindestens ${min} Zeichen). Die Daten bleiben erhalten.</p>${pwIn('p1', 'Neues Passwort', 1)}${pwIn('p2', 'Wiederholen', 1)}<button class="lgp" data-ok>Ändern</button><button class="lgs" id="lb">Zurück</button>`,
    () => run(async () => { const v = $('p1').value, e = chk(v, $('p2').value, min); if (e) return e; await save(v); }));
  $('lb').onclick = back;
}
async function saveKey(id, k) { await timeout(F.setDoc(ref('schluessel', id), k), 10000); L.set('k-' + id, k); }

function editAreas() {
  const list = areas.length ? areas : [{id: 'b1', n: '', p: []}];
  const row = (a) => `<div class="ar" data-id="${E(a.id)}"><label>${a.id === 'b1' ? 'Dein Bereich (Haupthandy)' : 'Weiterer Bereich'}</label><input class="an" maxlength="40" value="${E(a.n)}" placeholder="Name, z. B. Anna &amp; Ben">${areas.some((x) => x.id === a.id) ? '' : `<input class="ap" maxlength="80" value="${E(a.p.map((q) => q.n).join(', '))}" placeholder="Personen (Spalten), mit Komma getrennt">`}</div>`;
  scr(`<h1>Bereiche</h1><p>Jeder Bereich hat eigene Tabellen und ein eigenes Passwort. Andere Bereiche sind nicht sichtbar.</p><div id="ars" style="display:grid;gap:10px">${list.map(row).join('')}</div><button class="lgs" id="aa">+ Bereich</button><button class="lgp" data-ok>Speichern</button>${cur ? '<button class="lgs" id="lb">Zurück</button>' : ''}`, () => run(async () => {
    const out = [];
    for (const r of ov.querySelectorAll('.ar')) {
      const n = r.querySelector('.an').value.trim(), old = areas.find((x) => x.id === r.dataset.id);
      if (!n) { if (old || r.dataset.id === 'b1') return 'Bitte jedem Bereich einen Namen geben.'; continue; }
      const names = old ? [] : r.querySelector('.ap').value.split(',').map((s) => s.trim()).filter(Boolean);
      out.push({id: r.dataset.id, n, p: old ? old.p : (names.length ? names : [n]).map((q, i) => ({id: ['o', 's'][i] || 'p' + i, n: q}))});
    }
    await timeout(F.setDoc(ref('app', 'bereiche'), {list: out}), 10000);
    areas = out; L.set('areas', out);
    if (cur) location.reload(); else pick(true);
  }));
  let next = Math.max(...list.map((a) => +a.id.slice(1))) + 1;
  $('aa').onclick = () => { $('ars').insertAdjacentHTML('beforeend', row({id: 'b' + next++, n: '', p: []})); ov.querySelector('.ar:last-child .an').focus(); };
  if ($('lb')) $('lb').onclick = hide;
}

// ---------- Abgleich ----------
// Je Blatt: cur = aktueller Stand hier, base = letzter gemeinsamer Stand, rev = dessen Nummer
const SHEETS = ['gesamt', 'olb', 'meta'], T = {}, MAP = {'ausgaben2026-v2': 'gesamt', 'ausgaben2026-olb': 'olb'}, META = {'ausgaben2026-bank': 'bank', vorlage: 'vorlage', excel: 'excel'};
let stops = [], tick = null, wt = null, writing = Promise.resolve(), problem = '';
const dirty = () => SHEETS.some((s) => T[s] && !same(T[s].cur, T[s].base));

async function loadSheet(a, key, s) {
  const id = `d-${a.id}-${s}`, enc = L.get(id);
  if (enc) { try { return await decJ(key, enc); } catch { const e = new Error('Schlüssel passt nicht'); e.code = 'schluessel'; throw e; } }
  const d = await fetchDoc('daten', a.id, 'blatt', s);
  if (!d) return {rev: 0};
  const v = await decJ(key, d); return {cur: v, base: v, rev: d.rev};
}
async function openArea(a, key) {
  const got = await Promise.all(SHEETS.map((s) => loadSheet(a, key, s)));
  cur = a; KEY = key; SHEETS.forEach((s, i) => { T[s] = {...got[i], busy: false}; });
  await store();
  window.STG = {
    get(k) {
      if (k === 'ausgaben2026-ui') return localStorage.getItem(P + 'ui-' + a.id); // Aussehen gilt je Gerät
      const v = MAP[k] ? T[MAP[k]].cur : T.meta.cur?.[META[k]];
      return v === undefined ? null : typeof v === 'string' ? v : JSON.stringify(v);
    },
    set(k, v) {
      if (k === 'ausgaben2026-ui') { localStorage.setItem(P + 'ui-' + a.id, v); return; }
      if (MAP[k]) T[MAP[k]].cur = JSON.parse(v); else T.meta.cur = {...T.meta.cur, [META[k]]: v};
      changed();
    },
    backup,
  };
  window.PROF = {persons: () => (a.p || []).map((q) => ({...q}))};
  window.CURN = a.n; document.title = 'Ausgaben – ' + a.n;
  hide(); settings(); __boot();
  if (main) devices();
  SHEETS.forEach((s) => stops.push(F.onSnapshot(ref('daten', a.id, 'blatt', s), (d) => { if (!d.metadata.fromCache && (d.data()?.rev || 0) !== T[s].rev) { T[s].news = true; plan(300); } }, onSyncError)));
  stops.push(F.onSnapshot(ref('schluessel', a.id), (d) => { if (d.data()) L.set('k-' + a.id, d.data()); }, () => {}));
  tick = setInterval(() => plan(0), 15000); plan(300);
}
function stopSync() { stops.forEach((f) => f()); stops = []; clearInterval(tick); clearTimeout(plan.t); }
function store() { // verschlüsselt auf diesem Gerät ablegen
  clearTimeout(wt); wt = null;
  writing = writing.then(async () => {
    if (leaving) return;
    for (const s of SHEETS) { const {cur: c, base, rev} = T[s]; if (c === undefined && !rev) continue; const e = await encJ(KEY, {cur: c, base, rev}); if (!leaving) L.set(`d-${cur.id}-${s}`, e); }
  }).catch(() => say('Achtung: Auf diesem Gerät konnte nicht gespeichert werden. Bitte Speicherplatz prüfen und eine Sicherung speichern.'));
  return writing;
}
function changed() { clearTimeout(wt); wt = setTimeout(store, 200); status(); plan(1200); }
function plan(ms) { clearTimeout(plan.t); plan.t = setTimeout(syncAll, ms); }
function status() {
  const e = $('syn'); if (!e) return;
  e.textContent = problem || (!navigator.onLine ? (dirty() ? 'Offline. Änderungen sind hier gespeichert und werden später abgeglichen.' : 'Offline') : dirty() ? 'Wird abgeglichen …' : '✓ Abgeglichen');
}
function onSyncError(x) { if (leaving) return; problem = x?.code === 'unavailable' || x?.message === 'timeout' ? '' : 'Abgleich nicht möglich: ' + fehler(x); status(); }
async function syncAll() {
  if (!cur || leaving) return;
  if (APP.busy()) { if (APP.idle() > 45000) APP.finish(); else { plan(1500); status(); return; } }
  if (!navigator.onLine) { status(); return; }
  for (const s of SHEETS) {
    const t = T[s];
    if (t.busy || (!t.news && same(t.cur, t.base))) continue;
    t.busy = true; t.news = false;
    try { await syncOne(s); problem = ''; } catch (x) { t.news = true; onSyncError(x); }
    t.busy = false;
  }
  status();
}
async function syncOne(s) {
  const t = T[s], mineNow = t.cur, base = t.base, r = ref('daten', cur.id, 'blatt', s);
  const res = await timeout(F.runTransaction(db, async (tx) => {
    const d = (await tx.get(r)).data(), theirs = d ? await decJ(KEY, d) : undefined;
    const v = !d ? mineNow : merge3(base, mineNow, theirs), rev = d?.rev || 0;
    if (v === undefined || (d && same(v, theirs))) return {v, rev};
    tx.set(r, {rev: rev + 1, ...(await encJ(KEY, v)), at: Date.now()});
    return {v, rev: rev + 1};
  }), 20000);
  if (same(t.cur, mineNow) && same(res.v, mineNow)) { t.base = res.v; t.rev = res.rev; }
  else if (APP.busy()) { t.base = mineNow; t.rev = -1; t.news = true; plan(1500); } // erst übernehmen, wenn niemand tippt
  else { t.cur = merge3(mineNow, t.cur, res.v); t.base = res.v; t.rev = res.rev; APP.reload(); if (!same(t.cur, t.base)) plan(1200); }
  await store();
}
addEventListener('online', () => plan(200));
addEventListener('offline', status);
let year = new Date().getFullYear();
document.addEventListener('visibilitychange', () => {
  if (!cur) return;
  if (document.hidden) { APP.finish(); store(); syncAll(); }
  else if (new Date().getFullYear() !== year) store().then(() => location.reload());
  else plan(200);
});
addEventListener('pagehide', () => { if (cur && wt) store(); });

// ---------- Sicherung ----------
async function backup() {
  const d = {app: 'ausgaben-sicherung', v: 1, bereich: cur.n, am: new Date().toISOString(), blatt: Object.fromEntries(SHEETS.map((s) => [s, T[s].cur ?? null]))};
  const name = `Ausgaben-Sicherung-${d.am.slice(0, 10)}.json`, f = new File([JSON.stringify(d)], name, {type: 'application/json'});
  if (matchMedia('(pointer:coarse)').matches && navigator.canShare?.({files: [f]})) { try { await navigator.share({files: [f]}); return; } catch (x) { if (x.name === 'AbortError') return; } }
  const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
const okSheet = (x) => x && x.years && Object.values(x.years).every((y) => Array.isArray(y?.cats) && y.cats.every((c) => typeof c.n === 'string' && /^(in|out)$/.test(c.t) && Array.isArray(c.m) && c.m.length === 12));
$('bff').onchange = async (e) => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try {
    const d = JSON.parse(await f.text()), b = d.blatt;
    if (d.app !== 'ausgaben-sicherung') { // Text aus der alten Seite
      if (!d.years && !d.cats) throw 0;
      $('bkt').value = JSON.stringify(d); $('bkl').click(); return;
    }
    if (!['gesamt', 'olb'].some((s) => b[s]) || ['gesamt', 'olb'].some((s) => b[s] && !okSheet(b[s]))) throw 0;
    if (!confirm(`Sicherung „${d.bereich}“ in den Bereich „${cur.n}“ einlesen? Die jetzigen Beträge dieses Bereichs werden auf allen seinen Handys ersetzt.`)) return;
    for (const s of SHEETS) if (b[s]) T[s].cur = s === 'meta' ? {...T.meta.cur, ...b.meta} : b[s];
    changed(); APP.reload(); say('Sicherung eingelesen.');
  } catch { say('Diese Datei ist keine gültige Sicherung.'); }
};

// ---------- Einstellungen: Passwort, Geräte ----------
async function settings() {
  $('lo').textContent = `Sperren (${cur.n})`;
  $('lo').onclick = async () => { APP.finish(); await store(); sessionStorage.setItem(P + 'locked', '1'); location.reload(); };
  const id = cur.id, tg = $('pwTg'), note = () => { $('pwNote').textContent = tg.checked ? 'An: Beim Öffnen wird das Passwort abgefragt.' : 'Aus: Auf diesem Gerät öffnet sich der Bereich ohne Passwort. Andere Geräte fragen weiter danach.'; };
  tg.checked = !(await keyGet(id)); note();
  tg.onchange = async () => {
    if (tg.checked) { await keyDel(id); note(); return; }
    tg.checked = true;
    checkPw('Passwortabfrage ausschalten', 'Nur für dieses Gerät. Wer es entsperrt in der Hand hat, sieht dann die Ausgaben.', 'Ausschalten', async () => { await keySet(id, KEY); tg.checked = false; note(); hide(); });
  };
  $('pwCh').onclick = () => checkPw('Passwort ändern', 'Das neue Passwort gilt auf allen Handys dieses Bereichs.', 'Weiter', (raw, k) => newPw(cur.n, MIN, hide, async (v) => { await saveKey(id, {v: 1, ...(await lockWith(v, raw)), m: k.m}); hide(); say('Passwort geändert.'); }));
  $('out').onclick = () => { if (confirm((dirty() ? 'Achtung: Es gibt Änderungen, die noch nicht abgeglichen sind. Sie gehen verloren. ' : '') + 'Dieses Gerät abmelden? Seine gespeicherten Daten werden hier gelöscht, danach ist eine neue Freigabe nötig.')) wipe(); };
  $('devs').hidden = !main; $('arE').onclick = editAreas; $('mpB').onclick = () => masterReset(hide);
}
function checkPw(title, text, btn, then) {
  scr(`<h1>${title}</h1><p>${text}</p>${pwIn('p1', 'Aktuelles Passwort')}<button class="lgp" data-ok>${btn}</button><button class="lgs" id="lb">Abbrechen</button>`, () => run(async () => {
    const k = (await fetchDoc('schluessel', cur.id).catch(() => null)) || L.get('k-' + cur.id); await then(await unlockWith($('p1').value, k), k);
  }));
  $('lb').onclick = hide;
}
function devices() {
  let known = null;
  stops.push(F.onSnapshot(F.collection(db, 'devices'), (s) => {
    const list = s.docs.map((d) => ({id: d.id, ...d.data()})).sort((a, b) => a.ok - b.ok || a.at - b.at), open = list.filter((d) => !d.ok);
    $('stb').textContent = open.length ? `Einstellungen (${open.length} Anfrage${open.length > 1 ? 'n' : ''})` : 'Einstellungen';
    const fresh = open.find((d) => !known?.has(d.id)); if (fresh) say(`${fresh.name} möchte Zugriff: Einstellungen, Geräte und Bereiche.`);
    known = new Set(list.map((d) => d.id));
    $('devList').replaceChildren(...list.map((d) => {
      const row = document.createElement('div'), t = document.createElement('span'), sel = document.createElement('select');
      row.className = 'dv'; sel.className = 'gs'; sel.setAttribute('aria-label', 'Bereich');
      t.textContent = d.ok ? d.name : `${d.name} · Code ${d.code}`;
      sel.append(new Option('Bereich wählen …', ''), ...areas.map((a) => new Option(a.n, a.id))); sel.value = d.areas?.[0] || '';
      const save = (p) => p.catch((x) => say(fehler(x)));
      const btn = (text, fn) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = text; b.onclick = () => fn(b); return b; };
      row.append(t, sel);
      if (d.ok) sel.onchange = () => { if (sel.value && confirm(`${d.name} in den Bereich „${sel.selectedOptions[0].text}“ verschieben?`)) save(F.updateDoc(ref('devices', d.id), {areas: [sel.value]})); else sel.value = d.areas?.[0] || ''; };
      else row.append(btn('Freigeben', () => { if (!sel.value) { say('Bitte zuerst den Bereich wählen.'); return; } save(F.updateDoc(ref('devices', d.id), {ok: true, areas: [sel.value]})); }));
      row.append(btn(d.ok ? 'Entfernen' : 'Ablehnen', () => { if (!d.ok || confirm(`${d.name} entfernen? Das Gerät sieht dann keine Ausgaben mehr.`)) save(F.deleteDoc(ref('devices', d.id))); }));
      return row;
    }));
    if (!list.length) $('devList').textContent = 'Noch kein weiteres Handy.';
  }, onSyncError));
}
