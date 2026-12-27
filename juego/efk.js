/* Efectos de ataque hechos con Effekseer (licencia MIT, ver efk/LICENCIA-Effekseer.txt). Los efectos y texturas son propios:
   se generan con modelos/efectos/. Si algo no carga, devuelve null y el juego sigue con sus destellos de siempre. */
const AQUI = new URL('./efk/', import.meta.url).href, PARTES = ['tiro', 'sale', 'golpe', 'poder'];
export const CON_EFK = ['kora', 'tasa', 'chispa', 'arancel', 'infla', 'lia', 'oferto', 'nilo', 'mona', 'eco'];
const guion = src => new Promise((ok, mal) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => mal(new Error('no llegó ' + src)); document.head.append(s); });
/* el saco de Oferto vuela en arco */
const altura = q => 0.78 + (q.T.globo ? Math.sin(Math.max(0, Math.min(1, 1 - q.queda / q.total)) * Math.PI) * 2.2 : 0);
const CRECE = [1, 1.5, 2.2, 3];   /* tamaño de la ráfaga en cada etapa de carga */
const ITEM = ['choque', 'dron', 'cosecha', 'seguro', 'turbo'].map(k => 'item_' + k).concat(['abre', 'halo', 'fuerte', 'compra', 'polvo'].map(k => 'tienda_' + k), ['boom', 'gigante', 'fuego', 'viento'].map(k => 'cine_' + k));
export async function crearEfk(renderer, camera, quieto = () => true) {
  try {
    if (!window.effekseer) await guion(AQUI + 'effekseer.min.js'); const E = window.effekseer;
    if (!E.trListo) await (E.trListo = new Promise((ok, mal) => E.initRuntime(AQUI + 'effekseer.wasm', ok, () => mal(new Error('wasm')))));
    do await new Promise(r => setTimeout(r, 60)); while (!quieto());   /* arrancar traba ~0,16 s: nunca en plena batalla */
    const c = E.createContext(); c.init(renderer.getContext(), { instanceMaxCount: 3000, squareMaxCount: 3000 }); c.setRestorationOfStatesFlag(false);
    const F = {}, aire = () => new Promise(r => setTimeout(r, 34));   /* de uno en uno, para no trabar la partida */
    for (const n of CON_EFK.flatMap(k => PARTES.map(p => p + '_' + k)).concat(ITEM)) { await aire(); await new Promise((ok, mal) => { F[n] = c.loadEffect(AQUI + n + '.efk', 1, ok, (r, q) => mal(new Error(n + ' ' + r + ' ' + q))); }); }
    const tiros = new Map(); let sueltos = [];
    const api = {
      tiene: k => CON_EFK.includes(k),
      lanza(n, x, y, z, giro = 0, esc = 1) { if (c.getRestInstancesCount() < (n.startsWith('sale') ? 1200 : 500)) return null; const h = c.play(F[n], x, y, z); if (!h) return null; h.setRotation(0, giro, 0); if (esc !== 1) h.setScale(esc, esc, esc); sueltos.push(h); if (sueltos.length > 60) sueltos = sueltos.filter(o => o.exists); return h; },
      /* la ráfaga acompaña a cada paquete; al desaparecer el paquete deja de brotar y se apaga sola */
      siguen(L) { const ya = new Set(); for (const q of L) { if (!api.tiene(q.tipo)) continue; ya.add(q.id); const y = altura(q); let h = tiros.get(q.id); if (!h) { h = c.play(F['tiro_' + q.tipo], q.x, y, q.z); if (!h) continue; tiros.set(q.id, h); } h.setLocation(q.x, y, q.z); if (q.T.crece || q.T.carga) { const g = (q.T.crece ? Math.max(0.6, Math.min(1.5, q.r * 2)) : 1) * (q.T.carga ? CRECE[q.T.carga] : 1); h.setScale(g, g, g); } h.setRotation(0, Math.atan2(q.dx, q.dz), 0); } for (const [k, h] of tiros) if (!ya.has(k)) { h.stopRoot(); tiros.delete(k); } },
      limpiar() { c.stopAll(); tiros.clear(); sueltos = []; },
      cuadro(dt, camara = camera) { if (dt > 0) c.update(Math.min(4, dt * 60)); c.setProjectionMatrix(camara.projectionMatrix.elements); c.setCameraMatrix(camara.matrixWorldInverse.elements); renderer.resetState(); c.draw(); renderer.resetState(); },
      get libres() { return c.getRestInstancesCount(); }, get ms() { return [c.getUpdateTime(), c.getDrawTime()]; }
    }; return api;
  } catch (e) { console.warn('Effekseer no disponible:', e && e.message); return null; }
}
