/* Otro color de cabello, sombrero o piel para quien repite personaje. El 0 es el original.
   Se repintan solo los vértices cuyo tono coincide con el de esa parte; las sombras del modelo se conservan. */
import * as THREE from 'three';
/* tono: color de la parte en el modelo · desde: altura mínima · que: cómo nombrarlo al estudiante */
const PARTE = {
  kora: { tono: ['#452a42'], desde: 0.5, que: 'cabello', c: ['#ff4b4b', '#ffd23a', '#4aa3ff', '#6fdc5a', '#ff7ad0'], luz: 0.09 },
  tasa: { tono: ['#c9d6f7', '#a3b3e4', '#eef3ff'], desde: 0.75, que: 'cabello', c: ['#ff5ca8', '#ffb52e', '#49cf74', '#ff5348', '#9a6bff'], luz: 0.9 },
  arancel: { tono: ['#5a2a18'], desde: 0.8, que: 'bigote', c: ['#ffcf3a', '#eef1ff', '#ff6a2a', '#4a4a5e', '#3f8bff'], luz: 0.13 },
  infla: { tono: ['#ff7a1a', '#ffb03a', '#c2410c'], desde: 0.8, que: 'cabello', c: ['#3f9bff', '#46c85a', '#ff4fa3', '#ffe03a', '#f2f4ff'], luz: 0.95 },
  lia: { tono: ['#ff4f8b', '#ff86b2', '#b01d58'], desde: 0.6, que: 'cabello', c: ['#3fa0ff', '#ffd23a', '#8a4bff', '#46c85a', '#ff7a2a'], luz: 0.95 },
  oferto: { tono: ['#e8b64c', '#f2c65c'], desde: 1.3, que: 'sombrero', c: ['#ff5c5c', '#5fb4ff', '#7ed957', '#c58bff', '#fff6e4'], luz: 0.75 },
  nilo: { tono: ['#ff9fb4', '#e0607f', '#a8324f'], desde: -9, que: 'color', c: ['#7fc4ff', '#ffd76a', '#b79bff', '#8fe08a', '#ffb07a'], luz: 0.95 },
  mona: { tono: ['#5b1fa8', '#8b45e0', '#2f0f57'], desde: 0.8, que: 'cabello', c: ['#ff4b6b', '#2fb5e8', '#ffc233', '#4fce6a', '#ff8ad8'], luz: 0.6 },
  chispa: { tono: ['#ffb52e', '#ff9a1e'], desde: 0.8, que: 'casco', c: ['#3f9bff', '#ff5c8a', '#7ed957', '#b98bff', '#f2f4ff'], luz: 0.9 },
  eco: { tono: ['#2f8a3e', '#52b848', '#8fdc55', '#1d4d2a'], desde: 0.6, que: 'cabello', c: ['#ff8a2a', '#ff5ca8', '#4aa3ff', '#ffdf3a', '#b06bff'], luz: 0.6 }
};
const cache = new Map(), croma = (r, g, b) => { const m = Math.max(r, g, b, 1e-4); return [r / m, g / m, b / m, m]; };
/* geo: geometría del grupo; devuelve otra con los colores cambiados (se guarda para no repetir) */
export function repintar(tipo, v, geo) {
  const P = PARTE[tipo]; if (!P || !v || !P.c[v - 1]) return geo; const k = geo.uuid + '/' + v; if (cache.has(k)) return cache.get(k);
  const R = P.tono.map(h => { const c = new THREE.Color(h); return croma(c.r, c.g, c.b); }), T = new THREE.Color(P.c[v - 1]), g = geo.clone(), c = g.attributes.color, p = g.attributes.position; let n = 0;
  for (let i = 0; i < c.count; i++) { if (p.getY(i) < P.desde) continue; const q = croma(c.getX(i), c.getY(i), c.getZ(i)); if (!R.some(r => Math.abs(r[0] - q[0]) + Math.abs(r[1] - q[1]) + Math.abs(r[2] - q[2]) < 0.3)) continue; const f = Math.max(0.32, Math.min(1.12, 0.3 + 0.7 * q[3] / P.luz)); c.setXYZ(i, T.r * f, T.g * f, T.b * f); n++; }
  c.needsUpdate = true; const r = n ? g : geo; cache.set(k, r); return r;
}
export const parteDe = tipo => (PARTE[tipo] || {}).que || 'color';
