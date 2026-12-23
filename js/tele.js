// Lo que Mariano está jugando: una pelea chiquita, dibujada en 80 x 55.
const W = 80, H = 55;
export class Tele {
  constructor() { this.c = document.createElement('canvas'); this.c.width = W; this.c.height = H; this.g = this.c.getContext('2d'); this.modo = 'apagada'; this.t = 0; this.nueva(); }
  nueva() { this.vida = 1; this.jefe = 1; this.x = 16; this.fase = 0; this.rueda = 0; this.golpea = 0; this.fin = 16 + Math.random() * 22; }
  prender(si) { if (si && this.modo === 'apagada') { this.modo = 'juego'; this.nueva(); } else if (!si) this.modo = 'apagada'; }
  matar() { if (this.modo === 'juego') { this.modo = 'muerto'; this.t = 0; this.alMorir?.(); } }
  avanzar(dt) {
    this.t += dt; if (this.modo === 'muerto' && this.t > 4.2) { this.modo = 'juego'; this.nueva(); }
    if (this.modo !== 'juego') return;
    const antes = this.fase; this.fase += dt / 2.1; const f = this.fase % 1; if (Math.floor(antes) !== Math.floor(this.fase)) this.x = 12 + Math.random() * 18;
    this.rueda = f > 0.48 && f < 0.68 ? (f - 0.48) / 0.2 : 0; if (f > 0.8 && !this.dio) { this.dio = true; this.jefe = Math.max(0.08, this.jefe - 0.05); this.alPegar?.(); } if (f < 0.1) this.dio = false;
    this.vida = Math.max(0.12, this.vida - dt * 0.022); if ((this.fin -= dt) < 0) this.matar();
  }
  dibujar(c, x, y, w, h, tiempo) {
    const g = this.g, r = (col, a, b, d, e) => { g.fillStyle = col; g.fillRect(Math.round(a), Math.round(b), Math.round(d), Math.round(e)); };
    if (this.modo === 'apagada') { c.fillStyle = '#15121a'; c.fillRect(x, y, w, h); c.fillStyle = 'rgba(255,255,255,.05)'; c.beginPath(); c.moveTo(x + w * 0.1, y); c.lineTo(x + w * 0.4, y); c.lineTo(x + w * 0.2, y + h); c.lineTo(x, y + h); c.fill(); return; }
    r('#1a1822', 0, 0, W, H); for (let i = 0; i < 5; i++) { r('#25222f', i * 18 - 3, 4, 7, 38); r('#2e2a3a', i * 18 - 3, 4, 2, 38); } r('#39313a', 0, 42, W, 13); r('#463b42', 0, 42, W, 1); for (let i = 0; i < 9; i++) r('#2f2830', (i * 23) % W, 45 + (i % 3) * 3, 6, 1);
    const f = this.fase % 1, q = Math.floor(tiempo * 6), alza = f < 0.45 ? f / 0.45 : 0, baja = f >= 0.45 && f < 0.62, bx = 52, by = 15 + (q % 4 < 2 ? 0 : 1);
    // jefe
    r('#4a2a2e', bx, by, 18, 22); r('#5e3438', bx + 1, by + 1, 7, 18); r('#34202a', bx + 1, by + 22, 6, 6); r('#34202a', bx + 11, by + 22, 6, 6); r('#6b3d3f', bx + 4, by - 8, 11, 9); r('#d9c9a0', bx + 2, by - 12, 2, 6); r('#d9c9a0', bx + 15, by - 12, 2, 6); r('#ffb52e', bx + 6, by - 5, 2, 2); r('#ffb52e', bx + 11, by - 5, 2, 2);
    if (baja) { r('#8d94a3', bx - 26, by + 21, 28, 4); r('#c4cad6', bx - 26, by + 21, 28, 1); r('#e8b54a', bx - 30 + (q % 3), by + 24, 3, 2); } else { const a = by + 6 - alza * 18; r('#8d94a3', bx - 5, a, 4, 20); r('#c4cad6', bx - 5, a, 1, 20); }
    // caballero
    const k = this.x + (f > 0.68 ? Math.min(1, (f - 0.68) / 0.12) * (bx - 12 - this.x) * (f < 0.92 ? 1 : (1 - f) / 0.08) : 0) + this.rueda * -6;
    if (this.rueda) { const a = Math.floor(this.rueda * 4); r('#9aa3b5', k, 35, 8, 7); r('#c5503b', k + [1, 5, 4, 0][a], 35 + [0, 2, 4, 3][a], 3, 3); } else { r('#c5503b', k - 1, 31, 2, 9); r('#9aa3b5', k + 1, 30, 6, 8); r('#c6ccd8', k + 1, 25, 6, 5); r('#1a1822', k + 4, 27, 3, 1); r('#6d7486', k + 1, 38, 2, 4); r('#6d7486', k + 5, 38, 2, 4); if (f > 0.76 && f < 0.88) r('#f3f5fa', k + 7, 31, 9, 1); else r('#f3f5fa', k + 8, 24, 1, 10); }
    // fogata lejana y barras
    r('#e8641f', 3, 38 - (q % 2), 3, 4 + (q % 2)); r('#ffc64a', 4, 39, 1, 3);
    r('#000', 3, 3, 30, 3); r('#b3222b', 4, 4, 28 * this.vida, 1); r('#000', 3, 7, 22, 3); r('#4b9b4f', 4, 8, 20 * (0.5 + 0.5 * Math.abs(Math.sin(this.fase * 3))), 1); r('#000', 14, 49, 52, 3); r('#b3222b', 15, 50, 50 * this.jefe, 1);
    c.save(); c.imageSmoothingEnabled = false; c.drawImage(this.c, x, y, w, h); c.restore();
    if (this.modo === 'muerto') {
      const a = Math.min(1, this.t / 0.9); c.save(); c.globalAlpha = a * 0.72; c.fillStyle = '#000'; c.fillRect(x, y, w, h); c.globalAlpha = a; c.fillStyle = '#a81c22'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `${Math.round(w * (0.125 + 0.012 * Math.min(1, this.t / 4)))}px Garamond, "EB Garamond", "Times New Roman", serif`; c.fillText('HAS MUERTO', x + w / 2, y + h / 2); c.restore();
    }
    c.fillStyle = 'rgba(0,0,0,.13)'; for (let i = 0; i < h; i += 7) c.fillRect(x, y + i, w, 2);
  }
}
