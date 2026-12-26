/* El puesto que crece y la racha de aciertos. Sin pantalla (se prueba con node qa/crece-test.mjs).
   El puesto avanza sobre todo con aciertos (10 cada uno); lo vendido suma poco y con tope por ronda, para que la pregunta siga
   siendo la llave. Empieza de cero en cada partida. Nada de esto toca la nota. */
export const PUESTOS = [
  { nombre: 'Carreta', mejora: '' },
  { nombre: 'Quiosco', mejora: 'Caminas más rápido' },
  { nombre: 'Tienda', mejora: 'Tus lanzamientos se reponen antes' },
  { nombre: 'Gran almacén', mejora: 'Llevas 4 productos a la vez' }
];
const PASOS = [0, 0.18, 0.4, 0.62], POR_RONDA = 4;
/* rondas = ya jugadas (con la actual); total = preguntas o turnos de la partida */
export const avance = (bien, vendido, rondas) => bien * 10 + Math.min(Math.max(0, vendido) / 4, rondas * POR_RONDA);
export const metaDe = (n, total) => Math.round(PASOS[n] * Math.max(1, total) * (10 + POR_RONDA));
export function nivelDe(av, total) { let n = 0; while (n < 3 && av >= metaDe(n + 1, total)) n++; return n; }
/* 0 a 1: cuánto lleva hacia el puesto siguiente */
export const parte = (av, n, total) => (n >= 3 ? 1 : Math.max(0, Math.min(1, (av - metaDe(n, total)) / (metaDe(n + 1, total) - metaDe(n, total)))));
/* Puntos (y monedas) adicionales por el acierto número `racha` seguido: 0, 1, 2, 3, 3… */
export const premioRacha = racha => Math.max(0, Math.min(4, racha) - 1);
