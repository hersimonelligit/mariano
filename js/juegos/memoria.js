// Memoria: pares de comidas y de caras de Mariano, contra el reloj.
export const FIGURAS = ['com_milanesa', 'cara_come', 'com_pizza', 'cara_enojado', 'com_empanada', 'cara_sorpresa', 'com_choripan', 'cara_duerme', 'com_alfajor', 'cara_grita3', 'com_asado', 'cara_risa', 'com_medialuna', 'com_mate'];
const FONDO = { come: '#f08a4b', enojado: '#c2402f', sorpresa: '#6db7dc', duerme: '#4b4a8c', grita3: '#8f6fa3', risa: '#f2c53d' };
const TABLEROS = [[3, 4], [4, 4], [4, 5]];
export class Memoria {
  static info = { id: 'memoria', nombre: 'Memoria', como: 'Encontrá los pares antes de que se acabe el tiempo. Cada par suma segundos.', tapa: ['carta', 'carta'] };
  constructor(v, azar = Math.random) { Object.assign(this, { v, azar, puntos: 0, monedas: 0, vidas: null, fin: false, ev: [], tiempo: 45, nivel: 0, racha: 0, t: 0, textos: [] }); this.repartir(); }
  get cartel() { return `${this.puntos}`; }
  repartir() {
    const [col, fil] = TABLEROS[Math.min(this.nivel, 2)], n = col * fil / 2, mezcla = l => { for (let i = l.length - 1; i > 0; i--) { const j = this.azar() * (i + 1) | 0; [l[i], l[j]] = [l[j], l[i]]; } return l; }, f = mezcla([...FIGURAS]).slice(0, n); this.col = col; this.fil = fil; this.abiertas = []; this.espera = 0; this.listo = 0; this.mira = 1.1 + 0.12 * n;
    this.cartas = mezcla([...f, ...f]).map((figura, i) => ({ figura, i, giro: 1, arriba: true, hecha: false, salto: 0 }));
  }
  lugar(i) { const y0 = this.v.y0 + (this.arribaHud ?? 190) + 135, W = 1040 / this.col, H = Math.min((this.v.y1 - 50 - y0) / this.fil, W * 1.34), k = Math.min(W * 0.94 / 286, H * 0.95 / 364), alto = H * this.fil, m = Math.max(0, (this.v.y1 - 50 - y0 - alto) / 2); return { x: 20 + W * (i % this.col + 0.5), y: y0 + m + H * (Math.floor(i / this.col) + 0.5), k, w: W, h: H }; }
  abajo(p) { if (this.mira > 0 || this.espera > 0 || this.listo) return; for (const c of this.cartas) { const l = this.lugar(c.i); if (Math.abs(p.x - l.x) < l.w / 2 && Math.abs(p.y - l.y) < l.h / 2) { this.dar(c); return; } } } mueve() {} arriba() {} tecla() {}
  dar(c) {
    if (c.hecha || c.arriba) return; c.arriba = true; this.abiertas.push(c); this.ev.push({ son: 'carta' }); if (this.abiertas.length < 2) return; const [a, b] = this.abiertas;
    if (a.figura === b.figura) { a.hecha = b.hecha = true; a.salto = b.salto = 0.4; this.abiertas = []; this.racha++; const g = 10 * Math.min(5, this.racha); this.puntos += g; this.tiempo = Math.min(90, this.tiempo + 3); this.ev.push({ son: 'justo', tono: this.racha }); const l = this.lugar(b.i); this.textos.push({ t: this.racha > 1 ? `+${g} x${this.racha}` : `+${g}`, x: l.x, y: l.y, vida: 0.8 }); if (this.cartas.every(q => q.hecha)) { this.listo = 0.001; this.puntos += 40 + this.nivel * 20; this.monedas += 3 + this.nivel; this.tiempo = Math.min(90, this.tiempo + 14); this.ev.push({ son: 'triunfo' }, { voz: 'gane', enojo: true }); } }
    else { this.racha = 0; this.espera = 0.75; }
  }
  avanzar(dt) {
    this.t += dt; for (const c of this.cartas) { const m = c.arriba ? 1 : 0; c.giro += Math.max(-dt * 6, Math.min(dt * 6, m - c.giro)); c.salto = Math.max(0, c.salto - dt); } for (const t of this.textos) { t.vida -= dt; t.y -= 100 * dt; } this.textos = this.textos.filter(t => t.vida > 0);
    if (this.mira > 0) { if ((this.mira -= dt) <= 0) { for (const c of this.cartas) c.arriba = false; this.ev.push({ son: 'carta' }); } return; }
    if (this.listo) { if ((this.listo += dt) > 1.3) { this.nivel++; this.repartir(); } return; }
    if (this.espera > 0 && (this.espera -= dt) <= 0) { for (const c of this.abiertas) c.arriba = false; this.abiertas = []; this.ev.push({ son: 'carta' }); }
    const antes = this.tiempo; this.tiempo -= dt; if (this.tiempo < 10 && Math.ceil(antes) !== Math.ceil(this.tiempo) && this.tiempo > 0) this.ev.push({ son: 'tic' }); if (this.tiempo <= 0) { this.tiempo = 0; this.fin = true; this.ev.push({ voz: 'perdi', enojo: true }); }
  }
  dibujar(c, D) {
    const v = this.v; this.arribaHud = D.arriba; c.fillStyle = '#5f8f72'; c.fillRect(0, v.y0, 1080, v.y1 - v.y0); c.fillStyle = 'rgba(255,255,255,.07)'; for (let y = 0; y < 14; y++) for (let x = 0; x < 6; x++) { c.beginPath(); c.arc(x * 200 + (y % 2 ? 100 : 0), v.y0 + y * 190, 34, 0, 7); c.fill(); }
    const y = v.y0 + D.arriba + 24, poco = this.tiempo < 10; c.fillStyle = 'rgba(43,29,46,.55)'; c.beginPath(); c.roundRect(60, y, 960, 34, 17); c.fill(); c.fillStyle = poco ? '#e6573f' : '#f2b63d'; c.beginPath(); c.roundRect(60, y, Math.max(34, 960 * Math.min(1, this.tiempo / 60)), 34, 17); c.fill();
    for (const q of this.cartas) {
      const l = this.lugar(q.i), g = Math.abs(q.giro * 2 - 1), cara = q.giro > 0.5, s = 1 + Math.sin(q.salto / 0.4 * Math.PI) * 0.12; c.save(); c.translate(l.x, l.y); c.scale(Math.max(0.03, g) * s * l.k, s * l.k); if (q.hecha && q.salto <= 0) c.globalAlpha = 0.5;
      D.s(cara ? 'carta2' : 'carta', 0, 0, 1); if (cara) { if (q.figura.startsWith('com_')) D.casa(q.figura, 0, 0, 215); else { const n = q.figura.slice(5); c.fillStyle = FONDO[n]; c.beginPath(); c.roundRect(-122, -161, 244, 322, 34); c.fill(); c.save(); c.clip(); D.cara(n, 0, 0, 0.345); c.restore(); } } c.restore();
    }
    for (const t of this.textos) { c.globalAlpha = Math.min(1, t.vida * 2.5); D.texto(t.t, t.x, t.y, 66); } c.globalAlpha = 1; if (this.mira > 0) D.texto('¡Mirá bien!', 540, v.y0 + D.arriba + 100, 50);
  }
}
