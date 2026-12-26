/* La tienda en 3D: un puesto de mercado hecho en Blender (modelos/puesto.py, modelos/items.py) con luces de Effekseer.
   Los nombres, precios y botones son HTML; esta escena se dibuja detrás y se acomoda a ellos: cada estante va donde está el hueco de su
   tarjeta, en cualquier pantalla. En el plano z = 0, 10 unidades son el alto de la pantalla. Si algo no carga, queda la tienda plana. */
import * as THREE from 'three';
import { modelo, hay } from './modelos3d.js';
const PIEZAS = ['pt_pared', 'pt_toldo_a', 'pt_toldo_b', 'pt_tabla', 'pt_letrero'], D = 17, CY = 1.9;
export function crearPuesto({ renderer, efk, ids }) {
  if (PIEZAS.some(n => !hay(n)) || ids.some(i => !hay('it_' + i))) return null;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, 0.5, 60), fijo = new THREE.Group(), mLuz = new THREE.MeshBasicMaterial({ vertexColors: true }), mSombra = new THREE.MeshBasicMaterial({ color: '#3a1d0c', transparent: true, opacity: 0.34, depthWrite: false }), gSombra = new THREE.CircleGeometry(0.5, 24).rotateX(-Math.PI / 2);
  scene.background = new THREE.Color('#4a2a1a'); scene.add(fijo, new THREE.HemisphereLight('#fff0d8', '#8a5a48', 1.75)); const sol = new THREE.DirectionalLight('#ffe2b4', 2.1); sol.position.set(-3, 7, 9); scene.add(sol); const focos = [-1, 1].map(() => { const l = new THREE.PointLight('#ffb35c', 26, 13, 1.7); scene.add(l); return l; });
  const pon = (n, x, y, z, sx = 1, sy = sx, sz = sx, padre = fijo) => { const g = modelo(n, { luz: mLuz }); g.position.set(x, y, z); g.scale.set(sx, sy, sz); g.traverse(o => { o.castShadow = false; }); padre.add(g); return g; };
  let W = 16, K = 0.01, activo = false, medir = null, items = [], S = new Map(), vuelos = [], faroles = [], conE = false, t = 0, sello = '', pend = [];
  const X = px => px * K - W / 2, Y = py => 5 - py * K, luz = (n, x, y, z, e = 1, color) => { const E = efk(); if (!E) return null; const h = E.lanza(n, x, y, z, 0, e); if (h && color) { const c = new THREE.Color(color).convertLinearToSRGB(); h.setAllColor(Math.round(c.r * 255), Math.round(c.g * 255), Math.round(c.b * 255), 255); } return h; };
  function acomodar() {
    const M = medir(); sello = [innerWidth, innerHeight, ...Object.values(M.vanos).flatMap(r => [r.left | 0, r.top | 0]), M.cab.width | 0].join(); K = 10 / innerHeight; W = innerWidth * K; renderer.setSize(innerWidth, innerHeight, false); fijo.clear(); faroles = []; const E = efk(); conE = !!E; if (E) E.limpiar();
    for (let n = Math.ceil((W + 3) / 4) + 1, i = 0; i < n; i++) pon('pt_pared', (i - (n - 1) / 2) * 4, 0, -1.4);
    const paso = Math.max(0.85, Math.min(1.25, W / 9)), n = 2 * Math.ceil(W / paso / 2 + 0.6) + 1; for (let i = 0; i < n; i++) pon(i % 2 ? 'pt_toldo_b' : 'pt_toldo_a', (i - (n - 1) / 2) * paso, 4.72, 0.5, paso, 1, 1);
    if (hay('pt_banderines')) for (let m = Math.ceil(W / 4) + 1, i = 0; i < m; i++) pon('pt_banderines', (i - (m - 1) / 2) * 4, 4.0, -1.15);
    const tabla = (r, z, m = 0) => { const w = r.width * K + m, h = r.height * K + m * 0.5, x = X(r.left + r.width / 2), y = Y(r.top + r.height / 2); pon('pt_letrero', x, y, z, w, h, 1); if (hay('pt_soga')) for (const s of [-1, 1]) pon('pt_soga', x + s * w * 0.42, y + h * 0.42, z + 0.02, 1, Math.max(0.3, 4.9 - y - h * 0.42), 1); }; tabla(M.cab, -0.35, 0.2);
    { const r = M.pie, w = r.width * K + 0.3, h = r.height * K + 0.1; pon('pt_letrero', X(r.left + r.width / 2), Y(r.top + r.height / 2), -0.35, w, h, 1); }
    let izq = innerWidth; items.forEach(it => { const r = M.vanos[it.id], s = S.get(it.id), w = r.width * K, x = X(r.left + r.width / 2), y = Y(r.bottom) + 0.1; izq = Math.min(izq, M.filas[it.id].left); s.e = Math.min(r.height * K * 0.82, w * 0.8) / 1.12; s.x = x; s.y = y; pon('pt_tabla', x, y, 0, w, Math.min(1, s.e), Math.min(1, s.e)); if (hay('pt_mensula')) for (const l of [-1, 1]) pon('pt_mensula', x + l * w * 0.36, y, 0, Math.min(1, s.e)); s.halo = s.n > 0 ? luz('tienda_halo', x, y + s.e * 0.62, -0.75, s.e * 0.95, it.color) : null; s.fuego = it.potente && s.n > 0 ? luz('tienda_fuerte', x, y + s.e * 0.6, -0.45, s.e * 0.9) : null; });
    const lado = izq * K; if (lado > 1.1) { const e = Math.min(1.25, lado / 2.35); if (hay('pt_rincon_a')) pon('pt_rincon_a', -W / 2 + 0.75 * e, -5, 0.5, e); if (hay('pt_rincon_b')) pon('pt_rincon_b', W / 2 - 0.85 * e, -5, 0.5, e); for (const l of [-1, 1]) faroles.push(pon('pt_farol', l * (W / 2 - lado * 0.5), 2.2, 0.4, Math.min(1.25, lado / 1.5))); }
    focos.forEach((f, i) => f.position.set((i ? 1 : -1) * Math.max(1.5, W / 2 - Math.max(1, lado * 0.5)), 2.1, 1.6)); luz('tienda_polvo', 0, 0, 0.6);
  }
  const copia = (s, id) => { const g = modelo('it_' + id), o = new THREE.Group(), som = new THREE.Mesh(gSombra, mSombra); g.traverse(q => { q.castShadow = false; }); o.add(g, som); scene.add(o); const c = { o, g, som, k: 0, sale: false }; s.copias.push(c); return c; };
  function estado(n) { for (const it of items) { const s = S.get(it.id), q = n[it.id] ?? it.stock; if (s.n === q) continue; const sube = q > s.n; s.n = q; const vivas = s.copias.filter(c => !c.sale); if (sube) for (let i = vivas.length; i < q; i++) copia(s, it.id); else vivas.slice(q).forEach(c => { c.sale = true; });
    if (!q && s.halo) { s.halo.stopRoot(); s.halo = null; if (s.fuego) { s.fuego.stopRoot(); s.fuego = null; } } else if (q && !s.halo && activo && s.x !== undefined) { s.halo = luz('tienda_halo', s.x, s.y + s.e * 0.62, -0.75, s.e * 0.95, it.color); if (it.potente) s.fuego = luz('tienda_fuerte', s.x, s.y + s.e * 0.6, -0.45, s.e * 0.9); } } }
  const api = {
    get activo() { return activo; }, estado,
    preparar() { if (api.lista) return; api.lista = true; ids.forEach(i => { const g = modelo('it_' + i); scene.add(g); pend.push(g); }); PIEZAS.concat('pt_farol', 'pt_rincon_a').forEach(n => { if (hay(n)) pend.push(pon(n, 0, 0, 0, 1, 1, 1, scene)); }); renderer.compile(scene, cam); pend.splice(0).forEach(g => scene.remove(g)); },
    abrir(lista, mide) { api.preparar(); items = lista; medir = mide; S.forEach(s => s.copias.forEach(c => scene.remove(c.o))); S = new Map(items.map(it => [it.id, { n: 0, copias: [], halo: null, fuego: null, e: 1 }])); vuelos.forEach(v => scene.remove(v.g)); vuelos = []; t = 0; activo = true; estado({}); acomodar(); luz('tienda_abre', 0, 0.6, 1.6); },
    /* La unidad comprada salta del estante a la bolsa */
    comprar(id, r) { const s = S.get(id), it = items.find(x => x.id === id); if (!s || s.x === undefined) return; const g = modelo('it_' + id); scene.add(g); vuelos.push({ g, t: 0, x: s.x, y: s.y + s.e * 0.62, e: s.e, a: X(r.left + r.width / 2), b: Y(r.top + r.height / 2), c: it.color }); luz('tienda_compra', s.x, s.y + s.e * 0.62, 0.9, s.e * 0.8); },
    cerrar() { activo = false; const E = efk(); if (E) E.limpiar(); },
    cuadro(dt) {
      if (!activo) return; t += dt; const M = medir(), q = [innerWidth, innerHeight, ...Object.values(M.vanos).flatMap(r => [r.left | 0, r.top | 0]), M.cab.width | 0].join(); if (q !== sello || conE !== !!efk()) { const nace = (!conE || t < 0.5) && efk(); acomodar(); if (nace) luz('tienda_abre', 0, 0.6, 1.6); }
      const cx = Math.sin(t * 0.45) * 0.5, n = cam.near, f = n / D; cam.position.set(cx, CY, D); cam.projectionMatrix.makePerspective((-W / 2 - cx) * f, (W / 2 - cx) * f, (5 - CY) * f, (-5 - CY) * f, n, cam.far); cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); cam.updateMatrixWorld();   /* la cámara se mueve sin que el plano de los botones se corra */
      items.forEach((it, i) => { const s = S.get(it.id); s.copias = s.copias.filter(c => { if (c.sale && c.k <= 0.02) { scene.remove(c.o); return false; } return true; }); const m = s.copias.length;
        s.copias.forEach((c, j) => { c.k += ((c.sale ? 0 : 1) - c.k) * Math.min(1, dt * (c.sale ? 14 : 7)); const entra = Math.min(1, Math.max(0, t * 2.4 - i * 0.16)), k = Math.max(0.001, c.k * entra), lado = m > 1 ? (j - (m - 1) / 2) * s.e * 0.86 : 0, e = s.e * (m > 1 ? 0.8 : 1) * k, y = Math.abs(Math.sin(t * 1.7 + i * 1.1 + j)) * 0.07; c.o.position.set(s.x + lado, s.y, 0.15 + (m > 1 ? (j ? -0.12 : 0.16) : 0)); c.g.position.y = e * 0.56 + y * s.e; c.g.rotation.set(0.1, Math.sin(t * 0.9 + i * 0.8 + j) * 0.55 + (1 - entra) * 5, 0); c.g.scale.setScalar(e); c.som.position.y = 0.012; c.som.scale.setScalar(Math.max(0.001, e * (0.95 - y * 2))); }); });
      vuelos = vuelos.filter(v => { v.t += dt / 0.55; const k = Math.min(1, v.t), s = k * k * (3 - 2 * k); v.g.position.set(v.x + (v.a - v.x) * s, v.y + (v.b - v.y) * s + Math.sin(k * Math.PI) * 1.5, 1.6); v.g.rotation.y = k * 11; v.g.scale.setScalar(v.e * (1.15 - 0.72 * s)); if (k < 1) return true; scene.remove(v.g); luz('tienda_compra', v.a, v.b, 1.2, 0.36); return false; });
      faroles.forEach((g, i) => { g.rotation.z = Math.sin(t * 1.3 + i * 2) * 0.05; }); focos.forEach((l, i) => { l.intensity = (26 + Math.sin(t * 9 + i * 3) * 1.6 + Math.sin(t * 23 + i)) * Math.min(1, W / 13); });
      renderer.render(scene, cam); const E = efk(); if (E) E.cuadro(dt, cam);
    }
  };
  return api;
}
