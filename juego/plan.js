/* Plan de equipo y mensajes rápidos: solo en la sala, solo entre estudiantes del mismo equipo y solo en las pausas
   (después de responder y con la tienda abierta). Es opcional. No hay texto libre: por la red viajan números, así que
   nadie puede escribir insultos, respuestas ni datos personales. No toca puntos ni notas.
   Datos: sala/arena/<n>/t/<equipo>/c/<lugar> = "sala|región|nº de mensaje|mensaje" (se pisa; se borra con la sala).
   Va dentro de la rama de la tienda para usar una sola conexión por estudiante. */
export const MENSAJES = [
  ['🗺️', 'Repartámonos las regiones'], ['🤝', 'Vamos juntos'], ['⭕', 'Ayuden en el círculo'], ['📦', 'Vendamos más'],
  ['🛡️', 'Cuidemos nuestra vida'], ['🛒', 'Elijamos ítems distintos'], ['👍', 'De acuerdo'], ['👏', '¡Bien hecho, equipo!']
];
export const TOPE = 3, ENTRE = 1200;   /* mensajes por pausa y ms entre uno y otro */
export const escribirPlan = p => [p.sala, p.region, p.n, p.msj].join('|');
export function leerPlan(txt, sala) {
  const a = String(txt == null ? '' : txt).split('|'); if (a.length !== 4 || a[0] !== String(sala)) return null; const [r, n, m] = a.slice(1).map(Number);
  if (![r, n, m].every(Number.isInteger) || r < -1 || r > 3 || n < 0 || m < -1 || m >= MENSAJES.length) return null; return { region: r, n, msj: m };
}
let nombres = {};
const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };

/* mundos: [{ nombre, color }]; guardar(ruta, txt) y oir(ruta, f): de base/store.js; st: donde se recuerda lo mío */
export function crearPlan({ mundos, guardar, oir, st, recordar, sonido = () => {} }) {
  const boton = el('button', 'tk-planb'), hoja = el('div', 'tk-plan'), voces = el('div', 'tk-voces'); boton.type = 'button'; boton.append(el('i', null, '👥'), el('span', null, 'PLAN DE EQUIPO')); boton.setAttribute('aria-expanded', 'false');
  hoja.setAttribute('role', 'dialog'); hoja.setAttribute('aria-label', 'Plan de equipo'); voces.setAttribute('aria-live', 'polite'); boton.hidden = hoja.hidden = true; document.getElementById('juego').append(voces, hoja, boton);
  let ctx = null, dejar = null, otros = {}, oidos = {}, enviados = 0, ultimo = 0;
  const mio = () => { if (!st.plan || st.plan.sala !== ctx.sala) st.plan = { sala: ctx.sala, region: -1, n: 0, msj: -1 }; return st.plan; }, nombre = s => ctx.nombres[s] || 'Compañero';
  const quienes = r => (ctx ? [...(mio().region === r ? ['Tú'] : []), ...Object.keys(ctx.nombres).filter(s => otros[s] && otros[s].region === r).map(nombre)] : []);
  const abrir = si => { hoja.hidden = !si; boton.setAttribute('aria-expanded', String(!!si)); if (si) { voces.replaceChildren(); pinta(); } };
  const manda = () => { recordar(); guardar(ctx.base + '/c/' + ctx.yo, escribirPlan(mio())).catch(() => {}); };
  function voz(quien, texto) { const v = el('p'); v.append(el('b', null, quien + ': '), texto); voces.append(v); while (voces.children.length > 3) voces.firstChild.remove(); setTimeout(() => v.remove(), 6000); }
  function region(r) { if (!ctx) return; const p = mio(); p.region = p.region === r ? -1 : r; manda(); sonido(); pinta(); }
  function mensaje(i) { const t = performance.now(); if (!ctx || enviados >= TOPE || t - ultimo < ENTRE) return; ultimo = t; enviados++; const p = mio(); p.n++; p.msj = i; manda(); sonido(); abrir(false); voz('Tú', MENSAJES[i].join(' ')); }
  function pinta() {
    if (hoja.hidden || !ctx) return; const foco = document.activeElement && hoja.contains(document.activeElement) ? document.activeElement.dataset.k : '', x = el('button', 'x', '✕'), g = el('div', 'zonas'), m = el('div', 'msjs'); x.type = 'button'; x.dataset.k = 'x'; x.setAttribute('aria-label', 'Cerrar'); x.addEventListener('click', () => { abrir(false); boton.focus({ preventScroll: true }); });
    mundos.forEach((w, r) => { const b = el('button'); b.type = 'button'; b.dataset.k = 'r' + r; b.style.setProperty('--c', w.color); b.setAttribute('aria-pressed', String(mio().region === r)); const q = quienes(r); b.append(el('b', null, w.nombre), el('small', null, q.length ? q.join(', ') : 'Nadie aún')); b.addEventListener('click', () => region(r)); g.append(b); });
    MENSAJES.forEach(([i, t], k) => { const b = el('button'); b.type = 'button'; b.dataset.k = 'm' + k; b.disabled = enviados >= TOPE; b.append(el('i', null, i), t); b.addEventListener('click', () => mensaje(k)); m.append(b); });
    hoja.replaceChildren(x, el('h3', null, '¿A qué región vas?'), g, el('h3', null, enviados >= TOPE ? 'Ya enviaste ' + TOPE + ' mensajes en esta pausa' : 'Mensajes para tu equipo'), m, el('p', null, 'Es opcional. Solo lo ve tu equipo.')); if (foco) { const f = hoja.querySelector('[data-k="' + foco + '"]'); if (f) f.focus({ preventScroll: true }); }
  }
  boton.addEventListener('click', () => abrir(hoja.hidden));
  function llega(s, txt, primera) {
    if (!ctx || !(s in ctx.nombres)) return; const d = leerPlan(txt, ctx.sala); if (!d) return; const a = otros[s], visto = oidos[s] ?? (primera ? d.n : 0); otros[s] = d;
    if (d.n > visto && d.msj >= 0) voz(nombre(s), MENSAJES[d.msj].join(' ')); else if (a && d.region >= 0 && d.region !== a.region || !a && !primera && d.region >= 0) voz(nombre(s), 'Voy a ' + (d.region === 3 ? '' : 'la ') + mundos[d.region].nombre); oidos[s] = Math.max(visto, d.n); pinta();
  }
  /* c = { sala, base, yo, nombres: { lugar: nombre }, tienda } en una pausa; null al terminar */
  function pausa(c) {
    const k = c ? c.sala + c.base + c.yo + (c.tienda ? 't' : 'p') : ''; if (k === (ctx ? ctx.k : '')) { if (ctx) ctx.nombres = c.nombres; return; }
    if (dejar) { dejar(); dejar = null; } abrir(false); voces.replaceChildren(); if (ctx && c && (ctx.sala !== c.sala || ctx.base !== c.base)) { otros = {}; oidos = {}; } if (!c) { boton.hidden = true; ctx = null; return; }
    ctx = { ...c, k }; enviados = 0; boton.hidden = false; if (!c.tienda) dejar = oir(c.base + '/c', (r, d) => camino('/c' + (r === '/' ? '' : r), d));
  }
  /* Lo que llega por la conexión: la propia, o la de la tienda cuando está abierta */
  function camino(r, d) { if (r === '/') { if (d && d.c) camino('/c', d.c); return; } if (r === '/c') { if (d && typeof d === 'object') Object.entries(d).forEach(([s, t]) => llega(s, t, !(s in oidos))); return; } const m = /^\/c\/(\d+)$/.exec(r); if (m) llega(m[1], d, false); }
  return { pausa, camino, en: r => { const n = []; if (st.plan && st.plan.region === r) n.push('tú'); Object.entries(otros).forEach(([s, d]) => { if (d.region === r && nombres[s]) n.push(nombres[s]); }); return n; }, recuerda: n => { nombres = n; } };
}
