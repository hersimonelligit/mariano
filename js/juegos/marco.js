// Los minijuegos: carga su arte recién cuando hace falta, muestra el menú y corre la partida elegida.
import { Voz, sonido, callar } from '../audio.js';
import { Ruta } from './ruta.js';
import { Gomera } from './gomera.js';
import { Torre } from './torre.js';
import { Jefe } from './jefe.js';
import { Saltos } from './saltos.js';
import { Memoria } from './memoria.js';
export const JUEGOS = [Ruta, Gomera, Torre, Jefe, Saltos, Memoria];
const $ = s => document.querySelector(s), SIN_OJOS = new Set(['duerme', 'ronca', 'parpadeo', 'risa']), LETRA = 'ui-rounded,"SF Pro Rounded",Nunito,"Segoe UI",system-ui,sans-serif', SERIF = 'Garamond,"EB Garamond","Times New Roman",serif';
class Dibujo {
  constructor(c, casa, atlas, img) { Object.assign(this, { c, casaA: casa.atlas, casaI: casa.img, atlas, img, arriba: 190 }); }
  /** sprite del juego, anclado en el centro con el que se modeló */
  s(n, x, y, k = 1, giro = 0, espejo = false) { const a = this.atlas[n], c = this.c; c.save(); c.translate(x, y); if (giro) c.rotate(giro); c.scale(espejo ? -k : k, k); c.drawImage(this.img[n], a.ox, a.oy); c.restore(); }
  crudo(n, x, y, w, h) { this.c.drawImage(this.img[n], x, y, w, h); }
  /** ícono o comida de la casa, centrado, con `tam` de lado mayor */
  casa(n, x, y, tam) { const i = this.casaI[n], k = tam / Math.max(i.width, i.height); this.c.drawImage(i, x - i.width * k / 2, y - i.height * k / 2, i.width * k, i.height * k); }
  /** la cabeza de Mariano, centrada */
  cara(n, x, y, k, giro = 0, mira = { x: 0, y: 0 }) { const c = this.c, p = (m, dx = 0, dy = 0) => { const a = this.casaA[m]; c.drawImage(this.casaI[m], a.x - 540 + dx, a.y - 1000 + dy); }; c.save(); c.translate(x, y); if (giro) c.rotate(giro); c.scale(k, k); if (!SIN_OJOS.has(n)) { p('ojos'); p('iris', mira.x * 15, mira.y * 9); } p(n); c.restore(); }
  espejo(x, y, w, h, cara) { const c = this.c, m = (d, col) => { c.fillStyle = col; c.beginPath(); c.roundRect(x - w / 2 - d, y - h / 2 - d, w + 2 * d, h + 2 * d, 52 + d); c.fill(); }; m(16, 'rgba(43,29,46,.35)'); m(11, '#25202b'); c.save(); c.beginPath(); c.roundRect(x - w / 2, y - h / 2, w, h, 52); c.fillStyle = '#a9d3e6'; c.fill(); c.clip(); this.cara(cara, x, y + 14, 0.27); c.restore(); }
  texto(t, x, y, tam = 60, col = '#fff') { const c = this.c; c.font = `800 ${tam}px ${LETRA}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = tam * 0.2; c.strokeStyle = '#2b1d2e'; c.strokeText(t, x, y); c.fillStyle = col; c.fillText(t, x, y); }
  serif(t, x, y, tam, col) { const c = this.c; let k = tam; c.font = `600 ${k}px ${SERIF}`; const w = c.measureText(t).width; if (w > 1000) { k *= 1000 / w; c.font = `600 ${k}px ${SERIF}`; } c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = col; c.fillText(t, x, y); }
}
export class Minijuegos {
  /** `al`: { puede(), empieza(), termina(id, puntos, monedas, segundos) → {record, mejor}, records(), cierra() } */
  constructor(casa, al) {
    Object.assign(this, { casa, al, activo: false, juego: null, estado: 'menu', d: null, ult: {} }); this.lienzo = $('#cancha'); this.c = this.lienzo.getContext('2d', { alpha: false }); const l = this.lienzo;
    l.addEventListener('pointerdown', ev => { if (this.estado !== 'juega' || this.dedo !== undefined) return; this.dedo = ev.pointerId; l.setPointerCapture(ev.pointerId); this.juego.abajo(this.punto(ev)); }); l.addEventListener('pointermove', ev => { if (ev.pointerId === this.dedo && this.estado === 'juega') this.juego.mueve(this.punto(ev)); });
    const suelta = ev => { if (ev.pointerId !== this.dedo) return; this.dedo = undefined; if (this.estado === 'juega') this.juego.arriba(this.punto(ev)); }; l.addEventListener('pointerup', suelta); l.addEventListener('pointercancel', suelta);
    window.addEventListener('keydown', ev => { if (!this.activo) return; if (ev.key === 'Escape') { ev.preventDefault(); this.estado === 'juega' ? this.pausa() : this.estado === 'menu' && this.cerrar(); } if (this.estado !== 'juega') return; const k = { ArrowLeft: [-1], ArrowRight: [1], ArrowUp: [0, 'arriba'], ' ': [0, 'arriba'], ArrowDown: [0, 'abajo'] }[ev.key]; if (k) { ev.preventDefault(); this.juego.tecla?.(...k); } });
    $('#cerrarJuegos').onclick = () => this.cerrar(); $('#pausar').onclick = () => this.pausa();
  }
  /** mientras se juega, la app de Android no toma los deslices desde el borde como «atrás» */
  get estado() { return this.est; } set estado(x) { this.est = x; window.Celular?.bordes(x === 'juega'); }
  atras() { if (this.estado === 'juega') this.pausa(); else if (this.estado === 'pausa') this.seguir(); else if (this.estado === 'menu') this.cerrar(); else this.menu(); }
  punto(ev) { const b = this.lienzo.getBoundingClientRect(); return { x: (ev.clientX - b.left - this.ox) / this.s, y: (ev.clientY - b.top - this.oy) / this.s }; }
  medir() {
    const b = this.lienzo.getBoundingClientRect(); if (!b.width) return; const d = Math.min(2.5, window.devicePixelRatio || 1); this.lienzo.width = Math.round(b.width * d); this.lienzo.height = Math.round(b.height * d); this.dpr = d;
    if (!this.juego) this.v = { y0: 0, y1: 1080 * b.height / b.width }; this.s = Math.min(b.width / 1080, b.height / this.v.y1); this.ox = (b.width - 1080 * this.s) / 2; this.oy = (b.height - this.v.y1 * this.s) / 2; const h = $('#marcador').getBoundingClientRect(); if (this.d) this.d.arriba = Math.max(120, (h.bottom - b.top - this.oy) / this.s + 10);
  }
  async arte(progreso) {
    if (this.d) return; const atlas = await (await fetch('arte/atlas_juegos.json')).json(), n = Object.keys(atlas), img = {}; let k = 0;
    await Promise.all(n.map(async x => { const i = new Image(); i.src = `arte/juegos/${x}.webp`; await i.decode(); img[x] = i; progreso?.(++k / n.length); })); this.d = new Dibujo(this.c, this.casa, atlas, img);
  }
  abrir() {
    this.activo = true; this.estado = 'menu'; $('#juegos').hidden = false; const r = this.al.records();
    $('#lista').replaceChildren(...JUEGOS.map(({ info: { id, nombre, tapa } }) => { const b = document.createElement('button'), f = document.createElement('span'), t = document.createElement('b'), s = document.createElement('small'); b.className = 'ficha'; b.dataset.j = id; f.className = 'tapa'; for (const x of tapa) { const i = document.createElement('img'); i.src = `arte/juegos/${x}.webp`; i.alt = ''; f.append(i); } t.textContent = nombre; s.textContent = r[id] ? `Récord: ${r[id]}` : 'Sin jugar'; b.append(f, t, s); b.onclick = () => this.elegir(id); return b; })); $('#lista').firstElementChild.focus({ preventScroll: true }); this.arte().catch(() => {});
  }
  cerrar() { this.activo = false; this.juego = null; $('#juegos').hidden = true; $('#partida').hidden = true; this.al.cierra(); }
  panel(titulo, texto, botones, cara) { const p = $('#panel'); p.replaceChildren(); if (cara) { const i = document.createElement('canvas'); i.width = 330; i.height = 330; const D = new Dibujo(i.getContext('2d'), this.casa, {}, {}); D.cara(cara, 165, 172, 0.33); p.append(i); } const h = document.createElement('h2'); h.textContent = titulo; p.append(h); for (const t of [].concat(texto)) { const q = document.createElement('p'); q.textContent = t; p.append(q); } const d = document.createElement('div'); d.className = 'botones'; for (const [t, f] of botones) { const b = document.createElement('button'); b.textContent = t; b.onclick = f; d.append(b); } p.append(d); p.hidden = false; d.firstElementChild?.focus({ preventScroll: true }); }
  async elegir(id) {
    if (!this.al.puede()) return; const J = this.J = JUEGOS.find(j => j.info.id === id); $('#partida').hidden = false; $('#juegos').hidden = true; this.estado = 'espera'; this.juego = null; const turno = this.turno = {};
    if (!this.d) { this.panel('Cargando…', '', []); try { await this.arte(k => { if (this.turno === turno) $('#panel h2').textContent = `Cargando ${Math.round(k * 100)} %`; }); } catch { if (this.turno === turno) this.panel('No se pudo cargar', 'Fijate la conexión y probá de nuevo.', [['Volver', () => this.menu()]]); return; } } if (this.turno !== turno || !this.activo) return;
    this.armar(); this.panel(J.info.nombre, J.info.como, [['Jugar', () => this.empezar()], ['Volver', () => this.menu()]]);
  }
  armar() { this.juego = null; this.medir(); this.juego = new this.J(this.v); this.medir(); this.seg = 0; this.pintar(true); this.dibujar(); }
  empezar() { if (!this.al.puede()) return this.menu(); this.al.empieza(); $('#panel').hidden = true; this.estado = 'juega'; this.dedo = undefined; sonido('puerta'); }
  menu() { this.turno = null; $('#partida').hidden = true; this.juego = null; this.abrir(); }
  pausa() { if (this.estado !== 'juega') return; this.estado = 'pausa'; this.dedo = undefined; callar(); this.panel('Pausa', this.J.info.como, [['Seguir', () => this.seguir()], ['Terminar', () => this.final()]]); }
  seguir() { $('#panel').hidden = true; this.estado = 'juega'; }
  final() {
    const j = this.juego, r = this.al.termina(this.J.info.id, j.puntos, j.monedas, this.seg); this.estado = 'final'; this.dedo = undefined; if (r.record) { sonido('triunfo'); setTimeout(() => this.estado === 'final' && Voz.decir('record', { enojo: true }), 900); }
    this.panel(r.record ? '¡Récord!' : 'Se terminó', [`Puntos: ${j.puntos}`, `Mejor marca: ${r.mejor}`, `Ganaste ${j.monedas} ${j.monedas === 1 ? 'moneda' : 'monedas'}`], [['Otra vez', () => { if (!this.al.puede()) return; this.armar(); this.empezar(); }], ['Otros juegos', () => this.menu()]], r.record ? 'risa' : 'triste');
  }
  pintar(todo) { const j = this.juego, k = `${j.cartel}|${j.vidas}|${j.monedas}`; if (!todo && k === this.pinto) return; this.pinto = k; $('#puntos').textContent = j.cartel; $('#gana').textContent = j.monedas; const v = $('#vidas'); v.hidden = j.vidas === null; v.replaceChildren(...Array.from({ length: j.vidas ?? 0 }, () => { const i = document.createElement('img'); i.src = 'arte/ico_corazon.webp'; i.alt = ''; return i; })); v.setAttribute('aria-label', `Vidas: ${j.vidas}`); }
  avisos() { const t = performance.now(); for (const a of this.juego.ev.splice(0)) { if (a.son && t - (this.ult[a.son] ?? 0) > 70) { this.ult[a.son] = t; sonido(a.son, a.tono); } if (a.voz) Voz.decir(a.voz, { enojo: a.enojo, urgente: true }); } }
  vuelta(dt) { if (!this.juego) return; if (this.estado === 'juega') { this.seg += dt; this.juego.avanzar(Math.min(0.05, dt)); this.avisos(); this.pintar(); } this.dibujar(); if (this.estado === 'juega' && this.juego.fin) this.final(); }
  dibujar() { const c = this.c, k = this.s * this.dpr; if (!this.juego || !this.d) return; c.setTransform(1, 0, 0, 1, 0, 0); if (this.ox > 1 || this.oy > 1) { c.fillStyle = '#2b1d2e'; c.fillRect(0, 0, this.lienzo.width, this.lienzo.height); } c.setTransform(k, 0, 0, k, this.ox * this.dpr, this.oy * this.dpr); c.save(); c.beginPath(); c.rect(0, 0, 1080, this.v.y1); c.clip(); this.juego.dibujar(c, this.d); c.restore(); }
}
