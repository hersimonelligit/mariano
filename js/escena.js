// Dibuja la habitación, a Mariano y las partículas en una escena de 1080 x 2340.
import { Tele } from './tele.js';
export const ANCHO = 1080, ALTO = 2340, PATO = { x: 815, y: 1738, r: 175 }, VERRUGA = { x: 664, y: 1338 };
const CHICO = new Set(['living', 'bano']), PANZA = ['cuerpo_corto', 'cuerpo_corto2', 'cuerpo_corto', 'cuerpo_corto3'];
const MANCHAS = [[438, 1165, 118, 0.3], [690, 1165, 88, 2], [560, 905, 104, 4], [425, 915, 70, 1], [545, 1395, 76, 5], [430, 1330, 70, 2.6]], azar = (a, b) => a + Math.random() * (b - a);
export async function cargarArte(progreso) {
  const atlas = await (await fetch('arte/atlas.json')).json(), nombres = Object.keys(atlas).filter(n => !n.startsWith('txt_')), img = {}; let k = 0;
  await Promise.all(nombres.map(async n => { const i = new Image(); i.src = `arte/${n}.webp`; await i.decode(); img[n] = i; progreso(++k / nombres.length); })); return { atlas, img };
}
export class Escena {
  constructor(lienzo, arte, mariano) { Object.assign(this, arte, { lienzo, c: lienzo.getContext('2d', { alpha: false }), m: mariano, hab: 'cocina', paso: null, espuma: [], parts: [], noche: 0, suciedad: 0, rasca: 0, cuac: 0, pelos: null, caja: null, tele: new Tele(), t: 0, sobra: 0 }); this.medir(); }
  medir() {
    const b = this.lienzo.getBoundingClientRect(), d = Math.min(3, window.devicePixelRatio || 1); this.w = b.width; this.h = b.height; this.x0 = b.left; this.y0 = b.top;
    this.lienzo.width = Math.round(b.width * d); this.lienzo.height = Math.round(b.height * d); this.d = d; this.s = Math.max(b.width / ANCHO, b.height / ALTO); this.ox = (b.width - ANCHO * this.s) / 2; this.oy = (b.height - ALTO * this.s) / 2; this.pie = (b.height - this.oy) / this.s;
  }
  /** de pantalla a escena */
  punto(e) { return { x: (e.clientX - this.x0 - this.ox) / this.s, y: (e.clientY - this.y0 - this.oy) / this.s }; }
  /** de escena a coordenadas del muñeco (en el living y en el baño está más chico) */
  enMuneco(p, hab = this.hab) { return CHICO.has(hab) ? { x: (p.x - 108) / 0.8, y: (p.y - 120) / 0.8 } : p; }
  ir(hab, lado) { if (hab === this.hab) return; this.paso = this.m.quieto ? null : { de: this.hab, lado, k: 0 }; this.hab = hab; this.parts = []; if (hab !== 'bano') this.espuma = []; }
  particula(tipo, x, y, o = {}) { if (this.parts.length < 90) this.parts.push({ tipo, x, y, vx: 0, vy: 0, g: 0, r: 40, vida: 1, a: 0, ...o }); }
  migas(x, y) { for (let i = 0; i < 7; i++) this.particula('miga', x + azar(-40, 40), y, { vx: azar(-190, 190), vy: azar(-260, -40), g: 1300, r: azar(8, 17), vida: 0.9, col: ['#c9812e', '#8a4b22', '#e9c27a'][i % 3] }); }
  gotas(x, y) { for (let i = 0; i < 2; i++) this.particula('ico_higiene', x + azar(-105, 105), y + azar(60, 100), { vy: azar(500, 700), g: 1700, r: azar(28, 46), vida: 0.75 }); }
  corazon(x, y) { this.particula('ico_corazon', x + azar(-60, 60), y, { vx: azar(-50, 50), vy: -230, r: azar(70, 105), vida: 1.3 }); }
  zeta() { this.particula('ico_zeta', 770, 820, { vx: 65, vy: -135, r: 60, crece: 45, vida: 2.4 }); }
  moneda(n = 1) { for (let i = 0; i < n; i++) this.particula('ico_moneda', 540 + azar(-150, 150), 1200, { vx: azar(-60, 60), vy: azar(-900, -600), g: 700, r: 92, vida: 1.1 }); }
  enjabonar(x, y) { if (this.espuma.length < 44) { this.espuma.push({ x: x + azar(-48, 48), y: y + azar(-48, 48), r: azar(120, 205), a: azar(0, 6.3) }); return true; } return false; }
  brillo(x, y) { this.particula('brillo', x, y, { r: azar(34, 70), vida: 0.7, a: azar(0, 1) }); }
  /** la mano estira los pelitos de la verruga; al soltar vuelven rebotando (coordenadas del muñeco) */
  estirar(q) { this.pelos = { x: q.x, y: q.y, t: 0, suelto: false }; }
  soltarPelos() { if (this.pelos && !this.pelos.suelto) Object.assign(this.pelos, { suelto: true, t: 0, dx: this.pelos.x - VERRUGA.x, dy: this.pelos.y - VERRUGA.y }); }
  /** saca la espuma que queda debajo de la ducha; devuelve cuánta salió */
  enjuagar(x, y) { const n = this.espuma.length; this.espuma = this.espuma.filter(b => !(Math.abs(b.x - x) < 190 && b.y > y - 40 && Math.random() < 0.10)); return n - this.espuma.length; }
  avanzar(dt) {
    this.t += dt; this.sobra += dt; if (this.sobra > 0.3) this.sobra = 1 / 12; while (this.sobra >= 1 / 12) { this.sobra -= 1 / 12; this.m.cuadro(); if (this.m.durmiendo && this.m.n % 17 === 0) this.zeta(); }
    this.rasca = Math.max(0, this.rasca - dt); this.cuac = Math.max(0, this.cuac - dt); const l = this.pelos; if (l?.suelto) { l.t += dt; const k = Math.exp(-l.t * 7) * Math.cos(l.t * 38); l.x = VERRUGA.x + l.dx * k; l.y = VERRUGA.y + l.dy * k; if (l.t > 0.7) this.pelos = null; }
    this.tele.avanzar(dt); const n = this.m.durmiendo && this.hab === 'pieza' ? 1 : 0; this.noche += (n - this.noche) * Math.min(1, dt * 7);
    if (this.paso && (this.paso.k += dt / 0.34) >= 1) this.paso = null;
    for (const p of this.parts) { p.vida -= dt; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.r += (p.crece ?? 0) * dt; } this.parts = this.parts.filter(p => p.vida > 0);
  }
  sprite(n, x, y, tam, a = 0) { const c = this.c, i = this.img[n], k = tam / Math.max(i.width, i.height); c.save(); c.translate(x, y); if (a) c.rotate(a); c.drawImage(i, -i.width * k / 2, -i.height * k / 2, i.width * k, i.height * k); c.restore(); }
  capa(n) { const a = this.atlas[n]; this.c.drawImage(this.img[n], a.x, a.y, a.w, a.h); }
  habitacion(hab) {
    const c = this.c, m = this.m; this.capa(`fondo_${hab}`); c.save(); if (CHICO.has(hab)) { c.translate(108, 120); c.scale(0.8, 0.8); }
    const n = Math.min(MANCHAS.length, Math.ceil(this.suciedad * MANCHAS.length)), mugre = () => { for (let i = 0; i < n; i++) { const [x, y, r, a] = MANCHAS[i]; c.globalAlpha = Math.min(0.85, this.suciedad * MANCHAS.length - i); this.sprite('ico_mugre', x, y, r, a); } c.globalAlpha = 1; };
    m.dibujar(c, hab === 'living' ? (m.jugando && (m.n >> 1) % 7 < 2 ? 'cuerpo_sentado2' : 'cuerpo_sentado') : hab === 'bano' ? PANZA[this.rasca > 0 ? m.n % 4 : 0] : 'cuerpo_parado', () => { mugre(); this.pelitos(); });
    if (hab === 'bano') for (const b of this.espuma) this.sprite('ico_espuma', b.x, b.y, b.r, b.a);
    c.restore(); if (hab === 'living') this.dibujarTele(); else this.capa(`frente_${hab}`);
    if (hab === 'bano') { const s = this.cuac > 0 ? Math.sin(this.cuac / 0.5 * Math.PI) : 0; this.sprite('ico_pato', PATO.x, PATO.y - s * 70 + Math.sin(m.n * 0.2) * 4, PATO.r, s * -0.25); }
  }
  pelitos() {
    const l = this.pelos, c = this.c; if (!l) return; c.strokeStyle = '#1d1310'; c.lineCap = 'round'; c.lineWidth = 8; for (const [i, s] of [-1, 0, 1].entries()) { const x0 = VERRUGA.x + s * 12, y0 = VERRUGA.y - 8, nx = -(l.y - y0) * 0.08 * s, ny = (l.x - x0) * 0.08 * s; c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo((x0 + l.x) / 2 + nx, (y0 + l.y) / 2 + ny, l.x + (i - 1) * 5, l.y); c.stroke(); }
  }
  dibujarTele() {
    const c = this.c, a = this.atlas.frente_living, piso = this.pie - 78 / this.s, k = Math.min(0.80, Math.max(0.55, (piso - 1590) / 560)), x = 540 - a.w * k / 2, y = Math.min(piso, 2215) - a.h * k, [hx, hy, hw, hh] = a.hueco; this.caja = { x: x + hx * k, y: y + hy * k, w: hw * k, h: hh * k };
    this.tele.dibujar(c, x + (hx - 6) * k, y + (hy - 6) * k, (hw + 12) * k, (hh + 12) * k, this.t); c.drawImage(this.img.frente_living, x, y, a.w * k, a.h * k);
    if (this.tele.modo !== 'apagada') { const g = c.createRadialGradient(540, y, 40, 540, y, 760), f = 0.13 + 0.04 * Math.sin(this.m.n * 1.7); g.addColorStop(0, this.tele.modo === 'muerto' ? `rgba(200,30,30,${f})` : `rgba(255,190,110,${f})`); g.addColorStop(1, 'rgba(255,180,90,0)'); c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = g; c.fillRect(0, y - 760, ANCHO, 1520); c.restore(); }
  }
  dibujar() {
    const c = this.c, k = this.s * this.d; c.setTransform(k, 0, 0, k, this.ox * this.d, this.oy * this.d);
    if (this.paso) { const e = 1 - (1 - this.paso.k) ** 3, l = this.paso.lado; c.save(); c.translate(-l * e * ANCHO, 0); this.habitacion(this.paso.de); c.restore(); c.save(); c.translate(l * (1 - e) * ANCHO, 0); this.habitacion(this.hab); c.restore(); } else this.habitacion(this.hab);
    if (this.noche > 0.01) { c.save(); c.globalCompositeOperation = 'multiply'; c.globalAlpha = this.noche * 0.86; c.fillStyle = '#39408c'; c.fillRect(0, 0, ANCHO, ALTO); c.restore(); }
    for (const p of this.parts) { c.globalAlpha = Math.min(1, p.vida * 3); if (p.tipo === 'brillo') { const r = p.r * Math.sin(Math.min(1, p.vida / 0.7) * Math.PI); c.fillStyle = '#fff8dc'; c.beginPath(); for (let i = 0; i < 8; i++) { const a = p.a + i * Math.PI / 4, q = i % 2 ? r * 0.28 : r; c.lineTo(p.x + Math.cos(a) * q, p.y + Math.sin(a) * q); } c.fill(); } else if (p.tipo === 'miga') { c.fillStyle = p.col; c.beginPath(); c.arc(p.x, p.y, p.r, 0, 7); c.fill(); } else this.sprite(p.tipo, p.x, p.y, p.r, p.a); } c.globalAlpha = 1;
  }
}
