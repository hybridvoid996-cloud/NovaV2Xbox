// The All-time and Monthly boards on the terrace, and the statue of whoever is number one all-time.
//
// Scores live in Nova's database next to the online room, in a room of their own that only holds scores:
//   novaHoops/rooms/BGTOP/players/{account id}topslot   {name, j: '{"k":all-time KOs,"m":KOs this month,"mo":"2026-12","c":fighter}'}
// ("O" is never used in Hoops game codes, so no Hoops game can ever land on BGTOP.) The Hoops rules already let every
// signed-in Nova account read that room and write only its own entry, so nothing new had to be opened up.
// Only KOs from real online fights count; practice and dummies never do.
import * as THREE from '/vendor/three/three.module.min.js';
import { fire } from './net.mjs?v=5';
import { Fighter } from './rig.mjs?v=29';
import { FIGHTERS, dressFighter } from './dragon-slayer.mjs?v=63';
import { STYLES } from './anims.mjs?v=17';
import { POSES } from './emotes.mjs?v=3';

const ROOM = 'novaHoops/rooms/BGTOP/players', SLOT = 'topslot';
export const monthKey = (d = new Date()) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
const MONTHS = ['JANUARY', 'FEBRUARY', 'MARCH', 'APRIL', 'MAY', 'JUNE', 'JULY', 'AUGUST', 'SEPTEMBER', 'OCTOBER', 'NOVEMBER', 'DECEMBER'];
const hex = (n) => '#' + n.toString(16).padStart(6, '0');

let myName = null;
async function who() {
  const { auth, db, fb } = await fire(), u = auth.currentUser; if (!u || u.isAnonymous) return null;
  if (myName === null) { try { myName = (await fb.get(fb.ref(db, 'novaAccounts/' + u.uid + '/name'))).val(); } catch { /* use the fallback */ } myName = String(myName || u.displayName || 'Player').slice(0, 24); }
  return { u, db, fb };
}
// put my numbers up. Returns false when you're not signed in
export async function postScore(e) {
  const w = await who(); if (!w) return false;
  await w.fb.set(w.fb.ref(w.db, ROOM + '/' + w.u.uid + SLOT), { name: myName, j: JSON.stringify(e) }); return true;
}
// everybody's numbers. null = can't read them (not signed in)
export async function readScores() {
  const w = await who(); if (!w) return null;
  const v = (await w.fb.get(w.fb.ref(w.db, ROOM))).val() || {}, out = [];
  for (const [id, r] of Object.entries(v)) {
    if (!id.endsWith(SLOT) || !r || typeof r.name !== 'string') continue; let j = null; try { j = JSON.parse(r.j); } catch { continue; }
    if (!j || typeof j !== 'object') continue; out.push({ me: id === w.u.uid + SLOT, name: r.name.slice(0, 24), k: Math.max(0, j.k | 0), m: Math.max(0, j.m | 0), mo: String(j.mo || ''), c: FIGHTERS[j.c] ? j.c : 'dragon' });
  }
  return out;
}
// the two lists the boards show
export function ranks(list) {
  const mo = monthKey();
  return {
    all: list.filter((r) => r.k > 0).sort((a, b) => b.k - a.k).slice(0, 6).map((r) => ({ ...r, n: r.k })),
    month: list.filter((r) => r.mo === mo && r.m > 0).sort((a, b) => b.m - a.m).slice(0, 6).map((r) => ({ ...r, n: r.m })),
  };
}

// ---------- the boards ----------
// t = { title, sub, color, rows: [{name, n, c, me}], note }
export function drawBoard(cv, t) {
  const g = cv.getContext('2d'), W = cv.width, H = cv.height, col = t.color;
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H);
  let gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#11142a'); gr.addColorStop(1, '#090b16'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  g.globalAlpha = 0.05; g.strokeStyle = '#fff'; g.lineWidth = 2; for (let x = -H; x < W; x += 34) { g.beginPath(); g.moveTo(x, H); g.lineTo(x + H, 0); g.stroke(); } g.globalAlpha = 1;
  // header
  gr = g.createLinearGradient(0, 0, W, 0); gr.addColorStop(0, col); gr.addColorStop(1, shade(col, -0.45)); g.fillStyle = gr; g.fillRect(0, 0, W, 118);
  g.fillStyle = 'rgba(255,255,255,.16)'; g.fillRect(0, 0, W, 6); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, 112, W, 6);
  icon(g, t.icon, 66, 59, col);
  g.fillStyle = '#fff'; g.font = '900 64px "Nova Inter",system-ui,sans-serif'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowOffsetY = 4; g.fillText(t.title, 122, 62); g.shadowColor = 'transparent';
  g.font = '800 26px "Nova Inter",system-ui,sans-serif'; g.textAlign = 'right'; g.fillStyle = 'rgba(255,255,255,.78)'; g.fillText(t.sub, W - 36, 62);
  // rows
  const medal = ['#f0c24b', '#d3dae6', '#d98c52'];
  for (let i = 0; i < 6; i++) {
    const r = t.rows[i], y = 136 + i * 82, top = i === 0 && r;
    if (top) { gr = g.createLinearGradient(20, 0, W - 20, 0); gr.addColorStop(0, hexA(col, 0.55)); gr.addColorStop(1, hexA(col, 0.08)); g.fillStyle = gr; } else g.fillStyle = i % 2 ? 'rgba(255,255,255,.045)' : 'rgba(255,255,255,.075)';
    rr(g, 20, y, W - 40, 72, 14); g.fill();
    if (r && r.me) { g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 3; rr(g, 21.5, y + 1.5, W - 43, 69, 13); g.stroke(); }
    g.beginPath(); g.arc(70, y + 36, 25, 0, Math.PI * 2); g.fillStyle = r && i < 3 ? medal[i] : '#262c48'; g.fill();
    g.fillStyle = r && i < 3 ? '#1a1424' : '#aab2cc'; g.font = '900 28px "Nova Inter",system-ui,sans-serif'; g.textAlign = 'center'; g.fillText(String(i + 1), 70, y + 37);
    if (!r) { g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(124, y + 34, 90, 5); continue; }
    g.fillStyle = hex(FIGHTERS[r.c].main); rr(g, 112, y + 14, 8, 44, 4); g.fill();
    g.textAlign = 'left'; g.fillStyle = '#f2f4fb'; g.font = (top ? '900 ' : '800 ') + '40px "Nova Inter",system-ui,sans-serif'; g.fillText(fit(g, r.name + (r.me ? ' (you)' : ''), 560), 136, y + 30);
    g.font = '700 21px "Nova Inter",system-ui,sans-serif'; g.fillStyle = 'rgba(220,226,245,.6)'; g.fillText(FIGHTERS[r.c].name, 137, y + 58);
    g.textAlign = 'right'; g.font = '900 42px "Nova Inter",system-ui,sans-serif'; g.fillStyle = '#fff'; const n = r.n.toLocaleString('en-US'); g.fillText(n, W - 104, y + 38);
    g.font = '800 22px "Nova Inter",system-ui,sans-serif'; g.fillStyle = 'rgba(220,226,245,.6)'; g.fillText('KOs', W - 42, y + 40);
  }
  if (t.note) {
    g.fillStyle = 'rgba(8,10,20,.78)'; rr(g, 150, 300, W - 300, 120, 18); g.fill(); g.strokeStyle = hexA(col, 0.9); g.lineWidth = 3; g.stroke();
    g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = '800 32px "Nova Inter",system-ui,sans-serif'; g.fillText(t.note, W / 2, 346); g.font = '700 22px "Nova Inter",system-ui,sans-serif'; g.fillStyle = 'rgba(220,226,245,.7)'; g.fillText(t.note2 || '', W / 2, 386);
  }
}
function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function fit(g, s, w) { if (g.measureText(s).width <= w) return s; while (s.length > 1 && g.measureText(s + '…').width > w) s = s.slice(0, -1); return s + '…'; }
function shade(c, k) { const n = parseInt(c.slice(1), 16), f = (v) => Math.max(0, Math.min(255, Math.round(v * (1 + k)))); return 'rgb(' + f(n >> 16) + ',' + f((n >> 8) & 255) + ',' + f(n & 255) + ')'; }
function hexA(c, a) { const n = parseInt(c.slice(1), 16); return 'rgba(' + (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')'; }
// a crown for all-time, a lightning bolt for this month
function icon(g, kind, x, y) {
  g.save(); g.translate(x, y); g.fillStyle = '#fff'; g.shadowColor = 'rgba(0,0,0,.4)'; g.shadowOffsetY = 3; g.beginPath();
  if (kind === 'crown') { g.moveTo(-30, 20); g.lineTo(-34, -16); g.lineTo(-15, 0); g.lineTo(0, -26); g.lineTo(15, 0); g.lineTo(34, -16); g.lineTo(30, 20); g.closePath(); g.fill(); g.fillRect(-30, 24, 60, 8); }
  else { g.moveTo(8, -32); g.lineTo(-22, 6); g.lineTo(-2, 6); g.lineTo(-10, 32); g.lineTo(22, -8); g.lineTo(2, -8); g.closePath(); g.fill(); }
  g.restore();
}
export function boardTitles(i) {
  const d = new Date(), left = new Date(d.getFullYear(), d.getMonth() + 1, 1) - d, days = Math.ceil(left / 864e5);
  return i ? { title: 'MONTHLY', sub: MONTHS[d.getMonth()] + ' · ' + days + (days === 1 ? ' DAY LEFT' : ' DAYS LEFT'), color: '#3b78d8', icon: 'bolt' } : { title: 'ALL-TIME', sub: 'MOST KOs EVER', color: '#7a56e0', icon: 'crown' };
}

// ---------- the statue ----------
// A stone copy of the number one fighter, flexing, on a pedestal with their name on it. Built once from the same
// body as everyone else, then frozen: it never animates, so it costs nothing per frame.
export class Statue {
  constructor(scene, parts, at, low) {
    this.parts = parts; this.at = at; this.low = low; this.g = new THREE.Group(); this.g.position.set(at.x, at.y, at.z); scene.add(this.g);
    const stone = new THREE.MeshLambertMaterial({ color: 0x9c9aa3, flatShading: true }), dark = new THREE.MeshLambertMaterial({ color: 0x6f6d78, flatShading: true });
    this.trim = new THREE.MeshBasicMaterial({ color: 0x9b6bff });
    const add = (geo, mat, y) => { geo.rotateY(Math.PI / 8); const m = new THREE.Mesh(geo, mat); m.position.y = y; m.castShadow = m.receiveShadow = true; this.g.add(m); return m; };
    add(new THREE.CylinderGeometry(8.2, 9, 1.4, 8), dark, 0.7);
    add(new THREE.CylinderGeometry(6.6, 6.6, 3.6, 8), stone, 3.2);
    add(new THREE.CylinderGeometry(7, 6.6, 0.9, 8), dark, 5.45);
    const ring = add(new THREE.CylinderGeometry(7.08, 7.08, 0.22, 8, 1, true), this.trim, 5.2); ring.castShadow = false;
    const ring2 = add(new THREE.CylinderGeometry(9.06, 9.06, 0.18, 8, 1, true), this.trim, 1.25); ring2.castShadow = false;
    this.top = 5.9;
    // the name plate on the front of the pedestal
    this.cv = document.createElement('canvas'); this.cv.width = 512; this.cv.height = 160; this.tex = new THREE.CanvasTexture(this.cv); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 4;
    const plate = new THREE.Mesh(new THREE.PlaneGeometry(6.6, 2.06), new THREE.MeshBasicMaterial({ map: this.tex, transparent: true })); plate.position.set(0, 3.2, 6.6 * Math.cos(Math.PI / 8) + 0.04); this.g.add(plate);
    // a soft glow behind the statue in the champion's colour
    const c = document.createElement('canvas'); c.width = c.height = 64; const q = c.getContext('2d'), gr = q.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,.9)'); gr.addColorStop(0.4, 'rgba(255,255,255,.25)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); q.fillStyle = gr; q.fillRect(0, 0, 64, 64);
    this.halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), color: 0x9b6bff, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0.5 })); this.halo.scale.setScalar(30); this.halo.position.set(0, this.top + 7, -3); this.g.add(this.halo);
    this.key = ''; this.set(null);
  }
  // r = { name, n, c } or null for nobody yet
  set(r) {
    const key = r ? r.c + '|' + r.name + '|' + r.n : '-'; if (key === this.key) return; this.key = key;
    const F = FIGHTERS[r ? r.c : 'dragon']; this.trim.color.setHex(F.main); this.halo.material.color.setHex(F.main);
    if (!this.body || this.body.who !== F.id) this.build(F);
    const g = this.cv.getContext('2d'), W = 512, H = 160; g.clearRect(0, 0, W, H);
    g.fillStyle = 'rgba(14,14,22,.88)'; rr(g, 4, 4, W - 8, H - 8, 16); g.fill(); g.strokeStyle = hex(F.main); g.lineWidth = 5; g.stroke();
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = hex(F.main); g.font = '900 30px "Nova Inter",system-ui,sans-serif'; g.fillText(r ? '#1 ALL-TIME' : 'THIS SPOT IS OPEN', W / 2, 40);
    g.fillStyle = '#fff'; g.font = '900 46px "Nova Inter",system-ui,sans-serif'; g.fillText(fit(g, r ? r.name : 'Top the board', W - 50), W / 2, 86);
    g.fillStyle = 'rgba(230,232,245,.7)'; g.font = '800 24px "Nova Inter",system-ui,sans-serif'; g.fillText(r ? r.n.toLocaleString('en-US') + ' KOs · ' + F.name : 'Most KOs online gets the statue', W / 2, 128);
    this.tex.needsUpdate = true;
  }
  build(F) {
    if (this.body) { this.g.remove(this.body.root); this.body.root.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); }
    const f = new Fighter(this.parts, { skin: 0, shirt: 0, pants: 0 }, STYLES[F.id] || STYLES.dragon); dressFighter(f, F.id); f.who = F.id;
    // pose it: flexing both arms, head turned a little. Run the body a few times so the pose settles and each fighter's gear shows
    const pose = POSES.e_flex, st = { speed: 0, rel: 0, lie: 0, grounded: true, vy: 0, attack: null, block: false, dash: false, dashU: 0, stance: false, emote: false, hurt: 0, override: (P) => pose.f(P, 0.95) };
    for (let i = 0; i < 40; i++) f.update(0.05, st);
    // then turn it all to stone. Anything that glowed keeps glowing, in the fighter's colour
    const stone = new THREE.MeshLambertMaterial({ color: 0xb4b1ab, flatShading: true }), stone2 = new THREE.MeshLambertMaterial({ color: 0x8d8a86, flatShading: true }), glow = new THREE.MeshBasicMaterial({ color: F.main }), eye = new THREE.MeshBasicMaterial({ color: F.pale }), line = new THREE.LineBasicMaterial({ color: 0x45434a });
    const body = new Set(f.mats);
    f.root.traverse((o) => {
      if (o.isSprite || o.isPoints) { o.visible = false; return; }
      if (o.isLineSegments) { o.material = line; return; }
      if (!o.isMesh) return;
      if (o.material && (o.material.isShaderMaterial || o.material.isRawShaderMaterial)) { o.visible = false; return; }
      if (o.material === f.eyeMat) { o.material = eye; return; }
      if (o.material && o.material.isMeshBasicMaterial) { o.material = glow; return; }
      o.material = body.has(o.material) ? stone : stone2; o.castShadow = true;
    });
    f.extras.length = 0;
    const s = 2.3; f.root.scale.setScalar(s); f.root.position.set(0, this.top, 0); f.root.updateMatrixWorld(true); f.root.matrixAutoUpdate = false; f.root.traverse((o) => { o.matrixAutoUpdate = false; });
    this.g.add(f.root); this.body = f;
  }
}
