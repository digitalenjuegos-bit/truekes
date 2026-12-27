/* Mensajes del equipo (💬) y reparto de regiones: solo en la sala y solo entre estudiantes del mismo equipo, durante toda la partida.
   Cada región la aparta una sola persona; el resto la ve ocupada y no puede elegirla. Es opcional. No hay texto libre: por la red viajan números, así que
   nadie puede escribir insultos, respuestas ni datos personales. No toca puntos ni notas.
   Datos: sala/arena/<n>/t/<equipo>/c/<lugar> = "sala|región|nº de mensaje|mensaje" (se pisa; se borra con la sala).
   Va dentro de la rama de la tienda para usar una sola conexión por estudiante. */
export const MENSAJES = [
  ['🗺️', 'Repartámonos las regiones'], ['🤝', 'Vamos juntos'], ['⭕', 'Ayuden en el círculo'], ['📦', 'Vendamos más'],
  ['🛡️', 'Cuidemos nuestra vida'], ['🛒', 'Elijamos ítems distintos'], ['👍', 'De acuerdo'], ['👏', '¡Bien hecho, equipo!'],
  ['🆘', 'Vengan a ayudarme', true], ['✅', 'Aquí ya terminamos', true]   /* true: agrega la región donde está quien escribe */
];
export const TOPE = 3, CADA = 20000, ENTRE = 1200;   /* hasta 3 mensajes cada 20 s, y ms entre uno y otro */
export const escribirPlan = p => [p.sala, p.region, p.n, p.msj].join('|');
export function leerPlan(txt, sala) {
  const a = String(txt == null ? '' : txt).split('|'); if (a.length !== 4 || a[0] !== String(sala)) return null; const [r, n, m] = a.slice(1).map(Number);
  if (![r, n, m].every(Number.isInteger) || r < -1 || r > 3 || n < 0 || m < -1 || m >= MENSAJES.length) return null; return { region: r, n, msj: m };
}
let nombres = {};
const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };

/* mundos: [{ nombre, color }]; guardar(ruta, txt) y oir(ruta, f): de base/store.js; st: donde se recuerda lo mío */
export function crearPlan({ mundos, guardar, oir, st, recordar, sonido = () => {}, hechas = () => ({}), donde = () => -1, alCambiar = () => {} }) {
  const boton = el('button', 'tk-planb'), hoja = el('div', 'tk-plan'), voces = el('div', 'tk-voces'); boton.type = 'button'; boton.append(el('i', null, '💬'), el('span', null, 'EQUIPO')); boton.setAttribute('aria-label', 'Mensajes del equipo'); boton.title = 'Mensajes del equipo (T)'; boton.setAttribute('aria-expanded', 'false');
  hoja.setAttribute('role', 'dialog'); hoja.setAttribute('aria-label', 'Mensajes del equipo'); voces.setAttribute('aria-live', 'polite'); boton.hidden = hoja.hidden = true; document.getElementById('juego').append(voces, hoja, boton);
  let ctx = null, dejar = null, otros = {}, oidos = {}, envios = [], cuando = 0; const lleno = () => (envios = envios.filter(t => performance.now() - t < CADA)).length >= TOPE;
  const mio = () => { if (!st.plan || st.plan.sala !== ctx.sala) st.plan = { sala: ctx.sala, region: -1, n: 0, msj: -1 }; return st.plan; }, nombre = s => ctx.nombres[s] || 'Compañero';
  const dueno = r => (ctx ? Object.keys(ctx.nombres).find(s => otros[s] && otros[s].region === r) : undefined), lugar = r => (r === 3 ? '' : 'la ') + mundos[r].nombre;
  const frase = (k, s) => MENSAJES[k].slice(0, 2).join(' ') + (MENSAJES[k][2] && donde(s) >= 0 ? ' (' + mundos[donde(s)].nombre + ')' : '');
  const abrir = si => { hoja.hidden = !si; boton.setAttribute('aria-expanded', String(!!si)); if (si) { voces.replaceChildren(); pinta(); } };
  const manda = () => { recordar(); guardar(ctx.base + '/c/' + ctx.yo, escribirPlan(mio())).catch(() => {}); };
  function voz(quien, texto) { const v = el('p'); v.append(el('b', null, quien + ': '), texto); voces.append(v); while (voces.children.length > 3) voces.firstChild.remove(); setTimeout(() => v.remove(), 6000); }
  function region(r) { if (!ctx || hechas()[r] || dueno(r) !== undefined) return; const p = mio(), va = p.region !== r; p.region = va ? r : -1; manda(); sonido(); alCambiar(); abrir(false); voz('Tú', va ? 'Voy a ' + lugar(r) : 'Dejo libre ' + lugar(r)); }
  function mensaje(i) { const t = performance.now(); if (!ctx || lleno() || t - (envios.at(-1) || -1e9) < ENTRE) return; envios.push(t); const p = mio(); p.n++; p.msj = i; manda(); sonido(); abrir(false); voz('Tú', frase(i, ctx.yo)); }
  function pinta() {
    if (hoja.hidden || !ctx) return; const foco = document.activeElement && hoja.contains(document.activeElement) ? document.activeElement.dataset.k : '', x = el('button', 'x', '✕'), g = el('div', 'zonas'), m = el('div', 'msjs'); x.type = 'button'; x.dataset.k = 'x'; x.setAttribute('aria-label', 'Cerrar'); x.addEventListener('click', () => { abrir(false); boton.focus({ preventScroll: true }); });
    mundos.forEach((w, r) => { const b = el('button'); b.type = 'button'; b.dataset.k = 'r' + r; b.style.setProperty('--c', w.color); b.setAttribute('aria-pressed', String(mio().region === r)); const q = dueno(r), ya = !!hechas()[r]; b.disabled = ya || q !== undefined; b.classList.toggle('lista', ya); b.append(el('b', null, w.nombre), el('small', null, ya ? '✓ Misión completa' : q !== undefined ? 'Ocupada: va ' + nombre(q) : mio().region === r ? 'Vas tú' : 'Libre')); b.addEventListener('click', () => region(r)); g.append(b); });
    const ll = lleno(); clearTimeout(cuando); if (ll) cuando = setTimeout(pinta, CADA - (performance.now() - envios[0]) + 60);
    MENSAJES.forEach(([i, t], k) => { const b = el('button'); b.type = 'button'; b.dataset.k = 'm' + k; b.disabled = ll; b.append(el('i', null, i), t); b.addEventListener('click', () => mensaje(k)); m.append(b); });
    hoja.replaceChildren(x, ...(ctx.final ? [] : [el('h3', null, 'Aparta una región: una por persona'), g]), el('h3', null, ll ? 'Espera unos segundos para enviar más' : 'Mensajes para tu equipo'), m, el('p', null, 'Es opcional. Solo lo ve tu equipo.')); if (foco) { const f = hoja.querySelector('[data-k="' + foco + '"]'); if (f) f.focus({ preventScroll: true }); }
  }
  boton.addEventListener('click', () => { abrir(hoja.hidden); if (hoja.hidden) boton.blur(); });
  /* Dos apartaron la misma a la vez: se queda quien tiene el lugar menor en el equipo. Y una región completa queda libre */
  function revisa() { if (!ctx || mio().region < 0) return; const r = mio().region, q = dueno(r); if (hechas()[r]) mio().region = -1; else if (q !== undefined && Number(q) < ctx.yo) { mio().region = -1; voz(nombre(q), 'Ya aparté ' + lugar(r) + '. Elige otra'); } else return; manda(); alCambiar(); pinta(); }
  function llega(s, txt, primera) {
    if (!ctx || !(s in ctx.nombres)) return; const d = leerPlan(txt, ctx.sala); if (!d) return; const a = otros[s], visto = oidos[s] ?? (primera ? d.n : 0); otros[s] = d;
    if (d.n > visto && d.msj >= 0) voz(nombre(s), frase(d.msj, Number(s))); else if (a && d.region >= 0 && d.region !== a.region || !a && !primera && d.region >= 0) voz(nombre(s), 'Voy a ' + lugar(d.region)); oidos[s] = Math.max(visto, d.n); revisa(); alCambiar(); pinta();
  }
  /* c = { sala, base, yo, nombres: { lugar: nombre }, tienda, final } mientras se puede usar; null para quitarlo */
  function pausa(c) {
    const k = c ? c.sala + c.base + c.yo + (c.tienda ? 't' : 'p') : ''; if (k === (ctx ? ctx.k : '')) { if (ctx) { ctx.nombres = c.nombres; if (ctx.final !== c.final) { ctx.final = c.final; pinta(); } } return; }
    if (dejar) { dejar(); dejar = null; } abrir(false); if (ctx && c && (ctx.sala !== c.sala || ctx.base !== c.base)) { otros = {}; oidos = {}; } if (!c) { voces.replaceChildren(); boton.hidden = true; ctx = null; return; }
    ctx = { ...c, k }; boton.hidden = false; if (!c.tienda) dejar = oir(c.base + '/c', (r, d) => camino('/c' + (r === '/' ? '' : r), d));
  }
  /* Lo que llega por la conexión: la propia, o la de la tienda cuando está abierta */
  function camino(r, d) { if (r === '/') { if (d && d.c) camino('/c', d.c); return; } if (r === '/c') { if (d && typeof d === 'object') Object.entries(d).forEach(([s, t]) => llega(s, t, !(s in oidos))); return; } const m = /^\/c\/(\d+)$/.exec(r); if (m) llega(m[1], d, false); }
  return { pausa, camino, revisa, abrir: () => { if (ctx) boton.click(); }, cerrar: () => abrir(false), dueno: r => { const q = dueno(r); return q === undefined ? '' : nombre(q); }, en: r => { const n = []; if (st.plan && st.plan.region === r) n.push('tú'); Object.entries(otros).forEach(([s, d]) => { if (d.region === r && nombres[s]) n.push(nombres[s]); }); return n; }, recuerda: n => { nombres = n; } };
}
