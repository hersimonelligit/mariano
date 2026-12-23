// Gomerazo: Mariano se tira a sí mismo contra las torres de las calaveras.
import { Mundo, G } from './fisica.js';
const AGUANTE = { h: 320, H: 800, t: 1150, c: 1150 }, UMBRAL = 160;
const K = 1080 / 1400, T = [210, 42], C = 96, R = 60, H = 44; export const HORQUETA = { x: 235, y: -225 }, ESTIRA = 190, FUERZA = 8.6;
// [tipo, x, y del centro desde el piso, girado]
const mesa = (x, y0, an = 180) => [['t', x - an / 2, y0 + 105, 1], ['t', x + an / 2, y0 + 105, 1], ['t', x, y0 + 231]];
const pila = (t, x, n, y0 = 0) => Array.from({ length: n }, (_, i) => [t, x, y0 + C / 2 + i * C]);
export const NIVELES = [
  [3, [...pila('c', 1000, 1), ...pila('c', 1140, 1), ['t', 1070, C + 21], ['h', 1070, C + 42 + H]]],
  [3, [...mesa(1050, 0), ['h', 1050, H], ['h', 1050, 252 + H]]],
  [4, [...mesa(930, 0), ...mesa(1190, 0), ['h', 930, H], ['h', 1190, H], ['h', 930, 252 + H]]],
  [4, [...pila('p', 960, 2), ...pila('p', 1160, 2), ['t', 1060, 2 * C + 21], ['H', 1060, 2 * C + 42 + H], ['h', 1060, H]]],
  [4, [...mesa(1050, 0), ...mesa(1050, 252), ['h', 1050, H], ['h', 1050, 252 + H], ['H', 1050, 504 + H]]],
  [4, [...pila('c', 900, 1), ...pila('c', 1000, 2), ...pila('c', 1100, 3), ...pila('c', 1200, 2), ['h', 900, C + H], ['h', 1000, 2 * C + H], ['H', 1200, 2 * C + H]]],
  [5, [...pila('p', 860, 2), ['H', 860, 2 * C + H], ...mesa(1030, 0), ...mesa(1240, 0), ['t', 1135, 252 + 21], ['h', 1030, H], ['h', 1240, H], ['h', 1135, 294 + H]]],
  [5, [...pila('p', 880, 3), ...pila('p', 1270, 3), ...mesa(1075, 0, 170), ...mesa(1075, 252, 170), ['H', 1075, H], ['H', 1075, 252 + H], ['h', 1075, 504 + H], ['h', 880, 3 * C + H], ['h', 1270, 3 * C + H]]],
];
export class Gomera {
  static info = { id: 'gomera', nombre: 'Gomerazo', como: 'Estirá la gomera y soltá. Tocá mientras Mariano vuela para que caiga con todo.', tapa: ['gomera', 'hueco'] };
  constructor(v) { this.v = v; this.puntos = 0; this.monedas = 0; this.vidas = null; this.fin = false; this.ev = []; this.vuelta = 0; this.nivel = 0; this.restos = []; this.t = 0; this.armar(); }
  get cartel() { return `Nivel ${this.nivel + 1 + this.vuelta * NIVELES.length}`; }
  armar() {
    const [tiros, piezas] = NIVELES[this.nivel], M = this.M = new Mundo(); this.tiros = Math.max(2, tiros - this.vuelta); this.tomado = null; this.bala = null; this.gano = 0; this.pierde = 0; this.sobra = 0; this.listo = 0.4;
    M.poner({ x: 700, y: 100, w: 6000, h: 200, fijo: true, roce: 0.8, tipo: 'piso' });
    for (const [t, x, y, gira] of piezas) { const e = t === 'h' || t === 'H', w = t === 't' ? T : [C, C]; M.poner({ x, y: -y, a: gira ? Math.PI / 2 : 0, ...(e ? { r: H } : { w: w[0], h: w[1] }), dens: t === 'p' ? 2.4 : e ? 0.8 : 0.9, tipo: t, hp: t === 'p' ? 1e9 : AGUANTE[t], roce: 0.75 }); }
    M.alGolpe = (a, b, v, x, y) => { if (v > 170) this.ev.push({ son: a.tipo === 'p' || b.tipo === 'p' ? 'piedra' : 'madera' }); for (const [c, o] of [[a, b], [b, a]]) { if (c.hp === undefined || c.muerto) continue; const f = o.fijo ? 0.75 : Math.min(1.6, Math.sqrt(o.m / c.m)); c.hp -= Math.max(0, v - UMBRAL) * f; if (c.hp <= 0) this.romper(c); } if (this.bala && (a === this.bala || b === this.bala) && v > 100) this.bala.toco = true; };
  }
  romper(c) { c.muerto = true; const e = c.tipo === 'h' || c.tipo === 'H'; const p = e ? (c.tipo === 'H' ? 200 : 100) : 20; this.puntos += p; if (e) this.monedas += c.tipo === 'H' ? 2 : 1; this.ev.push({ son: e ? 'hueso' : 'madera' }); for (let i = 0; i < 8; i++) this.restos.push({ x: c.x, y: c.y, vx: (Math.random() - 0.5) * 700, vy: -Math.random() * 600, t: 0.9, r: 7 + Math.random() * 10, col: e ? '#efe6cf' : '#b9763a' }); this.restos.push({ txt: `+${p}`, x: c.x, y: c.y - 40, vx: 0, vy: -120, t: 0.9 }); }
  mundo(p) { return { x: p.x / K, y: (p.y - this.piso()) / K }; }
  piso() { return this.v.y1 - 330 - Math.max(0, this.v.y1 - 1742) * 0.18; }
  abajo(p) { if (this.bala && !this.bala.toco && !this.bala.golpazo) { const b = this.bala; b.golpazo = true; b.vx *= 1.25; b.vy = Math.max(b.vy, 0) + 1100; this.ev.push({ son: 'rueda' }); return; } if (this.bala || this.gano || this.pierde || this.listo > 0) return; const q = this.mundo(p); if (Math.hypot(q.x - HORQUETA.x, q.y - HORQUETA.y) < 260) { this.tomado = { x: HORQUETA.x, y: HORQUETA.y }; this.mueve(p); this.ev.push({ son: 'gomera' }); } }
  mueve(p) { if (!this.tomado) return; const q = this.mundo(p), dx = q.x - HORQUETA.x, dy = q.y - HORQUETA.y, d = Math.hypot(dx, dy) || 1, l = Math.min(ESTIRA, d); this.tomado = { x: HORQUETA.x + dx / d * l, y: Math.min(-R, HORQUETA.y + dy / d * l) }; }
  tiro() { const t = this.tomado; return { vx: (HORQUETA.x - t.x) * FUERZA, vy: (HORQUETA.y - t.y) * FUERZA }; }
  arriba() { if (!this.tomado) return; const { vx, vy } = this.tiro(), t = this.tomado; this.tomado = null; if (Math.hypot(vx, vy) < 420) return; this.tiros--; this.bala = this.M.poner({ x: t.x, y: t.y, r: R, dens: 1.1, roce: 0.7, rebote: 0.25, tipo: 'm' }); Object.assign(this.bala, { vx, vy, edad: 0, lento: 0 }); this.ev.push({ son: 'soltar' }, { voz: 'volando', enojo: true }); }
  avanzar(dt) {
    this.t += dt; this.listo -= dt; for (const r of this.restos) { r.t -= dt; r.x += r.vx * dt; r.y += r.vy * dt; if (!r.txt) r.vy += 1500 * dt; } this.restos = this.restos.filter(r => r.t > 0);
    if (this.bala || !this.M.quieto()) { this.sobra = Math.min(0.05, this.sobra + dt); while (this.sobra >= 1 / 120) { this.sobra -= 1 / 120; this.M.paso(1 / 120); } }
    for (const c of this.M.cuerpos) if (!c.fijo && (c.x < -200 || c.x > 1650) && !c.muerto) { if (c.hp !== undefined && c.hp < 1e8) this.romper(c); else c.muerto = true; } this.M.cuerpos = this.M.cuerpos.filter(c => !c.muerto || c === this.bala);
    const b = this.bala; if (b) { b.edad += dt; b.lento = Math.hypot(b.vx, b.vy) < 45 ? b.lento + dt : 0; if (b.lento > 0.7 || b.edad > 7 || b.muerto) { this.M.sacar(b); this.bala = null; this.listo = 0.3; } }
    const quedan = this.M.cuerpos.some(c => c.tipo === 'h' || c.tipo === 'H');
    if (!quedan && !this.gano) { this.gano = 0.001; this.puntos += this.tiros * 50; this.monedas += 2 + this.tiros; this.ev.push({ son: 'triunfo' }, { voz: 'gane', enojo: true }); }
    if (this.gano && (this.gano += dt) > 1.9) { this.nivel++; if (this.nivel >= NIVELES.length) { this.nivel = 0; this.vuelta++; } this.armar(); }
    if (quedan && !this.bala && this.tiros <= 0 && (this.pierde += dt) > 1.4) this.fin = true;
  }
  dibujar(c, D) {
    const v = this.v, p = this.piso(), g = c.createLinearGradient(0, v.y0, 0, p); g.addColorStop(0, '#5b77bd'); g.addColorStop(0.6, '#f0a679'); g.addColorStop(1, '#f7d79a'); c.fillStyle = g; c.fillRect(0, v.y0, 1080, v.y1 - v.y0);
    for (const [x, y, s] of [[160, 0.12, 0.6], [780, 0.2, 0.8], [420, 0.34, 0.5]]) { c.globalAlpha = 0.85; D.s('nube', (x + this.t * 9 * s) % 1400 - 160, v.y0 + 260 + (p - v.y0) * y, s); } c.globalAlpha = 1; c.fillStyle = '#8a5a35'; c.fillRect(0, p + 185, 1080, 900); D.s('fondo_gomera', 540, p - 352);
    c.save(); c.translate(0, p); c.scale(K, K); const { x: hx, y: hy } = HORQUETA, m = this.tomado ?? { x: hx, y: hy }, sigue = !this.bala && (this.tiros > 0);
    const tira = dx => { c.strokeStyle = '#7a2d1c'; c.lineWidth = 15; c.lineCap = 'round'; c.beginPath(); c.moveTo(hx + dx, hy - 25); c.lineTo(sigue ? m.x - 30 : hx, sigue ? m.y + 8 : hy + 15); c.stroke(); };
    tira(70); if (this.tomado) { const { vx, vy } = this.tiro(); c.fillStyle = 'rgba(255,255,255,.9)'; for (let i = 1; i < 13; i++) { const t = i * 0.075, x = m.x + vx * t, y = m.y + vy * t + G * t * t / 2; if (y > 0) break; c.beginPath(); c.arc(x, y, 10 - i * 0.5, 0, 7); c.fill(); } }
    if (sigue && this.listo <= 0) D.cara(this.tomado ? 'sorpresa' : 'neutro', m.x, m.y, 0.165, this.tomado ? 0 : Math.sin(this.t * 2) * 0.05);
    for (const b of this.M.cuerpos) { if (b.fijo || b === this.bala) continue; if (b.tipo === 't') D.s('tabla', b.x, b.y, 0.7, b.a); else if (b.tipo === 'c') { D.s('caja', b.x, b.y, 0.7, b.a); if (b.hp < 600) { c.save(); c.translate(b.x, b.y); c.rotate(b.a); c.strokeStyle = '#4a2a14'; c.lineWidth = 4; c.beginPath(); c.moveTo(-30, -38); c.lineTo(-6, -8); c.lineTo(-18, 12); c.lineTo(10, 40); c.stroke(); c.restore(); } } else if (b.tipo === 'p') D.s('piedra', b.x, b.y, 0.7, b.a); else D.s(b.tipo === 'H' ? 'hueco2' : 'hueco', b.x, b.y, 0.52, b.a); }
    if (this.bala) D.cara(this.bala.toco ? 'asco' : this.bala.golpazo ? 'grita3' : 'come', this.bala.x, this.bala.y, 0.165, this.bala.toco ? this.bala.a : Math.atan2(this.bala.vy, this.bala.vx) * 0.5);
    D.s('gomera', hx, -152, 0.75); if (sigue) tira(-70);
    for (let i = 0; i < this.tiros - (sigue ? 1 : 0); i++) D.cara('feliz', 60 + i * 88, 66, 0.09);
    for (const r of this.restos) { c.globalAlpha = Math.min(1, r.t * 2); if (r.txt) D.texto(r.txt, r.x, r.y, 46); else { c.fillStyle = r.col; c.beginPath(); c.arc(r.x, r.y, r.r, 0, 7); c.fill(); } } c.globalAlpha = 1; c.restore();
    if (this.gano) D.texto('¡Torre limpia!', 540, v.y0 + (p - v.y0) * 0.4, 100, '#f2b63d');
  }
}
