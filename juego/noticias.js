/* Noticias del mercado: 2 o 3 por partida, solo en la sala. Salen a la mitad de una batalla y duran unos 40 s, a la vez y con el mismo efecto
   para todos: las decide el reloj común y la sala, así que no viaja nada por la red. Cambian lo que vale vender; nunca los aciertos.
   k = productos (región × 3 + lugar en su lista) · por: lo que multiplica (0 = el precio cae: vale 1, venga de donde venga). */
export const NOTICIAS = [
  { id: 'sequia', titulo: 'Sequía en la Sierra', causa: 'Se cosecha menos y baja la oferta.', k: [3, 4, 5], por: 2 },
  { id: 'lluvias', titulo: 'Lluvias en la Costa', causa: 'Se dañan los cultivos y baja la oferta.', k: [0, 1], por: 2 },
  { id: 'veda', titulo: 'Veda del atún', causa: 'Se pesca menos y baja la oferta.', k: [10], por: 3 },
  { id: 'camino', titulo: 'Derrumbe en la vía a la Amazonía', causa: 'Llega menos producto y baja la oferta.', k: [6, 7, 8], por: 2 },
  { id: 'rosas', titulo: 'Se acerca San Valentín', causa: 'Más gente quiere rosas: sube la demanda.', k: [3], por: 3 },
  { id: 'cacao', titulo: 'El chocolate ecuatoriano está de moda', causa: 'Más gente lo prefiere: sube la demanda.', k: [1], por: 3 },
  { id: 'feriado', titulo: 'Feriado largo en Galápagos', causa: 'Llegan más turistas: sube la demanda.', k: [9, 11], por: 2 },
  { id: 'sustituto', titulo: 'El arroz se encareció', causa: 'La gente compra su sustituto: sube la demanda.', k: [4], por: 3 },
  { id: 'cosecha', titulo: 'Gran cosecha en la Costa', causa: 'Hay mucho producto: sube la oferta.', k: [0, 1, 2], por: 0 },
  { id: 'subsidio', titulo: 'Subsidio a los agricultores de la Sierra', causa: 'Producir cuesta menos: sube la oferta.', k: [3, 4, 5], por: 0 }
];
const DURA = 40, MARGEN = 45;
/* p = plan de turnos de la sala; azar = el de la sala (igual en todos los equipos). Devuelve { turno: noticia } */
export function programa(p, azar) {
  const largo = p.c - p.lee, prog = {}; if (largo < 24) return prog;   /* batallas muy cortas: no daría tiempo de aprovecharla */
  const sirven = []; for (let k = 1; k < p.n - 1; k++) sirven.push(k); const cuantas = Math.min(3, Math.ceil(sirven.length / 2)); if (!cuantas) return prog;
  const saca = l => l.splice(Math.floor(azar() * l.length), 1)[0], suben = NOTICIAS.filter(n => n.por), bajan = NOTICIAS.filter(n => !n.por), region = n => Math.floor(n.k[0] / 3), usadas = [];
  for (let i = 0; i < cuantas; i++) {
    const l = (cuantas === 3 && i === 1 ? bajan : suben).filter(n => !usadas.some(u => u.id === n.id || region(u) === region(n))), n = saca(l); usadas.push(n);   /* con tres, la de en medio es una caída de precio */
    prog[sirven[Math.min(sirven.length - 1, Math.floor((i + 0.5) * sirven.length / cuantas))]] = n;
  }
  return prog;
}
/* T = turno del reloj común. Lo que queda de la noticia en segundos, o 0 */
export function quedaNoticia(T, p) {
  if (!T || !T.batalla || T.tienda || T.entrada) return 0; const ini = Math.min(MARGEN, p.c - p.lee - 3), fin = Math.max(3, ini - DURA); return T.falta <= ini && T.falta > fin ? T.falta - fin : 0;
}
