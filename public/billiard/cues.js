/* Billiards: the cues. Each opens at a level (the server checks the level: CUES in src/index.js). Only the look changes, never the shot */
import * as THREE from '../hoops/lib/three.module.min.js';
/* wood = the shaft, a and b = the butt, ring = the metal, art = the drawing on the butt, wrap = the grip */
export const CUES = {
  q1: { name: 'السوداء', lvl: 1, wood: '#D9B26C', a: '#1B1916', b: '#1B1916', ring: '#C9A227', art: '' },
  q2: { name: 'الجوز', lvl: 3, wood: '#E3C388', a: '#5B3318', b: '#8A5528', ring: '#D8D3C6', art: 'grain' },
  q3: { name: 'الأسنّة', lvl: 6, wood: '#E6C78E', a: '#7E2323', b: '#F1E2C0', ring: '#D8D3C6', art: 'points', wrap: '#2A1512' },
  q4: { name: 'الحلقات', lvl: 10, wood: '#E3C388', a: '#1D3F73', b: '#DCE6F2', ring: '#D8D3C6', art: 'rings' },
  q5: { name: 'المعيّنات', lvl: 14, wood: '#D9B26C', a: '#1C5A3C', b: '#F1E2C0', ring: '#C9A227', art: 'diamonds', wrap: '#12241B' },
  q6: { name: 'الحلزونية', lvl: 18, wood: '#EAD3A4', a: '#4A2470', b: '#D9A8F0', ring: '#D8D3C6', art: 'spiral' },
  q7: { name: 'الفضية', lvl: 23, wood: '#C9CDD2', a: '#2B2F36', b: '#C9CDD2', ring: '#E8ECF0', art: 'points', wrap: '#14161A' },
  q8: { name: 'اللهب', lvl: 30, wood: '#2A2420', a: '#1A0E0A', b: '#F0641E', ring: '#F2B632', art: 'flame' },
  q9: { name: 'النجوم', lvl: 38, wood: '#23283A', a: '#101528', b: '#F4DE92', ring: '#F2D06B', art: 'stars', wrap: '#080B16' },
  q10: { name: 'الذهبية', lvl: 50, wood: '#F0D9A0', a: '#8C6A12', b: '#FFE9A6', ring: '#FFE08A', art: 'royal', wrap: '#2A1F06' },
};
export const cueOf = id => CUES[id] ? id : 'q1';
/* the butt unrolled: across = around the cue, down = from the joint to the end */
function draw(c, w = 256, h = 768) {
  const k = document.createElement('canvas'); k.width = w; k.height = h; const g = k.getContext('2d'); g.fillStyle = c.a; g.fillRect(0, 0, w, h); g.fillStyle = c.b;
  const poly = (...p) => { g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fill(); }, n = 4, s = w / n;
  const dia = (x, y, rx, ry) => poly([x, y - ry], [x + rx, y], [x, y + ry], [x - rx, y]);
  if (c.art === 'grain') { g.globalAlpha = .5; for (let i = 0; i < 26; i++) { const x = i * w / 26; g.beginPath(); g.moveTo(x, 0); for (let y = 0; y <= h; y += 24) g.lineTo(x + Math.sin(y / 70 + i * 1.7) * 5, y); g.lineWidth = 1 + i % 3; g.strokeStyle = c.b; g.stroke(); } g.globalAlpha = 1; }
  if (c.art === 'points' || c.art === 'royal') for (let i = 0; i < n; i++) { poly([i * s + s * .12, 0], [i * s + s * .88, 0], [i * s + s / 2, h * .36]); g.fillStyle = c.a; poly([i * s + s * .3, 0], [i * s + s * .7, 0], [i * s + s / 2, h * .22]); g.fillStyle = c.b; }
  if (c.art === 'rings') for (const [y, t] of [[.06, 10], [.1, 26], [.17, 10], [.3, 6], [.33, 6], [.62, 6], [.65, 6], [.78, 10], [.82, 26], [.9, 10]]) g.fillRect(0, y * h, w, t);
  if (c.art === 'diamonds') for (const y of [.1, .24, .76, .9]) for (let i = 0; i < n; i++) { dia(i * s + s / 2, y * h, s * .36, h * .055); g.fillStyle = c.a; dia(i * s + s / 2, y * h, s * .16, h * .025); g.fillStyle = c.b; }
  if (c.art === 'spiral') { g.lineWidth = 20; g.strokeStyle = c.b; for (let i = -1; i < 9; i++) for (const o of [0, 34]) { g.lineWidth = o ? 6 : 20; g.beginPath(); g.moveTo(-10, i * h / 8 + o); g.lineTo(w + 10, (i + 1) * h / 8 + o); g.stroke(); } }
  if (c.art === 'flame') { for (const [o, m, col] of [[0, 1, '#B3260F'], [0, .74, c.b], [0, .45, '#FFD25A']]) { g.fillStyle = col; for (let i = 0; i < n * 2; i++) { const x = i * s / 2, t = h * (i % 2 ? .5 : .68) * m; g.beginPath(); g.moveTo(x, h); g.quadraticCurveTo(x - 4, h - t * .5, x + s * .3, h - t); g.quadraticCurveTo(x + s * .56, h - t * .45, x + s / 2, h); g.fill(); } } }
  if (c.art === 'stars') { let r = 5; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 60; i++) { g.globalAlpha = .4 + rnd() * .6; const z = 1 + rnd() * 2; g.fillRect(rnd() * w, rnd() * h, z, z); } g.globalAlpha = 1; for (const y of [.1, .22, .8, .92]) for (let i = 0; i < n; i++) { const x = (i + (y * 50 | 0) % 2 / 2) * s + s / 4, q = s * .3; g.beginPath(); for (let j = 0; j < 10; j++) { const a = j * Math.PI / 5 - Math.PI / 2, d = j % 2 ? q * .42 : q; g.lineTo(x + Math.cos(a) * d, y * h + Math.sin(a) * d * 1.5); } g.fill(); } }
  if (c.art === 'royal') { for (let i = 0; i < n; i++) dia(i * s, h * .3, s * .16, h * .04); for (const y of [.74, .78, .94]) g.fillRect(0, y * h, w, 6); for (let i = 0; i < n; i++) dia(i * s + s / 2, h * .86, s * .3, h * .05); }
  if (c.wrap) { g.fillStyle = c.wrap; g.fillRect(0, h * .4, w, h * .3); g.globalAlpha = .18; g.fillStyle = '#fff'; for (let y = h * .4; y < h * .7; y += 6) g.fillRect(0, y, w, 1.5); g.globalAlpha = 1; }
  return k;
}
const made = {};
/* the cue as a 3D group: the tip at 0, going down */
export function cueMesh(id) {
  if (made[id]) return made[id]; const c = CUES[id], G = new THREE.Group(), std = o => new THREE.MeshStandardMaterial(o), ring = std({ color: c.ring, roughness: .3, metalness: .6 });
  const add = (r1, r2, l, y, m) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, l, 20), m); o.position.y = y; o.castShadow = true; G.add(o); }, t = new THREE.CanvasTexture(draw(c)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = THREE.RepeatWrapping;
  add(.0062, .0062, .012, -.006, std({ color: 0x3f7fae, roughness: 1 })); add(.0064, .0064, .02, -.022, std({ color: 0xf4eddb })); add(.0064, .0105, .78, -.422, std({ color: c.wood, roughness: .4 })); add(.0107, .011, .03, -.827, ring); add(.011, .0145, .56, -1.122, std({ map: t, roughness: .33 })); add(.0147, .0147, .02, -1.412, ring);
  return made[id] = G;
}
/* a small flat picture for the list */
export function cueIcon(id, w = 300, h = 16) {
  const c = CUES[id], k = document.createElement('canvas'), s = 2; k.width = w * s; k.height = h * s; const g = k.getContext('2d'); g.scale(s, s); const y = (x, m) => h / 2 - (3 + 4 * x / w) * m;
  const part = (x1, x2, f) => { g.fillStyle = f; g.beginPath(); g.moveTo(x1, y(x1, 1)); g.lineTo(x2, y(x2, 1)); g.lineTo(x2, y(x2, -1)); g.lineTo(x1, y(x1, -1)); g.fill(); };
  part(0, 3, '#3f7fae'); part(3, 7, '#f4eddb'); part(7, w * .56, c.wood); g.save(); const a = w * .58, b = w - 4; g.beginPath(); g.moveTo(a, y(a, 1)); g.lineTo(b, y(b, 1)); g.lineTo(b, y(b, -1)); g.lineTo(a, y(a, -1)); g.clip(); g.translate(a, h); g.rotate(-Math.PI / 2); g.drawImage(draw(c), 0, 0, 128, 768, 0, 0, h, b - a); g.restore(); part(w * .56, a, c.ring); part(b, w, c.ring);
  const l = g.createLinearGradient(0, 0, 0, h); l.addColorStop(.15, 'rgba(255,255,255,.28)'); l.addColorStop(.45, 'rgba(255,255,255,0)'); l.addColorStop(.9, 'rgba(0,0,0,.45)'); g.globalCompositeOperation = 'source-atop'; g.fillStyle = l; g.fillRect(0, 0, w, h);
  return k;
}
