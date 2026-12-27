/* Quién juega con quién en la sala. Sin pantalla ni red (se prueba con node qa/equipos-test.mjs).
   Cada arena tiene 2 equipos (lugares 0-1-2 y 3-4-5) o 4 (hasta el 11). Los lugares sin estudiante los ocupan personajes del juego.
   Hasta 3 estudiantes van juntos contra personajes del juego; de 4 a 6 se reparten entre los dos equipos; de 7 a 12 compiten
   cuatro equipos en la misma plaza; con más de 12 hay varias arenas,
   siempre parejas: entre el equipo con más estudiantes y el que menos tiene hay uno de diferencia como máximo.
   La página del docente reparte (una sola mano, sin choques) y lo escribe en sala/viva/eq = { <jid>: "arena|lugar|color|equipos" }.
   color: 0 = el de siempre; 1 a 5 = otro cabello o sombrero, para distinguir a quienes eligieron el mismo personaje. */
export const COLORES = 6, LUGARES = 12;
export const leerLugar = t => { const a = String(t || '').split('|').map(Number); const n = a[3] || 2; return (a.length === 3 || a.length === 4) && a.every(n => Number.isInteger(n) && n >= 0) && n <= 4 && a[1] < n * 3 ? { g: a[0], s: a[1], v: a[2], n } : null; };
const base = p => String(p || '').split('-')[0];
/* Al azar: cada partida mezcla la lista, para que no se repitan los mismos grupos. Quien ya tiene lugar no se mueve. Los que se desconectaron van al final, para que los presentes queden parejos */
const mezclar = (l, azar) => { const a = l.slice(); for (let i = a.length - 1; i > 0; i--) { const k = Math.floor(azar() * (i + 1)); [a[i], a[k]] = [a[k], a[i]]; } return a; };
export function repartir(jugadores, ya = {}, azar = Math.random) {
  const L = [], sale = {};   /* L: { g, s, v, tipo } de los que ya tienen lugar */
  const tipoDe = new Map(jugadores.map(j => [j.id, base(j.personaje)]));
  for (const id in ya) { const m = leerLugar(ya[id]); if (m) L.push({ ...m, tipo: tipoDe.get(id) || '' }); }
  const nuevos = mezclar(jugadores.filter(j => !leerLugar(ya[j.id])), azar).sort((a, b) => (a.activo === false) - (b.activo === false)), en = g => L.filter(x => x.g === g);
  const pon = (j, g, s, ne) => {
    const tipo = base(j.personaje), aqui = en(g).filter(x => x.tipo === tipo).map(x => x.v); let v = 0, mejor = 1e9;
    for (let c = 0; c < COLORES; c++) { const n = L.filter(x => x.tipo === tipo && x.v === c).length + (aqui.includes(c) ? 1000 : 0); if (n < mejor) { mejor = n; v = c; } }
    L.push({ g, s, v, n: ne, tipo }); sale[j.id] = g + '|' + s + '|' + v + (ne > 2 ? '|' + ne : '');
  };
  if (!L.length) {
    const n = nuevos.length, A = Math.ceil(n / LUGARES); let i = 0;
    for (let g = 0; g < A; g++) { const c = Math.floor(n / A) + (g < n % A ? 1 : 0), orden = n <= 3 ? [0, 1, 2] : n <= 6 ? [0, 3, 1, 4, 2, 5] : [0, 3, 6, 9, 1, 4, 7, 10, 2, 5, 8, 11]; for (let k = 0; k < c; k++) pon(nuevos[i++], g, orden[k], n > 6 ? 4 : 2); }
    return sale;
  }
  for (const j of nuevos) {   /* llegan tarde: ocupan el lugar de un personaje del juego */
    const gs = [...new Set(L.map(x => x.g))].sort((a, b) => a - b), cabe = q => en(q)[0].n * 3, g = gs.filter(q => en(q).length < cabe(q)).sort((a, b) => en(a).length - en(b).length)[0] ?? gs.at(-1) + 1;
    const uso = en(g).map(x => x.s); if (uso.length && en(g)[0].n > 2) { const C = [0, 1, 2, 3].map(e => [uso.filter(s => Math.floor(s / 3) === e).length, e]).sort((x, y) => x[0] - y[0] || x[1] - y[1])[0][1]; pon(j, g, [0, 1, 2].map(k => C * 3 + k).find(s => !uso.includes(s)), 4); continue; }
    const a = [0, 1, 2].filter(s => !uso.includes(s)), b = [3, 4, 5].filter(s => !uso.includes(s)); pon(j, g, a.length && (uso.length < 3 || a.length >= b.length) ? a[0] : b[0], 2);
  }
  return sale;
}
/* Equipo del primer lugar de todo el curso: el de mejor promedio de puntos entre sus estudiantes (así uno de dos compite parejo con uno de tres).
   Los personajes del juego no cuentan. Empate exacto: ganan los dos. Hace falta más de un equipo con estudiantes */
export function equipoGanador(jugadores, eq = {}) {
  const E = {}; jugadores.forEach(j => { const m = leerLugar(eq[j.id]); if (m) { const k = m.g + '/' + Math.floor(m.s / 3); (E[k] = E[k] || []).push(j); } });
  const L = Object.values(E).map(l => [l.reduce((n, j) => n + (Number(j.puntos) || 0), 0) / l.length, l]); if (L.length < 2) return null;
  const mejor = Math.max(...L.map(x => x[0])); if (!(mejor > 0)) return null; const gana = L.filter(x => mejor - x[0] < 1e-9).flatMap(x => x[1]);
  return { ids: gana.map(j => j.id), nombres: gana.map(j => j.nombre), puntos: Math.round(mejor) };
}
/* Azar que sale igual en todos los equipos a partir de un texto */
export function azarDe(txt) { let h = 2166136261; for (const c of String(txt)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return () => { h = h + 0x6D2B79F5 | 0; let t = Math.imul(h ^ h >>> 15, 1 | h); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
/* Los seis (o doce) de una arena vistos por quien está en el lugar `yo`: primero él, luego su equipo y al final los rivales.
   gente: { lugar: { tipo, nombre, v } } · tipos: claves de los personajes · semilla: igual para toda la arena */
export function alinear(yo, gente, tipos, semilla, equipos = 2) {
  const azar = azarDe(semilla), hay = Object.values(gente).map(q => q.tipo), libres = tipos.filter(t => !hay.includes(t)), todos = tipos.slice(), T = Array.from({ length: equipos * 3 }, (_, i) => i), de = s => Math.floor(s / 3), mi = de(yo), puesto = {};
  for (const s of T) if (!gente[s]) { const hayL = libres.length > 0; if (!hayL && !todos.length) todos.push(...tipos); const l = hayL ? libres : todos; puesto[s] = { tipo: l.splice(Math.floor(azar() * l.length), 1)[0], nombre: '', v: hayL ? 0 : 1 + s % (COLORES - 1) }; }
  /* rivales: el equipo 0 ocupa el número del mío y los demás conservan el suyo, igual que en red.js */
  const orden = [yo, ...T.filter(s => s !== yo && de(s) === mi), ...Array.from({ length: equipos - 1 }, (_, i) => i + 1).flatMap(l => T.filter(s => de(s) === (l === mi ? 0 : l)))];
  return orden.map(s => ({ s, gente: !!gente[s], ...(gente[s] || puesto[s]) }));
}
