/* Reconocimientos después del podio (solo en la sala): adorno, no dan puntos ni tocan la nota.
   · Cada estudiante deja un resumen corto de lo que hizo (sala/arena/logros/m/<id>) al terminar cada turno.
   · La página del docente los reparte una sola vez, unos segundos después de abrirse el podio, y escribe el resultado (sala/arena/logros/e).
   · Cada quien ve el suyo al cerrar el podio; en la sala se ven todos. Nadie recibe más de uno y solo se reconoce a los tres más altos de cada cosa.
     Con más de seis estudiantes son para quienes no están en el podio, que ya tuvieron su momento.
   No se enseñan aciertos ni notas. */
import { JUEGO, FIREBASE_DB_URL, FIREBASE_ROOT } from '../base/config.js';
import * as Store from '../base/store.js';
const s = (n, uno, varios) => n + ' ' + (n === 1 ? uno : varios);
/* El orden es el de los datos en el resumen. sala = texto a la vista de todos; tu = el que lee el estudiante */
export const PREMIOS = [
  { id: 'comercio', cara: '🛒', color: '#12a594', titulo: 'Gran comerciante', min: 10, sala: n => 'Sumó ' + n + ' puntos en ventas', tu: n => 'Sumaste ' + n + ' puntos en ventas.' },
  { id: 'racha', cara: '🔥', color: '#f0672e', titulo: 'Racha brillante', min: 3, sala: () => 'Acertó varias preguntas seguidas', tu: n => 'Acertaste ' + n + ' preguntas seguidas.' },
  { id: 'equipo', cara: '🤝', color: '#7a5bd6', titulo: 'Trabajo en equipo', min: 3, sala: n => 'Aportó ' + s(n, 'vez', 'veces') + ' a las misiones', tu: n => 'Aportaste ' + s(n, 'vez', 'veces') + ' a las misiones de tu equipo.' },
  { id: 'viajero', cara: '🧭', color: '#1f8fc4', titulo: 'Espíritu viajero', min: 3, sala: n => 'Vendió ' + s(n, 'producto', 'productos') + ' en otra región', tu: n => 'Vendiste ' + s(n, 'producto', 'productos') + ' en otra región.' },
  { id: 'punteria', cara: '🎯', color: '#c2364f', titulo: 'Buena puntería', min: 5, sala: n => 'Acertó ' + s(n, 'lanzamiento', 'lanzamientos'), tu: n => 'Acertaste ' + s(n, 'lanzamiento', 'lanzamientos') + '.' },
  { id: 'coleccion', cara: '📦', color: '#a8692b', titulo: 'Coleccionista', min: 10, sala: n => 'Recogió ' + s(n, 'producto', 'productos'), tu: n => 'Recogiste ' + s(n, 'producto', 'productos') + '.' },
  { id: 'mercado', cara: '📰', color: '#0c8f4e', titulo: 'Olfato de mercado', min: 4, sala: n => 'Ganó ' + n + ' puntos gracias a las noticias', tu: n => 'Ganaste ' + n + ' puntos vendiendo lo que subió de precio en las noticias.' },
  { id: 'remontada', cara: '🚀', color: '#e0a100', titulo: 'Gran remontada', min: 2, sala: n => 'Subió ' + s(n, 'puesto', 'puestos'), tu: n => 'Subiste ' + s(n, 'puesto', 'puestos') + ' desde tu momento más difícil.' }
];
const PEOR = PREMIOS.length - 1;
export const escribir = (salaId, l) => [salaId, ...l.map(n => Math.max(0, Math.round(Number(n) || 0)))].join('|');
/* js = tabla final { id, pos }; textos = { id: resumen }. Devuelve [{ id, p, v }]; p = premio, v = su número */
export function repartir(js, textos, salaId) {
  const van = js.length > 6 ? js.slice(3) : js, orden = new Map(js.map((j, i) => [j.id, i])), datos = new Map();
  for (const j of van) { const a = String((textos || {})[j.id] || '').split('|'); if (a[0] !== salaId || a.length < PREMIOS.length + 1) continue; const l = a.slice(1).map(n => Math.max(0, Number(n) || 0)); l[PEOR] = Math.max(0, l[PEOR] - j.pos); datos.set(j.id, l); }
  const mejores = PREMIOS.map((p, k) => [...datos].filter(([, l]) => l[k] >= p.min).sort((a, b) => b[1][k] - a[1][k] || orden.get(a[0]) - orden.get(b[0])).slice(0, 3)), sale = PREMIOS.map(() => null), ya = new Set();
  for (let r = 0; r < 3; r++) PREMIOS.map((_, k) => k).filter(k => !sale[k]).sort((a, b) => mejores[a].length - mejores[b].length || a - b).forEach(k => { const m = mejores[k][r]; if (m && !ya.has(m[0])) { ya.add(m[0]); sale[k] = { id: m[0], p: PREMIOS[k].id, v: m[1][k] }; } });
  return sale.filter(Boolean);
}
const URLB = FIREBASE_DB_URL.replace(/\/+$/, '') + '/' + FIREBASE_ROOT + '/juegos/' + JUEGO.id + '/sala/arena/logros', leer = async r => { const x = await fetch(URLB + r + '.json', { cache: 'no-store', signal: AbortSignal.timeout ? AbortSignal.timeout(6000) : undefined }); if (!x.ok) throw new Error(x.status); return x.json(); };
const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }, premio = id => PREMIOS.find(p => p.id === id), dormir = ms => new Promise(f => setTimeout(f, ms));
const cara = personaje => { const d = el('div', 'pr-cara'), i = el('i'), figs = JUEGO.sala.podio.figuras; i.style.backgroundImage = 'url("' + new URL('./podio/' + (figs.includes(personaje) ? personaje : figs[0]) + '.webp', import.meta.url).href + '")'; d.append(i); return d; };

/* ══════════ Página del docente ══════════ envuelve al podio: mismo uso que crearPodio() */
export function conPremios(crearPodio) {
  let id = '', copia = null, copiaT = 0, js = null, info = null, lista = null, turno = 0, capa = null, boton = null, quiso = false;
  const quitar = () => { turno++; if (capa) capa.remove(); if (boton) boton.remove(); capa = boton = js = lista = null; quiso = false; };
  const dentro = crearPodio({ alSalir() { quiso = true; if (lista) mostrar(); } });
  async function traer() { const t = await leer('/m'); if (t) { copia = t; copiaT = Date.now(); } }
  async function decidir(n) {
    for (let k = 0; k < 40 && !dentro.abierto && n === turno; k++) await dormir(250); await dormir(4500); if (n !== turno || !js) return;
    let hecho = null; try { hecho = JSON.parse(await leer('/e')); } catch (e) {} await traer().catch(() => {}); if (n !== turno || !js) return;
    if (!hecho || hecho.id !== id) { hecho = { id, l: repartir(js, copia, id) }; await Store.saveArena('logros/e', JSON.stringify(hecho)).catch(() => {}); setTimeout(async () => { try { if (!(await Store.getSalaId())) await Store.soltarArena('logros'); } catch (e) {} }, 120000); }
    if (n !== turno) return; lista = hecho.l.filter(x => premio(x.p) && js.some(j => j.id === x.id)); if (!lista.length) return;
    boton = el('button', 'ev-btn amarillo', '🎖 RECONOCIMIENTOS'); boton.type = 'button'; boton.addEventListener('click', mostrar); document.querySelector('.lv-tools').prepend(boton); if (quiso) mostrar();
  }
  function mostrar() {
    if (!lista || !lista.length) return; if (capa) capa.remove(); capa = el('div', 'premios'); capa.setAttribute('role', 'dialog'); capa.setAttribute('aria-label', 'Reconocimientos');
    const g = el('div', 'pr-lista'), b = el('button', 'pr-sigue', 'CONTINUAR'); g.dataset.n = lista.length; b.type = 'button'; b.addEventListener('click', () => { capa.remove(); capa = null; });
    lista.forEach((x, k) => { const p = premio(x.p), j = js.find(q => q.id === x.id), c = el('article'); c.style.setProperty('--c', p.color); c.style.setProperty('--k', k); c.append(el('span', 'pr-icono', p.cara), cara(j.personaje), el('h3', '', p.titulo), el('b', '', j.nombre), el('p', '', p.sala(x.v))); g.append(c); });
    capa.append(el('h2', '', 'RECONOCIMIENTOS'), el('p', 'pr-sub', (info && info.ada || '') + (info && info.curso ? ' · ' + info.curso : '')), g, b); document.body.append(capa); b.focus();
  }
  return {
    get abierto() { return dentro.abierto || !!capa; },
    preparar() { dentro.preparar(); if (Date.now() - copiaT < 20000) return; copiaT = Date.now(); Store.getSalaId().then(x => { if (x) id = x; }).catch(() => {}); traer().catch(() => {}); },   /* copia de respaldo: al cerrar la sala los resúmenes se borran */
    pintar(l, i) { const nueva = !js; js = l; info = i; dentro.pintar(l, i); if (nueva) { const n = ++turno; (id ? Promise.resolve(id) : Store.getSalaId().catch(() => '')).then(x => { id = x || id; if (id) decidir(n); }); } },
    limpiar() { if (js || boton || capa) { quitar(); id = ''; copia = null; copiaT = 0; } dentro.limpiar(); }
  };
}

/* ══════════ Pantalla del estudiante ══════════ */
export function guardarResumen(yoId, salaId, l) { return Store.saveArena('logros/m/' + yoId, escribir(salaId, l)).catch(() => {}); }
/* Espera lo que decida la página del docente. Devuelve { titulo, texto } o null */
export async function miPremio(yoId, salaId, ms = 45000) {
  for (const t = Date.now(); Date.now() - t < ms;) { try { const r = JSON.parse(await leer('/e')); if (r && r.id === salaId) { const m = r.l.find(x => x.id === yoId), p = m && premio(m.p); return p ? { p, texto: p.tu(m.v) } : null; } } catch (e) {} await dormir(2500); }
  return null;
}
export function verPremio({ p, texto }, personaje) {
  const c = el('div', 'premios uno'), t = el('article'), b = el('button', 'pr-sigue', 'CONTINUAR'); c.setAttribute('role', 'dialog'); c.setAttribute('aria-label', 'Tu reconocimiento'); b.type = 'button'; t.style.setProperty('--c', p.color);
  t.append(el('small', '', 'TU RECONOCIMIENTO'), el('span', 'pr-icono', p.cara), cara(personaje), el('h3', '', p.titulo), el('p', '', texto), b); c.append(t); document.body.append(c); b.focus();
  return new Promise(f => b.addEventListener('click', () => { c.remove(); f(); }));
}
