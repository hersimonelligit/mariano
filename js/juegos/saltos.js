// A los saltos: Mariano rebota de plataforma en plataforma buscando comida cada vez más arriba.
export const G = 2700, SALTO = 1560, RESORTE = 2550, MAXIMO = SALTO * SALTO / (2 * G);
const PLATOS = ['empanada', 'milanesa', 'pizza', 'alfajor', 'medialuna', 'choripan'], MEDIO = 135, PIE = 128;
export class Saltos {
  static info = { id: 'saltos', nombre: 'A los saltos', como: 'Deslizá para moverte. Las galletas se rompen, el flan te lanza y a las palomas se las pisa desde arriba.', tapa: ['mini_sube', 'plat_pasto'] };
  constructor(v, azar = Math.random) { Object.assign(this, { v, azar, puntos: 0, monedas: 0, vidas: null, fin: false, ev: [], x: 540, meta: 540, alt: 0, vy: SALTO, cam: 0, t: 0, extra: 0, plats: [], cosas: [], textos: [], tope: 0, cara: 1, ultima: 'pasto', cae: false, estira: 0 }); this.plats.push({ x: 540, z: -20, n: 'pasto' }); this.llenar(); }
  get cartel() { return `${this.puntos} m`; }
  alto() { return this.v.y1 - this.v.y0; }
  llenar() {
    while (this.tope < this.cam + this.alto() + 500) {
      const dif = Math.min(1, this.tope / 26000), paso = 170 + this.azar() * 90 + dif * 150; this.tope += Math.min(paso, MAXIMO * 0.86); let n = 'pasto'; const r = this.azar(); if (r < 0.10 + dif * 0.25) n = 'movil'; else if (r < 0.18 + dif * 0.42 && this.ultima !== 'galleta') n = 'galleta'; this.ultima = n;
      const p = { x: 150 + this.azar() * 780, z: this.tope, n, dir: this.azar() < 0.5 ? -1 : 1, vel: 130 + dif * 170 }; this.plats.push(p); const q = this.azar();
      if (n === 'pasto' && q < 0.09) p.flan = true; else if (q < 0.30) this.cosas.push({ tipo: 'comida', n: PLATOS[this.azar() * PLATOS.length | 0], p, dz: 115 }); else if (q < 0.44) this.cosas.push({ tipo: 'moneda', p, dz: 105 }); else if (this.tope > 3500 && q < 0.50 + dif * 0.10) this.cosas.push({ tipo: 'paloma', x: 200 + this.azar() * 680, z: this.tope + 95, dir: this.azar() < 0.5 ? -1 : 1 });
    }
  }
  abajo(p) { this.dedo = p.x; this.base = this.meta; } mueve(p) { if (this.dedo !== undefined) { this.meta = Math.max(70, Math.min(1010, this.base + (p.x - this.dedo) * 1.6)); } } arriba() { this.dedo = undefined; } tecla(d) { this.meta = Math.max(70, Math.min(1010, this.meta + d * 190)); }
  rebota(v) { this.vy = v; this.estira = 0.22; }
  avanzar(dt) {
    this.t += dt; this.estira -= dt; const antesX = this.x; this.x += (this.meta - this.x) * Math.min(1, dt * 10); if (Math.abs(this.x - antesX) > 1) this.cara = this.x > antesX ? 1 : -1; const z0 = this.alt; this.vy -= G * dt; this.alt += this.vy * dt;
    for (const p of this.plats) { if (p.n === 'movil') { p.x += p.dir * p.vel * dt; if (p.x < 150 || p.x > 930) { p.dir *= -1; p.x = Math.max(150, Math.min(930, p.x)); } } if (p.rota) { p.cae = (p.cae ?? 0) + 900 * dt; p.z -= p.cae * dt; } }
    if (this.vy < 0 && this.alt < -20 && this.cam < 280) { this.alt = -20; this.cae = false; this.rebota(SALTO); this.ev.push({ son: 'salto' }); }   // mientras se ve el pasto, no se pierde
    if (!this.cae) {
      if (this.vy < 0) for (const p of this.plats) { if (p.rota || Math.abs(p.x - this.x) > MEDIO + 34 || z0 < p.z || this.alt > p.z) continue; this.alt = p.z; if (p.flan) { this.rebota(RESORTE); this.ev.push({ son: 'resorte' }); } else { this.rebota(SALTO); this.ev.push({ son: 'salto' }); } if (p.n === 'galleta') { p.rota = true; this.ev.push({ son: 'masticar' }); } break; }
      for (const c of this.cosas) {
        if (c.tipo === 'paloma') { c.x += c.dir * 210 * dt; if (c.x < 130 || c.x > 950) { c.dir *= -1; c.x = Math.max(130, Math.min(950, c.x)); } } const x = c.p ? c.p.x : c.x, z = c.p ? c.p.z + c.dz : c.z, dz = this.alt + 115 - z; if (c.ya || c.p?.rota || Math.abs(x - this.x) > 118 || Math.abs(dz) > 150) continue;
        if (c.tipo === 'comida') { c.ya = true; this.extra += 15; this.ev.push({ son: 'masticar' }); this.textos.push({ t: '+15', x, z, vida: 0.8 }); } else if (c.tipo === 'moneda') { c.ya = true; this.monedas++; this.ev.push({ son: 'moneda' }); }
        else if (this.vy < 0 && this.alt > z - 25) { c.ya = true; c.pisada = true; this.rebota(SALTO * 1.12); this.extra += 40; this.ev.push({ son: 'cuac' }); this.textos.push({ t: '¡Pisada! +40', x, z, vida: 0.9 }); } else if (this.vy < 1900) { this.cae = true; this.vy = Math.min(this.vy, 200); this.ev.push({ son: 'choque' }, { voz: 'choque', enojo: true }); }
      }
    }
    const altura = Math.max(this.maxi ?? 0, this.alt); this.maxi = altura; this.puntos = Math.floor(altura / 60) + this.extra; const mira = this.alt - this.alto() * 0.46; if (mira > this.cam) this.cam = mira; this.llenar();
    for (const t of this.textos) { t.vida -= dt; t.z += 100 * dt; } this.textos = this.textos.filter(t => t.vida > 0); this.plats = this.plats.filter(p => p.z > this.cam - 380); this.cosas = this.cosas.filter(c => !c.ya && (c.p ? c.p.z : c.z) > this.cam - 380);
    if (this.alt < this.cam - 330 - PIE) { if (!this.cae) this.ev.push({ son: 'caida' }, { voz: 'perdi', enojo: true }); this.fin = true; }
  }
  y(z) { return this.v.y1 - 300 - (z - this.cam); }
  dibujar(c, D) {
    const v = this.v, k = Math.min(1, this.cam / 30000), CIELO = [[[90, 166, 214], [207, 234, 243]], [[104, 128, 208], [246, 205, 214]], [[226, 122, 122], [252, 206, 140]], [[94, 56, 128], [226, 122, 122]], [[28, 24, 60], [92, 62, 120]]], i = Math.min(3, Math.floor(k * 4)), f = k * 4 - i, [a, b] = [0, 1].map(q => CIELO[i][q].map((n, z) => Math.round(n + (CIELO[i + 1][q][z] - n) * f))), g = c.createLinearGradient(0, v.y0, 0, v.y1); g.addColorStop(0, `rgb(${a})`); g.addColorStop(1, `rgb(${b})`); c.fillStyle = g; c.fillRect(0, v.y0, 1080, v.y1 - v.y0);
    if (k > 0.55) { c.fillStyle = `rgba(255,250,225,${(k - 0.55) * 2})`; for (let i = 0; i < 60; i++) { const y = ((i * 397 + this.cam * 0.1) % (v.y1 + 40)); c.beginPath(); c.arc((i * 613) % 1080, y, 3 + i % 4, 0, 7); c.fill(); } }
    for (let i = 0; i < 5; i++) { const y = ((i * 560 + this.cam * 0.35) % 2800) - 300; c.globalAlpha = 0.8 - k * 0.45; D.s('nube', (i * 377 + this.t * (6 + i * 2)) % 1400 - 160, v.y0 + y, 0.55 + (i % 3) * 0.2); } c.globalAlpha = 1;
    const suelo = this.y(-20); if (suelo < v.y1 + 900) { c.fillStyle = '#8a5a35'; c.fillRect(0, suelo + 210, 1080, 900); D.s('fondo_gomera', 540, suelo - 315); }
    for (const p of this.plats) { const y = this.y(p.z) + 34; if (p.rota) { c.save(); c.translate(p.x, y); c.rotate(p.cae / 2600); D.s('plat_galleta', 0, 0, 0.72); c.restore(); } else { if (p.flan) D.s('flan', p.x, y - 78, 0.62); D.s('plat_' + p.n, p.x, y, 0.72); } }
    for (const o of this.cosas) { const x = o.p ? o.p.x : o.x, y = this.y(o.p ? o.p.z + o.dz : o.z) + Math.sin(this.t * 4 + x) * 8; if (o.tipo === 'comida') D.casa('com_' + o.n, x, y, 135); else if (o.tipo === 'moneda') D.casa('ico_moneda', x, y, 95); else D.s('paloma', x, y, 0.62 + 0.02 * Math.sin(this.t * 18), Math.sin(this.t * 9) * 0.08, o.dir > 0); }
    const e = this.estira > 0 ? this.estira / 0.22 : 0, y = this.y(this.alt); c.save(); c.translate(this.x, y); c.scale(1 + e * 0.14, 1 - e * 0.16); D.s(this.vy > 0 && !this.cae ? 'mini_sube' : 'mini_baja', 0, -PIE - 14, 0.5, this.cae ? this.t * 7 : (this.meta - this.x) / 2600); c.restore();
    for (const t of this.textos) { c.globalAlpha = Math.min(1, t.vida * 2.5); D.texto(t.t, t.x, this.y(t.z) - 60, 56); } c.globalAlpha = 1;
  }
}
