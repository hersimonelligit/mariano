// Física 2D chiquita para el Gomerazo: cajas y círculos con impulsos secuenciales. La y crece hacia abajo.
export const G = 1500;
const cruz = (ax, ay, bx, by) => ax * by - ay * bx;
export class Cuerpo {
  constructor({ x, y, a = 0, w = 0, h = 0, r = 0, dens = 1, fijo = false, roce = 0.6, rebote = 0.05, ...resto }) {
    Object.assign(this, { x, y, a, r, hw: w / 2, hh: h / 2, vx: 0, vy: 0, va: 0, roce, rebote, fijo }, resto);
    const m = dens * (r ? Math.PI * r * r : w * h) / 1000, i = r ? m * r * r / 2 : m * (w * w + h * h) / 12; this.m = m; this.im = fijo ? 0 : 1 / m; this.ii = fijo ? 0 : 1 / i;
  }
  puntas() { const c = Math.cos(this.a), s = Math.sin(this.a), { x, y, hw: w, hh: h } = this; return [[-w, -h], [w, -h], [w, h], [-w, h]].map(([p, q]) => [x + p * c - q * s, y + p * s + q * c]); }
  radio() { return this.r || Math.hypot(this.hw, this.hh); }
}
function caras(A, pa, pb) {   // la cara de A que más separa
  let mejor = -1e9, k = 0, nx = 0, ny = 0;
  for (let i = 0; i < 4; i++) { const [x0, y0] = pa[i], [x1, y1] = pa[(i + 1) % 4], l = Math.hypot(x1 - x0, y1 - y0), ax = (y1 - y0) / l, ay = -(x1 - x0) / l; let s = 1e9; for (const [x, y] of pb) s = Math.min(s, ax * (x - x0) + ay * (y - y0)); if (s > mejor) { mejor = s; k = i; nx = ax; ny = ay; } }
  return { s: mejor, k, nx, ny };
}
function cajaCaja(a, b) {
  const pa = a.puntas(), pb = b.puntas(), fa = caras(a, pa, pb); if (fa.s > 0) return []; const fb = caras(b, pb, pa); if (fb.s > 0) return [];
  const da = fb.s > fa.s + 0.5, r = da ? fb : fa, R = da ? pb : pa, I = da ? pa : pb, { nx, ny } = r; let j = 0, m = 1e9;
  for (let i = 0; i < 4; i++) { const [x0, y0] = I[i], [x1, y1] = I[(i + 1) % 4], l = Math.hypot(x1 - x0, y1 - y0), d = ((y1 - y0) * nx - (x1 - x0) * ny) / l; if (d < m) { m = d; j = i; } }
  let p = [I[j], I[(j + 1) % 4]]; const v0 = R[r.k], v1 = R[(r.k + 1) % 4], l = Math.hypot(v1[0] - v0[0], v1[1] - v0[1]), tx = (v1[0] - v0[0]) / l, ty = (v1[1] - v0[1]) / l;
  for (const [sx, sy, px, py] of [[-tx, -ty, v0[0], v0[1]], [tx, ty, v1[0], v1[1]]]) { const d = p.map(([x, y]) => sx * (x - px) + sy * (y - py)), q = []; if (d[0] <= 0) q.push(p[0]); if (d[1] <= 0) q.push(p[1]); if (d[0] * d[1] < 0) { const t = d[0] / (d[0] - d[1]); q.push([p[0][0] + t * (p[1][0] - p[0][0]), p[0][1] + t * (p[1][1] - p[0][1])]); } if (q.length < 2) return []; p = q; }
  return p.map(([x, y], i) => ({ x, y, nx: da ? -nx : nx, ny: da ? -ny : ny, pen: -(nx * (x - v0[0]) + ny * (y - v0[1])), id: (da ? 100 : 0) + r.k * 10 + j * 2 + i })).filter(c => c.pen >= 0);
}
function circuloCaja(c, b) {   // normal de c hacia b
  const co = Math.cos(b.a), s = Math.sin(b.a), dx = c.x - b.x, dy = c.y - b.y, lx = dx * co + dy * s, ly = -dx * s + dy * co; let px = Math.max(-b.hw, Math.min(b.hw, lx)), py = Math.max(-b.hh, Math.min(b.hh, ly)), nx = px - lx, ny = py - ly, d = Math.hypot(nx, ny), pen;
  if (d > c.r) return []; if (d < 1e-6) { const ox = b.hw - Math.abs(lx), oy = b.hh - Math.abs(ly); if (ox < oy) { nx = -Math.sign(lx || 1); ny = 0; pen = ox + c.r; } else { nx = 0; ny = -Math.sign(ly || 1); pen = oy + c.r; } } else { nx /= d; ny /= d; pen = c.r - d; }
  return [{ x: b.x + px * co - py * s, y: b.y + px * s + py * co, nx: nx * co - ny * s, ny: nx * s + ny * co, pen, id: 0 }];
}
function choque(a, b) {
  if (a.r && b.r) { const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1e-6; return d > a.r + b.r ? [] : [{ x: a.x + dx / d * a.r, y: a.y + dy / d * a.r, nx: dx / d, ny: dy / d, pen: a.r + b.r - d, id: 0 }]; }
  if (a.r) return circuloCaja(a, b); if (b.r) return circuloCaja(b, a).map(c => ({ ...c, nx: -c.nx, ny: -c.ny })); return cajaCaja(a, b);
}
export class Mundo {
  constructor() { this.cuerpos = []; this.memo = new Map(); this.n = 0; this.alGolpe = null; }
  poner(d) { const c = d instanceof Cuerpo ? d : new Cuerpo(d); c.id = ++this.n; this.cuerpos.push(c); return c; }
  sacar(c) { this.cuerpos = this.cuerpos.filter(o => o !== c); }
  quieto(lim = 14) { return this.cuerpos.every(c => c.fijo || (Math.hypot(c.vx, c.vy) < lim && Math.abs(c.va) < 0.15)); }
  paso(dt) {
    const L = [], C = this.cuerpos; for (const c of C) if (!c.fijo) { c.vy += G * dt; c.va *= 0.998; if (c.r) c.va *= 0.985; }
    for (let i = 0; i < C.length; i++) for (let j = i + 1; j < C.length; j++) { const a = C[i], b = C[j]; if (a.fijo && b.fijo) continue; if (!a.fijo && !b.fijo) { const R = a.radio() + b.radio(); if (Math.abs(a.x - b.x) > R || Math.abs(a.y - b.y) > R) continue; } for (const k of choque(a, b)) L.push(Object.assign(k, { a, b, clave: `${a.id}:${b.id}:${k.id}` })); }
    const memo = new Map(), golpes = [];
    for (const k of L) {
      const { a, b, nx, ny } = k; k.ax = k.x - a.x; k.ay = k.y - a.y; k.bx = k.x - b.x; k.by = k.y - b.y; const m = (p, q) => 1 / (a.im + b.im + a.ii * cruz(k.ax, k.ay, p, q) ** 2 + b.ii * cruz(k.bx, k.by, p, q) ** 2); k.mn = m(nx, ny); k.mt = m(-ny, nx); k.mu = Math.sqrt(a.roce * b.roce);
      const vn = this.rel(k, nx, ny), viejo = this.memo.get(k.clave); k.sesgo = Math.min(260, 0.2 / dt * Math.max(0, k.pen - 0.6)); k.reb = vn < -90 ? -vn * Math.max(a.rebote, b.rebote) : 0; k.pn = viejo?.pn ?? 0; k.pt = viejo?.pt ?? 0;
      if (vn < -60 && !this.memo.has(`${a.id}:${b.id}`)) golpes.push([a, b, -vn, k.x, k.y]); this.aplicar(k, nx * k.pn - ny * k.pt, ny * k.pn + nx * k.pt); memo.set(k.clave, k); memo.set(`${a.id}:${b.id}`, 1);
    }
    for (let n = 0; n < 12; n++) for (const k of L) {
      const { nx, ny } = k; let d = k.mn * (-this.rel(k, nx, ny) + Math.max(k.sesgo, k.reb)); const pn = Math.max(0, k.pn + d); d = pn - k.pn; k.pn = pn; this.aplicar(k, nx * d, ny * d);
      let t = k.mt * -this.rel(k, -ny, nx); const lim = k.mu * k.pn, pt = Math.max(-lim, Math.min(lim, k.pt + t)); t = pt - k.pt; k.pt = pt; this.aplicar(k, -ny * t, nx * t);
    }
    this.memo = memo; for (const c of C) if (!c.fijo) { c.x += c.vx * dt; c.y += c.vy * dt; c.a += c.va * dt; } for (const g of golpes) this.alGolpe?.(...g);
  }
  rel({ a, b, ax, ay, bx, by }, nx, ny) { return (b.vx - b.va * by - a.vx + a.va * ay) * nx + (b.vy + b.va * bx - a.vy - a.va * ax) * ny; }
  aplicar({ a, b, ax, ay, bx, by }, px, py) { a.vx -= px * a.im; a.vy -= py * a.im; a.va -= a.ii * cruz(ax, ay, px, py); b.vx += px * b.im; b.vy += py * b.im; b.va += b.ii * cruz(bx, by, px, py); }
}
