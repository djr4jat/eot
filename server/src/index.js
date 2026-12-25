/* Earth Over Time 2 · class rooms server (Cloudflare Worker + one Durable Object).
   Every player in every room connects to the same "world" object, so the server can enforce:
     • at most 100 people online at once (all rooms together),
     • at most 20 people in each era (period) of a room,
     • names built only from fixed word lists (no free text at all), avatars from a fixed set,
     • chat only as one of 10 fixed phrases (no free text, no free emoji),
     • room codes with no vowels (they cannot spell words).
   There is one public world (/room/public) and any number of private rooms made by sharing a code. There are no
   moderators or special roles. Nothing about players is stored on the server.

   Client → server:  {t:'s', e,x,y,z,r,m}  position (about twice a second while moving)
                     {t:'q', k}            quick-chat phrase number
                     {t:'f', s}            "I found …" (species id from the game's list)
   Server → client:  {t:'welcome', id, name, av, peers}, {t:'join'}, {t:'leave', id}, {t:'full', e, n}, {t:'refused', text}, and relayed messages. */
import { makeName, AVATARS, QUICK_N, PER_ERA, MAX_ONLINE, ERAS, CODE_RE } from '../../js/words.js';

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    const cors = corsHeaders(req, env);
    if (req.method === 'OPTIONS') return new Response(null, { headers: cors });
    if (url.pathname === '/' || url.pathname === '/health') return new Response('eot2 rooms ok', { headers: cors });
    const m = url.pathname.match(/^\/room\/([^/]+)$/);
    if (!m || !(m[1] === 'public' || CODE_RE.test(m[1]))) return new Response('not found', { status: 404, headers: cors });
    if (req.headers.get('Upgrade') !== 'websocket') return new Response('expected a WebSocket', { status: 426, headers: cors });
    if (!originOK(req, env)) return new Response('this page may not join rooms', { status: 403 });
    return env.ROOM.get(env.ROOM.idFromName('world')).fetch(req);
  }
};

function originOK(req, env) {
  const o = req.headers.get('Origin');
  if (!o) return true; /* the Windows app's own window and command-line tools send no Origin */
  return (env.ALLOWED_ORIGINS || '').split(',').map(s => s.trim()).filter(Boolean).includes(o);
}
function corsHeaders(req, env) { const o = req.headers.get('Origin') || ''; return originOK(req, env) && o ? { 'Access-Control-Allow-Origin': o, 'Vary': 'Origin' } : {}; }
const num = (v, lim) => { v = +v; return Number.isFinite(v) ? Math.max(-lim, Math.min(lim, Math.round(v * 100) / 100)) : 0; };
const SPECIES_RE = /^[a-z]{2,20}$/;

export class Room {
  constructor(state, env) { this.state = state; this.env = env; }

  async fetch(req) {
    const url = new URL(req.url), q = url.searchParams;
    const code = url.pathname.split('/').pop();
    const all = this.state.getWebSockets();
    if (all.length >= MAX_ONLINE) return reject('full', 'All ' + MAX_ONLINE + ' places are taken right now. Please try again later.');
    const name = makeName(q.get('a'), q.get('c'), q.get('n'));
    if (!name) return reject('name', 'Please choose your explorer name from the lists.');
    const av = Math.max(0, Math.min(AVATARS - 1, q.get('av') | 0));
    let e = q.get('e') | 0; if (e < 0 || e >= ERAS) e = 0;
    const inRoom = this.state.getWebSockets(code).map(w => w.deserializeAttachment()).filter(Boolean);
    const inEra = inRoom.filter(p => p.e === e).length;
    const id = Math.random().toString(36).slice(2, 8);
    const me = { id, code, name, av, e: inEra >= PER_ERA ? -1 : e, x: 0, y: 0, z: 0, r: 0, m: 'walk' };
    const pair = new WebSocketPair(), [client, server] = Object.values(pair);
    this.state.acceptWebSocket(server, [code]);
    server.serializeAttachment(me);
    server.send(JSON.stringify({ t: 'welcome', id, name, av, online: all.length + 1, peers: inRoom.filter(p => p.e >= 0) }));
    if (me.e < 0) server.send(JSON.stringify({ t: 'full', e, n: PER_ERA }));
    this.room(code, { t: 'join', id, name, av, e: me.e }, server);
    return new Response(null, { status: 101, webSocket: client });

    function reject(why, text) {
      const pair = new WebSocketPair(), [c, s] = Object.values(pair);
      s.accept(); s.send(JSON.stringify({ t: 'refused', why, text })); s.close(4001, why);
      return new Response(null, { status: 101, webSocket: c });
    }
  }

  room(code, msg, except) {
    const s = JSON.stringify(msg);
    for (const w of this.state.getWebSockets(code)) if (w !== except) { try { w.send(s); } catch (e) {} }
  }

  async webSocketMessage(ws, raw) {
    if (typeof raw !== 'string' || raw.length > 300) return;
    let d; try { d = JSON.parse(raw); } catch (e) { return; }
    const me = ws.deserializeAttachment(); if (!me) return;
    if (d.t === 's') {
      let e = d.e | 0; if (e < 0 || e >= ERAS) return;
      if (e !== me.e) {
        const n = this.state.getWebSockets(me.code).filter(w => w !== ws).map(w => w.deserializeAttachment()).filter(p => p && p.e === e).length;
        if (n >= PER_ERA) { ws.send(JSON.stringify({ t: 'full', e, n: PER_ERA })); return; }
      }
      Object.assign(me, { e, x: num(d.x, 1e5), y: num(d.y, 1e4), z: num(d.z, 1e5), r: num(d.r, 10), m: ['walk', 'fly', 'swim', 'climb', 'ride'].includes(d.m) ? d.m : 'walk' });
      ws.serializeAttachment(me);
      this.room(me.code, { t: 's', id: me.id, e: me.e, x: me.x, y: me.y, z: me.z, r: me.r, m: me.m }, ws);
    } else if (me.e < 0) {
      return; /* waiting for a place in an era: nothing else is passed on */
    } else if (d.t === 'q') {
      const k = d.k | 0; if (k < 0 || k >= QUICK_N) return;
      this.room(me.code, { t: 'q', id: me.id, k }, ws);
    } else if (d.t === 'f') {
      if (typeof d.s !== 'string' || !SPECIES_RE.test(d.s)) return;
      this.room(me.code, { t: 'f', id: me.id, s: d.s }, ws);
    }
  }

  async webSocketClose(ws) { this.leave(ws); }
  async webSocketError(ws) { this.leave(ws); }
  leave(ws) {
    const me = ws.deserializeAttachment();
    try { ws.close(1000, 'bye'); } catch (e) {}
    if (!me) return;
    this.room(me.code, { t: 'leave', id: me.id }, ws);
  }
}
