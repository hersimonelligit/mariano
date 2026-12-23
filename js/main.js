import { cargar, nuevo, avanzar, comer, lavar, dormir, jugar, animo, puedeJugar, empezarJuego, terminarJuego, BARRAS, HABITACIONES, COMIDAS } from './estado.js';
import { iniciarAudio, ajustar, contexto, Voz, sonido, callar, FRASES, usarPropia, tienePropia } from './audio.js';
import { Oido, Frases, unir, parejo } from './micro.js';
import { Mariano, BOCA } from './mariano.js';
import { Escena, cargarArte, PATO, VERRUGA } from './escena.js';
import { Minijuegos } from './juegos/marco.js';
const $ = s => document.querySelector(s), CLAVE = 'mariano', uno = (...l) => l[Math.random() * l.length | 0], NOMBRES = { cocina: 'Cocina', bano: 'Baño', pieza: 'Pieza', living: 'Living' };
const leer = () => { try { return localStorage.getItem(CLAVE); } catch { return null; } };
const guardar = () => { avanzar(e, Date.now()); try { localStorage.setItem(CLAVE, JSON.stringify(e)); } catch { /* sin lugar o modo privado */ } };
const texto = leer(), antes = (() => { try { return JSON.parse(texto)?.t ?? 0; } catch { return 0; } })();
let e = cargar(texto, Date.now()), m, esc, vivo = false, arr = null, toques = [], proxima = 0, comiendo = false, mojado = false, seguidas = [], cosquilla = 0, cepilla = 0, mini = null, tTele, fuiste = antes ? (Date.now() - antes) / 3600e3 : 0;

// ---------- globo y voz
let tGlobo; function globo(t, seg = 2.4) { const g = $('#globo'); g.textContent = t; g.classList.add('ver'); clearTimeout(tGlobo); tGlobo = setTimeout(() => g.classList.remove('ver'), seg * 1000); }
Voz.alHablar = (t, d) => globo(t, d + 0.6);
const decir = (id, o) => { proxima = performance.now() + 24000 + Math.random() * 18000; return Voz.decir(id, o); };

// ---------- pantalla
function pintar() {
  for (const b of document.querySelectorAll('.barra')) { const k = b.dataset.b, v = Math.round(e[k]); b.firstElementChild.style.height = v + '%'; b.classList.toggle('poca', v < 25); b.setAttribute('aria-label', `${{ hambre: 'Comida', higiene: 'Higiene', energia: 'Energía', ganas: 'Diversión' }[k]}: ${v} de 100. Ir a ${NOMBRES[b.dataset.ir]}`); }
  $('#monedas').textContent = e.monedas; esc.suciedad = Math.max(0, Math.min(1, (62 - e.higiene) / 55)); if (!m.durmiendo) m.base = animo(e).cara;
}
function bandeja() {
  const b = $('#bandeja'); b.replaceChildren(); const boton = (cl, ico, nombre, dato) => { const x = document.createElement('button'); x.className = cl; x.setAttribute('aria-label', nombre); x.innerHTML = `<img src="arte/${ico}.webp" alt="">`; Object.assign(x.dataset, dato); return x; };
  if (e.habitacion === 'cocina') { const d = document.createElement('div'); d.id = 'comidas'; for (const [id, c] of Object.entries(COMIDAS)) d.append(boton('comida', `com_${id}`, `Darle ${c.nombre}`, { tipo: 'comida', id })); b.append(d); }
  if (e.habitacion === 'bano') { const pila = (...l) => { const d = document.createElement('div'); d.className = 'pila'; d.append(...l); return d; }; b.append(pila(boton('util redondo', 'ico_mano', 'Rascarle la panza', { tipo: 'mano' }), boton('util redondo', 'ico_jabon', 'Enjabonar', { tipo: 'jabon' })), pila(boton('util redondo', 'ico_cepillo', 'Cepillarle los dientes', { tipo: 'cepillo' }), boton('util redondo', 'ico_ducha', 'Enjuagar', { tipo: 'ducha' }))); } b.classList.toggle('lados', e.habitacion === 'bano');
  if (e.habitacion === 'pieza') { const l = boton('util redondo', 'ico_lampara', e.durmiendo ? 'Prender la luz' : 'Apagar la luz', { tipo: 'luz' }); l.onclick = luz; b.append(l); }
}
function ir(hab, lado) {
  if (hab === e.habitacion || !vivo) return; const a = HABITACIONES.indexOf(e.habitacion), z = HABITACIONES.indexOf(hab); lado ??= z > a ? 1 : -1;
  if (e.durmiendo) { despertar(); }
  soltar(); e.habitacion = hab; esc.ir(hab, lado); sonido('puerta'); entrar(); guardar();
}
function entrar() {
  const h = e.habitacion; $('#cartel img').src = `arte/txt_${h}.webp`; $('#cartel img').alt = NOMBRES[h]; bandeja(); mojado = false; cosquilla = cepilla = 0; clearTimeout(tTele); m.abierta = false; m.cola = []; const puede = h === 'living' && e.energia >= 8; m.jugando = puede; esc.tele.prender(puede);
  if (h === 'living' && !puede) decir('cansado'); pintar();
}

// ---------- cuidados
async function alimentar(id) {
  if (comiendo) return false; const r = comer(e, id);
  if (!r.ok) { m.hacer(['asco', 14]); m.empujar(0.4, 1); decir('lleno', { urgente: true }); return false; }
  if (r.gusto === 'mate') { comiendo = true; sonido('sorbo'); m.hacer(['sorpresa', 9], ['mastica1', 6], ['feliz', 16]); setTimeout(() => { comiendo = false; decir('mate'); }, 1150); pintar(); return true; }
  comiendo = true; const ahora = performance.now(); seguidas = seguidas.filter(t => ahora - t < 45000); seguidas.push(ahora); const eructa = seguidas.length >= 4; if (eructa) seguidas = []; const cruje = n => setTimeout(() => { sonido('masticar'); esc.migas(BOCA[0], BOCA[1]); }, n);
  if (r.gusto === 'asco') { m.hacer(['come', 3], ['mastica1', 5], ['asco', 26]); cruje(250); setTimeout(() => { comiendo = false; decir('asco', { urgente: true, enojo: true }); }, 800); }
  else { m.hacer(['come', 3], ['mastica1', 4], ['mastica2', 4], ['mastica1', 4], ['mastica2', 4], ['mastica1', 4], ['feliz', 16]); [260, 600, 930, 1260, 1600].forEach(cruje); setTimeout(() => { comiendo = false; esc.moneda(); sonido('moneda'); if (eructa) { m.hacer(['grita3', 9], ['sorpresa', 8]); sonido('eructo'); m.empujar(0.8); setTimeout(() => decir('provecho', { urgente: true }), 900); } else if (Math.random() < 0.65) decir(uno('rico1', 'rico2', 'rico3')); }, 1950); }
  pintar(); return true;
}
function luz() {
  sonido('luz'); if (e.durmiendo) { despertar(); bandeja(); pintar(); return; }
  if (e.energia > 92) { m.hacer(['enojado', 16]); decir('nosueno', { urgente: true }); return; }
  callar(); decir('buenas').then(() => {}); dormir(e, true); m.cola = []; setTimeout(() => { if (e.durmiendo) m.durmiendo = true; }, 1300); bandeja(); guardar();
}
function despertar() { dormir(e, false); m.durmiendo = false; m.hacer(['cansado', 14], ['sorpresa', 6]); }
function enjabonar(p) { p = esc.enMuneco(p); if (Math.abs(p.x - 540) > 440 || p.y < 540 || p.y > 1990) return; if (esc.enjabonar(p.x, p.y)) { sonido('burbuja'); if (Math.random() < 0.3) m.hacer(['feliz', 8]); } }
function duchar(p) {
  sonido('agua'); esc.gotas(p.x, p.y); if (!mojado) { mojado = true; m.hacer(['sorpresa', 14]); m.empujar(0.7); decir('agua', { urgente: true }); }
  const q = esc.enMuneco(p), n = esc.enjuagar(q.x, q.y); if (lavar(e, n * 2.4 + 0.06)) { esc.moneda(4); sonido('moneda'); m.hacer(['risa', 22]); decir('limpio', { urgente: true }); } pintar();
}

/** rascarle la panza yendo y viniendo: se ríe y después pide más */
function rascar(p, cuanto) {
  if (e.durmiendo || comiendo) return; const antes = cosquilla; cosquilla += cuanto; esc.rasca = 0.35; if (Math.floor(antes / 90) !== Math.floor(cosquilla / 90)) sonido('rasca'); if (!m.actuando()) m.hacer([cosquilla > 2600 ? 'feliz' : 'risa', 9]);
  e.ganas = Math.min(100, e.ganas + cuanto * 0.0022); const paso = n => antes < n && cosquilla >= n; if (paso(500)) decir('panza'); if (paso(2600)) decir('panza2', { urgente: true }); if (paso(4600)) { esc.corazon(p.x, p.y - 120); esc.corazon(p.x, p.y - 60); esc.moneda(2); sonido('moneda'); e.monedas += 2; cosquilla = 501; pintar(); }
}
function cepillar(p, cuanto) {
  const q = esc.enMuneco(p); if (Math.hypot((q.x - BOCA[0]) / 1.5, q.y - BOCA[1]) > 120 || e.durmiendo) return; const antes = cepilla; cepilla += cuanto; if (Math.floor(antes / 70) !== Math.floor(cepilla / 70)) { sonido('cepillo'); esc.particula('ico_espuma', p.x + (Math.random() - 0.5) * 90, p.y + (Math.random() - 0.5) * 50, { vy: 90, r: 50, vida: 0.6 }); } m.hacer([Math.floor(cepilla / 160) % 2 ? 'grita2' : 'feliz', 6]);
  if (cepilla > 1900) { cepilla = 0; const premio = e.higiene < 100; lavar(e, 8); if (premio) { e.monedas += 1; esc.moneda(); } m.hacer(['feliz', 26]); for (let i = 0; i < 5; i++) setTimeout(() => esc.brillo(540 + (Math.random() - 0.5) * 190, 1108 + (Math.random() - 0.5) * 60), i * 110); sonido('brillo'); decir('dientes', { urgente: true }); pintar(); }
}
function apagarTele() {
  if (esc.tele.modo === 'apagada') { if (!puedeJugar(e)) return decir('cansado'); clearTimeout(tTele); sonido('luz'); esc.tele.prender(true); m.jugando = true; return; }
  sonido('apagada'); esc.tele.prender(false); m.jugando = false; m.hacer(['sorpresa', 7], ['enojado', 26]); m.empujar(0.6); setTimeout(() => decir('tele', { enojo: true, urgente: true }), 380); clearTimeout(tTele); tTele = setTimeout(() => { if (e.habitacion === 'living' && esc.tele.modo === 'apagada' && puedeJugar(e)) { sonido('luz'); esc.tele.prender(true); m.jugando = true; } }, 7000);
}
function pellizcar() { m.hacer(['asco', 200]); ajustar({ nasal: 1 }); esc.nariz = true; sonido('toque'); decir('nariz', { enojo: true, urgente: true }); }
function soltarNariz() { if (!esc.nariz) return; esc.nariz = false; m.hacer(['sorpresa', 6], ['enojado', 12]); m.empujar(0.9); sonido('boing'); setTimeout(() => ajustar({ nasal: e.nasal }), Voz.hablando() ? 1100 : 0); }

// ---------- tocarlo
function tocar(p) {
  if (e.habitacion === 'bano' && Math.hypot(p.x - PATO.x, p.y - PATO.y) < PATO.r * 0.62) { esc.cuac = 0.5; sonido('cuac'); if (!m.actuando()) m.hacer(['feliz', 12]); if (Math.random() < 0.3) decir('pato'); return true; }
  const k = esc.caja; if (e.habitacion === 'living' && k && p.x > k.x && p.x < k.x + k.w && p.y > k.y && p.y < k.y + k.h) { apagarTele(); return true; }
  const q = esc.enMuneco(p), ahora = performance.now(); toques = toques.filter(t => ahora - t < 3200); toques.push(ahora);
  const cabeza = ((q.x - 540) / 385) ** 2 + ((q.y - 1010) / 455) ** 2 < 1, cuerpo = Math.abs(q.x - 540) < 400 && q.y >= 1400 && q.y < 1960; if (!cabeza && !cuerpo) return false;
  if (e.durmiendo) { m.hacer(['cansado', 16]); m.empujar(0.4); decir('dormir'); return true; }
  if (comiendo) return true; m.empujar(1, q.x < 540 ? 1 : -1); sonido('golpe');
  if (e.habitacion === 'living' && esc.tele.modo === 'juego') { const muere = toques.length > 1 && Math.random() < 0.34; if (muere) { esc.tele.alMorirPorVos = true; esc.tele.matar(); } else { m.hacer(['enojado', 12]); decir(toques.length === 1 || Math.random() < 0.6 ? 'dark1' : 'dark2', { enojo: true, urgente: toques.length === 1 }); } return true; }
  if (toques.length >= 5) { m.hacer(['enojado', 22]); decir('basta', { enojo: true, urgente: true }); toques = []; return true; }
  if (cuerpo) { m.hacer(['risa', 16]); decir('panza'); } else if (((q.x - 540) / 225) ** 2 + ((q.y - 1130) / 310) ** 2 < 1) { m.hacer(['sorpresa', 5], ['enojado', 12]); decir('cara', { enojo: true }); } else { m.hacer(['enojado', 14]); decir('pelo', { enojo: true }); }
  return true;
}

// ---------- arrastrar
const enPanza = q => Math.abs(q.x - 540) < 290 && q.y > 1480 && q.y < 1980;
const flota = $('#arrastrado');
function agarrar(b, ev) { arr = { ...b.dataset, b, id: b.dataset.id, ult: null }; flota.src = b.querySelector('img').src; flota.hidden = false; b.classList.add('fuera'); mover(ev); }
function mover(ev) {
  flota.style.transform = `translate(${ev.clientX}px,${ev.clientY}px)`; const p = esc.punto(ev); m.mira = { x: Math.max(-1, Math.min(1, (p.x - 540) / 380)), y: Math.max(-1, Math.min(1, (p.y - 1000) / 480)) };
  if (arr.tipo === 'comida') m.abierta = !comiendo && Math.hypot(p.x - BOCA[0], p.y - BOCA[1]) < 420;
  if (arr.tipo === 'jabon' && (!arr.ult || Math.hypot(p.x - arr.ult.x, p.y - arr.ult.y) > 70)) { arr.ult = p; enjabonar(p); } if (arr.tipo === 'ducha') arr.p = p;
  if (arr.tipo === 'mano' || arr.tipo === 'cepillo') { const d = arr.ult ? Math.min(160, Math.hypot(p.x - arr.ult.x, p.y - arr.ult.y)) : 0; arr.ult = p; if (arr.tipo === 'cepillo') cepillar(p, d); else if (enPanza(esc.enMuneco(p))) rascar(p, d); }
}
function soltar(ev) {
  if (!arr) return; const a = arr; arr = null; flota.hidden = true; a.b.classList.remove('fuera'); m.mira = null; const abierta = m.abierta; m.abierta = false;
  if (ev && a.tipo === 'comida' && abierta) { const p = esc.punto(ev); if (Math.hypot(p.x - BOCA[0], p.y - BOCA[1]) < 330) alimentar(a.id); }
}
let espera = null, arrastro = false;
$('#bandeja').addEventListener('pointerdown', ev => { const b = ev.target.closest('[data-tipo]'); arrastro = false; if (!b || b.dataset.tipo === 'luz') return; espera = { b, x: ev.clientX, y: ev.clientY, id: ev.pointerId }; if (b.dataset.tipo !== 'comida') { arrastro = true; agarrar(b, ev); espera = null; } });
window.addEventListener('pointermove', ev => {
  if (espera && ev.pointerId === espera.id) { const dx = ev.clientX - espera.x, dy = ev.clientY - espera.y; if (Math.hypot(dx, dy) > 9 && (ev.pointerType === 'mouse' || Math.abs(dy) > Math.abs(dx) * 0.8)) { arrastro = true; agarrar(espera.b, ev); espera = null; } }
  if (arr) mover(ev);
});
window.addEventListener('pointerup', ev => { espera = null; soltar(ev); }); window.addEventListener('pointercancel', () => { espera = null; soltar(); });
// tocar sin arrastrar también sirve (y con teclado)
$('#bandeja').addEventListener('click', ev => { const b = ev.target.closest('[data-tipo]'); if (!b || arrastro && ev.detail) { if (!b || b.dataset.tipo === 'comida') return; } if (b.dataset.tipo === 'mano') for (let i = 0; i < 14; i++) setTimeout(() => e.habitacion === 'bano' && rascar({ x: 540, y: 1500 }, 60), i * 70); if (b.dataset.tipo === 'cepillo') for (let i = 0; i < 14; i++) setTimeout(() => e.habitacion === 'bano' && cepillar({ x: 540 + (i % 2 ? 60 : -60), y: 1108 }, 145), i * 90); if (b.dataset.tipo === 'comida') alimentar(b.dataset.id); if (b.dataset.tipo === 'jabon') for (let i = 0; i < 5; i++) enjabonar({ x: 540 + (Math.random() - 0.5) * 620, y: 760 + Math.random() * 720 }); if (b.dataset.tipo === 'ducha') for (let i = 0; i < 14; i++) setTimeout(() => e.habitacion === 'bano' && duchar({ x: 290 + (i * 97) % 520, y: 560 }), i * 70); });

let gesto = null; const lienzo = $('#escena');
lienzo.addEventListener('pointerdown', ev => { gesto = { x: ev.clientX, y: ev.clientY, largo: 0, ux: ev.clientX, uy: ev.clientY, id: ev.pointerId }; lienzo.setPointerCapture(ev.pointerId); const p = esc.punto(ev), q0 = esc.enMuneco(p), g0 = gesto; if (vivo && !e.durmiendo && !comiendo) { if (Math.hypot(q0.x - VERRUGA.x, q0.y - VERRUGA.y) < 62) gesto.pelo = true; else if (Math.hypot(q0.x - 540, q0.y - 1140) < 78) gesto.t = setTimeout(() => { if (gesto === g0 && g0.largo < 20) { g0.nariz = true; pellizcar(); } }, 420); } m.mira = { x: Math.max(-1, Math.min(1, (p.x - 540) / 380)), y: Math.max(-1, Math.min(1, (p.y - 1000) / 480)) }; });
lienzo.addEventListener('pointermove', ev => {
  if (!gesto || ev.pointerId !== gesto.id) return; const p = esc.punto(ev), q = esc.enMuneco(p); const paso = Math.hypot(ev.clientX - gesto.ux, ev.clientY - gesto.uy); gesto.largo += paso; gesto.ux = ev.clientX; gesto.uy = ev.clientY; m.mira = { x: Math.max(-1, Math.min(1, (p.x - 540) / 380)), y: Math.max(-1, Math.min(1, (p.y - 1000) / 480)) };
  if (gesto.nariz) return; if (gesto.pelo) { const d = Math.hypot(q.x - VERRUGA.x, q.y - VERRUGA.y); if (!gesto.salto && d > 18) { if (d > 300) { gesto.salto = true; soltarPelos(); } else { if (!esc.pelos) sonido('gomera'); esc.estirar(q); m.hacer(['sorpresa', 4]); } } return; }
  const vuelta = gesto.largo > Math.hypot(ev.clientX - gesto.x, ev.clientY - gesto.y) * 1.8;   // va y viene: es una caricia
  if (vivo && vuelta && gesto.largo > 90 && enPanza(q)) { gesto.mimo = gesto.panza = true; rascar(p, 0); } if (gesto.panza) { if (enPanza(q)) rascar(p, Math.min(160, paso / esc.s)); return; }
  if (gesto.largo > 150 && vuelta && !e.durmiendo && e.habitacion !== 'living' && Math.abs(q.x - 540) < 390 && q.y > 560 && q.y < 1480) { gesto.mimo = true; gesto.largo = 40; gesto.x = ev.clientX; gesto.y = ev.clientY; m.hacer(['feliz', 14]); esc.corazon(p.x, p.y - 60); sonido('toque'); e.ganas = Math.min(100, e.ganas + 0.4); }
});
lienzo.addEventListener('pointerup', ev => { if (!gesto) return; const g = gesto, dx = ev.clientX - g.x; gesto = null; m.mira = null; clearTimeout(g.t); if (g.nariz) return soltarNariz(); if (g.pelo && (esc.pelos || g.salto)) { if (!g.salto) soltarPelos(); return; } if (g.mimo) return; if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(ev.clientY - g.y) * 1.4) return pasar(dx < 0 ? 1 : -1); if (g.largo < 24) tocar(esc.punto(ev)); });
lienzo.addEventListener('pointercancel', () => { clearTimeout(gesto?.t); soltarNariz(); esc.soltarPelos(); gesto = null; m.mira = null; });
function soltarPelos() { esc.soltarPelos(); sonido('boing'); m.hacer(['grita2', 7], ['enojado', 14]); m.empujar(0.9, 1); decir('verruga', { enojo: true, urgente: true }); }
const pasar = d => ir(HABITACIONES[(HABITACIONES.indexOf(e.habitacion) + d + HABITACIONES.length) % HABITACIONES.length], d);
$('#anterior').onclick = () => pasar(-1); $('#siguiente').onclick = () => pasar(1);
for (const b of document.querySelectorAll('.barra')) b.onclick = () => ir(b.dataset.ir);

// ---------- minijuegos
$('#abrirJuegos').onclick = () => { if (!vivo || comiendo) return; if (e.durmiendo) { m.hacer(['cansado', 16]); decir('dormir'); return; } if (!puedeJugar(e)) { decir('cansado', { urgente: true }); return; } soltar(); callar(); microAntesJuego = Oido.prendido(); Oido.apagar(); marcarMicro(); mini.abrir(); decir('jugar', { urgente: true }); };
let microAntesJuego = false;
const alJugar = {
  puede: () => { if (puedeJugar(e)) return true; mini.cerrar(); decir('cansado', { urgente: true }); return false; }, empieza: () => { empezarJuego(e); guardar(); }, records: () => e.records,
  termina: (id, puntos, monedas, seg) => { const r = terminarJuego(e, id, puntos, monedas, seg); guardar(); return r; },
  cierra: () => { proxima = performance.now() + 15000; pintar(); esc.medir(); if (microAntesJuego) Oido.prender().then(marcarMicro, () => {}); },
};

// ---------- micrófono
let colaSorda = 0; Oido.sordo = () => { if (Voz.hablando()) { colaSorda = performance.now() + 350; return true; } return e.durmiendo || comiendo || performance.now() < colaSorda; };
Oido.alEmpezar = () => { m.escucha = true; $('#micro').classList.add('oye'); };
Oido.alTerminar = (t, sr) => { m.escucha = false; $('#micro').classList.remove('oye'); proxima = performance.now() + 25000; Voz.repetir(t, sr); };
const porque = x => x.message === 'inseguro' ? 'Para escucharte necesito abrirme desde una dirección segura (https).' : x.name === 'NotAllowedError' ? 'No tengo permiso para usar el micrófono. Podés darlo en los permisos ' + (window.Celular ? 'de la app, en los ajustes del teléfono.' : 'del navegador.') : x.name === 'NotFoundError' ? 'No encontré ningún micrófono.' : 'No pude prender el micrófono.';
const marcarMicro = () => { const p = Oido.prendido(); $('#micro').setAttribute('aria-pressed', p); if (!p) { $('#micro').classList.remove('oye'); m.escucha = false; } };
$('#micro').onclick = async () => { if (Oido.prendido()) { Oido.apagar(); globo('Micrófono apagado.'); } else { try { await Oido.prender(); globo('Decí algo y Mariano lo repite.', 3); } catch (x) { globo(porque(x), 5); } } marcarMicro(); };

// ---------- ajustes
const dlg = $('#ajustes'), aviso = t => { $('#avisoGrabar').textContent = t; }; let grabando = null, microAntes = false;
async function pararGrabacion(usar) { if (!grabando) return; const g = grabando, bs = Oido.grabando ?? []; grabando = null; Oido.grabando = null; clearTimeout(g.t); if (!microAntes) Oido.apagar(); marcarMicro(); if (usar) { const pcm = parejo(unir(bs)), sr = contexto().sampleRate; if (pcm.length < sr * 0.25) aviso('Quedó muy corta. Probá de nuevo.'); else { usarPropia(g.id, pcm, sr); try { await Frases.guardar(g.id, pcm, sr); aviso(''); } catch { aviso('No pude guardarla en el teléfono: dura hasta que cierres el juego.'); } Voz.decir(g.id, { urgente: true }); } } listar(); }
function listar() {
  const l = $('#frases'); l.replaceChildren(...Object.entries(FRASES).map(([id, t]) => {
    const li = document.createElement('li'), s = document.createElement('span'); s.textContent = t; li.append(s); const b = (tx, nombre, f, cl = '') => { const x = document.createElement('button'); x.type = 'button'; x.textContent = tx; x.className = cl; x.setAttribute('aria-label', `${nombre}: ${t}`); x.onclick = f; li.append(x); }, mia = tienePropia(id);
    b('▶', mia ? 'Escuchar tu versión' : 'Escuchar', () => Voz.decir(id, { urgente: true }), mia ? 'mia' : '');
    if (mia) b('✕', 'Borrar tu versión', async () => { usarPropia(id, null); try { await Frases.borrar(id); } catch { /* ya no estaba */ } listar(); });
    b(grabando?.id === id ? 'Parar' : 'Grabar', grabando?.id === id ? 'Parar' : 'Grabar', async () => { if (grabando) { const mismo = grabando.id === id; await pararGrabacion(mismo); if (mismo) return; } callar(); microAntes = Oido.prendido(); try { await Oido.prender(); } catch (x) { return aviso(porque(x)); } aviso('Grabando… tocá Parar cuando termines.'); Oido.grabando = []; grabando = { id, t: setTimeout(() => pararGrabacion(true), 6000) }; listar(); }, 'grabar' + (grabando?.id === id ? ' va' : '')); return li;
  }));
}
$('#abrirAjustes').onclick = () => { $('#nasal').value = e.nasal; $('#volumen').value = e.volumen; aviso(''); listar(); dlg.showModal(); };
dlg.addEventListener('close', () => { pararGrabacion(false); guardar(); });
$('#nasal').oninput = ev => { e.nasal = +ev.target.value; ajustar(e); }; $('#nasal').onchange = () => Voz.decir('dark1', { urgente: true }); $('#volumen').oninput = ev => { e.volumen = +ev.target.value; ajustar(e); }; $('#volumen').onchange = () => sonido('moneda');
$('#reiniciar').onclick = () => { if (!confirm('¿Empezar de cero? Se pierden las monedas, los récords y el estado de Mariano. Tus grabaciones quedan.')) return; e = nuevo(Date.now()); m.durmiendo = false; ajustar(e); esc.hab = 'cocina'; esc.espuma = []; entrar(); guardar(); dlg.close(); };

// ---------- reloj
let ult = 0, seg = 0, salv = 0, ducha = 0;
function vuelta(t) {
  requestAnimationFrame(vuelta); if (document.hidden) { ult = t; return; } const dt = Math.min(0.25, (t - ult) / 1000 || 0); ult = t;
  if (mini?.activo) { if ((seg += dt) > 0.5) { seg = 0; avanzar(e, Date.now()); } if ((salv += dt) > 5) { salv = 0; guardar(); } mini.vuelta(dt); return; }
  if (vivo) {
    if (arr?.tipo === 'ducha' && arr.p && (ducha += dt) > 0.075) { ducha = 0; duchar(arr.p); }
    if (e.habitacion === 'living' && m.jugando && esc.tele.modo === 'juego' && !jugar(e, dt)) { m.jugando = false; esc.tele.prender(false); decir('cansado', { urgente: true }); }
    if ((seg += dt) > 0.5) { seg = 0; avanzar(e, Date.now()); pintar(); } if ((salv += dt) > 5) { salv = 0; guardar(); }
    if (t > proxima && !dlg.open) { proxima = t + 24000 + Math.random() * 18000; if (!e.durmiendo && !arr && !comiendo && !m.escucha) { const n = animo(e).necesita; decir(n === 'hambre' ? uno('hambre', 'hambre2') : n === 'higiene' ? 'sucio' : n === 'energia' ? 'sueno' : e.habitacion === 'living' ? 'dark4' : n === 'ganas' || Math.random() < 0.5 ? 'aburrido' : 'hambre2'); } }
  }
  esc.avanzar(dt); esc.dibujar();
}
document.addEventListener('visibilitychange', () => { if (!vivo) return; if (document.hidden) { mini?.pausa(); guardar(); callar(); if (grabando) pararGrabacion(false); Oido.apagar(); marcarMicro(); contexto()?.suspend(); } else { contexto()?.resume(); avanzar(e, Date.now()); pintar(); } });
window.addEventListener('pointerdown', () => { if (vivo && contexto()?.state !== 'running') contexto()?.resume(); }, true);   // una llamada u otra app pueden cortar el sonido
window.addEventListener('pagehide', () => { if (vivo) guardar(); }); window.addEventListener('resize', () => { esc?.medir(); if (mini?.activo) mini.medir(); }); window.addEventListener('contextmenu', ev => ev.preventDefault());

/** El botón atrás del teléfono (lo llama la app de Android). Devuelve false si no había nada para cerrar. */
window.atras = () => { if (dlg.open) dlg.close(); else if (mini?.activo) mini.atras(); else return false; return true; };

(async () => {
  const b = $('#empezar');
  try {
    const arte = await cargarArte(k => { b.textContent = `Cargando ${Math.round(k * 100)} %`; }); m = new Mariano(arte.img, arte.atlas); m.quieto = matchMedia('(prefers-reduced-motion:reduce)').matches; esc = new Escena(lienzo, arte, m); esc.hab = e.habitacion; m.durmiendo = e.durmiendo; mini = new Minijuegos(arte, alJugar);
  } catch (x) { console.error(x); b.textContent = 'No se pudo cargar. Tocá para reintentar'; b.disabled = false; b.onclick = () => location.reload(); return; }
  esc.tele.alMorir = () => { const vos = esc.tele.alMorirPorVos; esc.tele.alMorirPorVos = false; sonido('morir'); m.hacer(['sorpresa', 8], ['grita3', 6], [vos ? 'enojado' : 'triste', 22]); m.empujar(0.8); setTimeout(() => decir(vos ? 'dark3' : 'muerto', { enojo: true, urgente: true }), 650); };
  esc.tele.alPegar = () => { if (e.habitacion === 'living') sonido('espada'); };
  entrar(); requestAnimationFrame(vuelta); b.textContent = 'Jugar'; b.disabled = false;
  b.onclick = async () => {
    if (vivo) return; iniciarAudio(); ajustar(e); vivo = true; $('#inicio').classList.add('chau'); setTimeout(() => { $('#inicio').hidden = true; }, 380); proxima = performance.now() + 20000;
    if (!e.durmiendo) decir(fuiste > 6 && e.hambre < 35 ? 'volviste' : 'hola'); try { for (const f of await Frases.todas()) usarPropia(f.id, f.muestras, f.sr); } catch { /* sin grabaciones */ }
  };
})();
if ('serviceWorker' in navigator && !window.Celular && !['localhost', '127.0.0.1'].includes(location.hostname) || new URLSearchParams(location.search).has('sw')) navigator.serviceWorker?.register('sw.js').catch(() => {});
if (['localhost', '127.0.0.1'].includes(location.hostname)) window.__m = { get e() { return e; }, get m() { return m; }, get esc() { return esc; }, get mini() { return mini; }, Voz, Oido };
