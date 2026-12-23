class Captura extends AudioWorkletProcessor {
  constructor() { super(); this.b = new Float32Array(1024); this.n = 0; }
  process(entradas) {
    const c = entradas[0]?.[0];
    if (c) for (const x of c) { this.b[this.n++] = x; if (this.n === this.b.length) { this.port.postMessage(this.b.slice()); this.n = 0; } }
    return true;
  }
}
registerProcessor('captura', Captura);
