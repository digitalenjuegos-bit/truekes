/* ══════════════════════════════════════════════════════════════════════════
   Configuración del juego. Es el ÚNICO archivo de la base que cambia de un
   juego a otro (además del juego en sí).

   Datos en Firebase (rama kart_economia, la única con reglas abiertas):
   · Compartidos por todos los juegos: bancos/, nominas/, nominas_activo,
     docente/claveHash  → un banco Aiken, una nómina y una clave sirven para todos.
   · Propios de cada juego: juegos/<JUEGO.id>/{notas, ajustes, activa, curso_activo}
   ══════════════════════════════════════════════════════════════════════════ */

import { repartir, equipoGanador } from '../juego/equipos.js';
import { plan, inicioFinal } from '../juego/tienda.js';
const PERSONAJES = ['kora', 'tasa', 'arancel', 'infla', 'lia', 'oferto', 'nilo', 'mona', 'chispa', 'eco'];
export const JUEGO = {
  id: 'truekes',                        /* minúsculas y guiones; nunca cambiarlo con notas guardadas */
  titulo: 'Truekes',
  subtitulo: 'Economía IB',
  rankingMax: 10,
  maxPreguntas: 20,
  palabraJugador: 'comerciante',
  palabraJugadores: 'comerciantes',
  tareas: true,
  /* Sala en línea (base/sala.js): puntos = lo que vendió cada estudiante. La partida dura lo mismo para todos y termina con el reloj en cero */
  sala: { orden: 'puntos', reloj: 'si', adelanto: 7000, rotulo: 'Vas', valor: j => j.puntos + (j.puntos === 1 ? ' punto' : ' puntos'), detalle: j => j.puntos + (j.puntos === 1 ? ' punto' : ' puntos'),
    premio: equipoGanador,   /* 1 punto extra en la nota para todo el equipo del primer lugar */
    equipos: repartir,   /* equipos de tres: juntan a los estudiantes y el juego completa los lugares libres */
    regla: 'La pregunta y la batalla salen a la vez para todos. Juegan en equipos de tres; los lugares libres los ocupan personajes del juego. Con 7 o más estudiantes compiten cuatro equipos en la misma plaza; un curso de 22 a 25 usa dos o tres plazas a la vez. Cada estudiante cumple cuatro misiones, una por región, y luego cuatro expertas. Terminarlas rápido da más puntos. El equipo con mejor promedio de puntos queda en primer lugar y cada integrante gana 1 punto extra en su nota, sin pasar de 10. Los aciertos y las misiones expertas dan más vida al equipo para la batalla final: gana el último equipo con vida, o el que más conserva al acabarse el tiempo. El podio se ordena por puntos. Lo que vendes fuera de su región vale doble. Cerca de los 3 minutos abre la tienda de ítems, 20 segundos para todos. La partida termina con la batalla final y el escape: la nota sale de los aciertos entre las preguntas que le aparecieron a cada estudiante; la que deja pasar cuenta como error.',
    /* Al abrir la sala: minutos de la partida y tope de la batalla final, que empieza 3 minutos antes del final previsto (2 en partidas cortas) */
    tiempos: { campos: [
      { clave: 'min', etiqueta: '3 · Duración de la partida', opciones: [8, 10, 12, 15, 18, 20, 25, 30].map(m => [m, m + ' minutos']), defecto: 15 },
      { clave: 'tope', etiqueta: '4 · Si la batalla final no se decide', opciones: [[0, 'Termina a la hora prevista'], [1, 'Hasta 1 minuto más'], [2, 'Hasta 2 minutos más'], [3, 'Hasta 3 minutos más'], [5, 'Hasta 5 minutos más']], defecto: 1 }],
      calcular(v, a, preguntas) {
        const final = (v.min < 10 ? 120 : 180) + v.tope * 60, dura = (v.min + v.tope) * 60, p = plan(dura, preguntas, Number(a.lectura) || 15, a.tienda !== 'no', Number(a.batalla) || 60, final), s = Math.round(p.c - p.lee), quedan = Math.max(0, preguntas - p.n), i = Math.round(inicioFinal(p) / 60);
        return { dura, final, texto: 'La batalla final empieza en el minuto ' + i + ' y la partida se cierra, como máximo, en el minuto ' + (v.min + v.tope) + '. Con ' + preguntas + ' preguntas hay unos ' + s + ' segundos de batalla entre una y otra.' + (quedan ? ' No caben todas: ' + (quedan === 1 ? 'la última no saldrá' : 'las últimas ' + quedan + ' no saldrán') + '. No cuentan para la nota.' : '') + (s < 45 ? ' Para más tiempo entre preguntas, usa menos preguntas o más minutos.' : '') };
      } },
    /* Cada pregunta es un turno: leer y responder, y luego batalla (1 minuto si el docente no lo cambia). Al menos 40 s por turno */
    duracion: (ajustes, preguntas) => { const a = ajustes || {}, min = Number(a.reloj); return min ? Math.max(min * 60, preguntas * 40) : Math.max(240, Math.min(1800, preguntas * ((Number(a.lectura) || 15) + (Number(a.batalla) || 60)) + (a.tienda === 'no' ? 0 : 20))); },
    /* Cada estudiante manda en dx el turno que ya respondió (desde 1) y en dy en qué segundo. Si respondieron todos, la batalla
       empieza 10 s después de la última respuesta: tiempo para leer la explicación. Mínimo 5 s para que el aviso llegue a todos */
    listos: (js, s) => { const k = js.length ? js[0].dx : 0; return k > 0 && js.every(j => j.dx === k) ? k + '|' + Math.max(Math.max(...js.map(j => j.dy)) + 10, s + 5).toFixed(1) : ''; },
    podio: { dir: 'juego/podio/', figuras: PERSONAJES.concat(...[1, 2, 3, 4, 5].map(c => PERSONAJES.map(p => p + '-' + c))),   /* «kora-2»: Kora con otro color */
      nombres: { kora: 'Kora', tasa: 'Tasa', arancel: 'Don Arancel', infla: 'Infla', lia: 'Lía Demanda', oferto: 'Oferto', nilo: 'Nilo Ahorro', mona: 'Mona Polio', chispa: 'Chispa', eco: 'Eco' } } },
  metricas: [
    { clave: 'respuesta', etiqueta: 'Tiempo de respuesta', formato: 'tiempo', orden: 'asc' },   /* solo de los aciertos; nunca toca la nota */
    { clave: 'ventas', etiqueta: 'Ventas propias', formato: 'numero', orden: 'desc' }
  ],
  ajustesExtra: [
    { clave: 'velocidad', etiqueta: 'Velocidad de respuesta en el ranking (no afecta la nota)', opciones: [['60', 'Cuenta, máximo 60 s por pregunta'], ['90', 'Cuenta, máximo 90 s por pregunta'], ['120', 'Cuenta, máximo 2 min por pregunta'], ['180', 'Cuenta, máximo 3 min por pregunta'], ['no', 'No cuenta']], defecto: '90' },
    { clave: 'reloj', etiqueta: 'Duración en tareas y fuera de la sala; en la sala se elige al abrirla (el juego termina con el reloj en cero; las preguntas que falten se responden al final)', opciones: [['auto', 'Automática: según las preguntas y el tiempo de batalla, hasta 30 minutos'], ['5', '5 minutos'], ['8', '8 minutos'], ['10', '10 minutos'], ['12', '12 minutos'], ['15', '15 minutos'], ['20', '20 minutos']], defecto: 'auto' },
    { clave: 'lectura', etiqueta: 'En la sala: tiempo máximo por pregunta, desde que aparece hasta que empieza la batalla (si todos responden antes, empieza 10 s después de la última respuesta). La que no se alcance a responder queda para el final', opciones: [['15', '15 segundos'], ['20', '20 segundos'], ['25', '25 segundos'], ['35', '35 segundos']], defecto: '15' },
    { clave: 'batalla', etiqueta: 'En la sala: tiempo de batalla entre una pregunta y la siguiente (con la duración automática; si son muchas preguntas o fijas los minutos, puede ser menos)', opciones: [['25', '25 segundos: preguntas muy seguidas'], ['45', '45 segundos'], ['60', '1 minuto'], ['90', '1 minuto y medio']], defecto: '60' },
    { clave: 'tienda', etiqueta: 'En la sala: tienda de ítems a los 3 minutos (pausa de 20 s para todos; no afecta la nota)', opciones: [['si', 'Sí'], ['no', 'No']], defecto: 'si' },
    { clave: 'rivales', etiqueta: 'Nivel de los rivales', opciones: [['suave', 'Suave'], ['normal', 'Normal'], ['dificil', 'Difícil']], defecto: 'normal' }
  ]
};

export const FIREBASE_DB_URL_REAL = 'https://coevaluacionhistoria-default-rtdb.firebaseio.com';
export const FIREBASE_ROOT = 'kart_economia';

/* Huella SHA-256 de la clave por defecto del panel. Si el docente cambió la clave
   (pestaña CLAVE, en cualquier juego), vale la del servidor, que es compartida. */
export const TEACHER_KEY_HASH = '7e1d67c1260f8592ee80e0eac8535a2b2aee7c80a92f9be791b7d4acbda7b699';

/* ?db=<url> solo en localhost, para probar con qa/fake-firebase.py sin tocar datos reales */
const LOCAL = typeof location !== 'undefined' && /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
export const FIREBASE_DB_URL = (LOCAL && new URLSearchParams(location.search).get('db')) || FIREBASE_DB_URL_REAL;

/* Prefijo de todo lo que se guarda en el navegador: cada juego del mismo sitio
   (digitalenjuegos-bit.github.io) tiene el suyo y no se mezclan. */
export const LS = 'eco_' + JUEGO.id + '_';
/* La sesión del docente sí se comparte entre juegos y con el kart: misma clave, misma pestaña. */
export const SESSION_KEY = 'kart_docente_sesion';
export const LEVELS = ['1BGU', '2BGU', '3BGU'];
