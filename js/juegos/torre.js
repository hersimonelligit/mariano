// Sánguche al cielo: apilar lo que cae, con el plato en la cabeza.
export const CAPAS = { base: 58, paty: 44, queso: 22, tomate: 26, lechuga: 24, huevo: 24, mila: 34, jamon: 24, tapa: 104 };
const RELLENO = ['paty', 'queso', 'tomate', 'lechuga', 'huevo', 'mila', 'jamon'], E = 0.78, ANCHO = 140; export const JUSTO = 24, RESBALA = 104;
export class Torre {
  static info = { id: 'torre', nombre: 'Sánguche al cielo', como: 'Mové a Mariano para atajar lo que cae y cerrá el sánguche con la tapa. Las zapatillas no se comen.', tapa: ['p_tapa', 'p_paty', 'p_base'] };
  constructor(v, azar = Math.random) { Object.assign(this, { v, azar, puntos: 0, monedas: 0, vidas: 3, fin: false, ev: [], x: 540, meta: 540, ant: 540, vx: 0, ang: 0, va: 0, t: 0, hechos: 0, caen: [], sueltas: [], textos: [], espera: 0.6, come: 0, combo: 0, cara: 'neutro', dura: 0 }); this.yPlato = v.y1 - 480; this.nuevo(); }
  get cartel() { return `${this.puntos}`; }
  nuevo() { this.pila = [{ n: 'base', dx: 0 }]; this.pide = 4 + Math.min(7, this.hechos); }
  alto(hasta = this.pila.length) { let h = 0; for (let i = 0; i < hasta; i++) h += CAPAS[this.pila[i].n]; return h; }
  punta() { const h = this.alto(), u = this.pila.at(-1); return { x: this.x + u.dx + Math.sin(this.ang) * h, y: this.yPlato - Math.cos(this.ang) * h }; }
  abajo(p) { this.dedo = p.x; this.base = this.meta; } mueve(p) { if (this.dedo !== undefined) this.meta = Math.max(130, Math.min(950, this.base + (p.x - this.dedo) * 1.3)); } arriba() { this.dedo = undefined; } tecla(d) { this.meta = Math.max(130, Math.min(950, this.meta + d * 150)); }
  poner(cara, s) { this.cara = cara; this.dura = s; } texto(t, x, y) { this.textos.push({ t, x, y, vida: 0.9 }); }
  perder(voz = 'perdi') { this.vidas--; this.combo = 0; this.poner('grita2', 0.8); this.ev.push({ son: 'caida' }); if (this.vidas <= 0) { this.fin = true; this.ev.push({ voz, enojo: true }); } }
  tirar() {
    const faltan = this.pide - (this.pila.length - 1) - this.caen.filter(c => c.n !== 'zapa').length, enAire = this.caen.some(c => c.n !== 'zapa'); if (faltan < 0 || (faltan === 0 && enAire)) return; const zapa = faltan > 0 && this.hechos > 0 && this.azar() < 0.20;
    const n = zapa ? 'zapa' : faltan === 0 ? 'tapa' : RELLENO[this.azar() * RELLENO.length | 0]; const u = this.x, x = Math.max(170, Math.min(910, 170 + this.azar() * 740)); this.caen.push({ n, x: Math.abs(x - u) > 620 ? (x + u) / 2 : x, y: this.v.y0 - 120, vy: 430 + Math.min(420, this.hechos * 60) + this.azar() * 60, a: 0 }); this.espera = Math.max(0.85, 1.75 - this.hechos * 0.13);
  }
  derrumbe() { this.pila.slice(1).forEach((p, i) => this.sueltas.push({ n: p.n, x: this.x + p.dx, y: this.yPlato - this.alto(i + 1), vx: Math.sign(this.ang || p.dx || 1) * (120 + i * 60), vy: -200 - i * 20, a: 0, va: (this.azar() - 0.5) * 8 })); this.pila = this.pila.slice(0, 1); this.ang = this.va = 0; this.perder(); }
  avanzar(dt) {
    this.t += dt; this.dura -= dt; const antes = this.x; this.x += (this.meta - this.x) * Math.min(1, dt * 12); const vx = (this.x - antes) / Math.max(dt, 1e-3), ac = (vx - this.vx) / Math.max(dt, 1e-3); this.vx = vx;
    const n = this.pila.length - 1; this.va += (-ac * 0.00032 * Math.min(1, n / 5) - this.ang * 46 - this.va * 3.2) * dt; this.ang = Math.max(-0.35, Math.min(0.35, this.ang + this.va * dt));
    for (const s of this.sueltas) { s.vy += 1900 * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.a += s.va * dt; } this.sueltas = this.sueltas.filter(s => s.y < this.v.y1 + 200); for (const t of this.textos) { t.vida -= dt; t.y -= 90 * dt; } this.textos = this.textos.filter(t => t.vida > 0);
    if (this.come > 0) { this.come -= dt; if (this.come <= 0) { this.hechos++; this.nuevo(); this.espera = 0.5; } return; }
    if ((this.espera -= dt) <= 0) this.tirar(); const p = this.punta();
    for (const c of this.caen) {
      const y0 = c.y; c.y += c.vy * dt; if (c.n === 'zapa') c.a += dt * 3; const dx = c.x - p.x; if (y0 > p.y + 10 || c.y < p.y) { if (c.y > this.v.y1 + 60) { c.ya = true; if (c.n !== 'zapa') { this.texto('¡Se cayó!', Math.max(200, Math.min(880, c.x)), this.v.y1 - 200); this.perder(); } } continue; }
      if (Math.abs(dx) > ANCHO) continue; c.ya = true;
      if (c.n === 'zapa') { this.sueltas.push({ ...c, vx: 300 * Math.sign(dx || 1), vy: -500, va: 9 }); if (this.pila.length > 1) { const q = this.pila.pop(); this.sueltas.push({ n: q.n, x: p.x, y: p.y, vx: -260 * Math.sign(dx || 1), vy: -350, a: 0, va: -6 }); } this.texto('¡Puaj!', p.x, p.y - 60); this.poner('asco', 0.9); this.perder(); break; }
      if (Math.abs(dx) > RESBALA) { this.sueltas.push({ ...c, vx: Math.sign(dx) * 260, vy: -160, va: Math.sign(dx) * 5 }); this.texto('¡Resbaló!', p.x, p.y - 60); this.perder(); break; }
      const justo = Math.abs(dx) < JUSTO, q = this.pila.at(-1).dx + dx; this.pila.push({ n: c.n, dx: Math.max(-170, Math.min(170, justo ? this.pila.at(-1).dx : q)) }); this.va += dx * 0.004; this.combo = justo ? this.combo + 1 : 0; const g = justo ? 10 + 5 * Math.min(6, this.combo) : 10; this.puntos += g; this.ev.push({ son: justo ? 'justo' : 'plaf', tono: this.combo }); if (justo) { this.texto(this.combo > 1 ? `¡Justo x${this.combo}!` : '¡Justo!', p.x, p.y - 70); this.poner('feliz', 0.5); }
      if (c.n === 'tapa') { this.puntos += 50 + n * 10; this.monedas += 3 + Math.floor(n / 2); this.come = 1.5; this.caen = []; this.ev.push({ son: 'triunfo' }, { voz: ['rico1', 'rico2', 'gane'][this.hechos % 3] }); this.texto('¡Sánguche completo!', 540, p.y - 160); return; }
      const cm = this.pila.slice(1).reduce((s, l) => s + l.dx, 0) / (this.pila.length - 1); if (Math.abs(cm) > 88 && this.pila.length > 3) { this.derrumbe(); break; }
    }
    this.caen = this.caen.filter(c => !c.ya);
  }
  dibujar(c, D) {
    const v = this.v, g = c.createLinearGradient(0, v.y0, 0, v.y1); g.addColorStop(0, '#5aa6d6'); g.addColorStop(1, '#cfeaf3'); c.fillStyle = g; c.fillRect(0, v.y0, 1080, v.y1 - v.y0);
    for (const [x, y, s, k] of [[100, 0.16, 0.8, 14], [700, 0.30, 1, 9], [300, 0.52, 0.65, 18], [900, 0.68, 0.9, 11]]) D.s('nube', (x + this.t * k) % 1500 - 210, v.y0 + (v.y1 - v.y0) * y, s);
    const comiendo = this.come > 0, cara = comiendo ? (this.come > 1.05 ? 'come' : Math.floor(this.t * 6) % 2 ? 'mastica1' : 'mastica2') : this.dura > 0 ? this.cara : this.caen.some(q => q.n === 'tapa') ? 'feliz' : 'neutro', yC = this.yPlato + 232;
    D.cara(cara, this.x, yC, 0.52, this.ang * 0.25, { x: 0, y: -1 }); D.s('plato', this.x, this.yPlato + 4, 0.84, this.ang * 0.2);
    const k = comiendo ? Math.max(0, Math.min(1, (this.come - 0.95) / 0.55)) : 1; if (k > 0) { c.save(); c.translate(this.x, this.yPlato + (1 - k) * 330); c.scale(0.35 + 0.65 * k, 0.35 + 0.65 * k); c.rotate(this.ang); let h = 0; for (const p of this.pila) { const a = CAPAS[p.n]; D.s('p_' + p.n, p.dx, -h - a / 2, E); h += a; } c.restore(); }
    for (const q of this.caen) { c.fillStyle = 'rgba(43,29,46,.14)'; c.fillRect(q.x - 3, q.y - 190, 6, 120); D.s(q.n === 'zapa' ? 'zapa' : 'p_' + q.n, q.x, q.y, q.n === 'zapa' ? 0.7 : E, q.a); } for (const q of this.sueltas) D.s(q.n === 'zapa' ? 'zapa' : 'p_' + q.n, q.x, q.y, 0.72, q.a);
    for (const t of this.textos) { c.globalAlpha = Math.min(1, t.vida * 2.5); D.texto(t.t, t.x, t.y, 62); } c.globalAlpha = 1; if (!comiendo) D.texto(this.caen.some(q => q.n === 'tapa') || this.pila.length - 1 >= this.pide ? '¡Va la tapa!' : `Faltan ${Math.max(0, this.pide - this.pila.length + 1)}`, 540, v.y0 + D.arriba + 60, 54);
  }
}
