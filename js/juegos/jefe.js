// El jefe: pelea a lo Dark Souls contra jefes de barrio. Tres carriles, rodar, pegar y tomar mate.
export const CARRIL = [235, 540, 845], RUEDA = 0.46, INMUNE = 0.36;
export const JEFES = [
  { id: 'parrillero', nombre: 'Parrillero, Señor de las Brasas', vida: 100, ritmo: 1, ataques: ['lado', 'lado', 'alto'], tanda: 2 },
  { id: 'colectivero', nombre: 'Colectivero del Abismo', vida: 125, ritmo: 0.88, ataques: ['lado', 'alto', 'lado', 'grito'], tanda: 3 },
  { id: 'expensas', nombre: 'Cobrador de Expensas', vida: 150, ritmo: 0.78, ataques: ['lado', 'alto', 'grito', 'amague'], tanda: 3 },
];
const AVISO = { lado: 0.95, alto: 0.9, grito: 1.15, amague: 0.5 };
export class Jefe {
  static info = { id: 'jefe', nombre: 'El jefe', como: 'Deslizá a los costados para rodar y tocá para pegar. Esperá a que se canse. El mate cura.', tapa: ['jefe_parrillero_quieto', 'yo_quieto'] };
  constructor(v, azar = Math.random) { Object.assign(this, { v, azar, puntos: 0, monedas: 0, vidas: null, fin: false, ev: [], n: 0, carril: 1, x: 540, vida: 100, aire: 100, mates: 2, rueda: 0, dir: 1, pega: 0, toma: 0, dolor: 0, temblor: 0, t: 0, muere: 0, textos: [], chispas: [] }); this.traer(); }
  get cartel() { return `${this.puntos}`; }
  traer() { const j = JEFES[this.n % 3], vuelta = Math.floor(this.n / 3); this.jefe = { ...j, max: j.vida * (1 + vuelta * 0.35), ritmo: j.ritmo * 0.86 ** vuelta, x: 540, flash: 0 }; this.jefe.vida = this.jefe.max; this.pasa('entra', 2.1); this.quedan = j.tanda; this.ev.push({ son: 'rugido' }); }
  pasa(fase, dura) { this.fase = fase; this.dura = this.queda = dura; }
  peligro() { if (this.fase !== 'aviso' && this.fase !== 'golpe') return []; return this.atq === 'lado' ? (this.lado < 0 ? [0, 1] : [1, 2]) : this.atq === 'alto' ? [this.marca] : this.atq === 'grito' ? [0, 1, 2] : []; }
  elegir() { const j = this.jefe; let a = j.ataques[this.azar() * j.ataques.length | 0]; this.finta = a === 'amague'; if (this.finta) a = 'lado'; this.atq = a; this.lado = this.azar() < 0.5 ? -1 : 1; this.marca = this.carril; this.pasa('aviso', (this.finta ? AVISO.amague : AVISO[a]) * j.ritmo); if (a === 'grito') this.ev.push({ son: 'rugido' }); }
  abajo(p) { this.ini = p; this.hecho = false; }
  mueve(p) { if (!this.ini || this.hecho) return; const dx = p.x - this.ini.x; if (Math.abs(dx) > 70) { this.hecho = true; this.rodar(Math.sign(dx)); } }
  arriba() { if (this.ini && !this.hecho) { if (this.ini.y > this.v.y1 - 330 && this.ini.x < 250) this.tomar(); else this.pegar(); } this.ini = null; }
  tecla(d, k) { if (d) this.rodar(d); else if (k === 'arriba') this.pegar(); else if (k === 'abajo') this.tomar(); }
  libre() { return !this.muere && this.rueda <= 0 && this.pega <= 0 && this.toma <= 0 && this.fase !== 'cae'; }
  rodar(d) { if (this.muere || this.rueda > 0 || this.pega > 0.12 || this.aire < 12) return; this.toma = 0; this.pega = 0; this.rueda = RUEDA; this.dir = d; this.carril = Math.max(0, Math.min(2, this.carril + d)); this.aire -= 22; this.ev.push({ son: 'rueda' }); }
  pegar() {
    if (!this.libre() || this.aire < 8 || this.fase === 'entra') return; this.pega = 0.34; this.aire -= 15; const j = this.jefe, blando = this.fase === 'cansado', d = blando ? 9 : 3; j.vida -= d; j.flash = 0.16; this.puntos += d; this.ev.push({ son: 'tajo' }, ...(this.azar() < 0.12 ? [{ voz: 'jefe2', enojo: true }] : []));
    this.textos.push({ t: `${d * 11}`, x: j.x + (this.azar() - 0.5) * 220, y: this.v.y1 - 1020, vida: 0.7 }); for (let i = 0; i < (blando ? 9 : 4); i++) this.chispas.push({ x: j.x + (this.azar() - 0.5) * 160, y: this.v.y1 - 930, vx: (this.azar() - 0.5) * 800, vy: -this.azar() * 700, t: 0.5 });
    if (j.vida <= 0) { j.vida = 0; this.pasa('cae', 2.8); this.n++; this.puntos += 100 + 50 * this.n; this.monedas += 5 + this.n; this.mates = Math.min(3, this.mates + 1); this.vida = Math.min(100, this.vida + 35); this.ev.push({ son: 'triunfo' }, { voz: 'gane', enojo: true }); }
  }
  tomar() { if (!this.libre() || !this.mates || this.vida >= 100) return; this.mates--; this.toma = 0.95; this.ev.push({ son: 'sorbo' }); }
  inmune() { return this.rueda > RUEDA - INMUNE; }
  recibir(d) { if (this.muere || this.inmune()) return false; this.vida = Math.max(0, this.vida - d); this.dolor = 0.5; this.temblor = 24; this.toma = 0; this.ev.push({ son: 'choque' }); if (this.vida <= 0) { this.muere = 0.001; this.ev.push({ son: 'morir' }, { voz: 'muerto', enojo: true }); } return true; }
  avanzar(dt) {
    this.t += dt; if (this.muere) { if ((this.muere += dt) > 2.8) this.fin = true; return; }
    for (const k of ['rueda', 'pega', 'dolor']) this[k] = Math.max(0, this[k] - dt); if (this.toma > 0 && (this.toma -= dt) <= 0) { this.toma = 0; this.vida = Math.min(100, this.vida + 45); } this.temblor *= 0.88; if (this.rueda <= 0 && this.pega <= 0) this.aire = Math.min(100, this.aire + 46 * dt); this.x += (CARRIL[this.carril] - this.x) * Math.min(1, dt * 13);
    const j = this.jefe; j.flash -= dt; for (const t of this.textos) { t.vida -= dt; t.y -= 140 * dt; } this.textos = this.textos.filter(t => t.vida > 0); for (const c of this.chispas) { c.t -= dt; c.x += c.vx * dt; c.y += c.vy * dt; c.vy += 1700 * dt; } this.chispas = this.chispas.filter(c => c.t > 0);
    const meta = this.fase === 'golpe' || this.fase === 'aviso' ? (this.atq === 'alto' ? 540 + (CARRIL[this.marca] - 540) * 0.75 : 540) : 540; j.x += (meta - j.x) * Math.min(1, dt * 7);
    if (this.fase === 'golpe' && !this.dio && this.dura - this.queda < 0.14 && this.peligro().includes(this.carril)) this.dio = this.recibir(this.atq === 'alto' ? 38 : 30);
    if ((this.queda -= dt) > 0) return;
    if (this.fase === 'entra') { this.pasa('quieto', 0.4); this.ev.push({ voz: 'jefe1', enojo: true }); } else if (this.fase === 'quieto') this.elegir();
    else if (this.fase === 'aviso') { if (this.finta) { this.finta = false; this.lado *= -1; this.pasa('aviso', 0.62 * j.ritmo + 0.1); return; } this.dio = false; this.pasa('golpe', 0.5); this.temblor = this.atq === 'lado' ? 8 : 20; this.ev.push({ son: this.atq === 'lado' ? 'espada' : 'piso' }); }
    else if (this.fase === 'golpe') { if (--this.quedan > 0) this.pasa('quieto', 0.28 + 0.3 * this.azar()); else { this.quedan = j.tanda + (this.azar() < 0.4 ? 1 : 0); this.pasa('cansado', 2.3 * (0.6 + 0.4 * j.ritmo)); this.ev.push({ son: 'jadeo' }); } }
    else if (this.fase === 'cansado') this.pasa('quieto', 0.55); else if (this.fase === 'cae') this.traer();
  }
  dibujar(c, D) {
    const v = this.v, j = this.jefe, b = v.y1; c.save(); if (this.temblor > 1) c.translate((Math.random() - 0.5) * this.temblor, (Math.random() - 0.5) * this.temblor);
    D.crudo('fondo_jefe', 0, b - 2340, 1080, 2340); if (b > 2340) { c.fillStyle = '#231d2c'; c.fillRect(0, 0, 1080, b - 2338); }
    const peli = this.peligro(), k = this.fase === 'aviso' ? 1 - this.queda / this.dura : 1; for (const i of peli) { c.fillStyle = `rgba(255,70,40,${this.fase === 'golpe' ? 0.55 * Math.max(0, this.queda / this.dura) : 0.16 + 0.30 * k})`; c.beginPath(); c.ellipse(CARRIL[i], b - 255, 165 * (0.45 + 0.55 * k), 66 * (0.45 + 0.55 * k), 0, 0, 7); c.fill(); }
    let pose = 'quieto', gira = false; if (this.fase === 'aviso' || this.fase === 'golpe') { const f = this.fase === 'aviso' ? 1 : 2; pose = this.atq === 'lado' ? `lado${f}` : this.atq === 'alto' ? `alto${f}` : f === 1 ? 'alto1' : 'grito'; gira = this.atq === 'lado' && this.lado > 0; } else if (this.fase === 'cansado') pose = j.flash > 0 ? 'dolor' : 'cansado'; else if (this.fase === 'cae') pose = 'dolor'; else if (this.fase === 'entra') pose = this.queda > 1.3 ? 'quieto' : 'grito';
    const cae = this.fase === 'cae' ? Math.min(1, (this.dura - this.queda) / 1.5) : 0, E = 1.08, pie = b - 560; c.fillStyle = 'rgba(10,6,16,.45)'; c.beginPath(); c.ellipse(j.x, pie + 14, 260 * (1 - cae), 36 * (1 - cae), 0, 0, 7); c.fill();
    c.globalAlpha = 1 - cae; D.s(`jefe_${j.id}_${pose}`, j.x + (j.flash > 0 ? 14 : 0), pie - 400 * E + Math.sin(this.t * (this.fase === 'cansado' ? 7 : 2.6)) * 6 + cae * 120, E * (1 + (j.flash > 0 ? 0.02 : 0)), 0, gira); c.globalAlpha = 1;
    if (cae) for (let i = 0; i < 26; i++) { const q = (i * 0.37 + this.t * 0.6) % 1; c.fillStyle = `rgba(255,${170 + i * 3},90,${(1 - q) * 0.9})`; c.beginPath(); c.arc(j.x + Math.sin(i * 2.4) * 230, pie - 60 - q * 800 - (i % 5) * 60, 9, 0, 7); c.fill(); }
    if (this.fase === 'golpe' && this.atq === 'grito') { const q = 1 - this.queda / this.dura; c.strokeStyle = `rgba(255,150,70,${1 - q})`; c.lineWidth = 26; c.beginPath(); c.ellipse(540, b - 420, 200 + 700 * q, 80 + 330 * q, 0, 0, 7); c.stroke(); }
    if (this.fase === 'golpe' && this.atq === 'lado' && this.queda > 0.32) { c.strokeStyle = 'rgba(255,235,210,.75)'; c.lineWidth = 30; c.lineCap = 'round'; c.beginPath(); const s = this.lado; c.ellipse(540 + s * 160, b - 470, 420, 190, 0, s < 0 ? 0.5 : 0.1, s < 0 ? 3.0 : 2.6); c.stroke(); }
    const y = b - 390, rod = this.rueda > 0, q = 1 - this.rueda / RUEDA; c.fillStyle = 'rgba(10,6,16,.45)'; c.beginPath(); c.ellipse(this.x, b - 215, 120, 34, 0, 0, 7); c.fill();
    if (this.dolor > 0 && Math.floor(this.t * 16) % 2) c.globalAlpha = 0.45; if (rod) D.s('yo_rueda', this.x, b - 300, 0.86, this.dir * q * 6.28); else { const g = this.pega > 0 ? Math.sin((1 - this.pega / 0.34) * Math.PI) : 0; c.save(); c.translate(this.x, y + 175); if (this.muere) c.rotate(Math.min(1.45, this.muere * 2.4)); D.s(this.pega > 0 ? 'yo_ataque' : 'yo_quieto', 0, -175 - g * 95, 0.76, g * 0.12); if (this.toma > 0) D.casa('com_mate', 95, -300, 130); c.restore(); } c.globalAlpha = 1;
    if (this.pega > 0.1) { c.strokeStyle = 'rgba(240,246,255,.9)'; c.lineWidth = 18; c.lineCap = 'round'; c.beginPath(); const a = (1 - this.pega / 0.34) * 2.6; c.arc(this.x + (j.x - this.x) * 0.45, b - 860, 210, -2.6 + a, -1.7 + a); c.stroke(); }
    for (const s of this.chispas) { c.fillStyle = '#ffd27a'; c.beginPath(); c.arc(s.x, s.y, 9 * s.t * 2, 0, 7); c.fill(); } for (const t of this.textos) D.texto(t.t, t.x, t.y, 54, '#ffe9b0'); c.restore();
    const barra = (x, yy, w, h, f, col) => { c.fillStyle = 'rgba(12,8,16,.82)'; c.fillRect(x - 5, yy - 5, w + 10, h + 10); c.fillStyle = col; c.fillRect(x, yy, w * Math.max(0, Math.min(1, f)), h); }; const a = v.y0 + D.arriba + 26; barra(40, a, 470, 24, this.vida / 100, '#b3222b'); barra(40, a + 44, 350, 18, this.aire / 100, '#5fa35a');
    barra(90, b - 62, 900, 24, j.vida / j.max, '#b3222b'); D.serif(j.nombre, 540, b - 98, 46, '#efe6cf'); c.globalAlpha = this.mates ? 1 : 0.35; D.casa('com_mate', 105, b - 215, 150); c.globalAlpha = 1; D.texto(`${this.mates}`, 175, b - 150, 54);
    if (this.fase === 'cansado' && j.vida > 0) D.texto('¡Pegale!', 540, b - 1520 > a + 120 ? b - 1520 : a + 150, 84, '#f2b63d');
    if (this.fase === 'cae' && this.dura - this.queda > 0.7) this.banda(c, D, 'VICTORIA LOGRADA', '#e9c46a', Math.min(1, (this.dura - this.queda - 0.7) * 2)); if (this.muere) this.banda(c, D, 'HAS MUERTO', '#b51d24', Math.min(1, this.muere));
  }
  banda(c, D, t, col, a) { const y = this.v.y1 * 0.45; c.save(); c.globalAlpha = a * 0.78; c.fillStyle = '#000'; c.fillRect(0, y - 130, 1080, 260); c.globalAlpha = a; D.serif(t, 540, y, 112 + 8 * a, col); c.restore(); }
}
