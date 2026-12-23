// El muñeco: elige la cara y la dibuja a 12 cuadros por segundo, como stop motion.
import { Voz, sonido } from './audio.js';
const SIN_OJOS = new Set(['duerme', 'ronca', 'parpadeo', 'risa']), CUELLO = [540, 1420], azar = (a, b) => a + Math.random() * (b - a);
export const BOCA = [540, 1235];
export class Mariano {
  constructor(img, atlas) {
    Object.assign(this, { img, atlas, base: 'neutro', cola: [], n: 0, giro: 0, giroA: 0, cambio: 20, pestaneo: 30, golpe: 0, durmiendo: false, abierta: false, escucha: false, jugando: false, cara: 'neutro', quieto: false });
    this.mirada = { x: 0, y: 0 }; this.mira = null;
  }
  /** encola una actuación: [cara, cuadros][] */
  hacer(...pasos) { this.cola = pasos.map(([c, n]) => ({ c, n })); }
  actuando() { return this.cola.length > 0; }
  empujar(fuerza = 1, lado = 0) { this.golpe = fuerza; this.giro += lado * 5; }
  cuadro() {
    this.n++; this.golpe = this.golpe > 0.08 ? this.golpe * 0.55 : 0;
    if (--this.cambio < 0) { this.cambio = azar(18, 44) | 0; this.giroA = this.durmiendo ? azar(-1, 1) : azar(-2.2, 2.2); if (!this.mira) this.vista = Math.random() < 0.45 ? { x: azar(-1, 1), y: azar(-0.6, 0.6) } : { x: 0, y: 0 }; }
    const g = this.escucha ? 5 : this.quieto ? 0 : this.giroA; this.giro += (g - this.giro) * 0.3;
    const v = this.jugando ? { x: 0, y: 1 } : this.mira ?? this.vista ?? { x: 0, y: 0 }; this.mirada.x += (v.x - this.mirada.x) * 0.55; this.mirada.y += (v.y - this.mirada.y) * 0.55;
    this.cara = this.elegir();
  }
  elegir() {
    if (this.cola.length) { const p = this.cola[0]; if (--p.n <= 0) this.cola.shift(); return p.c; }
    if (this.abierta) return 'come';
    if (Voz.hablando()) { const e = Voz.enojado(), v = Voz.nivel(), i = v < 0.07 ? 0 : v < 0.28 ? 1 : v < 0.55 ? 2 : 3; return (e ? ['enojado', 'grita1', 'grita2', 'grita3'] : ['neutro', 'habla1', 'habla2', 'habla3'])[i]; }
    if (this.durmiendo) { const k = this.n % 34; if (k === 0) sonido('ronquido'); return k < 10 ? 'ronca' : 'duerme'; }
    if (--this.pestaneo < 0) { if (this.pestaneo < -2) this.pestaneo = azar(22, 60) | 0; if (this.base !== 'enojado') return 'parpadeo'; }
    return this.base;
  }
  capa(c, n, dx = 0, dy = 0) { const a = this.atlas[n]; c.drawImage(this.img[n], a.x + dx, a.y + dy); }
  enCabeza(c, f) {
    const q = this.golpe, y = this.quieto ? 0 : Math.sin(this.n * 0.17) * (this.durmiendo ? 9 : 4) + q * 16; c.save(); c.translate(CUELLO[0], CUELLO[1] + y); c.rotate(this.giro * Math.PI / 180); c.scale(1 + q * 0.05, 1 - q * 0.07); c.translate(-CUELLO[0], -CUELLO[1]); f(); c.restore();
  }
  dibujar(c, cuerpo, encima) {
    const r = this.quieto ? 1 : 1 + Math.sin(this.n * 0.17) * 0.005; c.save(); c.translate(540, 2000); c.scale(2 - r, r); c.translate(-540, -2000); this.capa(c, cuerpo); c.restore();
    this.enCabeza(c, () => {
      if (!SIN_OJOS.has(this.cara)) { this.capa(c, 'ojos'); this.capa(c, 'iris', Math.round(this.mirada.x * 15), Math.round(this.mirada.y * 9)); }
      this.capa(c, this.cara); encima?.();
    });
  }
}
