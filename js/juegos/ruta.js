// Ruta 40: el fitito de Mariano esquiva de todo.
export const CARRILES = [255, 540, 825], K = 1.3, E = 0.8, BORDE = [105, 975];
// medio ancho y medio largo del choque; `anda` = cuánto se acercan respecto del piso
export const COSAS = { cono: { a: 44, l: 34 }, pozo: { a: 92, l: 52 }, vaca: { a: 118, l: 62 }, carpincho: { a: 82, l: 40, cruza: 1 }, auto2: { a: 98, l: 128, anda: 0.7 }, auto3: { a: 98, l: 128, anda: 0.7 }, bondi: { a: 118, l: 232, anda: 0.7 } };
const AUTO = { a: 88, l: 112 };
export class Ruta {
  static info = { id: 'ruta', nombre: 'Ruta 40', como: 'Deslizá el dedo para manejar. Esquivá todo menos las monedas.', tapa: ['auto', 'vaca'] };
  constructor(v, azar = Math.random) { Object.assign(this, { v, azar, puntos: 0, monedas: 0, vidas: 3, fin: false, ev: [], x: 540, meta: 540, vel: 640, corre: 0, prox: 900, cosas: [], lados: [], inv: 0, t: 0, susto: 0, libre: 1, giro: 0, temblor: 0, racha: 0 }); this.yAuto = v.y1 - 520; for (let i = 0; i < 5; i++) this.lado(v.y0 + i * 520); }
  get cartel() { return `${this.puntos} m`; }
  lado(y) { const d = this.azar() < 0.5 ? 0 : 1; this.lados.push({ y, x: d ? 1050 : 30, n: this.azar() < 0.5 ? 'cactus' : 'arbol' }); }
  fila() {
    const y = this.v.y0 - 420, dif = Math.min(1, this.puntos / 1400), anda = this.azar() < 0.42, tapa = this.azar() < 0.25 + dif * 0.5 ? 2 : 1; let l = this.libre; if (this.azar() < 0.7) l = Math.max(0, Math.min(2, l + (this.azar() < 0.5 ? -1 : 1)));   // el hueco se corre de a un carril
    const otros = [0, 1, 2].filter(i => i !== l).sort(() => this.azar() - 0.5).slice(0, tapa), quietas = ['cono', 'pozo', 'vaca', 'cono', 'pozo', 'carpincho'], andan = ['auto2', 'auto3', 'bondi'];
    for (const i of otros) { const tipo = (anda ? andan : quietas)[this.azar() * (anda ? 3 : 6) | 0]; this.cosas.push({ tipo, y: y - (tipo === 'bondi' ? 120 : 0), x: CARRILES[i], carril: i, ...COSAS[tipo], dir: this.azar() < 0.5 ? -1 : 1 }); }
    if (this.azar() < 0.65) for (let i = 0; i < 4; i++) this.cosas.push({ tipo: 'moneda', x: CARRILES[l], y: y - i * 120, a: 45, l: 45, anda: anda ? 0.7 : 1 });
    this.prox = (980 - 300 * dif) * (this.anda !== anda ? 1.75 : 1) + (anda ? 260 : 0); this.anda = anda; this.libre = l;
  }
  abajo(p) { this.dedo = p.x; this.base = this.meta; } mueve(p) { if (this.dedo !== undefined) this.meta = Math.max(150, Math.min(930, this.base + (p.x - this.dedo) * 1.35)); } arriba() { this.dedo = undefined; }
  tecla(d) { this.meta = Math.max(150, Math.min(930, this.meta + d * 285)); }
  avanzar(dt) {
    this.t += dt; const fuera = this.x < 190 || this.x > 890, tope = 700 + Math.min(850, this.puntos * 0.55); this.vel += ((fuera ? tope * 0.6 : tope) - this.vel) * dt * 1.2; const d = this.vel * dt; this.corre += d; this.puntos = Math.floor(this.corre / 100); this.inv -= dt; this.susto -= dt; this.temblor *= 0.9;
    const antes = this.x; this.x += (this.meta - this.x) * Math.min(1, dt * 11); this.giro += (Math.max(-0.28, Math.min(0.28, (this.x - antes) / Math.max(dt, 1e-3) / 4200)) - this.giro) * 0.3;
    if ((this.prox -= d) <= 0) this.fila(); for (const l of this.lados) l.y += d; if (this.lados[0]?.y > this.v.y1 + 300) { this.lados.shift(); this.lado(Math.min(this.v.y0 - 320, Math.min(...this.lados.map(q => q.y)) - 430) - this.azar() * 160); }
    for (const c of this.cosas) {
      c.y += d * (c.anda ?? 1); if (c.cruza) { c.x += c.dir * 55 * dt; if (Math.abs(c.x - CARRILES[c.carril]) > 45) c.dir *= -1; }
      const dx = Math.abs(c.x - this.x), dy = Math.abs(c.y - this.yAuto); if (c.fuera || dy > c.l + AUTO.l) { if (!c.fuera && !c.vista && c.tipo !== 'moneda' && c.y > this.yAuto + c.l && dx < c.a + AUTO.a + 60) { c.vista = true; this.susto = 0.7; } continue; }
      if (c.tipo === 'moneda') { if (dx < c.a + AUTO.a) { c.fuera = true; this.racha = this.t - this.ultima < 1 ? this.racha + 1 : 1; this.ultima = this.t; this.monedas += this.racha % 4 === 0 ? 1 : 0; this.corre += 300; this.ev.push({ son: 'moneda' }); } }
      else if (dx < c.a + AUTO.a - 14 && this.inv <= 0) { this.vidas--; this.inv = 1.7; this.temblor = 26; this.vel *= 0.4; c.vuela = c.anda ? 0 : 1; c.golpe = true; this.ev.push({ son: 'choque' }, { voz: this.vidas ? 'choque' : 'perdi', enojo: true }); if (!this.vidas) this.fin = true; }
      if (c.vuela) { c.vuela += dt; c.x += (c.x < this.x ? -1 : 1) * 900 * dt; c.y -= 1500 * dt; }
    }
    this.cosas = this.cosas.filter(c => !c.fuera && c.y < this.v.y1 + 500);
  }
  dibujar(c, D) {
    const v = this.v, L = 1080 * K, y0 = (this.corre % L) - L; c.save(); if (this.temblor > 1) c.translate((Math.random() - 0.5) * this.temblor, (Math.random() - 0.5) * this.temblor);
    for (let y = y0 + Math.floor((v.y0 - y0) / L) * L; y < v.y1; y += L) D.crudo('piso_ruta', 540 - 540 * K, y, L, L + 1.5);
    const lista = this.cosas.filter(o => o.tipo !== 'pozo').concat({ auto: 1, y: this.yAuto }).sort((a, b) => a.y - b.y); for (const o of this.cosas) if (o.tipo === 'pozo') D.s('pozo', o.x, o.y, E);
    for (const l of this.lados) { c.fillStyle = 'rgba(43,29,46,.18)'; c.beginPath(); c.ellipse(l.x + 20, l.y + 150, 110, 40, 0, 0, 7); c.fill(); D.s(l.n, l.x, l.y, 0.95); }
    for (const o of lista) {
      if (o.auto) { if (this.inv > 0 && Math.floor(this.t * 12) % 2) continue; c.fillStyle = 'rgba(43,29,46,.28)'; c.beginPath(); c.ellipse(this.x + 14, this.yAuto + 34, 124, 150, 0, 0, 7); c.fill(); D.s('auto', this.x, this.yAuto - 60 + Math.sin(this.t * 34) * 2, E, this.giro); continue; }
      if (o.tipo === 'moneda') { D.casa('ico_moneda', o.x, o.y, 88 * (0.92 + 0.08 * Math.sin(this.t * 7 + o.y / 90))); continue; }
      c.fillStyle = 'rgba(43,29,46,.24)'; c.beginPath(); c.ellipse(o.x + 10, o.y + (o.tipo === 'vaca' ? 62 : 16), o.a * 1.12, o.l * 0.95, 0, 0, 7); c.fill(); D.s(o.tipo, o.x, o.y - (o.tipo === 'vaca' ? 40 : 0), E, o.vuela ? o.vuela * 9 : 0, o.tipo === 'carpincho' && o.dir > 0);
    }
    c.restore(); const m = this.alto; D.espejo(540, v.y0 + D.arriba + 125, 330, 175, this.fin ? 'grita3' : this.inv > 0.9 ? 'grita3' : this.inv > 0 ? 'enojado' : this.susto > 0 ? 'sorpresa' : Math.floor(this.t * 0.7) % 6 === 5 ? 'parpadeo' : 'feliz');
  }
}
