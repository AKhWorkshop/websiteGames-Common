/* Billiards: the rules of 8-ball and 9-ball (WPA), without any drawing. Teams 0 and 1, of one or two players.
   Seats: 0 and 2 are team 0, 1 and 3 are team 1; the two partners shoot in turn. 8-ball groups: 's' solids 1-7, 't' stripes 9-15 */
import { R, HL, HW, VMAX, MAX_SPIN, newBall, free, runShot } from './physics.js';
export const kind = id => id === 0 ? 'cue' : id === 8 ? '8' : id < 8 ? 's' : 't';
const HEAD = HL / 2, FOOT = -HL / 2, NEAR = 3e-4;
export function rack(rnd = Math.random, type = 8) {
  const mix = a => { for (let i = a.length - 1; i > 0; i--) { const j = rnd() * (i + 1) | 0;[a[i], a[j]] = [a[j], a[i]]; } return a; };
  let slot, rows;
  if (type === 9) { slot = [1, ...mix([2, 3, 4, 5, 6, 7, 8])]; slot.splice(4, 0, 9); rows = [1, 2, 3, 2, 1]; }   // a diamond: 1 in front, 9 in the middle
  else {
    const s = mix([1, 2, 3, 4, 5, 6, 7]), t = mix([9, 10, 11, 12, 13, 14, 15]); slot = Array(15).fill(0); rows = [1, 2, 3, 4, 5];
    slot[4] = 8; const c = mix([s.pop(), t.pop()]); slot[10] = c[0]; slot[14] = c[1];
    const rest = mix([...s, ...t]); for (let i = 0; i < 15; i++) if (!slot[i]) slot[i] = rest.pop();
  }
  const B = [newBall(0, 0, HEAD)]; let k = 0;
  rows.forEach((n, r) => { for (let i = 0; i < n; i++) B[slot[k++]] = newBall(slot[k - 1], (i - (n - 1) / 2) * (2 * R + 1.2e-4) + (rnd() - .5) * 5e-5, FOOT - r * (R * Math.sqrt(3) + 1.2e-4) + (rnd() - .5) * 5e-5); });
  return B;
}
/* put a ball back on the foot spot, or the nearest free place behind it */
export function respot(B, id) {
  const b = B[id]; for (let i = 0; i < 400; i++) { const z = FOOT - i * .003, zz = z < -HL + R ? FOOT + (i - 200) * .003 : z; if (free(B, 0, zz, id)) { Object.assign(b, newBall(id, 0, zz)); return; } }
}
export class Game {
  /* o: type 8 or 9, size = players in a team, call = the pocket of the 8 is named, clock = seconds for a shot (0 = no limit) */
  constructor(first = 0, o = {}) {
    this.type = o.type === 9 ? 9 : 8; this.size = o.size === 2 ? 2 : 1; this.call = o.call !== false; this.clock = +o.clock || 0;
    this.turn = first; this.up = [0, 0]; this.group = [null, null]; this.phase = 'break'; this.hand = 'head'; this.winner = null; this.shots = 0;
    this.fouls = [0, 0]; this.push = false; this.ask = null;
  }
  copy() { return Object.assign(new Game(), info(this)); }
  get seat() { return this.turn + 2 * this.up[this.turn]; }
  left(B, t) { const g = this.group[t]; return g ? B.filter(b => b.on && kind(b.id) === g).map(b => b.id) : null; }
  /* balls this team may hit first */
  legal(B, t = this.turn) {
    if (this.type === 9) { const l = B.find(b => b.on && b.id); return l ? [l.id] : []; }
    if (!this.group[t]) return B.filter(b => b.on && b.id && b.id !== 8).map(b => b.id);
    const l = this.left(B, t); return l.length ? l : [8];
  }
  onEight(l) { return this.type === 8 && l.length === 1 && l[0] === 8; }
  /* where the cue ball may be put */
  canPlace(B, x, z) { return free(B, x, z) && (this.hand !== 'head' || z >= HEAD - 1e-9); }
  /* what the judge has to know from before the shot */
  look(B) {
    const frozen = {}; for (const b of B) if (b.on) { const f = frozen[b.id] = []; if (HW - R - Math.abs(b.x) < NEAR) f.push([-Math.sign(b.x), 0]); if (HL - R - Math.abs(b.z) < NEAR) f.push([0, -Math.sign(b.z)]); }
    return { legal: this.legal(B), head: this.hand === 'head' && this.phase !== 'break', frozen };
  }
  pass(out) {   // the end of a shot: the fouls in a row, and the partner's turn
    const me = out.me; if (this.size === 2) this.up[me] = 1 - this.up[me];
    this.fouls[me] = out.foul && !(out.foul === 'weak') ? this.fouls[me] + 1 : 0; out.row = this.fouls[me];
    if (this.type === 9 && out.row >= 3) { this.winner = out.win = 1 - me; out.three = true; }
    return out;
  }
  /* the shot is over. was = look() before the shot, ev = what happened, o = {push, pocket}. Changes the balls when one goes back */
  judge(B, was, ev, o = {}) {
    const me = this.turn, op = 1 - me, brk = this.phase === 'break', nine = this.type === 9, push = !!(o.push && this.push), legal = was.legal;
    const out = { me, foul: null, pots: [], group: null, again: false, win: null }, stuck = {}; for (const id in was.frozen) stuck[id] = [...was.frozen[id]];
    let first = null, rail = false, over = false, inside = false, where = null; const rails = new Set();
    for (const e of ev) {
      if (e.t === 'ball' && first === null && (e.a === 0 || e.b === 0)) { first = e.a || e.b; inside = (e.a ? e.za : e.zb) >= HEAD; }
      if (e.t === 'rail') {
        if (first === null && e.a === 0 && e.z < HEAD) over = true;
        // a ball that already rests on a cushion does not count when it is only pressed into it
        const s = stuck[e.a] || [], k = s.findIndex(n => n[0] * e.nx + n[1] * e.nz > .99); if (k >= 0) { s.splice(k, 1); continue; }
        if (first !== null) rail = true; if (e.a) rails.add(e.a);
      }
      if (e.t === 'pot') { out.pots.push(e.a); if (e.a === 8) where = e.p; }
    }
    this.shots++; const cue = out.pots.includes(0), last = out.pots.includes(nine ? 9 : 8), balls = out.pots.filter(i => i && (nine || i !== 8));
    if (cue) out.foul = 'cue';
    else if (push) out.push = true;
    else if (first === null) out.foul = 'none';
    else if ((!brk || nine) && !legal.includes(first)) out.foul = 'wrong';
    else if (was.head && inside && !over) out.foul = 'head';
    else if (brk ? !out.pots.length && rails.size < 4 : !out.pots.length && !rail) out.foul = brk ? 'weak' : 'rail';
    this.push = nine && brk && !out.foul;
    this.phase = 'play';
    if (last) {
      if (nine) { if (!out.foul && !push) { this.winner = out.win = me; return out; } respot(B, 9); out.back = 9; }
      else if (brk) { respot(B, 8); out.back = 8; }
      else { const on = this.onEight(legal), miss = on && this.call && o.pocket != null && o.pocket !== where; if (miss) out.pocket = true; this.winner = out.win = !out.foul && on && !miss ? me : op; return out; }
    }
    if (!nine && !brk && !out.foul && !this.group[me] && balls.length) { const g = kind(balls[0]); this.group[me] = out.group = g; this.group[op] = g === 's' ? 't' : 's'; }
    const mine = nine || brk || !this.group[me] ? balls.length > 0 || (brk && last) : balls.some(i => kind(i) === this.group[me]);
    out.again = !out.foul && !push && mine; if (!out.again) this.turn = op;
    this.hand = out.foul && out.foul !== 'weak' ? (brk && !nine ? 'head' : 'any') : null;
    // choices: a weak break, the 8 on the break, and a push out
    if (out.foul === 'weak') this.ask = { who: op, why: 'weak', opts: nine ? ['play', 'again'] : ['play', 'rack', 'again'] };
    else if (brk && !nine && last) this.ask = { who: this.turn, why: out.foul ? 'eightFoul' : 'eight', opts: ['play', 'rack'] };
    else if (push && !cue) this.ask = { who: op, why: 'push', opts: ['play', 'back'] };
    if (cue) this.replaceCue(B);
    return this.pass(out);
  }
  /* the answer to a choice: gives the balls (new ones after a new rack), or null when it is not allowed */
  answer(B, o) {
    const a = this.ask; if (!a || !a.opts.includes(o)) return null; this.ask = null;
    if (o === 'play') return B;
    this.turn = o === 'rack' ? a.who : 1 - a.who; if (o === 'back') return B;
    this.phase = 'break'; this.hand = 'head'; this.group = [null, null]; this.fouls = [0, 0]; this.push = false; return rack(Math.random, this.type);
  }
  /* no shot in time */
  late() {
    const me = this.turn, out = { me, foul: 'time', pots: [], group: null, again: false, win: null }; this.turn = 1 - me; this.push = false; this.hand = this.phase === 'break' ? 'head' : 'any'; return this.pass(out);
  }
  replaceCue(B) {
    for (let i = 0; i < 400; i++) { const x = (i % 2 ? 1 : -1) * Math.ceil(i / 2) * .003 % (HW - R), z = HEAD + (i / 100 | 0) * .08; if (free(B, x, z)) { Object.assign(B[0], newBall(0, x, z)); return; } }
  }
}
/* ---------- over the network: the host's device keeps the true table (Host) and sends every change to all players ---------- */
export const pack = B => B.map(b => b.on ? [b.x, b.z] : 0);
export const unpack = a => a.map((p, i) => { const b = newBall(i, p ? p[0] : 0, p ? p[1] : 9); b.on = !!p; return b; });
export const info = G => JSON.parse(JSON.stringify({ ...G }));
export class Host {
  constructor(first = 0, opts = {}) { this.n = 0; this.opts = opts; this.fresh(first); }
  fresh(first) { this.first = first; this.G = new Game(first, this.opts); this.B = rack(Math.random, this.G.type); return this.put({}); }
  put(more) { return this.view = { n: ++this.n, after: pack(this.B), game: info(this.G), first: this.first, ...more }; }
  /* a player's shot: the new view, or null when it is not allowed (not his turn, an old message, a bad place) */
  shot(seat, s) {
    const G = this.G, B = this.B; if (!s || s.n !== this.n || seat !== G.seat || G.winner !== null || G.ask) return null;
    const v = ['x', 'z', 'dx', 'dz', 'sp', 'side', 'top'].map(k => +s[k]); if (!v.every(Number.isFinite)) return null;
    let [x, z, dx, dz, sp, side, top] = v; const l = Math.sqrt(dx * dx + dz * dz), q = Math.sqrt(side * side + top * top); if (l < .5) return null; dx /= l; dz /= l; sp = Math.max(.2, Math.min(VMAX, sp)); if (q > MAX_SPIN) { side *= MAX_SPIN / q; top *= MAX_SPIN / q; }
    if (G.hand) { if (!G.canPlace(B, x, z)) return null; B[0].x = x; B[0].z = z; }
    const push = !!(s.push && G.push), pocket = Number.isInteger(s.pocket) && s.pocket >= 0 && s.pocket < 6 ? s.pocket : null;
    const before = pack(B), was = G.look(B), C = unpack(before), r = G.judge(C, was, runShot(C, dx, dz, sp, side, top), { push, pocket }); this.B = unpack(pack(C));
    return this.put({ before, shot: { dx, dz, sp, side, top, push, pocket }, by: seat, r });
  }
  choose(seat, a) {
    const G = this.G; if (!a || a.n !== this.n || !G.ask || seat !== G.seat) return null; const B = G.answer(this.B, a.o); if (!B) return null; this.B = B; return this.put({ note: 'ask', o: a.o, by: seat });
  }
  late() { const G = this.G; if (!G.clock || G.winner !== null || G.ask) return null; const by = G.seat, r = G.late(); return this.put({ note: 'time', by, r }); }
}
