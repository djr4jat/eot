/* Earth Over Time 2 · mp.js — class rooms (online multiplayer), built to be safe for children.
   Everyone keeps their own copy of the world; the room only passes on where each explorer is, which era they are in,
   fixed quick-chat phrases and discoveries. There is one public world and private rooms made by sharing a code.
   Safety: there is no typing anywhere. Names are chosen from word lists (js/words.js) and the server rebuilds them from
   list positions, so no text a player writes ever reaches anyone. Chat is a fixed list of phrases with fixed emoji.
   Limits (enforced by the server too): 100 people online at once, 20 per era in a room.
   Server: server/ (Cloudflare Worker + Durable Object). Address: js/mp-config.js, or ?mp=wss://… for testing. */
import { MP_SERVER } from './mp-config.js';
import { ADJ, CREATURE, BAD_NUM, AVATARS, QUICK_N, PER_ERA, CODE_CH, CODE_RE } from './words.js';

const QUICK = ['👋 Hello!', '👀 Look here!', '🦕 Found one!', '➡️ Follow me', '⏳ Wait for me', '❓ Where are you?', '👍 OK', '🙌 Great find!', '⚠️ Predator nearby!', '🧭 I am lost'].slice(0, QUICK_N);
/* avatars: badge, shirt colour (hue), hat style */
const AV = [['🧭', 200, 'safari'], ['🔭', 140, 'cap'], ['🦴', 30, 'safari'], ['🌿', 100, 'beanie'], ['🐚', 330, 'cap'], ['🌋', 10, 'helmet'], ['🦕', 170, 'helmet'], ['🪨', 260, 'beanie']].slice(0, AVATARS);

export function createMP(T3, ctx) {
  let server = MP_SERVER;
  try { const q = new URLSearchParams(location.search).get('mp'); if (q && /^wss?:\/\//.test(q)) server = q; } catch (e) {}
  const S = { ws: null, code: '', pick: null, av: 0, name: '', id: '', hidden: new Set(), peers: new Map(), retry: 0, kicked: false, refused: false, wantOpen: false, sendT: 0, hb: 0, last: null, waitE: -1, okE: -1 };
  const $ = s => document.querySelector(s);
  const store = { get: k => { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} } };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const avOf = i => AV[i] || AV[0];

  /* ---------- explorer figures for the other players ---------- */
  const bodyG = new T3.CapsuleGeometry(.24, .9, 4, 10); bodyG.translate(0, .75, 0);
  const headG = new T3.SphereGeometry(.17, 14, 10); headG.translate(0, 1.55, 0);
  const brimG = new T3.CylinderGeometry(.3, .3, .03, 16); brimG.translate(0, 1.66, 0);
  const crownG = new T3.CylinderGeometry(.15, .17, .14, 14); crownG.translate(0, 1.74, 0);
  const capG = new T3.SphereGeometry(.19, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2); capG.translate(0, 1.6, 0);
  const peakG = new T3.BoxGeometry(.22, .025, .16); peakG.translate(0, 1.61, .2);
  const beanieG = new T3.SphereGeometry(.185, 14, 10, 0, Math.PI * 2, 0, Math.PI * .55); beanieG.translate(0, 1.58, 0);
  const helmG = new T3.SphereGeometry(.21, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2); helmG.translate(0, 1.59, 0);
  const packG = new T3.BoxGeometry(.32, .4, .16); packG.translate(0, 1.05, -.24);
  const droneG = new T3.BoxGeometry(.5, .08, .5);
  const skin = new T3.MeshStandardMaterial({ color: 0xb98a6a, roughness: .7 }), straw = new T3.MeshStandardMaterial({ color: 0xc9b27a, roughness: .9 }), packM = new T3.MeshStandardMaterial({ color: 0x5a4a32, roughness: .9 }), helmM = new T3.MeshStandardMaterial({ color: 0xe8e0d0, roughness: .4 }), droneM = new T3.MeshStandardMaterial({ color: 0x333a44, roughness: .5, metalness: .3 });
  function label(text, col) {
    const c = document.createElement('canvas'); c.width = 320; c.height = 64; const g = c.getContext('2d');
    g.fillStyle = 'rgba(8,14,30,.75)'; g.beginPath(); if (g.roundRect) g.roundRect(4, 8, 312, 48, 22); else g.rect(4, 8, 312, 48); g.fill();
    g.fillStyle = col; g.fillRect(16, 27, 10, 10);
    g.font = '600 24px system-ui,sans-serif'; g.fillStyle = '#fff'; g.textBaseline = 'middle'; g.fillText(text, 34, 33, 274);
    const t = new T3.CanvasTexture(c); t.colorSpace = T3.SRGBColorSpace;
    const sp = new T3.Sprite(new T3.SpriteMaterial({ map: t, depthWrite: false, transparent: true })); sp.scale.set(2, .4, 1); sp.position.y = 2.25; sp.renderOrder = 6; return sp;
  }
  function figure(p) {
    const a = avOf(p.av), col = 'hsl(' + a[1] + ',65%,52%)', g = new T3.Group();
    const shirt = new T3.MeshStandardMaterial({ color: new T3.Color(col), roughness: .8 }), hatC = new T3.MeshStandardMaterial({ color: new T3.Color('hsl(' + a[1] + ',45%,36%)'), roughness: .85 });
    const parts = [new T3.Mesh(bodyG, shirt), new T3.Mesh(headG, skin), new T3.Mesh(packG, packM)];
    if (a[2] == 'safari') parts.push(new T3.Mesh(brimG, straw), new T3.Mesh(crownG, straw));
    else if (a[2] == 'cap') parts.push(new T3.Mesh(capG, hatC), new T3.Mesh(peakG, hatC));
    else if (a[2] == 'beanie') parts.push(new T3.Mesh(beanieG, hatC));
    else parts.push(new T3.Mesh(helmG, helmM));
    parts.forEach(m => { m.castShadow = true; g.add(m); });
    const drone = new T3.Mesh(droneG, droneM); drone.position.y = -.25; drone.visible = false; g.add(drone);
    g.add(label(a[0] + ' ' + p.name, col));
    g.visible = false; g.userData = { drone: drone }; ctx.scene.add(g); return g;
  }
  function addPeer(d) {
    if (S.peers.has(d.id)) return S.peers.get(d.id);
    const p = { id: d.id, name: d.name || 'Explorer', host: !!d.host, av: d.av | 0, e: d.e == null ? -1 : d.e | 0, x: d.x || 0, y: d.y || 0, z: d.z || 0, r: d.r || 0, m: d.m || 'walk', tx: d.x || 0, ty: d.y || 0, tz: d.z || 0, seen: !!(d.x || d.z) };
    p.g = figure(p); S.peers.set(d.id, p); return p;
  }
  function dropPeer(id) { const p = S.peers.get(id); if (!p) return; ctx.scene.remove(p.g); p.g.traverse(o => { if (o.material && o.material.map) o.material.map.dispose(); }); S.peers.delete(id); }
  function clearPeers() { Array.from(S.peers.keys()).forEach(dropPeer); }

  /* ---------- connection ---------- */
  function connect(code, pick, av) {
    if (!server || !(code === 'public' || CODE_RE.test(code))) return;
    disconnect(true);
    Object.assign(S, { code: code, pick: pick, av: av, kicked: false, refused: false, wantOpen: true, waitE: -1, okE: -1, last: null });
    store.set('eot-mp-pick', JSON.stringify(pick)); store.set('eot-mp-av', String(av)); if (code !== 'public') store.set('eot-mp-last', code);
    const url = server.replace(/\/$/, '') + '/room/' + code + '?a=' + pick[0] + '&c=' + pick[1] + '&n=' + pick[2] + '&av=' + av + '&e=' + ctx.era();
    status('Connecting…');
    let ws; try { ws = new WebSocket(url); } catch (e) { status('Could not connect.'); return; }
    S.ws = ws;
    ws.onopen = () => { S.retry = 0; status(''); };
    ws.onmessage = ev => { let d; try { d = JSON.parse(ev.data); } catch (e) { return; } handle(d); };
    ws.onclose = ev => {
      if (S.ws !== ws) return;
      S.ws = null; S.id = ''; clearPeers();
      if (S.refused) S.wantOpen = false;
      else if (S.wantOpen && S.retry < 6) { S.retry++; status('Connection lost. Trying again (' + S.retry + ')…'); setTimeout(() => { if (S.wantOpen && !S.ws) connect(S.code, S.pick, S.av); }, 1500 * S.retry); }
      else { status('Could not reach the class room server.'); S.wantOpen = false; }
      render();
    };
    render();
  }
  function disconnect(quiet) { S.wantOpen = false; if (S.ws) { const w = S.ws; S.ws = null; try { w.close(1000); } catch (e) {} } clearPeers(); S.id = ''; if (!quiet) { status('You left the room.'); render(); } }
  function send(o) { if (S.ws && S.ws.readyState === 1) try { S.ws.send(JSON.stringify(o)); } catch (e) {} }

  function handle(d) {
    if (d.t === 'refused') { S.refused = true; status(d.text || 'Could not join.'); ctx.toast('👥 ' + esc(d.text || 'Could not join.'), 6000); }
    else if (d.t === 'welcome') {
      S.id = d.id; S.name = d.name; S.av = d.av | 0; (d.peers || []).forEach(addPeer);
      ctx.toast('👥 Joined ' + (S.code === 'public' ? 'the public world' : 'room ' + S.code) + ' as ' + avOf(S.av)[0] + ' ' + esc(S.name) + '. ' + (d.peers || []).length + ' other' + ((d.peers || []).length == 1 ? '' : 's') + ' here.'); render();
    }
    else if (d.t === 'full') {
      S.waitE = d.e; S.last = null;
      const back = S.okE >= 0 && S.okE !== d.e ? S.okE : -1;
      ctx.toast('👥 The ' + esc(ctx.eraName(d.e)) + ' is full online ('  + d.n + ' explorers). ' + (back >= 0 ? 'Taking you back to the ' + esc(ctx.eraName(back)) + '.' : 'Pick another era from the timeline.'), 6000);
      if (back >= 0) ctx.goTo(back, NaN, NaN);
      render();
    }
    else if (d.t === 'join') { addPeer(d); if (S.code !== 'public') ctx.toast('👋 ' + avOf(d.av)[0] + ' ' + esc(d.name) + ' joined', 3000); render(); }
    else if (d.t === 'leave') { const p = S.peers.get(d.id); if (p && S.code !== 'public' && !S.hidden.has(p.name)) ctx.toast(esc(p.name) + ' left', 2500); dropPeer(d.id); render(); }
    else if (d.t === 's') { const p = S.peers.get(d.id) || addPeer(d); const ee = p.e; Object.assign(p, { e: d.e, tx: d.x, ty: d.y, tz: d.z, r: d.r, m: d.m }); if (!p.seen || ee !== d.e) { p.x = d.x; p.y = d.y; p.z = d.z; p.seen = true; render(); } }
    else if (d.t === 'q') { const p = S.peers.get(d.id); if (p && QUICK[d.k] && !S.hidden.has(p.name)) ctx.toast(avOf(p.av)[0] + ' <b>' + esc(p.name) + ':</b> ' + QUICK[d.k] + (p.e !== ctx.era() ? ' <small>(' + esc(ctx.eraName(p.e)) + ')</small>' : where(p)), 5000); }
    else if (d.t === 'f') { const p = S.peers.get(d.id); const nm = ctx.speciesName(d.s); if (p && nm && !S.hidden.has(p.name)) ctx.toast('🔍 ' + esc(p.name) + ' found ' + esc(nm) + (p.e !== ctx.era() ? ' in the ' + esc(ctx.eraName(p.e)) : where(p)), 5000); }
  }
  function where(p) { const pl = ctx.player(), dx = p.x - pl.x, dz = p.z - pl.z, dist = Math.round(Math.hypot(dx, dz)); if (dist < 3) return ''; const fw = -dx * Math.sin(pl.yaw) - dz * Math.cos(pl.yaw), rt = dx * Math.cos(pl.yaw) - dz * Math.sin(pl.yaw), a = Math.atan2(rt, fw), dirs = ['ahead', 'ahead right', 'right', 'behind right', 'behind', 'behind left', 'left', 'ahead left']; return ' <small>(' + dist + ' m ' + dirs[((Math.round(a / (Math.PI / 4)) % 8) + 8) % 8] + ')</small>'; }

  /* ---------- every frame ---------- */
  function tick(dt) {
    if (!S.ws || S.ws.readyState !== 1 || !S.id) return;
    const pl = ctx.player(), e = ctx.era(), md = ctx.mode();
    S.sendT -= dt; S.hb -= dt;
    const L = S.last, moved = !L || L.e !== e || Math.abs(L.x - pl.x) + Math.abs(L.z - pl.z) + Math.abs(L.y - pl.y) > .2 || Math.abs(L.r - pl.yaw) > .08 || L.m !== md;
    if (!ctx.busy() && ((moved && S.sendT <= 0) || S.hb <= 0)) {
      S.sendT = .5; S.hb = 10; S.last = { e: e, x: pl.x, y: pl.y, z: pl.z, r: pl.yaw, m: md };
      if (S.waitE !== e) { S.waitE = -1; S.okE = e; }
      send({ t: 's', e: e, x: pl.x, y: pl.y, z: pl.z, r: pl.yaw, m: md });
    }
    const k = Math.min(1, dt * 6);
    S.peers.forEach(p => {
      const vis = p.seen && p.e === e && S.waitE < 0 && !ctx.busy() && !S.hidden.has(p.name);
      p.g.visible = vis; if (!vis) return;
      p.x += (p.tx - p.x) * k; p.y += (p.ty - p.y) * k; p.z += (p.tz - p.z) * k;
      const fly = p.m === 'fly', gy = ctx.ground(p.x, p.z);
      p.g.position.set(p.x, fly ? p.y - .6 : Math.max(gy, p.y - (p.m === 'swim' ? 1.2 : 0)), p.z);
      p.g.rotation.y = p.r + Math.PI; p.g.userData.drone.visible = fly;
    });
  }

  /* ---------- panel ---------- */
  let msg = '';
  function status(t) { msg = t; const el = $('#mpS'); if (el) el.textContent = t; }
  function newCode() { let s = ''; const r = crypto.getRandomValues(new Uint8Array(6)); for (let i = 0; i < 6; i++) s += CODE_CH[r[i] % CODE_CH.length]; return s; }
  function render() {
    const d = $('#mp'); if (!d || d.style.display !== 'block') return;
    let h = '<button class="cls" id="mpX" aria-label="Close">✕</button><b class="tph">👥 Explore together</b>';
    if (!server) {
      h += '<p>Explore deep time together with other people online.</p><p class="at">Not set up yet: see <b>server/README.md</b> in the project files.</p>';
    } else if (S.ws && S.id) {
      const list = [{ id: S.id, name: S.name, av: S.av, e: S.waitE >= 0 ? -1 : ctx.era(), me: 1 }].concat(Array.from(S.peers.values()));
      const inEra = i => list.filter(p => p.e === i).length;
      h += S.code === 'public' ? '<div class="mpc">🌍 Public world</div>' : '<div class="mpc">Private room <b>' + S.code + '</b> <button id="mpCopy" title="Copy the room code">Copy</button></div>';
      h += '<div class="mpo">' + list.length + ' here · ' + inEra(ctx.era()) + ' of ' + PER_ERA + ' places used in the ' + esc(ctx.eraName(ctx.era())) + '</div>';
      h += '<div class="mpl">' + list.map(p => '<div><em>' + avOf(p.av)[0] + '</em>' + esc(p.name) + (p.me ? ' (you)' : '') + ' <span>' + (p.e >= 0 ? esc(ctx.eraName(p.e)) : 'waiting') + '</span>' + (!p.me ? ' <button data-hide="' + esc(p.name) + '" title="' + (S.hidden.has(p.name) ? 'Show this explorer again' : 'Hide this explorer and their messages') + '">' + (S.hidden.has(p.name) ? 'Show' : '🙈 Hide') + '</button>' : '') + '</div>').join('') + '</div>';
      h += '<div class="mpq">' + QUICK.map((q, i) => '<button data-q="' + i + '">' + q + '</button>').join('') + '</div>';
      h += '<button id="mpLeave">Go offline</button>';
    } else {
      let pk = null; try { pk = JSON.parse(store.get('eot-mp-pick')); } catch (e) {}
      if (!Array.isArray(pk) || pk.length !== 3) pk = [Math.random() * ADJ.length | 0, Math.random() * CREATURE.length | 0, 1 + (Math.random() * 98 | 0)];
      if (BAD_NUM.has(pk[2])) pk[2]++;
      const av = Math.max(0, Math.min(AV.length - 1, +store.get('eot-mp-av') || 0)), last = esc(store.get('eot-mp-last'));
      const opt = (arr, sel) => arr.map((w, i) => '<option value="' + i + '"' + (i === sel ? ' selected' : '') + '>' + esc(w) + '</option>').join('');
      const nums = []; for (let n = 1; n <= 99; n++) if (!BAD_NUM.has(n)) nums.push(n);
      h += '<div class="mpf">Choose your avatar</div><div class="mpa">' + AV.map((a, i) => '<button data-av="' + i + '" class="' + (i === av ? 'on' : '') + '" style="--h:' + a[1] + '" aria-label="Avatar ' + (i + 1) + '">' + a[0] + '</button>').join('') + '</div>';
      h += '<div class="mpf">Your explorer name</div><div class="mpn"><select id="mpA" aria-label="Word">' + opt(ADJ, pk[0]) + '</select><select id="mpK" aria-label="Creature">' + opt(CREATURE, pk[1]) + '</select><select id="mpNum" aria-label="Number">' + nums.map(n => '<option' + (n === pk[2] ? ' selected' : '') + '>' + n + '</option>').join('') + '</select><button id="mpR" title="Pick a random name" aria-label="Random name">🎲</button></div>';
      h += '<small>Names can only be made from these words, so everyone stays safe.</small>';
      h += '<div class="ab"><button id="mpPub" class="pri">🌍 Join the public world</button></div>';
      h += '<div class="mpf">Or play in a private room with friends</div><div class="mpn"><input id="mpC" maxlength="6" value="' + last + '" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="room code" aria-label="Room code" style="text-transform:uppercase"><button id="mpJoin">Join</button><button id="mpNew">New code</button></div>';
    }
    h += '<small id="mpS">' + esc(msg) + '</small><small class="mpp">Only your explorer name, avatar, era and position are shared. There is no typing and no free chat, only the phrases above. Nothing is saved on the server. At most 100 people can be online at once, and 20 in each era.</small>';
    d.innerHTML = h;
    const on = (id, f) => { const el = $(id); if (el) el.onclick = f; };
    const pickNow = () => [+$('#mpA').value, +$('#mpK').value, +$('#mpNum').value];
    const avNow = () => { const b = d.querySelector('[data-av].on'); return b ? +b.dataset.av : 0; };
    d.querySelectorAll('[data-av]').forEach(b => b.onclick = () => { d.querySelectorAll('[data-av]').forEach(x => x.classList.remove('on')); b.classList.add('on'); store.set('eot-mp-av', b.dataset.av); });
    d.querySelectorAll('[data-q]').forEach(b => b.onclick = () => { const k = +b.dataset.q; send({ t: 'q', k: k }); ctx.toast('<b>You:</b> ' + QUICK[k], 2500); });
    d.querySelectorAll('[data-hide]').forEach(b => b.onclick = () => { const n = b.dataset.hide; if (S.hidden.has(n)) S.hidden.delete(n); else S.hidden.add(n); render(); });
    on('#mpX', () => open(false));
    on('#mpR', () => { $('#mpA').selectedIndex = Math.random() * ADJ.length | 0; $('#mpK').selectedIndex = Math.random() * CREATURE.length | 0; $('#mpNum').selectedIndex = Math.random() * $('#mpNum').options.length | 0; });
    on('#mpPub', () => connect('public', pickNow(), avNow()));
    on('#mpJoin', () => { const c = ($('#mpC').value || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); if (!CODE_RE.test(c)) { status('Room codes have 6 characters, from a friend who made the room.'); return; } connect(c, pickNow(), avNow()); });
    on('#mpNew', () => connect(newCode(), pickNow(), avNow()));
    on('#mpLeave', () => disconnect());
    on('#mpCopy', () => { try { navigator.clipboard.writeText(S.code); status('Copied ' + S.code); } catch (e) {} });
  }
  function open(v) { const d = $('#mp'); if (!d) return; if (v === undefined) v = d.style.display !== 'block'; d.style.display = v ? 'block' : 'none'; if (v) render(); }

  return {
    tick: tick, open: open, found: s => send({ t: 'f', s: s }),
    /* may this player travel to era i? at most PER_ERA explorers per era in a room */
    canEnter: i => !(S.ws && S.id) || Array.from(S.peers.values()).filter(p => p.e === i).length < PER_ERA,
    perEra: PER_ERA,
    eraChanged: () => { S.last = null; render(); },
    active: () => !!(S.ws && S.id), configured: () => !!server, count: () => S.peers.size
  };
}
