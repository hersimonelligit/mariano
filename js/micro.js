// Micrófono: detecta cuándo empezás y terminás de hablar. Nada se guarda ni sale del teléfono.
import { contexto } from './audio.js';

/** Corta una voz de un flujo de bloques. Lógica pura para poder probarla. */
export class Cortador {
  constructor(sr, { silencio = 0.65, maximo = 8, previa = 0.28 } = {}) { Object.assign(this, { sr, silencio, maximo, previa }); this.piso = 0.006; this.reiniciar(); }
  reiniciar() { this.previo = []; this.voz = null; this.callado = 0; this.fuertes = 0; }
  /** @returns {'empieza'|Float32Array|null} */
  bloque(b) {
    let s = 0; for (const x of b) s += x * x; const rms = Math.sqrt(s / b.length), umbral = Math.max(0.014, this.piso * 3), dur = b.length / this.sr;
    if (!this.voz) {
      this.previo.push(b); while (this.previo.length * dur > this.previa) this.previo.shift();
      if (rms > umbral) { if (++this.fuertes >= 2) { this.voz = this.previo; this.previo = []; this.callado = 0; return 'empieza'; } } else { this.fuertes = 0; this.piso = Math.min(0.05, this.piso * 0.95 + rms * 0.05); }
      return null;
    }
    this.voz.push(b); this.callado = rms > umbral * 0.7 ? 0 : this.callado + dur; const total = this.voz.length * dur;
    if (this.callado < this.silencio && total < this.maximo) return null;
    const sobran = this.callado >= this.silencio ? Math.floor((this.silencio - 0.12) / dur) : 0, t = unir(this.voz.slice(0, this.voz.length - sobran)); this.reiniciar(); return t;
  }
}
export function unir(bs) { const t = new Float32Array(bs.reduce((n, b) => n + b.length, 0)); let i = 0; for (const b of bs) { t.set(b, i); i += b.length; } return t; }
/** lleva el volumen a un nivel parejo */
export function parejo(m, pico = 0.8) { let p = 0; for (const x of m) p = Math.max(p, Math.abs(x)); if (p > 0.001) { const g = Math.min(12, pico / p); for (let i = 0; i < m.length; i++) m[i] *= g; } return m; }

let flujo, nodo, fuente, cargado, mudo;
export const Oido = {
  prendido: () => !!flujo,
  sordo: () => false, alEmpezar: null, alTerminar: null, grabando: null,
  async prender() {
    if (flujo) return;
    if (!navigator.mediaDevices?.getUserMedia) throw new Error('inseguro');
    const ctx = contexto(), f = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
    try { cargado ??= ctx.audioWorklet.addModule('js/captura.worklet.js'); await cargado; } catch (e) { cargado = null; f.getTracks().forEach(t => t.stop()); throw e; }
    flujo = f; fuente = ctx.createMediaStreamSource(f); nodo = new AudioWorkletNode(ctx, 'captura'); mudo ??= new GainNode(ctx, { gain: 0 }); nodo.connect(mudo).connect(ctx.destination);   // sin salida, algunos teléfonos no lo hacen andar
    const c = new Cortador(ctx.sampleRate);
    nodo.port.onmessage = ({ data }) => {
      if (Oido.grabando) { Oido.grabando.push(data); return; }
      if (Oido.sordo()) { c.reiniciar(); return; }
      const r = c.bloque(data); if (r === 'empieza') Oido.alEmpezar?.(); else if (r) Oido.alTerminar?.(parejo(r), ctx.sampleRate);
    };
    fuente.connect(nodo);
  },
  apagar() { if (!flujo) return; nodo.port.onmessage = null; fuente.disconnect(); nodo.disconnect(); flujo.getTracks().forEach(t => t.stop()); flujo = nodo = fuente = null; Oido.grabando = null; },
};

// ---- frases grabadas por vos, guardadas en el teléfono
const abrir = () => new Promise((ok, no) => { const r = indexedDB.open('mariano', 1); r.onupgradeneeded = () => r.result.createObjectStore('frases'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const con = async (modo, f) => { const db = await abrir(); try { return await new Promise((ok, no) => { const t = db.transaction('frases', modo), r = f(t.objectStore('frases')); t.oncomplete = () => ok(r.result); t.onerror = () => no(t.error); }); } finally { db.close(); } };
export const Frases = {
  guardar: (id, muestras, sr) => con('readwrite', s => s.put({ muestras, sr }, id)),
  borrar: id => con('readwrite', s => s.delete(id)),
  async todas() { const ids = await con('readonly', s => s.getAllKeys()), vs = await con('readonly', s => s.getAll()); return ids.map((id, i) => ({ id, ...vs[i] })); },
};
