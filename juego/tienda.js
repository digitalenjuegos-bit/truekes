/* La tienda del mercado: solo en la sala en línea. Sin pantalla ni red (se prueba con node qa/tienda-test.mjs).
   Cerca de los 3 minutos, entre dos turnos, la batalla se detiene para todos a la vez y cada estudiante canjea monedas por ítems.
   Monedas = lo que lleva vendido + 2 por cada acierto. Gastarlas no le quita puntos del podio, y nada de esto toca la nota.
   Los ítems se usan en las batallas que siguen y se gastan: máximo dos por estudiante.
   Hay pocas unidades y las comparte cada equipo de tres (stock): cada unidad se reserva en sala/arena/<n>/t/<equipo>/<ítem>/<unidad>,
   y Firebase acepta solo a la primera persona. Los rivales tienen las mismas, así nadie pierde por el internet del otro equipo. */
export const SEGUNDOS = 20, MINUTO = 180, CUPO_ITEMS = 2, POR_ACIERTO = 2;
/* El orden viaja por la red (red.js): agregar solo al final */
export const ITEMS = [
  { id: 'deuda', nombre: 'Deuda a plazo', precio: 16, stock: 1, color: '#d8407a', desc: 'Deja una trampa: el rival la ve como un producto. Gana 2, pero en 5 segundos pierde todo y energía', eco: 'Endeudarse es fácil hoy; lo difícil llega cuando la deuda vence.' },
  { id: 'choque', nombre: 'Choque de oferta', precio: 24, stock: 1, color: '#ff8a1c', potente: true, desc: 'Llueven cajas: golpe muy fuerte a los rivales cercanos', eco: 'Un choque de oferta golpea a todo el mercado a la vez.' },
  { id: 'dron', nombre: 'Dron exportador', precio: 10, stock: 2, color: '#2fb8ff', desc: 'Vende al instante lo que llevas, a 3 puntos por producto', eco: 'Exportar abre un mercado más grande.' },
  { id: 'cosecha', nombre: 'Cosecha récord', precio: 12, stock: 1, color: '#f2b51c', desc: 'Aparecen a tu alrededor seis productos que valen doble', eco: 'Una buena cosecha aumenta la oferta.' },
  { id: 'seguro', nombre: 'Seguro total', precio: 10, stock: 2, color: '#5b7cff', desc: 'Energía completa y un escudo enorme', eco: 'Un seguro protege de pérdidas inesperadas.' },
  { id: 'turbo', nombre: 'Turbo productividad', precio: 14, stock: 1, color: '#25c97a', desc: '10 segundos más veloz, con lanzamientos rápidos y más fuertes', eco: 'Con más productividad se hace más en el mismo tiempo.' }
];
export const cual = id => ITEMS.findIndex(x => x.id === id);
export const monedas = (vendido, aciertos, gastado) => Math.max(0, Math.floor(vendido + aciertos * POR_ACIERTO - gastado));
/* ¿Puede llevárselo? '' = sí; si no, el motivo que se muestra. quedan = unidades que le quedan a su equipo */
export function motivo(it, tengo, comprados, quedan) {
  if (quedan <= 0) return 'Agotado'; if (Object.values(comprados).reduce((a, b) => a + b, 0) >= CUPO_ITEMS) return 'Ya llevas dos';
  return tengo < it.precio ? 'Te faltan ' + (it.precio - tengo) : '';
}
/* Turnos de la sala según el reloj común: n turnos iguales y, entre dos de ellos, la tienda (antes del turno `ks`) */
/* fin > 0: segundos del último turno, la batalla final. Los demás turnos se reparten lo que queda antes, con 30 s de batalla o más;
   si son muchas preguntas, las que no caben no salen: la nota va sobre lo respondido */
export function plan(dura, preguntas, lectura, con = true, batalla = 25, fin = 0) {
  if (fin > 0 && dura > fin + 60) {
    const arma = T => { const L = dura - fin - T, m = Math.max(1, Math.min(preguntas - 1, Math.floor(L / (lectura + 30))), Math.floor(L / (lectura + batalla))), c = L / m; return { n: m + 1, c, T, lee: Math.min(lectura, c - 15), ks: -1, final: true, fin: dura }; };
    const p = arma(SEGUNDOS); if (!con || p.n < 3 || dura - fin < 200) return arma(0); p.ks = Math.max(1, Math.min(p.n - 1, Math.round(MINUTO / p.c))); return p;
  }
  const arma = T => { const n = Math.max(preguntas, Math.floor((dura - T) / (lectura + batalla)), 1), c = (dura - T) / n; return { n, c, T, lee: Math.min(lectura, c - 15), ks: -1 }; };
  const p = arma(SEGUNDOS); if (!con || p.n < 2 || dura < 200) return arma(0); p.ks = Math.max(1, Math.min(p.n - 1, Math.round(MINUTO / p.c))); return p;
}
/* p.entra: segundos del comienzo para la llegada en helicóptero; la primera pregunta sale después, con su tiempo completo */
/* ya = «turno|segundo»: todos respondieron ese turno (desde 1) y su batalla empieza en ese segundo. Solo adelanta, nunca atrasa */
/* El docente sumó o quitó minutos: los turnos siguen midiendo lo mismo; cambia cuántos caben, y el último llega hasta el final */
/* Con batalla final, los minutos que se suman o se quitan van a ella; solo si quedaría en nada empieza antes */
export const inicioFinal = p => (p.n - 1) * p.c + (p.ks > 0 ? p.T : 0);
export const ajustar = (p, dura) => p.final ? { ...p, n: dura - inicioFinal(p) >= 40 ? p.n : Math.max(1, Math.floor((dura - 40 - p.T) / p.c) + 1), fin: dura } : ({ ...p, n: Math.max(1, Math.floor((dura - p.T) / p.c + 1e-6)), fin: dura });
export function momento(p, t, ya = '') {   /* t = segundos desde la salida */
  t = Math.max(0, t); if (p.entra > 0 && t < p.entra) return { k: 0, entrada: true, tienda: false, listos: false, batalla: false, falta: p.entra - t }; const ini = p.ks * p.c; if (p.ks > 0 && t >= ini) { if (t < ini + p.T) return { k: p.ks, tienda: true, batalla: false, falta: ini + p.T - t }; t -= p.T; }
  const k = Math.min(p.n - 1, Math.floor(t / p.c + 1e-9)), en = t - k * p.c, a = String(ya).split('|').map(Number), listos = a[0] === k + 1 && a[1] > 0, tope = p.lee + (k ? 0 : p.entra || 0), lee = listos ? Math.max(0, Math.min(tope, a[1] - k * p.c - (p.ks > 0 && k >= p.ks ? p.T : 0))) : tope;
  return { k, tienda: false, listos, batalla: en >= lee, falta: Math.max(0, en < lee ? lee - en : (p.fin && k === p.n - 1 ? p.fin - (p.ks > 0 && k >= p.ks ? p.T : 0) - k * p.c : p.c) - en) };
}
