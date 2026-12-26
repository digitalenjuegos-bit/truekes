/* Quién juega con quién en la sala. Sin pantalla ni red (se prueba con node qa/equipos-test.mjs).
   Cada arena tiene 6 lugares: 0-1-2 un equipo, 3-4-5 el otro. Los lugares sin estudiante los ocupan personajes del juego.
   Hasta 3 estudiantes van juntos contra personajes del juego; de 4 a 6 se reparten entre los dos equipos; con más de 6 hay varias arenas.
   La página del docente reparte (una sola mano, sin choques) y lo escribe en sala/viva/eq = { <jid>: "arena|lugar|color" }.
   color: 0 = el de siempre; 1 a 5 = otro cabello o sombrero, para distinguir a quienes eligieron el mismo personaje. */
export const COLORES = 6, LUGARES = 6;
export const leerLugar = t => { const a = String(t || '').split('|').map(Number); return a.length === 3 && a.every(n => Number.isInteger(n) && n >= 0) && a[1] < LUGARES ? { g: a[0], s: a[1], v: a[2] } : null; };
const base = p => String(p || '').split('-')[0];
export function repartir(jugadores, ya = {}) {
  const L = [], sale = {};   /* L: { g, s, v, tipo } de los que ya tienen lugar */
  const tipoDe = new Map(jugadores.map(j => [j.id, base(j.personaje)]));
  for (const id in ya) { const m = leerLugar(ya[id]); if (m) L.push({ ...m, tipo: tipoDe.get(id) || '' }); }
  const nuevos = jugadores.filter(j => !leerLugar(ya[j.id])), en = g => L.filter(x => x.g === g);
  const pon = (j, g, s) => {
    const tipo = base(j.personaje), aqui = en(g).filter(x => x.tipo === tipo).map(x => x.v); let v = 0, mejor = 1e9;
    for (let c = 0; c < COLORES; c++) { const n = L.filter(x => x.tipo === tipo && x.v === c).length + (aqui.includes(c) ? 1000 : 0); if (n < mejor) { mejor = n; v = c; } }
    L.push({ g, s, v, tipo }); sale[j.id] = g + '|' + s + '|' + v;
  };
  if (!L.length) {
    const n = nuevos.length, A = Math.ceil(n / LUGARES); let i = 0;
    for (let g = 0; g < A; g++) { const c = Math.floor(n / A) + (g < n % A ? 1 : 0), orden = c <= 3 ? [0, 1, 2] : [0, 3, 1, 4, 2, 5]; for (let k = 0; k < c; k++) pon(nuevos[i++], g, orden[k]); }
    return sale;
  }
  for (const j of nuevos) {   /* llegan tarde: ocupan el lugar de un personaje del juego */
    const gs = [...new Set(L.map(x => x.g))].sort((a, b) => a - b), g = gs.filter(q => en(q).length < LUGARES).sort((a, b) => en(a).length - en(b).length)[0] ?? gs.at(-1) + 1;
    const uso = en(g).map(x => x.s), a = [0, 1, 2].filter(s => !uso.includes(s)), b = [3, 4, 5].filter(s => !uso.includes(s)); pon(j, g, a.length && (uso.length < 3 || a.length >= b.length) ? a[0] : b[0]);
  }
  return sale;
}
/* Azar que sale igual en todos los equipos a partir de un texto */
export function azarDe(txt) { let h = 2166136261; for (const c of String(txt)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return () => { h = h + 0x6D2B79F5 | 0; let t = Math.imul(h ^ h >>> 15, 1 | h); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
/* Los seis de una arena vistos por quien está en el lugar `yo`: primero él, luego su equipo y al final los rivales.
   gente: { lugar: { tipo, nombre, v } } · tipos: claves de los personajes · semilla: igual para toda la arena */
export function alinear(yo, gente, tipos, semilla) {
  const azar = azarDe(semilla), hay = Object.values(gente).map(q => q.tipo), libres = tipos.filter(t => !hay.includes(t)), todos = tipos.slice(), eq = yo < 3 ? 0 : 1, puesto = {};
  for (let s = 0; s < LUGARES; s++) if (!gente[s]) { const l = libres.length ? libres : todos; puesto[s] = { tipo: l.splice(Math.floor(azar() * l.length), 1)[0], nombre: '', v: 0 }; }
  const orden = [yo, ...[0, 1, 2, 3, 4, 5].filter(s => s !== yo && (s < 3 ? 0 : 1) === eq), ...[0, 1, 2, 3, 4, 5].filter(s => (s < 3 ? 0 : 1) !== eq)];
  return orden.map(s => ({ s, gente: !!gente[s], ...(gente[s] || puesto[s]) }));
}
