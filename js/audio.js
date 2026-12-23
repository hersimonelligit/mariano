// Voz nasal de Mariano y efectos de sonido.
export const FRASES = {
  dark1: 'No me jodas, estoy jugando Dark Souls.', dark2: '¡Pará, pará, que me mata el jefe!', dark3: 'Uh, me mataste, boludo.', dark4: 'Una más y la apago.', muerto: '¡Nooo! ¡Otra vez!',
  hola: '¡Eh, hola! ¿Qué hay para comer?', volviste: 'Te fuiste un montón. ¡Me morí de hambre!',
  hambre: 'Che, tengo hambre.', hambre2: '¿Sale una milanesa?', rico1: 'Mmm, ¡qué rico!', rico2: '¡Tremendo!', rico3: 'Dame otra.', lleno: 'No me entra nada más.', asco: '¿Ensalada? ¡Ni loco!',
  sueno: 'Estoy muerto de sueño.', nosueno: 'No tengo sueño todavía.', dormir: 'Cinco minutitos más.', buenas: 'Buenas noches.', cansado: 'Así no puedo jugar, me caigo de sueño.',
  sucio: 'Che, me parece que huelo mal.', agua: '¡Uh, está fría!', limpio: '¡Quedé como nuevo!',
  panza: 'Ja, ja, ja, pará, ¡la panza no!', pelo: '¡Eh! ¡El pelo no se toca!', cara: '¡Ay! ¿Qué hacés?', basta: '¡Basta, che!', aburrido: 'Me aburro. ¿Una de Dark Souls?',
  panza2: 'Ahí, ahí, un poquito más abajo.', nariz: '¡Soltabe la daríz!', verruga: '¡Ay! ¡La verruga no!', tele: '¡Eh! ¡Estaba por matar al jefe!', dientes: 'Mirá qué sonrisa.', provecho: 'Uh, perdón.', mate: 'Qué buen mate.', pato: 'Ese es mi amigo.',
  jugar: 'Dale, ¿a qué jugamos?', gane: '¡Vamos! ¡Soy un crack!', record: '¡Récord! ¡Qué animal!', perdi: '¡Uh, qué desastre!', volando: '¡Allá voy!', choque: '¡Eh, fijate por dónde vas!', jefe1: '¡Vení, vení, que te rompo todo!', jefe2: '¡Tomá, gil!',
};
let ctx, salida, entradaVoz, efectos, medidor, buf, filtros = [];
const cache = new Map(), propias = new Map();
let nasal = 0.7, volumen = 1, sonando = null;

export function iniciarAudio() {
  if (ctx) { if (ctx.state !== 'running') ctx.resume(); return ctx; }
  ctx = new (window.AudioContext || window.webkitAudioContext)();
  salida = ctx.createGain(); salida.gain.value = volumen; salida.connect(ctx.destination);
  efectos = ctx.createGain(); efectos.gain.value = 0.5; efectos.connect(salida);
  const f = (type, frequency, Q = 1) => { const n = ctx.createBiquadFilter(); n.type = type; n.frequency.value = frequency; n.Q.value = Q; return n; };
  // la nariz: resonancia cerca de 1 kHz, hueco en 500 Hz y menos agudos
  filtros = [f('highpass', 120, 0.7), f('peaking', 500, 1.1), f('peaking', 1050, 1.5), f('peaking', 2500, 1), f('lowpass', 8000, 0.7)];
  const comp = ctx.createDynamicsCompressor(); medidor = ctx.createAnalyser(); medidor.fftSize = 512; buf = new Float32Array(512);
  entradaVoz = filtros[0]; [...filtros, comp, medidor, salida].reduce((a, b) => (a.connect(b), b));
  ajustar({}); ctx.resume(); return ctx;
}
export function ajustar({ nasal: n, volumen: v }) {
  if (n !== undefined) nasal = n; if (v !== undefined) volumen = v;
  if (!ctx) return;
  salida.gain.value = volumen; const [hp, no, res, ag, lp] = filtros;
  hp.frequency.value = 110 + 260 * nasal; no.gain.value = -12 * nasal; res.gain.value = 14 * nasal; ag.gain.value = -7 * nasal; lp.frequency.value = 9000 - 4600 * nasal;
}
export const contexto = () => ctx;
async function bajar(id) {
  if (propias.has(id)) return propias.get(id);
  if (!cache.has(id)) cache.set(id, fetch(`voz/${id}.mp3`).then(r => { if (!r.ok) throw new Error(id); return r.arrayBuffer(); }).then(b => new Promise((ok, no) => ctx.decodeAudioData(b, ok, no))).catch(e => { cache.delete(id); throw e; }));
  return cache.get(id);
}
export function usarPropia(id, muestras, sr) {
  if (!muestras) { propias.delete(id); return; }
  const b = ctx.createBuffer(1, muestras.length, sr); b.copyToChannel(muestras, 0); propias.set(id, b);
}
export const tienePropia = id => propias.has(id);
function tocar(buffer, velocidad, datos) {
  callar(); const s = ctx.createBufferSource(); s.buffer = buffer; s.playbackRate.value = velocidad; s.connect(entradaVoz);
  const yo = sonando = { s, ...datos };
  return new Promise(ok => { s.onended = () => { if (sonando === yo) sonando = null; ok(); }; s.start(); });
}
let turno = 0;
export const Voz = {
  hablando: () => !!sonando,
  enojado: () => !!sonando?.enojo,
  /** dice una frase; si ya habla, solo la corta cuando es urgente */
  async decir(id, { enojo = false, urgente = false } = {}) {
    if (!ctx || (sonando && !urgente)) return false;
    if (!Object.hasOwn(FRASES, id)) return false; const mio = ++turno; let b; try { b = await bajar(id); } catch { return false; }
    if (mio !== turno) return false;
    Voz.alHablar?.(FRASES[id], b.duration); await tocar(b, 1, { enojo }); return true;
  },
  async repetir(muestras, sr) {
    if (!ctx || !muestras.length) return; ++turno;
    const b = ctx.createBuffer(1, muestras.length, sr); b.copyToChannel(muestras, 0); await tocar(b, 1.2, {});
  },
  /** qué tan abierta va la boca, 0..1 */
  nivel() {
    if (!sonando) return 0; medidor.getFloatTimeDomainData(buf); let s = 0; for (const x of buf) s += x * x;
    return Math.min(1, Math.sqrt(s / buf.length) * 5);
  },
  alHablar: null,
};
export function callar() { if (sonando) { const { s } = sonando; sonando = null; try { s.stop(); } catch { /* ya terminó */ } } }

// ---- efectos sintetizados
let ruidoB;
function ruido(dur, tipo, f0, f1, vol, t = 0, Q = 1) {
  if (!ruidoB) { ruidoB = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = ruidoB.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), a = ctx.currentTime + t; s.buffer = ruidoB; s.loop = true; f.type = tipo; f.Q.value = Q;
  f.frequency.setValueAtTime(f0, a); f.frequency.exponentialRampToValueAtTime(f1, a + dur); g.gain.setValueAtTime(0.0001, a); g.gain.exponentialRampToValueAtTime(vol, a + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, a + dur);
  s.connect(f).connect(g).connect(efectos); s.start(a, Math.random() * 0.7); s.stop(a + dur + 0.02);
}
function tono(tipo, f0, f1, dur, vol, t = 0) {
  const o = ctx.createOscillator(), g = ctx.createGain(), a = ctx.currentTime + t; o.type = tipo; o.frequency.setValueAtTime(f0, a); o.frequency.exponentialRampToValueAtTime(f1, a + dur);
  g.gain.setValueAtTime(0.0001, a); g.gain.exponentialRampToValueAtTime(vol, a + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, a + dur); o.connect(g).connect(efectos); o.start(a); o.stop(a + dur + 0.02);
}
const EFECTOS = {
  masticar() { ruido(0.09, 'bandpass', 900, 320, 0.9, 0, 1.2); ruido(0.06, 'lowpass', 500, 180, 0.8, 0.05); },
  burbuja() { tono('sine', 340 + Math.random() * 300, 900 + Math.random() * 500, 0.09, 0.22); },
  agua() { ruido(0.22, 'bandpass', 2600, 1700, 0.28, 0, 0.7); },
  luz() { ruido(0.03, 'highpass', 2500, 1800, 0.7); tono('square', 190, 110, 0.03, 0.12); },
  moneda() { tono('triangle', 988, 988, 0.08, 0.35); tono('triangle', 1319, 1319, 0.28, 0.35, 0.08); },
  golpe() { tono('sine', 230, 70, 0.14, 0.9); ruido(0.05, 'lowpass', 900, 200, 0.6); },
  toque() { tono('sine', 420, 560, 0.06, 0.25); },
  puerta() { ruido(0.16, 'bandpass', 500, 1300, 0.35, 0, 0.8); },
  espada() { ruido(0.12, 'highpass', 5200, 2300, 0.22); },
  morir() { tono('sawtooth', 146, 72, 1.5, 0.22); tono('sine', 98, 49, 1.7, 0.5); },
  rasca() { ruido(0.07, 'bandpass', 1500 + Math.random() * 700, 900, 0.30, 0, 1.4); },
  boing() { tono('triangle', 150, 520, 0.09, 0.5); tono('triangle', 520, 190, 0.28, 0.45, 0.08); tono('sine', 380, 240, 0.25, 0.25, 0.30); },
  cuac() { tono('sawtooth', 640, 420, 0.09, 0.28); tono('square', 700, 380, 0.13, 0.16, 0.11); },
  cepillo() { ruido(0.08, 'highpass', 3800, 2600, 0.20); },
  brillo() { [1568, 2093, 2637].forEach((f, i) => tono('sine', f, f, 0.22, 0.2, i * 0.07)); },
  eructo() { tono('sawtooth', 96, 58, 0.75, 0.55); ruido(0.7, 'bandpass', 260, 120, 0.9, 0.02, 3); },
  sorbo() { ruido(0.6, 'bandpass', 700, 2100, 0.30, 0, 4); ruido(0.25, 'bandpass', 1500, 2600, 0.22, 0.55, 3); },
  apagada() { tono('sine', 1800, 90, 0.18, 0.3); },
  madera() { ruido(0.07, 'bandpass', 620, 260, 0.8, 0, 2); tono('sine', 190, 110, 0.07, 0.4); },
  piedra() { ruido(0.10, 'lowpass', 520, 130, 0.9); tono('sine', 120, 60, 0.10, 0.5); },
  hueso() { ruido(0.06, 'bandpass', 2300, 900, 0.8, 0, 2); tono('triangle', 880, 300, 0.12, 0.35); tono('triangle', 660, 220, 0.12, 0.3, 0.07); },
  gomera() { ruido(0.18, 'bandpass', 420, 900, 0.25, 0, 6); },
  soltar() { tono('triangle', 420, 90, 0.22, 0.6); ruido(0.25, 'bandpass', 900, 2600, 0.25, 0.02); },
  rueda() { ruido(0.2, 'bandpass', 500, 1500, 0.4, 0, 0.9); },
  choque() { ruido(0.22, 'lowpass', 1600, 200, 1); tono('square', 130, 50, 0.2, 0.35); },
  piso() { tono('sine', 95, 38, 0.4, 1); ruido(0.3, 'lowpass', 700, 90, 0.9); },
  tajo() { ruido(0.09, 'highpass', 4200, 1900, 0.35); ruido(0.08, 'lowpass', 900, 250, 0.6, 0.05); },
  rugido() { tono('sawtooth', 92, 54, 0.9, 0.4); ruido(0.9, 'bandpass', 330, 150, 0.8, 0, 2.5); },
  jadeo() { ruido(0.28, 'bandpass', 600, 1100, 0.22, 0, 1.5); ruido(0.32, 'bandpass', 900, 450, 0.22, 0.32, 1.5); },
  triunfo() { [523, 659, 784, 1047].forEach((f, i) => tono('triangle', f, f, i === 3 ? 0.5 : 0.13, 0.35, i * 0.11)); },
  plaf() { ruido(0.08, 'lowpass', 800, 200, 0.8); tono('sine', 260, 140, 0.08, 0.35); },
  justo(n = 1) { const f = 523 * 2 ** (Math.min(12, (n || 1) * 2) / 12); tono('triangle', f, f, 0.1, 0.35); tono('triangle', f * 1.5, f * 1.5, 0.2, 0.3, 0.07); },
  caida() { tono('sine', 620, 110, 0.45, 0.4); },
  salto() { tono('sine', 300, 620, 0.11, 0.3); },
  resorte() { tono('triangle', 200, 1100, 0.3, 0.45); },
  carta() { ruido(0.05, 'bandpass', 1900, 900, 0.4, 0, 1); },
  tic() { tono('square', 1200, 1200, 0.03, 0.12); },
  ronquido() { ruido(0.75, 'bandpass', 210, 430, 0.42, 0, 5); ruido(0.55, 'bandpass', 900, 520, 0.05, 0.85, 2); },
};
export function sonido(n, x) { if (ctx && ctx.state === 'running') EFECTOS[n]?.(x); }
