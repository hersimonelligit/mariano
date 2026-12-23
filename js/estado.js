// Cuidados de Mariano: lógica pura, sin pantalla ni sonido.
export const BARRAS = ['hambre', 'energia', 'higiene', 'ganas'];
export const HABITACIONES = ['cocina', 'bano', 'pieza', 'living'];
export const COMIDAS = {
  milanesa: { nombre: 'Milanesa con papas', llena: 32, ganas: 4 },
  empanada: { nombre: 'Empanada', llena: 14, ganas: 2 },
  pizza: { nombre: 'Pizza', llena: 20, ganas: 3 },
  asado: { nombre: 'Asado', llena: 36, ganas: 5 },
  choripan: { nombre: 'Choripán', llena: 24, ganas: 3 },
  medialuna: { nombre: 'Medialuna', llena: 9, ganas: 2 },
  alfajor: { nombre: 'Alfajor', llena: 11, ganas: 4 },
  mate: { nombre: 'un mate', llena: 2, ganas: 4, energia: 5, toma: true },
  ensalada: { nombre: 'Ensalada', llena: 4, ganas: -6, asco: true },
};
const HORA = 3600e3, PISO = 5, MAX_HORAS = 72;
const BAJA = { hambre: 9, energia: 6, higiene: 5, ganas: 8 };   // puntos por hora
const SUENO = 600;                                              // energía por hora de sueño
const tope = (n, a = 0, b = 100) => Math.min(b, Math.max(a, n));
const num = (n, d) => (typeof n === 'number' && Number.isFinite(n) ? n : d);

export function nuevo(ahora) {
  return { v: 1, t: ahora, hambre: 62, energia: 84, higiene: 58, ganas: 60, monedas: 20, durmiendo: false, habitacion: 'cocina', nasal: 0.7, volumen: 1, records: {} };
}
export function cargar(texto, ahora) {
  const base = nuevo(ahora); let g;
  try { g = JSON.parse(texto); } catch { return base; }
  if (!g || typeof g !== 'object' || g.v !== 1) return base;
  const e = { ...base, t: num(g.t, ahora), durmiendo: g.durmiendo === true };
  for (const b of BARRAS) e[b] = tope(num(g[b], base[b]));
  e.monedas = Math.max(0, Math.floor(num(g.monedas, base.monedas)));
  e.nasal = tope(num(g.nasal, base.nasal), 0, 1); e.volumen = tope(num(g.volumen, base.volumen), 0, 1);
  if (g.records && typeof g.records === 'object') for (const [k, n] of Object.entries(g.records).slice(0, 20)) if (/^[a-z]{1,12}$/.test(k) && num(n, 0) > 0) e.records[k] = Math.floor(n);
  if (HABITACIONES.includes(g.habitacion)) e.habitacion = g.habitacion;
  return avanzar(e, ahora);
}
export function avanzar(e, ahora) {
  const h = tope((ahora - e.t) / HORA, 0, MAX_HORAS); e.t = ahora;
  if (!h) return e;
  for (const b of BARRAS) {
    if (b === 'energia' && e.durmiendo) { e.energia = tope(e.energia + SUENO * h); continue; }
    const baja = BAJA[b] * h * (e.durmiendo ? 0.5 : 1);
    e[b] = Math.max(Math.min(e[b], PISO), e[b] - baja);
  }
  return e;
}
export function comer(e, id) {
  const c = Object.hasOwn(COMIDAS, id) ? COMIDAS[id] : null;
  if (!c) return { ok: false, por: 'nada' };
  if (e.durmiendo) return { ok: false, por: 'duerme' };
  if (e.hambre >= 97 && !c.toma) return { ok: false, por: 'lleno' };
  e.hambre = tope(e.hambre + c.llena); e.ganas = tope(e.ganas + c.ganas); e.energia = tope(e.energia + (c.energia ?? 0)); if (!c.toma) e.monedas += 1;
  return { ok: true, gusto: c.asco ? 'asco' : c.toma ? 'mate' : 'rico' };
}
/** @returns {boolean} true cuando termina de quedar limpio */
export function lavar(e, cuanto) {
  const antes = e.higiene; e.higiene = tope(e.higiene + cuanto);
  const listo = antes < 100 && e.higiene === 100; if (listo) e.monedas += 5; return listo;
}
export function dormir(e, si) { e.durmiendo = !!si; return e; }
/** @returns {boolean} false si no puede jugar */
export function jugar(e, segundos) {
  if (e.durmiendo || e.energia < 8) return false;
  e.ganas = tope(e.ganas + 0.8 * segundos); e.energia = tope(e.energia - 0.08 * segundos); return true;
}
export function animo(e) {
  const peor = BARRAS.reduce((a, b) => (e[b] < e[a] ? b : a)), necesita = e[peor] < 25 ? peor : null;
  if (e.energia < 20) return { cara: 'cansado', necesita };
  if (necesita) return { cara: 'triste', necesita };
  return { cara: BARRAS.reduce((s, b) => s + e[b], 0) / 4 > 78 ? 'feliz' : 'neutro', necesita: null };
}
/** @returns {boolean} false si está dormido o muy cansado para un minijuego */
export const puedeJugar = e => !e.durmiendo && e.energia >= 8;
export function empezarJuego(e) { if (!puedeJugar(e)) return false; e.energia = tope(e.energia - 6); return true; }
/** suma lo ganado y guarda la marca */
export function terminarJuego(e, id, puntos, monedas, segundos) {
  const antes = Object.hasOwn(e.records, id) ? e.records[id] : 0, record = puntos > antes; if (record) e.records[id] = puntos;
  e.monedas += Math.max(0, Math.floor(monedas)); e.ganas = tope(e.ganas + Math.min(35, 6 + segundos * 0.3)); return { record, mejor: Math.max(antes, puntos) };
}
