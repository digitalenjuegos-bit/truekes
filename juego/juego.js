/* ══════════════════════════════════════════════════════════════════════════
   TRUEKES · Rivales del Mercado — arena vista desde arriba, original.
   La partida dura lo que marca el reloj de arena y termina en cero (en la sala, para todos a la vez). Cada pregunta abre
   una ronda. Lo que falte por responder al llegar a cero se responde al final. Solo en la sala, si sobra tiempo, salen adicionales. Acertar carga el
   poder del estudiante; fallar se lo carga a un rival. La nota sale solo de los aciertos.
   Reglas de la arena: partida.js · dibujo: escena.js · evaluación: base/
   ══════════════════════════════════════════════════════════════════════════ */
import { crearVelocidad } from '../base/velocidad.js';
import { iniciarEvaluacion } from '../base/estudiante.js';
import { avisoTiempo } from '../base/candado.js';
import { avisoPlazo } from '../base/tareas.js';
import { crearCelebracion } from './celebrar.js';
import { oirSala, musicaSala, nivelSala, sonidoSala } from './musica.js';
import { sonar, musica, alternarMudo, estaMudo, prepararRock, tocarRock, pararRock, suenaRock } from './sonido.js';
import { VIDA, ACIERTOS, MISION, DOMINA, CARGADO, crearPartida, sortear, segundosPorRonda, TIPOS, CARGAS, cupo } from './partida.js';
import { PUESTOS, avance, nivelDe, parte, premioRacha } from './crece.js';
import { MISIONES, EXPERTAS, MUNDOS, PRODUCTOS, RETOS, RETO, TREN, trenPara, MEDICINA, origen, LETREROS, metaDe } from './mundos.js';
import { crearEscena, EQUIPO } from './escena.js';
import { crearArenita } from './arenita.js';
import { JUEGO } from '../base/config.js';
import * as Store from '../base/store.js';
import { alinear, azarDe, leerLugar } from './equipos.js';
import { crearRed } from './red.js';
import { ITEMS, CUPO_ITEMS, plan, ajustar, inicioFinal, momento, motivo, monedas } from './tienda.js';
import { crearPlan } from './plan.js';
import { guardarResumen, miPremio, verPremio } from './premios.js';
import { programa, quedaNoticia } from './noticias.js';
import { entrarSala, salidaComun, avisoCerrada, personajePrevio, salaPara } from '../base/sala.js';
import { tableroSala, tarjetaSala } from '../base/sala-hud.js';
import { podioEnJuego } from '../base/podio.js';
import { dormirOculto } from '../base/pulso.js';
const $ = id => document.getElementById(id), el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
const foto = (src, alt = '') => { const i = el('img'); i.src = src; i.alt = alt; return i; };

/* ══════════ Portada ══════════ */
let portada = true, E3 = null, P = null; window.__portada = () => E3;
const lista = crearEscena($('tkEscena')).then(e => { E3 = e; if (!e) document.body.insertAdjacentHTML('afterbegin', '<p class="ev-card">Este equipo no puede mostrar gráficos 3D. Prueba con otro navegador o computador.</p>'); let a = performance.now(); const c = t => { if (!portada || !E3) return; if (!document.hidden) E3.portada(t / 1000, Math.min(0.1, (t - a) / 1000)); a = t; requestAnimationFrame(c); }; requestAnimationFrame(c); });
$('tkComo').addEventListener('click', () => { $('tkComoCapa').hidden = false; }); $('tkComoCerrar').addEventListener('click', () => { $('tkComoCapa').hidden = true; });
let pausado = false, antesPausa = false, ultimo = performance.now();
const sesion = await iniciarEvaluacion({ raiz: $('inicio'),
  reglasExtra: 'Cada pregunta abre una ronda en la plaza: si aciertas, cargas tu poder; si fallas, un rival carga el suyo. Recoge productos y véndelos en tu puesto. Las ventas no cambian tu nota.',
  alAbrirDocente: () => { antesPausa = pausado; pausado = true; }, alCerrarDocente: () => { pausado = antesPausa; ultimo = performance.now(); } });
await lista;
const N = sesion.preguntas.length, respondidas = new Set(sesion.respondidas.map(a => a.pos)), SEG = segundosPorRonda(N), NIVEL_R = sesion.ajustes.rivales || 'normal';
const st = Object.assign({ fase: 'pregunta', qPos: null, tipo: null, aliados: null, contra: null, marcador: [0, 0], ventas: 0, cansados: 0, cargas: 0, rival: 0, demanda: 0, rondas: 0, tiempoMs: 0, mundo: 0 }, sesion.estadoGuardado || {});
const mundoDe = () => 0;   /* cada ronda empieza en la base (Costa) */
const PR = () => MUNDOS[st.mundo].productos;   /* productos del mundo donde va */
let terminado = false, cerrada = false; const guardar = () => { if (!terminado) sesion.guardarEstado(st); };
const vel = crearVelocidad({ sesion, st, guardar });   /* solo para el ranking, nunca para la nota */
const FOTOS = E3 ? E3.retratos() : {};
portada = false; $('portada').hidden = true; $('tkComoCapa').hidden = true; document.body.classList.remove('en-portada'); $('juego').hidden = false; if (E3) E3.jugar();

/* ══════════ Reloj de la partida ══════════
   En la sala es el mismo para todos y no se detiene. Fuera de ella cuenta el tiempo de juego: no corre en pausa ni con la página oculta. */
let sala = null, comun = false, DURA0 = 0, DURA = JUEGO.sala.duracion(sesion.ajustes, N), hud = null, salaFin = null, mirando = false, listo = false;
const arenita = crearArenita($('tkArenita')), quedaS = () => Math.max(0, comun ? sala.inicio / 1000 + DURA - sala.hora() / 1000 : DURA - (st.relojMs || 0) / 1000), ultima = () => comun && !st.agotado ? turno().k === turnos() - 1 : respondidas.size >= N;
/* Turnos de la sala: el reloj común reparte la partida en turnos iguales; primero la pregunta y luego la batalla, a la vez para todos.
   Lo que alguien no alcanza a responder en su turno queda para después, y no le quita nota. Si el reloj da para más turnos que
   preguntas, salen adicionales del mismo banco, sin repetir: dan poder y puntos, nunca nota. */
const LLEGA = 7.5;   /* segundos comunes para la llegada en helicóptero, antes de la primera pregunta */
const LECTURA = Number(sesion.ajustes.lectura) || 20; let elPlan = null; const PLAN = () => (elPlan && elPlan.de === DURA ? elPlan : (elPlan = Object.assign(ajustar(plan(DURA0 || DURA, N, LECTURA, sesion.ajustes.tienda !== 'no', Number(sesion.ajustes.batalla) || 60, comun ? sala.final || 0 : 0), DURA), { de: DURA, entra: 0 }), elPlan.entra = comun && elPlan.c - elPlan.lee >= LLEGA + 15 ? LLEGA : 0, elPlan)), turnos = () => PLAN().n;
/* Noticia del mercado de este momento: la decide el reloj común, así que sale igual en todas las pantallas */
let prog = null, notiYa = null;
function noticias() {
  if (!P) return; let n = null, q = 0;
  if (comun && !st.agotado && !enFinal && st.fase === 'arena' && sesion.ajustes.noticias !== 'no') {
    if (!prog || prog.de !== sala.id) prog = { de: sala.id, l: programa(plan(DURA0 || DURA, N, LECTURA, sesion.ajustes.tienda !== 'no', Number(sesion.ajustes.batalla) || 60, sala.final || 0), azarDe(sala.id + 'n')) };
    const T = turno(); if (T.k < turnos() - 1 && prog.l[T.k]) { q = quedaNoticia(T, PLAN()); if (q) n = prog.l[T.k]; }
  }
  P.noticia = n; const c = $('tkNoti'); if (n !== notiYa) {
    const antes = notiYa; notiYa = n; c.hidden = !n; document.body.classList.toggle('con-noticia', !!n);
    if (n) { const sube = n.por > 0; c.className = sube ? 'sube' : 'baja'; c.children[0].textContent = n.titulo; c.children[1].replaceChildren(el('span', null, sube ? '▲' : '▼'), ...n.k.map(k => foto(FOTOS[PRODUCTOS[k].id] || '')), el('strong', null, sube ? '×' + n.por : 'vale 1'), el('em'));
      if (cuenta <= 0) { gran(n.titulo.toUpperCase(), n.causa + ' ' + (sube ? 'Se vende' + (n.k.length > 1 ? 'n' : '') + ' al ' + (n.por === 3 ? 'triple' : 'doble') + ': ' : 'Bajan de precio: ') + n.k.map(k => PRODUCTOS[k].nombre.toLowerCase()).join(', ').replace(/, ([^,]*)$/, ' y $1') + (sube ? '.' : '. Busca otros.'), null, 5200); $('tkGran').classList.add('chico'); sonar.item(sube ? 'cosecha' : 'choque', 0.8); }
    } else if (antes && st.fase === 'arena') sonar.nada();
  }
  if (n) { const e = c.querySelector('em'), t = Math.ceil(q) + ' s'; if (e.textContent !== t) e.textContent = t; c.lastElementChild.style.setProperty('--q', Math.min(100, q / 40 * 100) + '%'); }
}
let yaListos = ''; const turno = () => momento(PLAN(), DURA - quedaS(), yaListos);
let turnoYa = '';
function ritmo() {
  const T = turno(), clave = T.k + (T.entrada ? 'e' : T.tienda ? 't' : T.batalla ? 'b' : 'p'), f = card.querySelector('.tk-falta'); if (f) f.textContent = (st.fase === 'tienda' ? 'La tienda cierra en ' : st.fase === 'pregunta' ? 'Tiempo para responder: ' : T.listos ? 'La batalla empieza en ' : 'Esperando a tus compañeros: máximo ') + Math.ceil(T.falta) + ' s';
  if (clave === turnoYa) { if (T.entrada && !cine && !llego && T.falta > 5) llegar(); if (T.batalla && P && st.fase === 'arena') P.quedan = Math.max(0.05, T.falta); return; } turnoYa = clave;
  if (st.fase === 'arena') { volcar(); resumir(); st.cargas = P.u[0].cargas; st.rival = 0; st.rondas++; sonar.fin(); presentando = null; $('tkVersus').hidden = true; cuenta = 0; }
  if (!T.tienda && dejaOir) { dejaOir(); dejaOir = null; } if (!T.tienda) cerrarTienda();
  if (T.entrada) { st.fase = 'llega'; st.mundo = 0; capa.hidden = true; preparar(); if (T.falta > 5) llegar(); return; }
  if (T.batalla === false && !T.tienda && T.k === PLAN().ks - 1) setTimeout(() => { if (st.fase !== 'arena' && E3) { tiras(); const q = E3.tienda(); if (q) q.preparar(); } }, 1500);   /* con la pregunta en pantalla, para que abra sin trabarse */
  if (T.tienda) { st.fase = 'tienda'; guardar(); return abrirTienda(); }
  if (T.batalla) {
    if (st.fase === 'pregunta' && st.exAct != null) st.exAct = null;   /* adicional sin responder: se deja pasar */
    else if (st.fase === 'pregunta' && !capa.hidden && st.qPos != null) { (st.dejadas = st.dejadas || {})[st.qPos] = PLAN().lee * 1000; vel.interrumpir(); st.quedo = true; }
    return empezarRonda();
  }
  st.fase = 'pregunta'; st.mundo = mundoDe(T.k, turnos()); preparar();
  if (st.hecho !== sala.id + T.k) { const p = T.k < N ? [sesion.preguntas[T.k]].find(x => !respondidas.has(x.pos)) : sesion.preguntas.find(x => !respondidas.has(x.pos)); if (p) return preguntar(p, sesion.preguntas.indexOf(p) + 1); const x = masPreguntas(); if (x) return preguntar(x); }
  st.fase = 'listo'; st.qPos = null; guardar(); tablero(true); abrir('', el('h2', null, 'TUS COMPAÑEROS ESTÁN RESPONDIENDO'), el('p', 'tk-falta', ''));
}
/* ══════════ Tienda de ítems ══════════ (tienda.js) */
let TIRAS = null; const tiras = () => (TIRAS = TIRAS || (E3 ? E3.vitrina(ITEMS.map(i => i.id)) : {})), dibujo = id => { const i = el('i', 'tk-gira'); if (tiras()[id]) i.style.backgroundImage = 'url(' + tiras()[id] + ')'; return i; };
const misMonedas = () => monedas(vendido() + (st.ptsRacha || 0), st.monBien || 0, st.gastado || 0), hayTienda = () => comun && !st.agotado && PLAN().ks > 0;
let dejaOir = null; const cerrarTienda = () => { document.body.classList.remove('en-tienda'); const q = E3 && E3.tienda(); if (q && q.activo) q.cerrar(); };
function abrirTienda() {
  const c = st.comprados = st.comprados || {}, un = st.unidades = st.unidades || [], g = el('div', 'tk-estantes'), bolsa = el('div', 'tk-bolsa'), mon = el('b', 'tk-monedas'), A = alineacion(), P3 = E3 && E3.tienda(); sonar.tienda(); let botones = [], pidiendo = '';
  /* Lo que ya se llevó mi equipo: { 'choque/0': lugar }. Los demás del equipo lo ven al instante */
  const base = A ? A.m.g + '/t/' + Math.floor(A.m.s / 3) : '', yo = A ? A.m.s : 0, toma = {}; un.forEach(k => { toma[k] = yo; });
  const quien = s => { const u = A && A.equipo.find(q => q.s === Number(s)); return u && u.nombre ? u.nombre : 'un compañero'; }, dueños = it => Array.from({ length: it.stock }, (_, k) => toma[it.id + '/' + k]).filter(v => v !== undefined && v !== null);
  if (dejaOir) dejaOir(); dejaOir = base ? Store.oirArena(base, (r, d) => { if (planEq) planEq.camino(r, d); if (r === '/c' || r.startsWith('/c/')) return; const pon = (k, v) => { if (v === null || v === undefined) { if (!un.includes(k)) delete toma[k]; } else toma[k] = Number(v); }; if (r === '/') { ITEMS.forEach(it => { for (let k = 0; k < it.stock; k++) { const q = d && d[it.id]; pon(it.id + '/' + k, q ? q[k] : null); } }); } else { const p = r.slice(1).split('/'), it = ITEMS.find(x => x.id === p[0]); if (it) for (let k = 0; k < it.stock; k++) if (p[1] === undefined || Number(p[1]) === k) pon(it.id + '/' + k, p[1] === undefined ? (d ? d[k] : null) : d); } pinta(); }) : null;
  const pinta = () => {
    mon.textContent = misMonedas(); botones.forEach(([b, it, t, q]) => { const D = dueños(it), n = it.stock - D.length, m = motivo(it, misMonedas(), c, n), otro = D.find(s => s !== yo); b.classList.toggle('no', !!m || !!pidiendo); b.setAttribute('aria-disabled', !!m || !!pidiendo); t.textContent = pidiendo === it.id ? 'Reservando…' : m || it.precio + ' monedas'; q.textContent = n > 0 ? (n === 1 ? 'QUEDA 1' : 'QUEDAN ' + n) : otro === undefined ? 'ES TUYO' : 'LO LLEVA ' + quien(otro); q.classList.toggle('cero', n <= 0); }); if (P3 && P3.activo) P3.estado(Object.fromEntries(ITEMS.map(it => [it.id, it.stock - dueños(it).length])));
    const L = un.map(k => ITEMS.find(it => it.id === k.split('/')[0])); bolsa.replaceChildren(el('span', null, 'LLEVAS'), ...Array.from({ length: CUPO_ITEMS }, (_, i) => { const it = L[i], b = el('button', it ? 'con' : ''); b.type = 'button'; b.disabled = !it; if (it) { b.append(dibujo(it.id), el('small', null, 'Devolver')); b.setAttribute('aria-label', 'Devolver ' + it.nombre); b.addEventListener('click', () => devolver(i, it)); } return b; }));
  };
  const cambia = () => { st.bolsa = { ...c }; guardar(); pinta(); tablero(); };
  function devolver(i, it) { if (st.fase !== 'tienda' || pidiendo) return; const k = un.splice(i, 1)[0]; delete toma[k]; c[it.id]--; st.gastado -= it.precio; if (base) Store.soltarArena(base + '/' + k).catch(() => {}); sonar.devuelve(); cambia(); }
  /* Un ítem que no se puede comprar siempre dice por qué al tocarlo */
  const COMO = 'Se ganan vendiendo y acertando preguntas.', NOTA = 'Hay pocas unidades para tu equipo y no alcanza para todo: elige bien. Gastar monedas no te quita puntos ni cambia tu nota.', nota = el('p', 'tk-nota', NOTA), porque = t => { nota.textContent = t || NOTA; nota.classList.toggle('motivo', !!t); };
  async function comprar(it, b) {
    if (st.fase !== 'tienda' || pidiendo) return; const no = motivo(it, misMonedas(), c, it.stock - dueños(it).length);
    if (no) { sonar.nada(); b.classList.remove('niega'); void b.offsetWidth; b.classList.add('niega'); return porque(no === 'Agotado' ? it.nombre + ': tu equipo ya se llevó las que había. Elige otro.' : no === 'Ya llevas dos' ? 'Ya llevas dos ítems. Toca uno abajo para devolverlo y cambiarlo.' : no + ' monedas para ' + it.nombre + '. ' + COMO); } porque(''); pidiendo = it.id; pinta(); let mia = '';
    for (let k = 0; k < it.stock && !mia; k++) { const u = it.id + '/' + k; if (toma[u] !== undefined) continue; try { if (!base || await Store.reservarArena(base + '/' + u, String(yo))) mia = u; } catch (e) { mia = u; } }   /* sin internet no pierde su compra */
    pidiendo = ''; if (st.fase !== 'tienda') { if (mia && base) Store.soltarArena(base + '/' + mia).catch(() => {}); return; }   /* cerró mientras reservaba: no se cobra */
    if (!mia) { sonar.nada(); return pinta(); } un.push(mia); toma[mia] = yo; c[it.id] = (c[it.id] || 0) + 1; st.gastado = (st.gastado || 0) + it.precio; sonar.compra(); if (P3 && P3.activo) P3.comprar(it.id, bolsa.querySelectorAll('button')[un.length - 1].getBoundingClientRect()); b.classList.remove('va'); void b.offsetWidth; b.classList.add('va'); cambia();
  }
  ITEMS.forEach(it => { const b = el('button', 'tk-estante' + (it.potente ? ' potente' : '')), t = el('em'), q = el('u'); b.type = 'button'; b.dataset.item = it.id; b.style.setProperty('--c', it.color); b.append(dibujo(it.id), el('b', null, it.nombre), el('small', null, it.desc), t, q); b.addEventListener('click', () => comprar(it, b)); botones.push([b, it, t, q]); g.append(b); });
  const cab = el('div', 'tk-cab'), h = el('h2', null, 'LA TIENDA ABRIÓ PARA TODOS'), q = el('span', 'tk-tengo', 'Tus monedas '); q.append(mon); cab.append(h, el('p', 'tk-falta', ''), q); abrir('ancha tk-tienda', cab, g, bolsa, nota); { const menos = Math.min(...ITEMS.map(i => i.precio)); if (misMonedas() < menos && !un.length) porque('Todavía no te alcanza: el ítem más barato cuesta ' + menos + ' monedas. ' + COMO); } document.body.classList.toggle('en-tienda', !!P3); if (P3) P3.abrir(ITEMS, () => ({ cab: cab.getBoundingClientRect(), pie: bolsa.getBoundingClientRect(), vanos: Object.fromEntries(botones.map(([b, it]) => [it.id, b.querySelector('.tk-gira').getBoundingClientRect()])), filas: Object.fromEntries(botones.map(([b, it]) => [it.id, b.getBoundingClientRect()])) })); pinta();
}
function usarItem(n) { const id = Object.keys(P.bolsa).filter(k => P.bolsa[k] > 0)[n]; if (!id || !enArena()) return; if (!P.item(id)) { sonar.nada(); if (id === 'dron') { gran('LLEVA PRODUCTOS', 'El dron vende lo que cargas', null, 1300); $('tkGran').classList.add('chico'); } if (id === 'deuda') { gran('AQUÍ NO SE PUEDE', 'Aléjate de los puestos, los portales y las vías', null, 1600); $('tkGran').classList.add('chico'); } return; } st.bolsa = { ...P.bolsa }; guardar(); tablero(); }
/* ══════════ Mensajes del equipo y reparto de regiones ══════════ (plan.js) Durante toda la partida en la sala, con compañeros reales */
let planEq = null;
function verPlan() {
  const toca = comun && !st.agotado && !cine && !cerrada && !terminado && !presentando && sesion.ajustes.equipo !== 'no' && st.fase !== 'llega' && st.fase !== 'fin', A = toca ? alineacion() : null, eq = A ? Math.floor(A.m.s / 3) : 0;
  const n = A ? Object.fromEntries(A.lugares.filter(s => s !== A.m.s && Math.floor(s / 3) === eq).map(s => [s, String(A.gente[s].nombre || 'Compañero').split(' ')[0]])) : {}; if (!Object.keys(n).length) { if (planEq) planEq.pausa(null); return; }
  if (!planEq) planEq = crearPlan({ mundos: MUNDOS, guardar: Store.saveArena, oir: Store.oirArena, st, recordar: guardar, sonido: () => sonar.devuelve(), hechas: () => (st.tipo ? hechasYa() : {}), donde: s => { const u = P && P.u.find(q => q.s === s); return u && u.w >= 0 && !enFinal ? u.w : -1; }, alCambiar: () => { if (P) verMisiones(); } });
  planEq.recuerda(n); planEq.pausa({ sala: sala.id, base: A.m.g + '/t/' + eq, yo: A.m.s, nombres: n, tienda: st.fase === 'tienda', final: enFinal }); planEq.revisa();
  /* con una pregunta larga en el celular, el botón no debe tapar una respuesta */
  const c = st.fase === 'pregunta' && !capa.hidden && document.querySelector('.tk-card'), r = c && c.getBoundingClientRect(), b = r && document.querySelector('.tk-planb').getBoundingClientRect(); document.body.classList.toggle('tapa-chat', !!r && r.left < b.right && r.bottom > b.top - 4);
}
/* Siguiente pregunta de la tanda adicional; al recargar vuelve la misma */
function masPreguntas() { const x = sesion.adicional(st.extras || [], st.exAct ?? null); if (!x) return null; if (st.exAct !== x.id) { st.exAct = x.id; (st.extras = st.extras || []).push(x.id); } return x; }
/* ══════════ Arena compartida: equipos de tres con los estudiantes de la sala ══════════
   La página del docente reparte (equipos.js); los lugares sin estudiante los ocupan personajes del juego. Con un solo estudiante no hace falta red. */
let vistaSala = null, red = null, arenaN = -1, compartida = false; const CLAVES = Object.keys(TIPOS);
const lugarMio = () => vistaSala && vistaSala.eq ? leerLugar(vistaSala.eq[sala.yoId]) : null;
function alineacion() {
  const m = comun && !st.agotado ? lugarMio() : null; if (!m) return null; const gente = {};
  for (const j of vistaSala.jugadores) { const q = leerLugar(vistaSala.eq[j.id]); if (q && q.g === m.g) gente[q.s] = { tipo: TIPOS[j.personaje.split('-')[0]] ? j.personaje.split('-')[0] : 'kora', nombre: j.nombre, v: q.v }; }
  gente[m.s] = { tipo: st.tipo, nombre: (gente[m.s] || {}).nombre || '', v: m.v };
  return { m, gente, lugares: Object.keys(gente).map(Number), equipo: alinear(m.s, gente, CLAVES, sala.id + 'a' + m.g, m.n) };
}
/* Fotos de quienes llevan otro color: se sacan una vez, con la pregunta en pantalla */
function fotoDe(u, eq) { const k = u.tipo + (u.v ? '-' + u.v : ''); if (u.v && !FOTOS[k + (eq ?? '')] && E3) Object.assign(FOTOS, E3.retratos({ tipo: u.tipo, v: u.v })); return FOTOS[k + (eq ?? '')] || FOTOS[u.tipo + (eq ?? '')] || ''; }
function enchufar(A) {   /* al empezar cada batalla */
  compartida = !!A && A.lugares.length > 1; if (!compartida) { if (red) red.soltar(); return; }
  if (red && arenaN !== A.m.g) { red.cerrar(); red = null; } if (!red) { arenaN = A.m.g; red = crearRed({ arena: String(A.m.g), yo: A.m.s, ver: Store.oirArena, guardar: Store.saveArena }); }
  red.empezar(P, sala.id + '.' + turno().k, A.lugares);
}
/* Pasa lo vendido en la ronda al total guardado */
let volcado = 0; function volcar() { if (!P || st.fase !== 'arena') return; st.marcador = P.marcador.slice(); st.ventas += P.propias; st.fuera = (st.fuera || 0) + P.fuera; st.cansados += P.cansados; P.propias = P.fuera = P.cansados = 0; if (enFinal && P.gana === null) st.vidaYa = [comun ? sala.id : '', ...P.vida.map(Math.round), ...P.bono]; volcado = performance.now(); }
/* Al llegar a 30 objetos recogidos en la partida, 1 punto más para el ranking, una sola vez (no para la nota) */
/* Resumen para los reconocimientos de después del podio, en el orden de PREMIOS (premios.js) */
const resumir = () => { if (comun && sala && !sala.solo) guardarResumen(sala.yoId, sala.id, [vendido(), st.rachaMax, st.ayuda, st.fuera, st.golpes, st.juntos, st.noti, st.peorPos]); };
const COLECCION = 30, premio = () => (st.juntos || 0) >= COLECCION ? 1 : 0;
/* Las tres misiones: 5 puntos más, una sola vez */
const rutaYa = () => [0, 1, 2, 3].every(a => (st.mis || {})[a]), deMisiones = () => (rutaYa() ? 10 : 0) + 5 * REG.filter(a => (st.mis || {})[a]).length + 5 * nExpertas() + (st.rapidez || 0), ruta = () => deMisiones() + (st.gana === 0 ? 20 : 0);   /* misiones completas +10; cada experta +5; ganar la batalla final +10. Solo ranking */
/* La última ronda es la batalla final: una sola vida por equipo, en cualquier región, hasta que uno se queda sin ella o llega el tope */
const esFinal = () => !st.agotado && ultima() && (comun ? turnos() : N) >= 3;
const finalS = () => comun ? PLAN().fin ? PLAN().fin - inicioFinal(PLAN()) : PLAN().c : 90;
/* Quién ganó la batalla final: 0 mi equipo, 1 los rivales, -1 empate */
const GOLPE = 60;   /* daño que vale un punto */
const NOMEQ = ['Tu equipo', 'Equipo rojo', 'Equipo amarillo', 'Equipo morado'], muchos = () => !!P && P.equipos > 2, rival = l => Math.max(...l.slice(1));   /* con cuatro equipos, los rivales se nombran por su color */
const quienGana = () => { if (P.gana !== null) return P.gana; const v = P.vida, m = Math.max(...v), i = v.indexOf(m); return v.some((x, e) => e !== i && m - x < 1) ? -1 : i; }, porVida = () => P.vida.map(v => v > 0 ? Math.max(1, Math.round(v / P.vidaMax * 100)) : 0);
function cierraFinal() { st.gana = quienGana(); st.vidas = porVida(); const g = st.gana; if (g === 0 && E3) E3.fiesta(); st.cayo = P.gana !== null; return [g === 0 ? '¡TU EQUIPO GANÓ LA BATALLA!' : g > 0 ? (muchos() ? 'GANÓ EL ' + NOMEQ[g].toUpperCase() : 'GANARON LOS RIVALES') : '¡EMPATE!', porQue() + (g === 0 ? ' +20 puntos para ti.' : '')]; }
/* Por qué se ganó o se perdió: la batalla la decide la vida, no las ventas */
const porQue = () => { const a = st.vidas[0], b = rival(st.vidas), g = st.gana; if (st.vidas.length > 2) { const o = [...st.vidas].sort((x, y) => y - x); return g < 0 ? 'Dos equipos terminaron con la misma vida.' : st.cayo ? (g === 0 ? 'Fueron el último equipo con vida.' : 'El ' + NOMEQ[g].toLowerCase() + ' fue el último con vida.') : 'Se acabó el tiempo y ' + (g === 0 ? 'tu equipo' : 'el ' + NOMEQ[g].toLowerCase()) + ' conservó más vida: ' + o[0] + ' % contra ' + o[1] + ' % del siguiente.'; } return g < 0 ? 'Los dos equipos terminaron con la misma vida.' : st.cayo ? (g === 0 ? 'Dejaron sin vida a los rivales.' : 'Tu equipo se quedó sin vida.') : 'Se acabó el tiempo y ' + (g === 0 ? 'tu equipo conservó' : 'ellos conservaron') + ' más vida: ' + Math.max(a, b) + ' % contra ' + Math.min(a, b) + ' %.'; };
const misPuntos = () => { const v = st.ventas - (st.salaBase || 0), L = [v + ' por ventas']; if (st.ptsRacha) L.push(st.ptsRacha + ' por rachas de aciertos'); if (st.ptsBien) L.unshift(st.ptsBien + ' por aciertos'); if (pelea()) L.push(pelea() + ' por pelear'); const m = deMisiones(); if (m) L.push(m + ' por misiones' + (st.rapidez ? ' (' + st.rapidez + ' por rapidez)' : '')); if (premio()) L.push('1 por recoger 30 objetos'); if (st.gana === 0) L.push('20 por ganar la batalla'); return L.length > 1 ? L.slice(0, -1).join(', ') + ' y ' + L.at(-1) : L[0]; };
/* Puntos del podio: responder bien pesa más que vender (200 repartidos entre las preguntas), y pelear también suma. Nada de esto toca la nota */
const vendido = () => Math.max(0, st.ventas + (P && st.fase === 'arena' ? P.propias : 0) - (st.salaBase || 0)), porBien = () => Math.round(200 / Math.max(1, N)), pelea = () => Math.floor((st.dano || 0) / GOLPE) + 5 * (st.kos || 0);
const otros = () => (st.ptsBien || 0) + pelea() + (st.ptsRacha || 0) + premio() + ruta(), puntosSala = () => vendido() + otros();
/* ══════════ El puesto que crece y la racha ══════════ (crece.js) Solo durante la partida; no toca la nota */
const totalR = () => comun ? turnos() : N, avanceYa = () => avance(st.bien || 0, st.ventas + (P && st.fase === 'arena' ? P.propias : 0) - (st.salaBase || 0), comun ? turno().k + 1 : Math.max(1, respondidas.size));
function crecer(callado) {
  if (!st.tipo) return; const n = st.agotado ? st.nv || 0 : Math.max(st.nv || 0, nivelDe(avanceYa(), totalR())), sube = n > (st.nv || 0); st.nv = n;
  if (P) { const yo = P.u[0]; yo.nivel = n; yo.racha = Math.min(4, st.racha || 0); if (E3) { E3.puesto(0, n, sube); for (let e = 1; e < P.equipos; e++) E3.puesto(e, Math.max(...P.u.filter(u => u.eq === e).map(u => u.nivel || 0)), st.fase === 'arena'); } }
  if (sube) { guardar(); if (!callado) { sonar.vender(4); gran('¡TU PUESTO CRECE: ' + PUESTOS[n].nombre.toUpperCase() + '!', PUESTOS[n].mejora, null, 2400); $('tkGran').classList.add('chico'); } } verCrece(); return sube;
}
const verCrece = () => { const c = $('tkCrece'), r = $('tkRacha'); if (!c) return; const n = st.nv || 0, k = Math.round(parte(avanceYa(), n, totalR()) * 100), t = PUESTOS[n].nombre; if (c.firstChild.textContent !== t) c.firstChild.textContent = t; c.lastChild.style.setProperty('--k', (st.agotado && n < 3 ? Math.min(k, 99) : k) + '%'); c.classList.toggle('ya', n >= 3); const x = st.racha || 0; r.hidden = x < 2; if (x >= 2) { r.textContent = '🔥 Racha ×' + x; r.dataset.r = Math.min(4, x); } };
function vigilar() {
  if (!listo || terminado || cerrada) return; const q = st.agotado ? 0 : quedaS(); arenita.pon(q, DURA); if (st.agotado) return;
  if (q <= 60 && q > 0 && !st.aviso60) { st.aviso60 = true; if (st.fase === 'arena' && capa.hidden && !enFinal) gran('¡QUEDA 1 MINUTO!', 'Vende todo lo que puedas', null, 2000); }
  const s = Math.ceil(q); if (s !== vigilar.s) { vigilar.s = s; if (s <= 10 && s > 0 && st.fase === 'arena') sonar.cuenta(); }
  if (q <= 0) agotar(); else if (comun) ritmo(); verPlan();
}
function agotar() {
  cerrarTienda(); const enRonda = st.fase === 'arena', faltan = N - respondidas.size; volcar(); resumir(); st.agotado = true; if (comun && enFinal && enRonda) st.cerro = true;   /* tras la batalla final y el escape ya no hay más preguntas */ if (red) { red.cerrar(); red = null; } st.rival = 0; presentando = null; $('tkVersus').hidden = true; soltarTodo(); sonar.fin();
  const b = card.querySelector('.tk-ir'); if (b) b.textContent = faltan ? 'SIGUIENTE ▸' : 'VER MI RESULTADO ▸';
  if (!capa.hidden && st.fase === 'pregunta' && st.exAct == null) card.prepend(el('p', 'tk-cerro', 'El mercado cerró. Responde sin prisa: esto es para tu nota.'));
  if (st.exAct != null && st.fase === 'pregunta') { st.exAct = null; guardar(); tablero(true); capa.hidden = true; siguiente(); return; }   /* la adicional abierta ya no cuenta */
  if (enRonda) { if (P) { P.quedan = 0; P.fin = true; } st.rondas++; st.fase = 'entre'; quedaFin = enFinal ? 3.6 : 2.8; const cf = enFinal ? cierraFinal() : null; gran(cf ? cf[0] : '¡SE ACABÓ EL TIEMPO!', (cf ? cf[1] + ' ' : '') + (st.cerro ? 'Aquí termina la partida.' : faltan ? 'Ahora responde lo que te falta, sin prisa' : 'Sumaste ' + (comun ? puntosSala() : st.ventas) + ' puntos' + (comun ? ' para el podio' : '')), null, enFinal ? 3600 : 2800); if (enFinal) { $('tkGran').classList.add('chico'); huir(); } }
  guardar(); tablero(true);
}
setInterval(vigilar, 200);

/* ══════════ Tarjetas: elegir comerciante y responder ══════════ */
const capa = $('tkCapa'), card = $('tkCard'), celebra = crearCelebracion();
const abrir = (cls, ...h) => { card.className = 'ev-card tk-card ' + cls; card.replaceChildren(...h); capa.hidden = false; card.scrollTop = 0; soltarTodo(); };
const elegir = () => new Promise(elegido => {
  const g = el('div', 'tk-elige'), f = el('div', 'tk-ficha'), claves = Object.keys(TIPOS); let cual = null;
  const ver = k => { cual = k; const T = TIPOS[k], barra = (n, v) => { const b = el('span', 'nivel'), i = el('i'); i.style.width = v * 100 + '%'; b.append(el('small', null, n), el('u')); b.lastChild.append(i); return b; }; g.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.tipo === k));
    const d = el('div', 'datos'), p = (a, b, c) => { const q = el('p'); q.append(el('b', null, a), b); if (c) q.append(el('em', null, c)); return q; }, ir = el('button', 'ev-btn verde', 'JUGAR CON ' + T.nombre.toUpperCase() + ' ▸'); ir.type = 'button'; ir.id = 'tkIr'; ir.addEventListener('click', () => { st.tipo = cual; st.aliados = sortear(2, [cual]); st.contra = sortear(3); guardar(); capa.hidden = true; card.replaceChildren(); elegido(); });
    d.append(el('h3', null, T.nombre), p('Lanza: ', T.lanza + '.'), p('⚡ ' + T.poder + ': ', T.desc + '.', T.eco), barra('Velocidad', (T.vel - 0.86) / 0.24), barra('Energía', (T.energia - 70) / 75), barra('Alcance', T.tiro.alcance / 9.5)); f.replaceChildren(foto(FOTOS[k] || ''), d, ir); };
  claves.forEach(k => { const b = el('button'); b.type = 'button'; b.dataset.tipo = k; b.append(foto(FOTOS[k + 0] || ''), el('b', null, TIPOS[k].nombre), el('small', null, TIPOS[k].rol)); b.addEventListener('click', () => ver(k)); g.append(b); });
  abrir('ancha', el('h2', null, 'ELIGE TU COMERCIANTE'), g, f); ver('kora');
});
/* La plaza se ve quieta detrás de la pregunta */
let alineada = null;
let enFinal = false;
function preparar() { if (!st.tipo) return; cortaCine(); const previo = P, previa = P && !enFinal && !st.agotado ? P : null; enFinal = st.fase === 'arena' && esFinal(); const A = alineada = alineacion(); if (comun && !st.agotado) st.demanda = Math.floor(azarDe(sala.id + 'd' + turno().k)() * 3); if (enFinal) setTimeout(prepararRock, 4000); if (E3) setTimeout(verMisiones); P = crearPartida({ ...(A ? { equipo: A.equipo, azar: azarDe(sala.id + A.m.g + '.' + turno().k) } : {}), tipo: st.tipo, bolsa: comun ? st.bolsa || {} : {}, nivel: NIVEL_R, marcador: st.marcador, cargas: enFinal && nExpertas() === 4 ? 3 : st.cargas, cargaRival: st.rival, antes: previa, continua: !enFinal && !st.agotado && (comun ? turno().k < turnos() - 2 : N - respondidas.size > 1), vida: enFinal ? Math.min(240, finalS()) * VIDA : 0, segundos: st.agotado ? 0 : comun ? turno().falta : enFinal ? Math.max(20, Math.min(90, quedaS())) : Math.min(SEG, quedaS()), demanda: st.demanda, mundo: st.mundo, final: enFinal, aliados: st.aliados, contra: st.contra }); P.u.forEach(u => { u.x0 = u.x; u.z0 = u.z; if (!u.gente && !u.humano && !st.agotado) { const k = comun ? turno().k + 1 : Math.max(1, respondidas.size); u.nivel = nivelDe(avance(k * 0.55, 1e4, k), totalR()); } }); P.hechas = rutaYa() || enFinal ? null : st.mis || {}; if (previo) P.u.forEach(u => { const a = previo.u.find(o => o.s === u.s); if (a && u.gente) u.aporte = a.aporte || 0; }); P.u[0].aporte = aporteYa(); if (enFinal && st.vidaYa && st.vidaYa[0] === (comun ? sala.id : '')) { const k = P.equipos; if (st.vidaYa.length === 1 + k * 2) { P.vida = st.vidaYa.slice(1, 1 + k); P.bono = st.vidaYa.slice(1 + k).map(b => b || 0); } } P.abonar(); crecer(true); vista = P.vista; $('tkPaso').hidden = true; if (E3) { E3.equipos(P); E3.mundo(vista); E3.unidades(P); } document.body.classList.toggle('batalla-final', enFinal); verVida(); nombres(); tablero(true); }
function siguiente() {
  if (cerrada || terminado || (comun && !st.agotado)) return; if (st.cerro) return finalizar(); const p = sesion.preguntas.find(x => !respondidas.has(x.pos)); if (!p) return finalizar();   /* las adicionales son solo de la sala: en tareas y sin sala se responden las que fijó el docente */
  const i = respondidas.size, m = mundoDe(i, N); st.fase = 'pregunta'; st.qPos = p.pos; if (!P || (m !== st.mundo && !st.agotado)) { st.mundo = m; preparar(); } guardar(); tablero(true); preguntar(p, i + 1);
}
function preguntar(p, n) {
  const extra = !!p.responder; st.qPos = extra ? null : p.pos; guardar(); tablero(true); const junta = comun && !st.agotado, ops = el('div', 'tk-ops'), botones = p.options.map((o, i) => { const b = el('button', 'tk-op'); b.type = 'button'; b.append(el('b', null, 'ABCD'[i]), el('span', null, o)); b.addEventListener('click', () => responder(p, i, botones)); ops.append(b); return b; });
  if (extra) { const nota = el('p', 'tk-adicional', 'Ya respondiste tu evaluación. Esta te da poder y puntos, y no cambia tu nota.'); abrir('', el('h2', null, 'PREGUNTA ADICIONAL ' + st.extras.length), nota, el('p', 'tk-falta', ''), el('p', 'tk-q', p.q), ops); if (respondidas.size < N) nota.textContent = 'Esta te da poder y puntos, y no cambia tu nota.'; return; }
  const crono = vel.reloj(p.pos); if (junta) crono.hidden = true;   /* en la sala ya se ve la cuenta regresiva */
  abrir('', crono, el('h2', null, 'PREGUNTA ' + n + ' DE ' + N), ...(junta ? [el('p', 'tk-falta', '')] : []), el('p', 'tk-q', p.q), ops);
}
function responder(p, i, botones) {
  const extra = !!p.responder; if (cerrada || terminado || (extra ? st.exAct !== p.id : respondidas.has(p.pos))) return; const r = extra ? p.responder(i) : vel.contar(() => sesion.responder(p.pos, i)); if (extra) { st.exAct = null; st.exBien = (st.exBien || 0) + (r.ok ? 1 : 0); } else respondidas.add(p.pos); if (comun && !st.agotado) { st.hecho = sala.id + turno().k; st.listoEn = [turno().k + 1, DURA - quedaS()]; } if (st.dejadas && st.dejadas[p.pos]) { if (r.ok && st.respMs !== null) st.respMs += st.dejadas[p.pos]; delete st.dejadas[p.pos]; }   /* el turno que dejó pasar también cuenta para el ranking */
  if (r.ok && comun) st.monBien = (st.monBien || 0) + 1;   /* monedas para la tienda */
  if (r.ok && !st.agotado) st.ptsBien = (st.ptsBien || 0) + porBien();
  const cortada = !r.ok && st.racha >= 2; let masR = 0, sube = false; if (!st.agotado) { st.racha = r.ok ? (st.racha || 0) + 1 : 0; st.rachaMax = Math.max(st.rachaMax || 0, st.racha); if (r.ok) { st.bien = (st.bien || 0) + 1; masR = premioRacha(st.racha); st.ptsRacha = (st.ptsRacha || 0) + masR; } sube = crecer(true); }
  if (r.ok && !st.agotado) st.cargas = Math.min(3, st.cargas + 1); st.rival = r.ok || st.agotado ? 0 : 1; let d; do d = Math.floor(Math.random() * 3); while (st.rondas && d === st.demanda); st.demanda = d;
  (r.ok ? sonar.acierto : sonar.fallo)(); botones.forEach((b, k) => { b.disabled = true; if (k === r.correctaIdx) b.classList.add('ok'); else if (k === i) b.classList.add('bad'); }); card.classList.add('vista'); r.ok ? celebra.acertar(botones[i], card, st.agotado ? 0 : st.racha) : celebra.fallar(botones[i], botones[r.correctaIdx]);
  card.append(el('p', 'tk-fb' + (r.ok ? '' : ' bad'), r.ok ? '¡Correcto!' + (comun && !st.agotado ? ' +' + porBien() + ' puntos.' : '') + (st.agotado ? '' : ' Cargaste tu poder: ' + TIPOS[st.tipo].poder + '.') : 'No era esa. La correcta es la ' + 'ABCD'[r.correctaIdx] + '.' + (st.agotado ? '' : (P && P.u.some(u => u.eq && !u.gente) ? ' Un rival cargó su poder.' : '')))); if (r.explicacion) card.append(el('p', 'tk-exp', r.explicacion.replace(/\*\*/g, ''))); if (r.ok && !st.agotado) verAporte(); if (!st.agotado) { const n = st.nv || 0, f = el('div', 'tk-avance' + (sube ? ' sube' : '')), b = el('i'); b.style.setProperty('--k', Math.round(parte(avanceYa(), n, totalR()) * 100) + '%'); f.append(el('span', null, sube ? '¡Tu puesto creció: ' + PUESTOS[n].nombre + '! ' + PUESTOS[n].mejora + '.' : n < 3 ? PUESTOS[n].nombre + ' ▸ ' + PUESTOS[n + 1].nombre : PUESTOS[3].nombre), b); if (masR) f.append(el('b', null, '🔥 Racha ×' + st.racha + ': +' + masR + (masR === 1 ? ' punto' : ' puntos'))); else if (cortada) f.append(el('b', 'no', 'Se cortó la racha. Conservas todo lo ganado.')); card.append(f); }
  if (comun && !st.agotado) { const viejo = card.querySelector('.tk-falta'); if (viejo) viejo.remove(); card.append(el('p', 'tk-falta', '')); st.fase = 'listo'; guardar(); return ritmo(); }
  const f = el('div', 'ev-row'), b = el('button', 'ev-btn verde tk-ir', !st.agotado ? 'A LA PLAZA ▸' : respondidas.size >= N ? 'VER MI RESULTADO ▸' : 'SIGUIENTE ▸'); b.type = 'button'; b.addEventListener('click', () => { if (!st.agotado) return empezarRonda(); celebra.limpiar(); capa.hidden = true; siguiente(); }); f.append(b); card.append(f); b.scrollIntoView({ block: 'nearest' }); b.focus({ preventScroll: true });
  st.fase = 'listo'; guardar();
}

/* ══════════ Rondas ══════════ */
let cuenta = 0, espera = 0, quedaFin = 0;
/* Presentación de los dos equipos, solo antes de la primera ronda */
let presentando = null;
/* ══════════ Escenas de cine ══════════ (cine.js) La entrada va antes de la primera pregunta; la huida, al decidirse la batalla final */
let cine = false; const oyeCine = (k, f) => k === 'avion' ? sonar.avion(musicaSala() !== 'no') : (k === 'cae' ? sonar.paso : sonar[k])(k === 'cae' ? 1 : f);
const ponCine = (si, salta) => { cine = si; document.body.classList.toggle('en-cine', si); $('tkSaltar').hidden = !si || !salta; if (si) { soltarTodo(); $('tkVersus').hidden = true; } };
let llego = false; const llegar = () => { if (!E3 || !P || !E3.cineEntrada(P, oyeCine)) return false; llego = true; ponCine(true, !comun); return true; };
function finCine() { ponCine(false); if (st.fase === 'llega' && !comun) siguiente(); if (st.fase === 'entre') quedaFin = Math.min(quedaFin, 0.3); }
const cortaCine = () => { if (cine) { E3.cineCerrar(); ponCine(false); pararRock(); } };
$('tkSaltar').addEventListener('click', () => { if (cine) { E3.cineCerrar(); pararRock(); finCine(); } });
function huir() { if (!E3 || !(st.gana >= 0)) return; if (P.vista !== 0) { P.vista = vista = 0; E3.mundo(0); } if (E3.cineHuida(P, st.gana, oyeCine)) { ponCine(true, true); quedaFin = 11; rockHuida(); } }
/* El rock empieza con el video. En la sala espera al siguiente medio segundo del reloj común (un pulso): así todos los equipos van al mismo compás. Con «Sin música» no suena */
function rockHuida() { if (musicaSala() === 'no') return; const s = sonidoSala(), v = s && s.orden ? s.orden.vol : 0, h = s && s.hora ? s.hora() : 0; tocarRock(v, h ? (500 - h % 500) % 500 / 1000 : 0).catch(() => {}); }
function presentar() {
  const v = $('tkVersus'), n = el('b', 'n', '3'), cuatro = muchos(), falta = cuatro && E3 ? P.u.filter(u => u.eq && !FOTOS[u.tipo + (u.v ? '-' + u.v : '') + u.eq]).map(u => ({ tipo: u.tipo, v: u.v, eq: u.eq })) : []; if (falta.length) Object.assign(FOTOS, E3.retratos({ lista: falta })); v.classList.toggle('cuatro', cuatro);
  const fila = eq => { const f = el('div', 'fila ' + (eq ? 'suya' : 'mia')), L = P.u.filter(u => eq ? u.eq > 0 : !u.eq); (eq ? L : [L[1], L[0], L[2]]).forEach((u, i) => { const T = TIPOS[u.tipo], c = el('div', 'carta' + (u.humano ? ' yo' : '')); c.style.animationDelay = (eq ? 0 : 0.18) + i * 0.09 + 's'; if (cuatro && u.eq) { c.style.setProperty('--c', EQUIPO[u.eq]); if (u.id % 3 === 0 && u.id > 3) c.classList.add('otro'); } c.append(foto(fotoDe(u, u.eq)), el('b', null, u.nombre && !u.humano ? u.nombre : T.nombre), el('small', null, u.humano ? 'TÚ · ' + T.rol : u.nombre ? T.nombre : T.rol)); if (u.gente && !u.humano) c.classList.add('real'); if (u.cargas) c.append(el('em', null, '⚡')); f.append(c); }); return f; };
  const m = el('div', 'medio'); m.append(el('span', null, 'RIVALES'), el('i', null, '⇅'), el('span', null, 'TU EQUIPO')); const c = el('p', 'cuenta', 'El mercado abre en '); c.append(n); v.replaceChildren(fila(1), m, fila(0), c); v.hidden = false; presentando = { t: 3.4, n };
}
function empezarRonda() { if (cerrada || terminado) return; celebra.limpiar(); capa.hidden = true; const primera = !st.rondas && st.fase === 'listo'; st.fase = 'arena'; guardar(); preparar(); if (comun) enchufar(alineada); if (primera) presentar(); cuenta = st.rondas ? 1.4 : 3; espera = 0; acum = 0; ultimo = performance.now(); }
function acabarRonda() { if (comun && !st.agotado) { if (enFinal && P.gana !== null) { if (red) red.ultima(); sucesos(); agotar(); } return; }   /* en la sala manda el turno común, salvo que un equipo se quede sin vida */ volcar(); st.cargas = P.u[0].cargas; st.rival = 0; st.rondas++; st.fase = 'entre'; guardar(); sonar.fin(); if (enFinal) { const cf = cierraFinal(); guardar(); gran(cf[0], cf[1], null, 3400); $('tkGran').classList.add('chico'); quedaFin = 3.4; huir(); return; } const d = st.marcador[0] - rival(st.marcador); gran( ultima() ? '¡TERMINÓ EL MERCADO!' : d > 0 ? '¡VAN GANANDO!' : d < 0 ? 'VAN PERDIENDO' : 'EMPATE', st.marcador[0] + ' a ' + rival(st.marcador), null, 1900); quedaFin = 1.9; }
const PASO = 1 / 60; let acum = 0;
/* Lo lejano se oye más bajo y lo que está escondido no se delata */
const cerca = (x, z) => Math.max(0, 1 - Math.hypot(x - P.u[0].x, z - P.u[0].z) / 13), oye = u => u.humano ? 1 : P.seVe(u) || u.eq === 0 ? cerca(u.x, u.z) * 0.45 : 0;
if (E3) E3.alPisar = () => sonar.paso();
function sucesos() {
  for (const e of P.eventos.splice(0)) { const u = e.u, yo = u && u.humano, aqui = e.w === P.vista; if (E3 && aqui) E3.suceso(e); pasos(e); if (!aqui && e.k !== 'vender' && !yo && !(e.acr === 0)) continue;   /* lo de otras plazas no se ve ni se oye */
    if (e.k === 'tomar' && yo) { sonar.tomar(); st.juntos = (st.juntos || 0) + 1; if (st.juntos === COLECCION) { gran('¡' + st.juntos + ' OBJETOS!', '+1 punto adicional para el ranking', null, 2400); $('tkGran').classList.add('chico'); sonar.vender(4); guardar(); } verColeccion(); } else if (e.k === 'lanzar') { const a = oye(u); if (e.hasta >= CARGADO) { const n = Math.min(3, Math.floor(e.hasta / CARGADO)); if (E3 && aqui) E3.cargado(u.x, u.z, u.dx, u.dz, n); if (a > 0.08) sonar.soltar(n, a); } if (a > 0.08) sonar.lanzar(u.tipo, a); } else if (e.k === 'cae') { const a = cerca(e.x, e.z) * 0.6; if (a > 0.1) sonar.cae(e.tipo, a); } else if (e.k === 'vuelve') { if (yo) sonar.vuelve(); } else if (e.k === 'toque' && (yo || e.por.humano)) { sonar.choque(e.por.tipo); flota(e.x, 1.6, e.z, '-' + e.dano, yo); }
    else if (e.k === 'vender') { if (aqui) (u.eq ? sonar.rival : () => sonar.vender(e.n))(); const m = document.querySelector(u.eq ? '.tk-marca.suya' : '.tk-marca.mia'); m.classList.remove('sube'); void m.offsetWidth; m.classList.add('sube'); if (aqui) flota(u.x, 2, u.z, '+' + e.v + (yo && e.x ? ' ¡de otra región!' : ''), u.eq === 1); }
    else if (e.k === 'entra') { if (yo) { tapar(e.a); soltarRaton(); } sonar.entra(yo ? 1 : cerca(u.x, u.z) * 0.4); } else if (e.k === 'sale') { sonar.sale(yo ? 1 : cerca(u.x, u.z) * 0.4); if (yo) { gran(MUNDOS[e.w].nombre.toUpperCase(), enFinal ? 'Busca a los rivales' : e.w ? (hechasYa()[e.w] ? 'Ya cumpliste la misión de aquí' : 'Lee los letreros con ! para saber tu misión') : u.carga.length ? 'Lo que traes vale doble aquí. Luego elige otra región' : porHacer(), null, 2200); $('tkGran').classList.add('chico'); } }
    else if (e.k === 'sube') { sonar.carga(yo ? 1 : 0.4); flota(u.x, 2, 0, '+' + e.v + ' al tren', u.eq === 1); }
    else if (e.k === 'gana') { (u.eq ? sonar.rival : () => sonar.vender(4))(); if (yo) { gran(RETOS[1].logro, '+' + e.v + ' puntos. ' + RETOS[1].eco, null, 2600); $('tkGran').classList.add('chico'); } else flota(u.x, 2, u.z, '+' + e.v + ' del tren', u.eq === 1); }
    else if (e.k === 'aporta') { sonar.mezcla(yo ? 1 : 0.35); flota(u.x, 2, u.z, '+ ' + PRODUCTOS[e.i].nombre, u.eq === 1); }
    else if (e.k === 'hecha') { if (!u.eq) { sonar.item('seguro', aqui ? 0.9 : 0.4); gran(RETOS[2].logro, aqui ? RETOS[2].eco : 'Tu equipo la preparó en la Amazonía', null, 2200); $('tkGran').classList.add('chico'); } else flota(0, 2.4, -2, 'Medicina rival', true); }
    else if (e.k === 'reto' && enFinal) { sonar.item('choque', 0.9); gran(u.eq ? 'LOS RIVALES DOMINARON EL CENTRO' : '¡DOMINARON EL CENTRO!', u.eq ? 'Tu equipo perdió ' + Math.round(DOMINA * 100) + ' % de vida' : 'Los rivales perdieron ' + Math.round(DOMINA * 100) + ' % de vida', null, 2400); $('tkGran').classList.add('chico'); }
    else if (e.k === 'reto') { const r = RETOS[e.r]; sonar.item(r.son, 0.9); if (u.eq === 0) { gran(r.logro, r.eco, null, 2600); $('tkGran').classList.add('chico'); } else flota(0, 2.6, 0, 'Rivales: ' + r.nombre, true); }
    else if (e.k === 'item' && ITEMS[e.i].id === 'deuda') { if (yo) { sonar.item('deuda', 1); gran('TRAMPA LISTA', 'Para los rivales es un producto más. Solo tu equipo ve el cofre', null, 2200); $('tkGran').classList.add('chico'); } else if (u.eq === 0) flota(u.x, 2.6, u.z, 'Trampa de tu equipo', false); }
    else if (e.k === 'deuda') { if (yo) { sonar.credito(); gran('¡ERA UNA DEUDA!', 'Tienes más productos, pero vence en 5 segundos: ¡véndelos ya!', null, 2200); $('tkGran').classList.add('chico'); } else { if (aqui) { sonar.credito(cerca(u.x, u.z) * 0.6); flota(u.x, 2.9, u.z, '¡Cayó en la deuda!', e.acr !== 0); } if (e.acr === 0 && !aqui) { gran('¡CAYÓ UN RIVAL!', (u.nombre || TIPOS[u.tipo].nombre) + ' tomó la Deuda a plazo', null, 1800); $('tkGran').classList.add('chico'); } } }
    else if (e.k === 'quiebra') { if (yo) { (e.seguro ? () => sonar.item('seguro', 0.9) : sonar.vence)(); gran(e.seguro ? 'TU ESCUDO PAGÓ LA DEUDA' : 'VENCIÓ LA DEUDA', e.seguro ? 'Un seguro protege de pérdidas inesperadas' : e.n ? 'Perdiste lo que llevabas y energía' : 'Vendiste a tiempo: solo perdiste energía', null, 2200); $('tkGran').classList.add('chico'); } else if (aqui) { sonar.vence(cerca(u.x, u.z) * 0.6); flota(u.x, 2.6, u.z, e.seguro ? 'Su escudo pagó' : 'Venció la deuda', false); } }
    else if (e.k === 'item') { const it = ITEMS[e.i]; sonar.item(it.id, yo ? 1 : 0.35 + cerca(u.x, u.z) * 0.5); if (yo) { gran(it.nombre.toUpperCase(), it.eco, null, 2200); $('tkGran').classList.add('chico'); } else flota(u.x, 2.6, u.z, it.nombre, u.eq === 1); }
    else if (e.k === 'ocupada') { gran('AQUÍ VA ' + String(P.ocupa[e.a] || '').toUpperCase(), 'Elige otra región. Si vas a ayudar, quédate 2 segundos más en el portal', null, 2200); $('tkGran').classList.add('chico'); sonar.nada(); }
    else if (e.k === 'hecho') { gran('MISIÓN YA CUMPLIDA ✓', porHacer(), null, 2000); $('tkGran').classList.add('chico'); sonar.nada(); }
    else if (e.k === 'poder') { sonar.poder(u.tipo, yo ? 1 : 0.3 + cerca(u.x, u.z) * 0.35); if (yo) { gran(TIPOS[u.tipo].poder.toUpperCase(), TIPOS[u.tipo].eco, null, 2200); $('tkGran').classList.add('chico'); } else flota(u.x, 2.4, u.z, '⚡ ' + TIPOS[u.tipo].poder, u.eq === 1); }
    else if (e.k === 'cansado' && !(P.caido(u.eq) && muchos())) { sonar.cansado(yo ? 1 : 0.25 + cerca(u.x, u.z) * 0.4); if (yo) gran('SIN ENERGÍA', 'Vuelves en 3 segundos', null, 2400); else flota(u.x, 1.8, u.z, 'SIN ENERGÍA', u.eq === 0); } }
}
/* Al entrar en un túnel: se tapa la pantalla con el color del destino y, a mitad del viaje, cambia la plaza */
let vista = -1;
const donde = () => { const m = MUNDOS[P ? P.vista : st.mundo], d = $('tkDonde'); d.textContent = m.nombre; d.style.setProperty('--c', m.color); d.hidden = !st.tipo; };
function cambiarPlaza() { vista = P.vista; if (E3) { E3.mundo(vista); E3.llega(P.u[0]); } donde(); verMisiones(); }
/* Las misiones se leen en los letreros del mapa: al acercarse sale el paso que dice ese letrero y al alejarse se va. El botón ? (o M) abre la lista con lo que falta */
let guiaT = 0, leyendo = null, desdeA = 0;
const cercaDe = r => { const u = P.u[0]; if (u.fuera || u.va || u.w !== P.vista) return null; const c = LETREROS[P.vista].map(l => [Math.hypot(l.x - u.x, l.z - u.z), l.k]).sort((a, b) => a[0] - b[0])[0]; return c[0] < r ? c[1] : null; };
function letreroTexto(a, k) {
  const q = metas()[a][k], ya = hechasYa()[a], v = ya ? q[1] : paso_(a, k), ex = expertas(), listo = v >= q[1];
  return [el('b', null, (ex ? '★ Experta en ' : 'Misión en ') + MUNDOS[a].nombre + ' · paso ' + (k + 1) + ' de 2'), el('p'), el('em', listo ? 'ok' : '', listo ? '✓ Cumplido' : (equipoN() > 1 ? 'Tu equipo lleva ' : 'Llevas ') + v + ' de ' + q[1])].map((n, i) => { if (i === 1) n.textContent = q[3]; return n; });
}
function listaTexto() {
  const l = el('ul'), m = hechasYa(), ex = expertas(); REG.forEach(a => { const i = el('li', m[a] ? 'ok' : ''); i.style.setProperty('--c', MUNDOS[a].color); const va = planEq && comun && !st.agotado ? planEq.en(a) : []; i.append(el('b', null, (m[a] ? '✓ ' : '☐ ') + MUNDOS[a].nombre + (va.length ? ' · ' + (va[0] === 'tú' && va.length === 1 ? 'vas tú' : (va.length > 1 ? 'van ' : 'va ') + va.join(' y ')) : ''))); if (!m[a]) metas()[a].forEach((q, k) => { const v = paso_(a, k); i.append(el('span', v >= q[1] ? 'ok' : '', (v >= q[1] ? '✓ ' : '') + (equipoN() > 1 ? '👥 ' : '') + q[2] + ' ' + v + '/' + q[1])); }); l.append(i); });
  return [el('b', null, (ex ? '★ Misiones expertas ' : 'Tus misiones ') + nHechas() + ' de 4'), l, el('small', null, 'Objetos ' + Math.min(st.juntos || 0, COLECCION) + ' de ' + COLECCION + (aporteYa() ? ' · Vida extra +' + aporteYa() + ' %' : '') + '. Acércate a un letrero para leer cada misión completa')];
}
function pintaGuia() { const g = $('tkGuia'); g.classList.toggle('lista', leyendo === 'lista'); g.style.setProperty('--c', MUNDOS[P.vista].color); g.replaceChildren(...(leyendo === 'lista' ? listaTexto() : letreroTexto(P.vista, leyendo))); g.hidden = false; }
function guiar(now) {
  const g = $('tkGuia'), puede = st.fase === 'arena' && P && !enFinal && cuenta <= 0 && !presentando && capa.hidden, cual = puede ? cercaDe(leyendo === null || leyendo === 'lista' ? 1.7 : 2.2) : null, antes = leyendo;
  if (!puede) leyendo = null; else if (leyendo === 'lista') { if (now > guiaT) leyendo = null; } else leyendo = cual;
  if (leyendo === null) { g.hidden = true; return; } if (leyendo !== 'lista') st.leyo = expertas() ? 2 : Math.max(1, st.leyo || 0); if (antes !== leyendo || g.dataset.w !== String(P.vista)) { g.dataset.w = P.vista; pintaGuia(); }
  const q = E3 ? E3.aPantalla(P.u[0].x, 0.8, P.u[0].z) : { x: 0, y: 0 }; g.classList.toggle('izq', q.x > innerWidth * 0.62); g.classList.toggle('baja', q.y < innerHeight * 0.52);
}
$('tkQue').addEventListener('click', e => { e.currentTarget.blur(); if (st.fase !== 'arena' || !P || enFinal) return; leyendo = leyendo === 'lista' ? null : 'lista'; guiaT = performance.now() + 12000; if (leyendo) pintaGuia(); else $('tkGuia').hidden = true; });
/* Misiones de esta partida: al cumplir una se marca y el estudiante vuelve a la base */
const REG = [0, 1, 2, 3], expertas = () => rutaYa(), equipoN = () => { const m = comun && !st.agotado ? lugarMio() : null; return m ? Object.values(vistaSala.eq).map(leerLugar).filter(q => q && q.g === m.g && Math.floor(q.s / 3) === Math.floor(m.s / 3)).length : 1; };
let metasDe = ''; let metasL = null; const metas = () => { const n = equipoN(), c = n + (expertas() ? 'x' : ''); if (c !== metasDe) { metasDe = c; metasL = (expertas() ? EXPERTAS : MISIONES).map(l => l.map(q => { const v = metaDe(q, n); return [q[0], v, q[2], q[3].replace('{n}', v) + (n > 1 ? ' Lo de todos suma.' : '')]; })); } return metasL; };
const  hechasYa = () => (expertas() ? st.mis2 || {} : st.mis || {});   /* al cumplir las cuatro se abre la ronda experta */
const paso_ = (a, k) => Math.min(metas()[a][k][1], (((expertas() ? st.pasos2 : st.pasos) || {})[a] || [0, 0])[k]), nHechas = () => REG.filter(a => hechasYa()[a]).length;
/* Pasos de equipo: el logro de uno cuenta y se anuncia a la vez para los tres, estén donde estén. Los de personajes del juego valen si algún estudiante del equipo está en esa región */
const COLAB = ['barco', 'vuelo', 'cobra', 'medicina'], real = u => u.humano || u.gente, mios = () => P.u.filter(u => !u.eq && real(u)), presente = (a, u) => real(u) || mios().some(o => o.w === a);
function logro(a, clave, n, u) {
  if (!(n > 0) || enFinal || !presente(a, u)) return; const i = metas()[a].findIndex(m => m[0] === clave), antes = i >= 0 && !hechasYa()[a] ? paso_(a, i) : -1; suma(a, clave, n); if (antes < 0 || antes >= metas()[a][i][1]) return; const van = Math.min(metas()[a][i][1], antes + n), en = mios().length > 1;
  if (P.u[0].w === a) st.ayuda = (st.ayuda || 0) + 1;
  setTimeout(() => { if (st.fase !== 'arena') return; gran({ barco: '¡LLEGÓ EL BARCO!', vuelo: '¡LLEGARON TURISTAS!', cobra: '¡PAGO DEL TREN COBRADO!', medicina: '¡MEDICINA VENDIDA!' }[clave], (en ? '👥 Cuenta para todo tu equipo · ' : '') + MUNDOS[a].nombre + ': ' + van + ' de ' + metas()[a][i][1], null, 2400); $('tkGran').classList.add('chico'); });
}
/* Aviso de equipo: el mismo texto, en el mismo momento, para los tres */
function avisoEquipo() {
  const c = $('tkEquipo'), L = []; let falta = st.fase === 'arena' && !enFinal && P && cuenta <= 0 && !presentando && (st.leyo || 0) < (expertas() ? 2 : 1); if (st.fase === 'arena' && !enFinal && P && cuenta <= 0 && !presentando && mios().length > 1) {
    const nom = u => u.nombre || 'Tu compañero', r1 = P.retos[1], r2 = P.retos[2];
    for (const w of [0, 3]) { const d = P.retos[w].pausa > 0 ? [] : mios().filter(u => u.w === w && !u.fuera && Math.hypot(u.x, u.z) < RETO.r); if (d.length && d.length < mios().length) L.push(d.map(nom).join(' y ') + (d.length > 1 ? ' están' : ' está') + ' en el círculo de ' + (w ? 'Galápagos: ayuden a traer turistas' : 'la Costa: ayuden a traer el barco')); }
    if (r1.cobro[0] > 0) L.push('Hay ' + r1.cobro[0] + ' puntos por cobrar en la estación de la Sierra'); if (P.productos.some(q => q.w === 2 && q.k === MEDICINA)) L.push('Hay medicina lista en la Amazonía: cójanla y véndanla');
    else if (r2.hay[0] && r2.hay[0] < 7) L.push('A la olla de la Amazonía le falta ' + [6, 7, 8].filter(q => !(r2.hay[0] & 1 << q % 3)).map(q => PRODUCTOS[q].nombre.toLowerCase()).join(' y '));
  }
  /* pista de los letreros: sola, hasta que lea el primero (o la primera experta) */
  falta = falta && !L.length; if (falta) L.push(expertas() ? 'Los letreros cambiaron: acércate a leer las misiones expertas' : 'Acércate a un letrero del mapa para leer tu misión');
  const t = L.slice(0, 2).join('|'); if (c.dataset.t !== t) { c.dataset.t = t; c.hidden = !t; c.replaceChildren(...(t ? [el('b', null, falta ? '📜 LETREROS' : '👥 MISIÓN EN EQUIPO'), ...L.slice(0, 2).map(x => el('span', null, x))] : [])); }
}
/* Todas las misiones son del equipo: lo que hace cualquiera de sus estudiantes suma al mismo avance, en la pantalla de todos. Lo de los personajes del juego solo cuenta en los cuatro logros de COLAB */
function suma(a, clave, n, u) {
  const i = metas()[a].findIndex(m => m[0] === clave); if (!(n > 0) || i < 0 || enFinal || hechasYa()[a]) return; const c = expertas() ? 'pasos2' : 'pasos'; st[c] = st[c] || {}; const M = metas()[a], q = st[c][a] = st[c][a] || [0, 0], antes = q[i]; q[i] += n; if (u && u.humano && antes < M[i][1]) st.ayuda = (st.ayuda || 0) + Math.min(n, M[i][1] - antes); verMisiones();
  if (!COLAB.includes(clave) && antes < M[i][1]) flota(P.u[0].x, 2.9, P.u[0].z, (u && !u.humano ? (u.nombre || 'Compañero') + ': ' : '') + M[i][2] + ' ' + paso_(a, i) + '/' + M[i][1], false); if (q.every((v, k) => v >= M[k][1])) cumplida(a);
}
function pasos(e) {
  const u = e.u, por = e.por; if (e.k === 'cansado' && por === P.u[0]) st.kos = (st.kos || 0) + 1; if (e.k === 'toque' && por === P.u[0]) { st.dano = (st.dano || 0) + e.dano; st.golpes = (st.golpes || 0) + 1; } if (e.k === 'vender' && u && u.humano && notiYa && notiYa.por) st.noti = (st.noti || 0) + (e.noti || 0); if (e.k === 'toque') { if (por && !por.eq && u && u.eq && real(por) && por.w >= 0) suma(por.w, 'golpe', 1, por); return; } if (!u || u.eq) return; const es = real(u);
  if (e.k === 'sube' && es) { suma(1, 'sube', e.v, u); if (e.v >= 3) suma(1, 'express', 1, u); } else if (e.k === 'aporta' && es) suma(2, 'aporta', 1, u); else if (e.k === 'gana') logro(1, 'cobra', 1, u); else if (e.k === 'reto') logro(e.r, e.r ? 'vuelo' : 'barco', 1, u);
  else if (e.k === 'vender') { if (e.w === 2) logro(2, 'medicina', e.med || 0, u); if (es && (e.w === 0 || e.w === 3)) { suma(e.w, 'vende', e.n, u); suma(e.w, 'importa', e.x, u); } if (es && e.w !== 2) suma(2, 'medfuera', e.med, u); }
}
/* El avance viaja también con la posición en la sala (campo lugar, que este juego no usaba). Como solo crece, cada quien se queda con el mayor
   de su equipo: así quien recargó o perdió la señal vuelve a tener lo mismo que los demás */
const EXP = 2 ** 40, avanceTxt = () => REG.reduce((t, a) => t + [0, 1].reduce((x, k) => x + (hechasYa()[a] ? metas()[a][k][1] : paso_(a, k)) * 2 ** (5 * (a * 2 + k)), 0), expertas() ? EXP : 0);
function igualar() {
  if (!vistaSala) return; const previo = igualar.previo || {}; igualar.previo = Object.fromEntries(vistaSala.jugadores.map(j => [j.id, j.lugar]));   /* usa el resumen de la lectura anterior: lo de ahora puede incluir una venta cuyo aviso directo aún viene en camino, y se contaría dos veces */
  const m = lugarMio(); if (!m || enFinal || st.fase !== 'arena' || !P) return; let algo = false;
  for (const j of vistaSala.jugadores) { const q = leerLugar(vistaSala.eq[j.id]); if (!q || j.id === sala.yoId || q.g !== m.g || Math.floor(q.s / 3) !== Math.floor(m.s / 3) || !(previo[j.id] > 0)) continue; const lug = previo[j.id], ex = lug >= EXP, c = ex ? lug - EXP : lug;
    if (ex && !expertas()) REG.forEach(a => { if (!(st.mis || {})[a]) cumplida(a); }); if (ex !== expertas()) continue; const k = ex ? 'pasos2' : 'pasos'; st[k] = st[k] || {};
    for (const a of REG) { if (hechasYa()[a]) continue; const l = st[k][a] = st[k][a] || [0, 0]; [0, 1].forEach(i => { const v = Math.floor(c / 2 ** (5 * (a * 2 + i))) % 32; if (v > l[i]) { l[i] = v; algo = true; } }); if (l.every((v, i) => v >= metas()[a][i][1])) cumplida(a); if (expertas() !== ex) return; } }
  if (algo) verMisiones();
}
/* Quién apartó cada región en el equipo */
const va = a => (!planEq || !comun || st.agotado ? '' : st.plan && st.plan.sala === sala.id && st.plan.region === a ? 'Tú' : planEq.dueno(a));
const verMisiones = () => {
  const m = hechasYa(), ex = expertas(), aqui = P && !enFinal ? P.vista : -1, fin_ = el('span', 'mision final' + (enFinal ? ' aqui' : '')), pu = el('span'), ra = el('span'), reg = el('div', 'tk-regiones');
  fin_.append(el('b', null, '⚔ Batalla final'), el('em')); fin_.style.setProperty('--c', '#e2561c'); pu.id = 'tkCrece'; pu.append(el('b'), el('i')); ra.id = 'tkRacha'; ra.hidden = true;
  const detalle = a => { const l = el('small'); metas()[a].forEach((q, k) => { const v = paso_(a, k); l.append(el('i', v >= q[1] ? 'ok' : '', (v >= q[1] ? '✓ ' : '') + (equipoN() > 1 ? '👥 ' : '') + q[2] + ' ' + v + '/' + q[1])); }); return l; };
  reg.append(...REG.map(a => { const s = el('span', 'mision' + (m[a] ? ' ya' : aqui === a ? ' aqui' : '')), q = va(a), b = el('b', null, (m[a] ? '✓ ' : '☐ ') + MUNDOS[a].nombre + (q && !m[a] ? ' · ' + q : '')); b.dataset.c = (m[a] ? '✓' : '☐') + MUNDOS[a].nombre.slice(0, 3); s.append(b); if (!m[a]) s.append(detalle(a)); s.style.setProperty('--c', MUNDOS[a].color); return s; }));
  /* al empezar la pantalla queda limpia: las regiones salen cuando alguien aparta una o se completa una misión */
  reg.hidden = !ex && !REG.some(q => m[q] || va(q));
  const L = [pu, ra, el('strong', ex ? 'experta' : '', (ex ? '★ EXPERTAS ' : 'MISIONES ') + nHechas() + '/4'), reg]; if (aqui >= 0 && !m[aqui]) { const d = el('span', 'mision aqui detalle'); d.style.setProperty('--c', MUNDOS[aqui].color); d.append(detalle(aqui)); L.push(d); }
  const vi = el('span', 'vidas'); vi.id = 'tkAporte'; vi.style.setProperty('--c', '#e2476f'); L.push(vi, fin_); const c = el('span', premio() ? 'ya' : ''); c.id = 'tkCol'; c.style.setProperty('--c', '#c98a00'); L.push(c); $('tkMis').replaceChildren(...L); verColeccion(); verCrece(); verFalta(); verAporte(); if (P) P.ocupa = enFinal ? null : REG.map(a => (m[a] || !planEq ? '' : planEq.dueno(a))); if (E3) { E3.misiones(m, REG.map(a => (m[a] ? '' : va(a)))); E3.letreros(REG.map(a => [0, 1].map(k => m[a] || paso_(a, k) >= metas()[a][k][1] ? 2 : ex ? 1 : 0))); } if (leyendo !== null && P) pintaGuia(); };
/* Vida que el estudiante le suma a su equipo para la batalla final: aciertos y misiones expertas */
const nExpertas = () => REG.filter(a => (st.mis2 || {})[a]).length, aporteYa = () => Math.min(ACIERTOS, Math.round(ACIERTOS * (st.bien || 0) / Math.max(1, N))) + MISION * nExpertas();
const verAporte = () => { if (P) P.u[0].aporte = aporteYa(); const e = $('tkAporte'); if (!e) return; e.hidden = !turnosFin() || enFinal || !aporteYa(); e.textContent = '❤ Vida extra +' + aporteYa() + ' %'; };
/* Cuánto falta para la batalla final, y la vida de cada equipo durante ella */
const verFalta = () => { const e = document.querySelector('#tkMis .final em'); if (!e) return; const s = comun && !st.agotado ? Math.ceil(inicioFinal(PLAN()) - (DURA - quedaS())) : 0, t = enFinal ? '¡AHORA!' : turnosFin() ? s > 0 ? 'en ' + Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0') : 'al final' : ''; if (e.textContent !== t) e.textContent = t; };
const turnosFin = () => (comun ? turnos() : N) >= 3;
function verVida() { const v = $('tkVida'); v.hidden = !enFinal || !P || !P.vidaMax; if (v.hidden) return; const q = porVida(), T = P.tope = Math.max(P.tope || 100, ...q); const ne = P.equipos; if (v.children.length !== ne) { while (v.children.length > 2) v.lastElementChild.remove(); for (let e = 2; e < ne; e++) v.append(v.children[1].cloneNode(true)); v.classList.toggle('cuatro', ne > 2); [...v.children].forEach((c, e) => { if (e) { c.style.setProperty('--b', ne > 2 ? EQUIPO[e] : ''); c.querySelector('b').textContent = ne > 2 ? NOMEQ[e].replace('Equipo ', '').toUpperCase() : 'RIVALES'; } }); }
  if (ne > 2) { const K = (P.salieron = P.salieron || {}); q.forEach((x, e) => { if (x > 0 || K[e]) return; K[e] = 1; if (cuenta > 0 || P.gana !== null) return; gran(e ? 'SALIÓ EL ' + NOMEQ[e].toUpperCase() : 'TU EQUIPO SE QUEDÓ SIN VIDA', e ? 'Quedan ' + q.filter(y => y > 0).length + ' equipos' : 'Mira quién gana. Tus puntos ya cuentan para el podio', null, e ? 2200 : 3600); $('tkGran').classList.add('chico'); sonar.cansado(1); }); document.body.classList.toggle('mirando', !(q[0] > 0)); }
  q.forEach((_, i) => { const c = v.children[i]; c.classList.toggle('fuera', !(q[i] > 0)); c.lastElementChild.style.setProperty('--v', q[i] / T * 100 + '%'); c.firstElementChild.lastElementChild.textContent = q[i] > 0 ? q[i] + ' %' : ne > 2 ? 'FUERA' : '0 %'; c.classList.toggle('poca', q[i] <= 25); }); }
const verColeccion = () => { const c = $('tkCol'); if (!c) return; const j = st.juntos || 0; c.textContent = (premio() ? '✓ ' : '') + 'Objetos ' + Math.min(j, COLECCION) + '/' + COLECCION + (premio() ? ' · +1' : ''); c.className = premio() ? 'ya' : ''; };
const porHacer = () => { const f = [1, 2, 3, 0].filter(a => !hechasYa()[a]).map(a => MUNDOS[a].nombre); return expertas() ? f.length ? 'Misiones expertas que faltan: ' + f.join(', ') : '¡LAS CUATRO EXPERTAS! Empiezas la batalla final con tres poderes' : 'Te falta: ' + f.join(', '); };
/* Rapidez: cuenta el tiempo que alguien del equipo está en esa región hasta cumplir la misión, así el orden no da ventaja. Hasta 60 s, 10 puntos; baja hasta 0 a los 4 minutos */
const claveT = a => a + (expertas() ? 'x' : ''), porRapidez = s => Math.max(0, Math.min(10, Math.round(10 * (240 - s) / 180)));
function correMision(dt) { if (enFinal) return; const t = st.tmis = st.tmis || {}, H = hechasYa(); new Set(mios().map(u => u.w)).forEach(w => { if (w >= 0 && !H[w]) { const k = claveT(w); t[k] = (t[k] || 0) + dt; } }); }
function cumplida(a) {
  const tm = (st.tmis || {})[claveT(a)], seg = Math.round(tm || 0), ra = tm ? porRapidez(seg) : 0;   /* sin tiempo medido (acaba de entrar): sin premio de rapidez */ st.rapidez = (st.rapidez || 0) + ra;
  const ex = expertas(), k = ex ? 'mis2' : 'mis'; st[k] = st[k] || {}; st[k][a] = 1; const abre = !ex && expertas(); const aqui = P.u[0].w === a; if (a && !ex && aqui) P.u[0].regreso = 2.2; P.hechas = expertas() ? null : st.mis; guardar(); verMisiones();
  setTimeout(() => { if (st.fase !== 'arena') return; gran(abre ? '★ ¡SE ABRE LA RONDA EXPERTA!' : '✓ MISIÓN ' + (ex ? 'EXPERTA' : 'CUMPLIDA') + ': ' + MUNDOS[a].nombre.toUpperCase(), abre ? 'Cuatro misiones nuevas. Cada una da ' + MISION + ' % más de vida para la batalla final' : (ex ? '+' + MISION + ' % de vida. ' : '') + '+5 puntos' + (ra ? ' y +' + ra + ' por rapidez' : '') + ' (' + Math.floor(seg / 60) + ':' + String(seg % 60).padStart(2, '0') + '). ' + (ex ? porHacer() : (a && aqui ? 'Vuelves a la base. ' : '') + porHacer()), null, abre ? 3600 : 2600); $('tkGran').classList.add('chico'); sonar.vender(4); if (abre && E3) E3.fiesta(); }, 500);
}
function tapar(a) { const v = $('tkPaso'), n = v.cloneNode(true); n.style.setProperty('--c', MUNDOS[a].color); n.firstElementChild.textContent = MUNDOS[a].nombre; n.hidden = false; n.addEventListener('animationend', () => { n.hidden = true; }); v.replaceWith(n); }
let refresco = 0;
function cuadro(now) {
  { const n = pausado || cerrada || terminado || !P ? 0 : st.fase === 'arena' && !presentando ? 1 : 0.4; const r = suenaRock(); musica(musicaSala() || r ? 0 : n); nivelSala(r ? 0 : st.fase === 'arena' && !presentando ? 1 : 0.5); }
  const dt = Math.min((now - ultimo) / 1000, 0.1); ultimo = now; let alfa = 1;
  if (listo && !comun && !pausado && !mirando && !cerrada && !document.hidden && !st.agotado && st.fase !== 'llega') st.relojMs = (st.relojMs || 0) + dt * 1000;
  if (st.fase === 'arena' && !st.agotado && !presentando && cuenta <= 0 && P && now - volcado > 5000) { volcar(); guardar(); }
  if (P && !document.hidden) {
    if (!pausado && !mirando && !cerrada && st.fase === 'arena') {
      if (cine) { /* la batalla espera */ }
      else if (presentando) { presentando.t -= dt; const s = Math.ceil(presentando.t - 0.4); if (s > 0 && presentando.n.textContent !== String(s)) { presentando.n.textContent = s; sonar.cuenta(); } if (presentando.t <= 0) { presentando = null; $('tkVersus').hidden = true; } }
      else if (cuenta > 0) { espera -= dt; if (espera <= 0) { if (cuenta === 3) gran(st.quedo ? (PLAN().final && comun ? 'SE ACABÓ EL TIEMPO: CUENTA COMO ERROR' : 'ESA QUEDA PARA EL FINAL') : enFinal ? '¡BATALLA FINAL!' : ultima() ? '¡ÚLTIMA RONDA!' : '¡AL MERCADO!', st.quedo ? (PLAN().final && comun ? 'Prepárate para la siguiente pregunta' : 'La respondes al terminar la partida, sin prisa') : enFinal ? (muchos() ? 'Gana el último equipo con vida' : 'Deja sin vida al equipo rival, en cualquier región') : ultima() ? (comun ? 'Vende hasta que el reloj llegue a cero' : 'Vende todo lo que puedas') : PRODUCTOS[P.demanda].nombre + ' se vende al doble', PRODUCTOS[P.demanda].id, ultima() || st.quedo ? 2300 : 1600), st.quedo = false; cuenta--; espera = cuenta === 2 ? 1.1 : 0.45; (cuenta ? sonar.cuenta : sonar.salida)(); } }
      else { acum += dt; let n = 0; if (compartida && red) red.tic(); while (acum >= PASO && n++ < 8 && !P.fin) { acum -= PASO; st.tiempoMs += PASO * 1000; P.paso(PASO, mando()); correMision(PASO); if (raton.baja) disparaRaton(); } if (n > 8) acum = 0; alfa = Math.min(1, acum / PASO); if (P.vista !== vista) cambiarPlaza(); sucesos(); const s = Math.ceil(P.quedan); if (s !== cuadro.s) { cuadro.s = s; if (s <= 5 && s > 0 && !ultima()) sonar.cuenta(); } if (P.fin) acabarRonda(); }
    } else if (!pausado && !mirando && !cerrada && st.fase === 'entre') { quedaFin -= dt; if (quedaFin <= 0) { st.fase = 'pasa'; siguiente(); } }
    const p3 = E3 && st.fase === 'tienda' && !capa.hidden ? E3.tienda() : null; if (p3 && p3.activo) p3.cuadro(dt); else if (cine) { if (!E3.cineCuadro(pausado ? 0 : dt)) finCine(); } else if (E3) { E3.render(P, now / 1000, pausado ? 0 : dt, { alfa, apunta: apunta() }); colocar(); }
    if (now - refresco > 90) { if (notiYa || (st.fase === 'arena' && !presentando)) noticias(); guiar(now); refresco = now; if (vistaSala !== igualar.de) { igualar.de = vistaSala; igualar(); } avisoEquipo(); tablero(); if (enFinal) { verVida(); avisosFinal(); } else verFalta(); }
  }
  if (!terminado) requestAnimationFrame(cuadro);
}

/* ══════════ Controles ══════════ */
const teclas = new Set(), pal = { x: 0, z: 0, id: null }, tira = { x: 0, z: 0, id: null, lejos: false }, raton = { x: 0, y: 0, hay: false, baja: false };
const enArena = () => P && !cine && !presentando && !mirando && st.fase === 'arena' && cuenta <= 0 && capa.hidden && !pausado && !cerrada && !P.fin;
function mando() { let x = pal.x, z = pal.z; if (teclas.has('a') || teclas.has('arrowleft')) x--; if (teclas.has('d') || teclas.has('arrowright')) x++; if (teclas.has('w') || teclas.has('arrowup')) z--; if (teclas.has('s') || teclas.has('arrowdown')) z++; return { x, z }; }
/* Mantener (barra espaciadora, botón rojo o clic) y soltar: lanzamiento cargado, más fuerte en cada etapa de 1 segundo */
const CARGA_S = 3, cg = { desde: 0, sono: 0 };
const cargaYa = () => cg.desde ? Math.min(1, (performance.now() - cg.desde) / 1000 / CARGA_S) : 0, empiezaCarga = () => { if (enArena()) { cg.desde = performance.now(); cg.sono = 0; } }, etapaYa = () => Math.floor(cargaYa() * 3 + 0.001), sueltaCarga = () => { const n = etapaYa(); cg.desde = 0; return P && P.u[0].tiros >= 1 ? n * CARGADO : 0; };
function verCarga() { const c = enArena() && !P.u[0].fuera && P.u[0].w >= 0 ? cargaYa() : 0, n = $('tkCarga'), et = Math.floor(c * 3 + 0.001); if (P) { P.u[0].cg = et; P.u[0].cgc = c; } if (!c) { if (P && (P.u[0].fuera || P.u[0].w < 0)) cg.desde = 0; n.hidden = true; return; } n.hidden = c < 0.12; if (et > cg.sono) { cg.sono = et; sonar.etapa(et); } n.dataset.n = et; n.classList.toggle('lista', c >= 1); n.style.setProperty('--c', Math.round(c * 360) + 'deg'); const q = E3.aPantalla(P.u[0].x, 0.8, P.u[0].z); n.style.transform = `translate(${q.x.toFixed(1)}px,${q.y.toFixed(1)}px) translate(-50%,-50%)`; }
function soltarTodo() { cg.desde = 0; teclas.clear(); pal.x = pal.z = 0; pal.id = tira.id = null; tira.lejos = raton.baja = false; document.querySelectorAll('.tk-palanca i,.tk-boton.tirar i').forEach(i => { i.style.transform = ''; }); }
const haciaRaton = () => { const q = E3 && E3.enSuelo(raton.x, raton.y); return q && { x: q.x - P.u[0].x, z: q.z - P.u[0].z }; };
function apunta() { if (!enArena()) return null; if (tira.lejos) return { x: tira.x, z: tira.z, fuerte: true, fijo: true }; if (!raton.hay) return null; const h = haciaRaton(); return h && Math.hypot(h.x, h.z) > 0.2 ? { ...h, fuerte: raton.baja } : null; }
const soltarRaton = () => { raton.baja = false; };
function disparaRaton(mas = 0) { const h = haciaRaton(); if (h) P.lanzar(h.x, h.z, Math.hypot(h.x, h.z) + mas); }
addEventListener('keydown', e => { if (/INPUT|SELECT|TEXTAREA/.test(e.target.tagName || '') || e.metaKey || e.ctrlKey || e.altKey) return; const k = e.key.toLowerCase();
  if (k === 'p' && st.fase === 'arena' && !e.repeat) return pausar(); if (k === 'm' && !e.repeat && st.fase === 'arena') return $('tkQue').click(); if (k === 't' && !e.repeat && planEq) return planEq.abrir(); if (!enArena()) return; if (/^(arrow|[wasd]$)/.test(k)) { teclas.add(k); e.preventDefault(); } else if (e.code === 'Space') { e.preventDefault(); if (!e.repeat && !cg.desde) { P.lanzarSolo(); empiezaCarga(); } } else if ((k === 'e' || k === 'q') && !e.repeat) usarPoder(); else if ((k === '1' || k === '2') && !e.repeat) usarItem(k - 1); });
addEventListener('keyup', e => { teclas.delete(e.key.toLowerCase()); if (e.code === 'Space' && cg.desde) { const m = sueltaCarga(); if (m && enArena()) P.lanzarSolo(m); } }); addEventListener('blur', soltarTodo);
const tactil = si => document.body.classList.toggle('tactil', si); tactil(matchMedia('(pointer: coarse)').matches);
addEventListener('pointerdown', e => { if (e.pointerType === 'touch') { tactil(true); raton.hay = false; } }, true);
$('tkEscena').addEventListener('pointermove', e => { if (e.pointerType !== 'touch') { raton.x = e.clientX; raton.y = e.clientY; raton.hay = true; } });
$('tkEscena').addEventListener('pointerdown', e => { if (e.pointerType === 'touch' || e.button || !enArena()) return; raton.x = e.clientX; raton.y = e.clientY; raton.hay = raton.baja = true; disparaRaton(); empiezaCarga(); }); addEventListener('pointerup', e => { if (e.pointerType === 'touch') return; if (raton.baja && cg.desde) { const m = sueltaCarga(); if (m && enArena()) disparaRaton(m); } raton.baja = false; });
function palanca(caja, o, alSoltar) { const bola = caja.querySelector('i'), lee = e => { const r = caja.getBoundingClientRect(), R = r.width / 2; let x = (e.clientX - r.left - R) / (R * 0.8), z = (e.clientY - r.top - R) / (R * 0.8); const l = Math.hypot(x, z); if (l > 1) { x /= l; z /= l; } o.x = x; o.z = z; o.lejos = l > 0.32; bola.style.transform = `translate(${x * R * 0.6}px,${z * R * 0.6}px)`; };
  caja.addEventListener('pointerdown', e => { o.id = e.pointerId; try { caja.setPointerCapture(e.pointerId); } catch (x) {} lee(e); e.preventDefault(); }); caja.addEventListener('pointermove', e => { if (e.pointerId === o.id) lee(e); });
  const fin = e => { if (e.pointerId !== o.id) return; if (alSoltar && e.type === 'pointerup') alSoltar(); o.id = null; o.x = o.z = 0; o.lejos = false; bola.style.transform = ''; }; caja.addEventListener('pointerup', fin); caja.addEventListener('pointercancel', fin); }
palanca($('tkMover'), pal); $('tkTirar').addEventListener('pointerdown', empiezaCarga); palanca($('tkTirar'), tira, () => { const m = sueltaCarga(); if (!enArena()) return; tira.lejos ? P.lanzar(tira.x, tira.z, Math.hypot(tira.x, tira.z) * TIPOS[st.tipo].tiro.alcance + m) : P.lanzarSolo(m); });
function usarPoder() { if (enArena() && !P.poder()) sonar.nada(); } $('tkPoder').addEventListener('pointerdown', e => { e.preventDefault(); usarPoder(); });
$('tkMudo').textContent = estaMudo() ? '🔇' : '🔊'; $('tkMudo').addEventListener('click', e => { $('tkMudo').textContent = alternarMudo() ? '🔇' : '🔊'; e.currentTarget.blur(); });
function pausar() { if (terminado) return; pausado = !pausado; soltarTodo(); $('tkPausa').textContent = pausado ? '▶' : '⏸'; const g = $('tkGran'); g.classList.remove('va'); g.textContent = pausado ? 'PAUSA' : ''; g.style.opacity = pausado ? 1 : ''; } $('tkPausa').addEventListener('click', e => { pausar(); e.currentTarget.blur(); });
document.addEventListener('visibilitychange', () => { ultimo = performance.now(); soltarTodo(); });

/* ══════════ Tablero y rótulos ══════════ */
function gran(t, s, icono, ms = 1500) { const g = $('tkGran'), m = el('small'); if (icono && FOTOS[icono]) m.append(foto(FOTOS[icono])); m.append(s || ''); g.replaceChildren(t, m); g.style.setProperty('--d', ms + 'ms'); g.classList.remove('va', 'chico'); void g.offsetWidth; g.classList.add('va'); }
function flota(x, y, z, t, mal) { if (!E3 || $('tkFlota').childElementCount > 9) return; const q = E3.aPantalla(x, y, z), b = el('b', mal ? 'mal' : '', t); b.style.transform = `translate(${q.x - 14}px,${q.y}px)`; $('tkFlota').append(b); setTimeout(() => b.remove(), 1000); }
let N3 = []; function nombres() { $('tkNombres').replaceChildren(); N3 = P.u.map(u => { const n = el('div', 'tk-nom' + (u.humano ? ' yo' : u.gente ? ' real' : '')), v = el('span', 'v'), i = el('i'), m = el('span', 'm'); n.style.setProperty('--c', u.humano ? '#5fe07a' : EQUIPO[u.eq]); v.append(i); n.append(el('b', null, u.humano ? 'TÚ' : u.nombre || TIPOS[u.tipo].nombre), v); const d = n.appendChild(el('span', 'debe')); d.hidden = true; const k = u.humano ? Array.from({ length: CARGAS }, (_, i) => i).map(() => m.appendChild(el('i'))) : []; if (u.humano) n.append(m); $('tkNombres').append(n); return { n, i, k, d }; }); }
/* Letrero del reto de la plaza, bajo su figura */
const nReto = $('tkReto'); let txtReto = '';
/* Misiones de varios pasos: el letrero dice solo lo que toca ahora */
let pita = 0;
function pasoMision() {
  const yo = P.u[0], w = P.vista, r = P.retos[w];
  if (w === 1) { const f = TREN.llega + TREN.entra - r.t, s = f + TREN.para; if (f < TREN.entra + 1.2 && f > 0 && P.t - pita > 5) { pita = P.t; sonar.tren(0.8); }
    if (r.cobro[0]) return ['bien', '¡Cobra ' + r.cobro[0] + ' puntos en la estación ' + (r.lado > 0 ? '→' : '←')]; if (f > 0) return [f < 4 ? 'mal' : '', f < 4 ? '¡Cuidado con la vía!' : 'Llega en ' + Math.ceil(f) + ' s: junta productos'];
    if (trenPara(r)) return r.carga[0] >= TREN.cupo ? ['bien', 'Tu vagón va lleno. Sale en ' + Math.ceil(s) + ' s'] : [yo.carga.length ? 'bien' : '', (yo.carga.length ? '¡Súbelos al tren! ' : 'Trae productos. ') + r.carga[0] + '/' + TREN.cupo + ' · sale en ' + Math.ceil(s) + ' s'];
    return r.carga[0] ? ['bien', 'Tu carga va en camino: ' + r.carga[0] * TREN.paga + ' puntos'] : ['pausa', 'El tren ya salió']; }
  if (yo.carga.includes(MEDICINA)) return ['bien', '¡Ya la tienes! Véndela en tu puesto: 9 puntos']; if (r.hace[0] > 0) return ['bien', 'Preparando… sale junto a la olla en ' + Math.ceil(r.hace[0]) + ' s'];
  if (medicina()) return yo.carga.length >= cupo(yo) ? ['mal', 'Llevas ' + cupo(yo) + ' productos: vende y vuelve por ella'] : ['bien', '¡Lista! Pasa por encima para cogerla'];
  return [yo.carga.some(k => origen(k) === 2 && !(r.hay[0] & 1 << k % 3)) ? 'bien' : '', yo.carga.some(k => origen(k) === 2 && !(r.hay[0] & 1 << k % 3)) ? '¡Llévalo a la olla!' : 'Trae uno de cada uno', r.hay[0]];
}
const medicina = () => P.productos.filter(q => q.w === 2 && q.k === MEDICINA && q.t > 0.4).sort((a, b) => Math.hypot(a.x - P.u[0].x, a.z - P.u[0].z) - Math.hypot(b.x - P.u[0].x, b.z - P.u[0].z))[0];
/* rótulo sobre la medicina que espera en el suelo; si queda fuera de la pantalla, se pega al borde e indica hacia dónde ir */
function senalar() {
  const n = $('tkCoge'), m = P.vista === 2 && !P.u[0].fuera && !P.u[0].carga.includes(MEDICINA) ? medicina() : null; n.hidden = !m; if (!m) return;
  const q = E3.aPantalla(m.x, 1.15, m.z), x = Math.max(62, Math.min(innerWidth - 62, q.x)), y = Math.max(96, Math.min(innerHeight - 90, q.y)), f = q.x < x - 8 ? '←' : q.x > x + 8 ? '→' : q.y < y - 8 ? '↑' : '↓', t = P.u[0].carga.length >= cupo(P.u[0]) ? 'MEDICINA ' + f : 'CÓGELA ' + f;
  if (n.textContent !== t) n.textContent = t; n.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%)`;
}
/* Batalla final: el círculo de la Costa se abre cada cierto tiempo y quien lo domina le quita vida al otro equipo */
let abierto = false, decidido = false;
function centro() {
  /* Sin rivales a la vista: dónde están, para que nadie dé vueltas por una región vacía */
  const R = P.u.filter(u => u.eq && u.w >= 0), aqui = R.some(u => u.w === P.vista), W = R.length ? REG.map(w => [R.filter(u => u.w === w).length, w]).sort((a, b) => b[0] - a[0])[0][1] : -1;
  if ((!aqui && W >= 0 && W !== P.vista) || P.vista) { nReto.hidden = aqui || W < 0; if (nReto.hidden) { txtReto = ''; return; } const n = R.filter(u => u.w === W).length, t = 'Hay ' + n + (n === 1 ? ' rival' : ' rivales') + ' en ' + (W % 3 ? 'la ' : W ? '' : 'la ') + MUNDOS[W].nombre; const K = 'v' + t + !!P.u[0].sale; if (K !== txtReto) { txtReto = K; nReto.className = 'mal'; nReto.replaceChildren(el('b', null, 'Aquí no hay rivales'), el('span', null, t + (P.u[0].sale ? '. Apártate y vuelve a pisar el túnel' : P.vista && W ? ': pasa por la Costa' : ''))); }
    const q = E3.aPantalla(0, 0, 1.9); nReto.style.transform = `translate(${q.x.toFixed(1)}px,${q.y.toFixed(1)}px) translate(-50%,0)`; return; }
  const r = P.retos[0], t = r.pausa > 0 ? 'Se abre en ' + Math.ceil(r.pausa) + ' s' : r.eq < 0 ? 'Entra: quita ' + Math.round(DOMINA * 100) + ' % de vida' : r.eq ? '¡Los rivales lo están ganando!' : '¡Aguanten! ' + Math.round(r.v * 100) + ' %', c = r.pausa > 0 ? 'pausa' : r.eq > 0 ? 'mal' : 'bien', k = 'f' + c + t;
  if (k !== txtReto) { txtReto = k; nReto.className = c; nReto.replaceChildren(el('b', null, 'Centro del mercado'), el('span', null, t)); }
  const q = E3.aPantalla(0, 0, 1.9); nReto.style.transform = `translate(${q.x.toFixed(1)}px,${q.y.toFixed(1)}px) translate(-50%,0)`;
}
function avisosFinal() {
  const a = !P.retos[0].pausa, d = P.decide(); if (cuenta > 0 || P.fin || P.gana !== null) return;
  if (a && !abierto) { gran('¡SE ABRIÓ EL CENTRO DE LA COSTA!', 'El equipo que lo domine le quita ' + Math.round(DOMINA * 100) + ' % de vida ' + (muchos() ? 'a los demás' : 'al otro'), null, 2400); $('tkGran').classList.add('chico'); sonar.vender(2); } abierto = a;
  if (d && !decidido) { gran('⚔ ¡TRAMO DECISIVO!', 'Desde ahora cada golpe quita más vida', null, 2600); $('tkGran').classList.add('chico'); sonar.fin(); } decidido = d; document.body.classList.toggle('decisivo', d);
}
function letrero() {
  senalar(); verCarga(); nReto.hidden = false; if (enFinal) return centro();
  if (P.vista % 3) { const [c, t, h] = pasoMision(), k = P.vista + c + t + h; if (k !== txtReto) { txtReto = k; nReto.className = c; nReto.replaceChildren(el('b', null, RETOS[P.vista].nombre)); if (h !== undefined) { const f = el('span', 'pide'); [6, 7, 8].forEach(q => { const i = foto(FOTOS[PRODUCTOS[q].id] || ''); i.className = h & 1 << q % 3 ? 'ya' : ''; f.append(i); }); nReto.append(f); } nReto.append(el('span', null, t)); }
    const q = E3.aPantalla(0, 0, P.vista === 1 ? 2.1 : 1.9); nReto.style.transform = `translate(${q.x.toFixed(1)}px,${q.y.toFixed(1)}px) translate(-50%,${P.vista === 1 ? '30' : '0'}%)`; return; }
  const r = P.retos[P.vista], R = RETOS[P.vista], yo = P.u[0], en = P.u.filter(u => u.w === P.vista && !u.fuera && Math.hypot(u.x, u.z) < RETO.r), nos = en.filter(u => !u.eq).length, pelea = nos > 0 && nos <= Math.max(...P.puestos.map((_, e) => e ? en.filter(u => u.eq === e).length : 0)), mio = en.includes(yo), que = P.vista ? 'vuelo' : 'barco';
  const t = r.pausa ? 'El círculo se abre en ' + Math.ceil(r.pausa) + ' s. Mientras, vende' : pelea ? '¡Saca a los rivales del círculo!' : mio ? '¡Quédate aquí! El ' + que + ' ya viene' : r.eq > 0 && r.v > 0.05 ? '¡Los rivales lo están ganando!' : 'Quédate en el círculo ' + RETO.seg + ' s y llega un ' + que;
  if (t !== txtReto) { txtReto = t; nReto.replaceChildren(el('b', null, R.nombre), el('span', null, t)); nReto.className = r.pausa ? 'pausa' : pelea || (r.eq > 0 && r.v > 0.05 && !mio) ? 'mal' : mio ? 'bien' : ''; }
  /* Si el círculo queda fuera de la pantalla (celular), el letrero se queda en el borde, del lado donde está */
  const q = E3.aPantalla(0, 0, RETO.r + 0.1), m = nReto.offsetWidth / 2 + 6, x = Math.max(m, Math.min(innerWidth - m, q.x)), y = Math.max(130, Math.min(innerHeight - 190, q.y)); nReto.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-20%)`; }
function colocar() { letrero(); P.u.forEach((u, i) => { const o = N3[i], ve = !u.fuera && P.seVe(u); o.n.style.visibility = ve ? 'visible' : 'hidden'; if (!ve) return; const q = E3.aPantalla(u.x, u.carga.length ? 2.75 : 2.15, u.z); o.n.style.transform = `translate(${q.x.toFixed(1)}px,${(q.y - 24).toFixed(1)}px)`; o.i.style.transform = `scaleX(${u.energia / u.max})`; const vence = u.debe > 0 ? Math.ceil(u.debe) : 0; if (vence !== o.vence) { o.vence = vence; o.d.hidden = !vence; o.d.textContent = '⏳ ' + vence; if (vence && u.humano) sonar.tic(vence < 3); } o.k.forEach((b, j) => b.style.setProperty('--k', Math.round(Math.max(0, Math.min(1, u.tiros + u.repone - j)) * 100) + '%')); }); }
function tablero(todo) {
  const m = P ? P.marcador : st.marcador; $('tkP0').textContent = m[0]; if (muchos()) { const t = m.join(); if (tablero.riv !== t) { tablero.riv = t; $('tkP1').replaceChildren(...m.slice(1).map((x, i) => { const s = el('span', null, x); s.style.setProperty('--c', EQUIPO[i + 1]); return s; })); } } else $('tkP1').textContent = m[1]; document.querySelector('.tk-marca.suya').classList.toggle('tres', muchos()); const s = P ? Math.ceil(P.quedan) : SEG, n = comun && !st.agotado ? turno().k + 1 : Math.min(N, Math.max(1, st.fase === 'pregunta' ? respondidas.size + 1 : respondidas.size)), tp = st.fase === 'arena' && enFinal ? 'Batalla final' : st.fase === 'arena' && ultima() ? 'Última ronda' : comun && !st.agotado ? 'Turno ' + n + ' de ' + turnos() : 'Pregunta ' + n + ' de ' + N + (st.fase === 'arena' ? ' · ronda ' + Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0') : ''); if ($('tkPreg').textContent !== tp) $('tkPreg').textContent = tp;
  if (P && !P.fin && st.fase === 'arena' && !presentando && !st.agotado) crecer();
  const c = P ? P.u[0].cargas : st.cargas; $('tkPoder').classList.toggle('listo', c > 0); $('tkPoderC').textContent = c || ''; if (st.tipo) { const t = c > 0 ? TIPOS[st.tipo].poder.toUpperCase() : 'ACIERTA PARA CARGAR'; if ($('tkPoderN').textContent !== t) $('tkPoderN').textContent = t; } const ch = document.querySelector('.sala-chip'), y = ch && ch.offsetHeight ? Math.round(ch.getBoundingClientRect().bottom + 6) + 'px' : ''; if ($('tkMis').style.top !== y) $('tkMis').style.top = y;
  const bo = P && st.fase === 'arena' && P.bolsa ? P.bolsa : comun ? st.bolsa || {} : {}, fi = Object.keys(bo).filter(k => bo[k] > 0), fs = fi.map(k => k + bo[k]).join(); if (fs !== tablero.items) { tablero.items = fs; $('tkItems').replaceChildren(...fi.slice(0, 2).map((id, n) => { const it = ITEMS.find(x => x.id === id), b = el('button', 'tk-boton item'); b.type = 'button'; b.dataset.item = id; b.style.setProperty('--c', it.color); b.setAttribute('aria-label', 'Usar ' + it.nombre); b.append(dibujo(id), el('span', null, it.nombre.split(' ')[0].toUpperCase()), el('kbd', null, n + 1)); if (bo[id] > 1) b.append(el('em', null, bo[id])); b.addEventListener('pointerdown', e => { e.preventDefault(); usarItem(n); }); return b; })); }
  const an = hayTienda() && (turno().k < PLAN().ks || turno().tienda), tm = an ? '🪙 ' + misMonedas() : ''; if ($('tkMon').textContent !== tm) { $('tkMon').textContent = tm; $('tkMon').hidden = !an; }
  if (todo) { const d = PR()[st.demanda]; $('tkDem').replaceChildren(foto(FOTOS[d.id] || ''), d.nombre + ' ×2'); $('tkDem').hidden = !respondidas.size || !!st.agotado; donde(); if (st.tipo) { $('tkIco0').src = (P && P.u[0].v ? fotoDe(P.u[0]) : FOTOS[st.tipo]) || ''; } $('tkIco1').hidden = true; $('tkIco0').hidden = !st.tipo; }
}

/* ══════════ Cierre por hora o por plazo, y final ══════════ */
function cerrarPartida(porSala) { cerrarTienda(); cortaCine(); if (dejaOir) { dejaOir(); dejaOir = null; } if (hud) hud.quitar(); if (red) red.cerrar(); if (terminado || cerrada) return; capa.hidden = true; $('tkVersus').hidden = true; /* con el reloj en cero la nota sale sola, aunque el podio ya haya cerrado la sala */ if (respondidas.size >= N || (porSala === true && comun && st.agotado)) { if (respondidas.size < N) { vel.interrumpir(); st.cerro = st.cerro || true; } volcar(); finalizar(); return; } volcar(); vel.interrumpir(); guardar(); cerrada = true; if (porSala === true) { avisoCerrada('Tu docente cerró la sala y la partida terminó. ' + (respondidas.size ? 'Respondiste ' + respondidas.size + ' de ' + N + ' preguntas y quedaron guardadas: tu docente decide si registra tu nota.' : 'No perdiste ningún intento.')); sesion.esperarNota(); } else sesion.tarea ? avisoPlazo(respondidas.size, N) : avisoTiempo(respondidas.size, N); }
sesion.alCerrarse(() => cerrarPartida());
function conectarSala() {
  sala.alCambiar(s => { if (s) { vistaSala = s; if (comun && s.id === sala.id && !st.agotado && turno().k >= 2 && s.jugadores.length > 3) { const j = s.jugadores.find(x => x.id === sala.yoId); if (j) st.peorPos = Math.max(st.peorPos || 0, j.pos); } if (s.ya) yaListos = s.ya; if (comun && s.id === sala.id && s.dura && s.dura !== DURA && !st.agotado) { const d = Math.round((s.dura - DURA) / 60); DURA0 = s.dura0 || DURA0; DURA = s.dura; if (listo && P && st.fase === 'arena' && d) { gran((d > 0 ? '+ ' : '− ') + Math.abs(d) + (Math.abs(d) === 1 ? ' MINUTO' : ' MINUTOS'), 'Tu docente cambió el tiempo de la partida', null, 2200); $('tkGran').classList.add('chico'); } } } }); comun = !sala.solo; if (comun) { DURA = sala.dura || DURA; DURA0 = sala.dura0 || DURA; if (st.salaId !== sala.id) { st.salaId = sala.id; st.salaBase = st.ventas; st.marcador = [0, 0]; st.agotado = st.aviso60 = st.cerro = false; st.monBien = st.gastado = 0; st.bolsa = {}; st.comprados = {}; st.unidades = []; st.mis = {}; st.pasos = {}; st.mis2 = {}; st.pasos2 = {}; st.tmis = {}; st.rapidez = 0; st.ptsBien = 0; st.dano = 0; st.kos = 0; st.gana = st.vidas = st.vidaYa = null; st.juntos = 0; st.bien = st.racha = st.ptsRacha = st.nv = 0; st.listoEn = null; st.abre = null; /* una pregunta abierta en una partida anterior no arrastra su tiempo */ guardar(); } }
  hud = tableroSala(sala, { alTerminar: s => { salaFin = s; } }); sala.alCerrarse(() => cerrarPartida(true));
  sala.mover(() => ({ lugar: avanceTxt(), dx: (st.listoEn || [0])[0], dy: (st.listoEn || [0, 0])[1], puntos: puntosSala(), prog: respondidas.size / N, llegada: 0 }), dormirOculto);
  /* El podio sale unos segundos después del reloj. A quien todavía le falta responder (o guardar su nota) se le muestra al terminar, sin interrumpirlo */
  const alFinal = Object.assign(Object.create(sala), { alPodio: f => sala.alPodio(async (js, yo) => { while (st.agotado && !terminado && !cerrada) await new Promise(r => setTimeout(r, 250)); f(js, yo); }) });
  podioEnJuego({ sala: alFinal, ada: sesion.examen.titulo || '', curso: sesion.estudiante.curso, vel, jugando: () => !terminado && !cerrada, ocupado: () => !capa.hidden || cine, alAbrir() { mirando = true; soltarTodo(); }, alCerrar() { mirando = false; ultimo = performance.now();
    if (!comun || sala.solo) return; const id = sala.id; miPremio(sala.yoId, id).then(async m => { if (!m || !document.body.classList.contains('en-final')) return; const q = (vistaSala && vistaSala.jugadores.find(j => j.id === sala.yoId)) || {}; await verPremio(m, q.personaje || st.tipo); const t = el('p', 'tk-recono', m.p.cara + ' Tu reconocimiento: ' + m.p.titulo + '. ' + m.texto); t.style.setProperty('--c', m.p.color); $('final').prepend(t); }).catch(() => {}); } });
}
async function finalizar() {
  if (terminado) return; const n = respondidas.size, vistas = new Set([...respondidas, ...Object.keys(st.dejadas || {}).map(Number)]).size, pasadas = vistas - n, corta = !!st.cerro && n < N;
  if (corta && (!n || vistas * 2 < N)) {   /* entró tarde, se desconectó o no respondió nada: decide el docente */ guardar(); cerrada = true; if (hud) hud.quitar(); if (red) red.cerrar(); avisoCerrada('Terminó la partida. Respondiste ' + n + ' de ' + N + ' preguntas' + (n ? ' y te apareció menos de la mitad' : '') + '. Todavía no tienes nota; tu docente decide si la registra o si continúas otro día.'); const h = document.querySelector('.sala-cerrada h2'); if (h) h.textContent = 'TERMINÓ LA PARTIDA'; sesion.esperarNota(); return; }
  st.fase = 'fin'; guardar(); terminado = true; if (red) red.cerrar(); musica(0); nivelSala(0.5); const salaTermina = sala ? sala.terminar() : null, /* en paralelo: no demora ni condiciona la nota */ a = st.marcador[0], b = rival(st.marcador), varios = st.marcador.length > 2, sg = Math.round(st.tiempoMs / 1000), tiempo = Math.floor(sg / 60) + ':' + String(sg % 60).padStart(2, '0');
  const res = await sesion.terminar({ sobre: corta ? 'aparecidas' : undefined, vistas, pasadas: Object.keys(st.dejadas || {}).map(Number).sort((a, b) => a - b), sala: comun ? sala.id : '', metricas: { ...vel.metrica(), ventas: st.ventas + otros(), cansados: st.cansados, timeMs: Math.round(st.tiempoMs) } });
  if (hud) hud.quitar(); $('juego').hidden = true; document.body.classList.add('en-final');
  sesion.mostrarResumen($('final'), res, { titulo: (st.gana != null ? st.gana === 0 : a > b) ? (comun && st.vidas ? '¡GANARON LA BATALLA FINAL!' : '¡GANÓ TU EQUIPO!') : (st.gana != null ? st.gana > 0 : a < b) ? (varios && st.gana > 0 ? 'GANÓ EL ' + NOMEQ[st.gana].toUpperCase() + (comun && st.vidas ? ' LA BATALLA FINAL' : '') : comun && st.vidas ? 'PERDIERON LA BATALLA FINAL' : 'GANARON LOS RIVALES') : '¡EMPATE EN LA PLAZA!', subtitulo: st.vidas ? 'En la batalla final cuenta la vida del equipo. ' + porQue() + (comun ? ' El primer lugar es aparte: lo gana el equipo con mejor promedio de puntos. Los tuyos: ' + puntosSala() + ' (' + misPuntos() + ').' : '') : 'Tu equipo vendió ' + a + (varios ? ' y el mejor rival, ' : ' y los rivales, ') + b + '.', datos: [st.vidas ? [st.vidas[0] + ' % a ' + rival(st.vidas) + ' %', varios ? 'Tu vida y la del mejor rival' : 'Vida de los equipos'] : [a + ' a ' + b, 'Marcador'], [st.ventas, 'Tus ventas'], vel.activa ? [vel.texto(), 'Tiempo de respuesta'] : [tiempo, 'Tiempo en la plaza']],
    extras: [...(vel.activa ? [['Tiempo de respuesta (aciertos)', vel.texto()]] : []), ['Comerciante', TIPOS[st.tipo].nombre], ['Tus ventas', st.ventas], ['Misiones cumplidas', REG.filter(a => (st.mis || {})[a]).length + nExpertas() + ' de 8'], ...(st.extras && st.extras.length ? [['Preguntas adicionales', (st.exBien || 0) + ' de ' + st.extras.length + ' acertadas (no cambian la nota)']] : [])] });
  document.body.classList.remove('decisivo'); if (salaTermina) $('final').prepend(el('p', 'tk-mientras', (corta ? 'La partida terminó con el escape. Tu nota sale de tus aciertos entre las ' + vistas + ' preguntas que te aparecieron' + (pasadas ? ': dejaste pasar ' + pasadas + ', que ' + (pasadas === 1 ? 'cuenta' : 'cuentan') + ' como error' : '') + '. ' : '') + 'El podio de tu sala sale enseguida. Después puedes revisar aquí tus respuestas.'));
  if (salaTermina && JUEGO.sala.premio) sesion.esperarPremio(res, ({ antes, ahora }) => { const n = $('final').querySelector('.evf-nota-n'), f = x => String(x).replace('.', ','), c = el('p', 'tk-premio'); if (n) n.textContent = Number.isInteger(ahora) ? ahora.toFixed(1) : String(ahora); c.append(el('b', null, '🏆 ¡TU EQUIPO QUEDÓ EN PRIMER LUGAR!'), el('span', null, antes >= 10 ? 'Ya tenías 10, la nota más alta: el punto extra no la cambia.' : 'Cada integrante gana 1 punto extra: tu nota pasa de ' + f(antes) + ' a ' + f(ahora) + '.')); $('final').prepend(c); });
  if (salaTermina) salaTermina.then(s => { const t = tarjetaSala(salaFin || s, sala); if (t) $('final').append(t); }).catch(() => {});
}

/* ══════════ Arranque: al recargar en mitad de una ronda, esa ronda empieza de nuevo ══════════ */
requestAnimationFrame(t => { ultimo = t; requestAnimationFrame(cuadro); });
if (!st.tipo && !sesion.tarea && TIPOS[personajePrevio]) { st.tipo = personajePrevio; st.aliados = sortear(2, [st.tipo]); st.contra = sortear(3); guardar(); }
/* Quien vuelve (o llega) cuando la partida de la sala ya terminó no juega por su cuenta: solo ve el aviso. Si no se puede leer la sala, no se bloquea a nadie.
   st.salaId = la sala en que empezó este intento; se borra si el docente reinicia el intento, y una sala nueva lo recibe como siempre */
async function salaAcabada() {
  if (sesion.tarea || sesion.prueba || cerrada) return false; let v; try { v = await Promise.race([Store.getSala(), new Promise((_, no) => setTimeout(() => no(new Error('tarda')), 6000))]); } catch (e) { return false; }
  const para = { ada: sesion.examen.codigo, curso: sesion.estudiante.curso, prueba: false }; if (v && salaPara(v, para, ['fin'])) return true; if (v && salaPara(v, para)) return false; return !!st.salaId;
}
function yaTermino() {
  const n = respondidas.size; cerrada = true; capa.hidden = true; if (hud) hud.quitar(); if (red) red.cerrar();
  avisoCerrada('No es posible volver a entrar. ' + (n ? 'Respondiste ' + n + ' de ' + N + ' preguntas y quedaron guardadas: tu docente decide si registra tu nota.' : 'No perdiste ningún intento: podrás jugar cuando tu docente abra otra partida.')); const h = document.querySelector('.sala-cerrada h2'); if (h) h.textContent = 'ESTA PARTIDA YA TERMINÓ'; if (n) sesion.esperarNota();
}
const tarde = await salaAcabada(); if (tarde) yaTermino();
tablero(true); if (!st.tipo && !tarde) await elegir();
/* Se elige comerciante antes de entrar a la sala, para que salga con él en la lista y en el podio */
if (tarde) await entrarSala({ sesion, personaje: st.tipo || '' }).catch(() => {});   /* solo para pasar a la siguiente partida si el docente abre otra */
if (!sesion.tarea && !cerrada) { oirSala({ ada: sesion.examen.codigo, curso: sesion.estudiante.curso, prueba: sesion.prueba }).catch(() => {}); sala = await entrarSala({ sesion, personaje: st.tipo }); if (sala) { conectarSala(); if (sala.salida) { await salidaComun(sala, x => (x === 'ya' ? sonar.salida : sonar.cuenta)()); await new Promise(r => setTimeout(r, 700)); }   /* el «¡YA!» no debe tapar la primera pregunta */ } }
/* Quien vuelve (o llega) con la partida en marcha espera a saber su equipo antes de jugar: si no, pasaría esa batalla solo */
if (comun && !sala.salida && !cerrada && quedaS() > 0 && !lugarMio()) { abrir('', el('h2', null, 'BUSCANDO A TU EQUIPO…'), el('p', null, 'Un momento, por favor.')); for (let i = 0; i < 80 && !lugarMio() && !cerrada; i++) await new Promise(r => setTimeout(r, 100)); capa.hidden = true; }
if (comun && !sesion.prueba && !sala.salida && quedaS() <= 0) yaTermino();   /* el reloj ya llegó a cero, aunque la página del docente aún no lo marque */
listo = true; if (comun) st.fase = 'pregunta', st.qPos = null, capa.hidden = true; vigilar(); if (cerrada || terminado) { /* se acabó la clase mientras esperaba */ } else if (comun && !st.agotado) { /* la conduce ritmo() */ } else { if (st.fase !== 'pregunta') preparar(); if (!st.agotado && (st.fase === 'arena' || st.fase === 'listo')) empezarRonda(); else if (E3 && !st.agotado && !st.rondas && !respondidas.size) { st.fase = 'llega'; st.mundo = 0; preparar(); for (let i = 0; i < 16 && !llegar() && !E3.cineCalma(); i++) await new Promise(r => setTimeout(r, 150)); if (!llego) siguiente(); } else siguiente(); }
if (E3) { const sigue = () => { if (terminado || (st.fase === 'arena' && !presentando) || !capa.childElementCount) return void setTimeout(sigue, 900); if (E3.calentar()) setTimeout(sigue, 500); else E3.conEfk(() => terminado || st.fase !== 'arena'); }; setTimeout(sigue, 1200); }   /* prepara las otras plazas fuera de la partida */
window.__tk = { get rock() { return suenaRock(); }, get musica() { return sonidoSala(); }, musicaSala, get noticias() { return prog && prog.l; }, noticia: () => notiYa, probarHuida(g) { enFinal = true; st.gana = g; st.fase = 'entre'; huir(); }, get sala() { return sala; }, get queda() { return quedaS(); }, get DURA() { return DURA; }, set DURA(v) { DURA = v; }, st, sesion, respondidas, E3, get P() { return P; }, get red() { return red; }, get compartida() { return compartida; }, get mio() { return lugarMio(); }, get vistos() { return vistaSala ? vistaSala.jugadores.length : 0; }, turno, get plan() { return PLAN(); }, get monedas() { return misMonedas(); }, usarItem, get cuenta() { return presentando ? 9 : cuenta; }, get terminado() { return terminado; } };   /* solo para pruebas */

/* Celular: durante la batalla, dos dedos (palanca y botón) no deben ampliar la página */
const meta = document.querySelector('meta[name=viewport]'), VISTA = meta.content;
const alTamano = () => { if (window.visualViewport && visualViewport.scale > 1.02) { meta.content = VISTA + ', minimum-scale=1, user-scalable=no'; setTimeout(() => { meta.content = VISTA; }, 400); } };
let zoomT = 0; const enBatalla = () => st.fase === 'arena' && P;
document.addEventListener('touchstart', x => { const t = x.target; if (enBatalla() && x.cancelable && t.closest && !t.closest('button:not(.tk-boton), a, input, select, .tk-capa, #tkCapa')) x.preventDefault(); if (enBatalla() && Date.now() - zoomT > 1500) { zoomT = Date.now(); alTamano(); } }, { passive: false });
['gesturestart', 'gesturechange'].forEach(e => document.addEventListener(e, x => { if (st.fase === 'arena' && P) x.preventDefault(); }, { passive: false }));
document.addEventListener('touchmove', x => { if (x.touches.length > 1 && st.fase === 'arena' && P && x.cancelable) x.preventDefault(); }, { passive: false });
