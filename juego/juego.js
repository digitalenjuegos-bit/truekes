/* ══════════════════════════════════════════════════════════════════════════
   TRUEKES · Rivales del Mercado — arena vista desde arriba, original.
   Cada pregunta abre una ronda de arena (unos 200 segundos en total entre todas). Acertar carga el
   poder del estudiante; fallar se lo carga a un rival. La nota sale solo de los aciertos.
   Reglas de la arena: partida.js · dibujo: escena.js · evaluación: base/
   ══════════════════════════════════════════════════════════════════════════ */
import { crearVelocidad } from '../base/velocidad.js';
import { iniciarEvaluacion } from '../base/estudiante.js';
import { avisoTiempo } from '../base/candado.js';
import { avisoPlazo } from '../base/tareas.js';
import { crearCelebracion } from './celebrar.js';
import { sonar, musica, alternarMudo, estaMudo } from './sonido.js';
import { crearPartida, sortear, segundosPorRonda, TIPOS } from './partida.js';
import { MUNDOS, PRODUCTOS, mundoDe } from './mundos.js';
import { crearMapa } from './mapa.js';
import { crearEscena, EQUIPO } from './escena.js';
const $ = id => document.getElementById(id), el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
const foto = (src, alt = '') => { const i = el('img'); i.src = src; i.alt = alt; return i; };

/* ══════════ Portada ══════════ */
let portada = true, E3 = null, P = null;
const lista = crearEscena($('tkEscena')).then(e => { E3 = e; if (!e) document.body.insertAdjacentHTML('afterbegin', '<p class="ev-card">Este equipo no puede mostrar gráficos 3D. Prueba con otro navegador o computador.</p>'); let a = performance.now(); const c = t => { if (!portada || !E3) return; if (!document.hidden) E3.portada(t / 1000, Math.min(0.1, (t - a) / 1000)); a = t; requestAnimationFrame(c); }; requestAnimationFrame(c); });
$('tkComo').addEventListener('click', () => { $('tkComoCapa').hidden = false; }); $('tkComoCerrar').addEventListener('click', () => { $('tkComoCapa').hidden = true; });
let pausado = false, antesPausa = false, ultimo = performance.now();
const sesion = await iniciarEvaluacion({ raiz: $('inicio'),
  reglasExtra: 'Cada pregunta abre una ronda en la plaza: si aciertas, cargas tu poder; si fallas, un rival carga el suyo. Recoge productos y véndelos en tu puesto. Las ventas no cambian tu nota.',
  alAbrirDocente: () => { antesPausa = pausado; pausado = true; }, alCerrarDocente: () => { pausado = antesPausa; ultimo = performance.now(); } });
await lista;
const N = sesion.preguntas.length, respondidas = new Set(sesion.respondidas.map(a => a.pos)), SEG = segundosPorRonda(N), NIVEL_R = sesion.ajustes.rivales || 'normal';
const st = Object.assign({ fase: 'pregunta', qPos: null, tipo: null, aliados: null, contra: null, marcador: [0, 0], ventas: 0, cansados: 0, cargas: 0, rival: 0, demanda: 0, rondas: 0, tiempoMs: 0, mundo: 0, vista: -1 }, sesion.estadoGuardado || {});
const PR = () => MUNDOS[st.mundo].productos;   /* productos del mundo donde va */
let terminado = false, cerrada = false; const guardar = () => { if (!terminado) sesion.guardarEstado(st); };
const vel = crearVelocidad({ sesion, st, guardar });   /* solo para el ranking, nunca para la nota */
const FOTOS = E3 ? E3.retratos() : {};
portada = false; $('portada').hidden = true; $('tkComoCapa').hidden = true; document.body.classList.remove('en-portada'); $('juego').hidden = false; if (E3) E3.jugar();

/* ══════════ Tarjetas: elegir comerciante y responder ══════════ */
const capa = $('tkCapa'), card = $('tkCard'), celebra = crearCelebracion();
const abrir = (cls, ...h) => { card.className = 'ev-card tk-card ' + cls; card.replaceChildren(...h); capa.hidden = false; card.scrollTop = 0; soltarTodo(); };
function elegir() {
  const g = el('div', 'tk-elige'), f = el('div', 'tk-ficha'), claves = Object.keys(TIPOS); let cual = null;
  const ver = k => { cual = k; const T = TIPOS[k], barra = (n, v) => { const b = el('span', 'nivel'), i = el('i'); i.style.width = v * 100 + '%'; b.append(el('small', null, n), el('u')); b.lastChild.append(i); return b; }; g.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.tipo === k));
    const d = el('div', 'datos'), p = (a, b, c) => { const q = el('p'); q.append(el('b', null, a), b); if (c) q.append(el('em', null, c)); return q; }, ir = el('button', 'ev-btn verde', 'JUGAR CON ' + T.nombre.toUpperCase() + ' ▸'); ir.type = 'button'; ir.id = 'tkIr'; ir.addEventListener('click', () => { st.tipo = cual; st.aliados = sortear(2, [cual]); st.contra = sortear(3); guardar(); siguiente(); });
    d.append(el('h3', null, T.nombre), p('Lanza: ', T.lanza + '.'), p('⚡ ' + T.poder + ': ', T.desc + '.', T.eco), barra('Velocidad', (T.vel - 0.86) / 0.24), barra('Energía', (T.energia - 70) / 75), barra('Alcance', T.tiro.alcance / 9.5)); f.replaceChildren(foto(FOTOS[k] || ''), d, ir); };
  claves.forEach(k => { const b = el('button'); b.type = 'button'; b.dataset.tipo = k; b.append(foto(FOTOS[k + 0] || ''), el('b', null, TIPOS[k].nombre), el('small', null, TIPOS[k].rol)); b.addEventListener('click', () => ver(k)); g.append(b); });
  abrir('ancha', el('h2', null, 'ELIGE TU COMERCIANTE'), g, f); ver('kora');
}
/* La plaza se ve quieta detrás de la pregunta */
function preparar() { if (!st.tipo) return; P = crearPartida({ tipo: st.tipo, nivel: NIVEL_R, marcador: st.marcador, cargas: st.cargas, cargaRival: st.rival, segundos: SEG, demanda: st.demanda, mundo: st.mundo, aliados: st.aliados, contra: st.contra }); P.u.forEach(u => { u.x0 = u.x; u.z0 = u.z; }); vista = st.mundo; $('tkPaso').hidden = true; if (E3) { E3.mundo(st.mundo); E3.unidades(P); } nombres(); tablero(true); }
const mapa = crearMapa($('tkMapa'), N, { sonido: () => sonar.paso(1.6) });
async function siguiente() {
  if (cerrada || terminado) return; const p = sesion.preguntas.find(x => !respondidas.has(x.pos)); if (!p) return finalizar();
  const i = respondidas.size, m = mundoDe(i, N); st.fase = 'pregunta'; st.qPos = p.pos; if (!P || m !== st.mundo) { st.mundo = m; preparar(); } guardar(); tablero(true);
  if (st.vista !== i) { capa.hidden = true; soltarTodo(); await mapa.ir(i, FOTOS[st.tipo + 0]); st.vista = i; guardar(); if (cerrada || terminado || respondidas.size !== i) return; }
  const ops = el('div', 'tk-ops'), botones = p.options.map((o, i) => { const b = el('button', 'tk-op'); b.type = 'button'; b.append(el('b', null, 'ABCD'[i]), el('span', null, o)); b.addEventListener('click', () => responder(p, i, botones)); ops.append(b); return b; });
  abrir('', vel.reloj(p.pos), el('h2', null, 'PREGUNTA ' + (respondidas.size + 1) + ' DE ' + N), el('p', 'tk-q', p.q), ops);
}
function responder(p, i, botones) {
  if (cerrada || respondidas.has(p.pos)) return; const r = vel.contar(() => sesion.responder(p.pos, i)); respondidas.add(p.pos);
  if (r.ok) st.cargas = Math.min(3, st.cargas + 1); st.rival = r.ok ? 0 : 1; let d; do d = Math.floor(Math.random() * 3); while (st.rondas && d === st.demanda); st.demanda = d;
  (r.ok ? sonar.acierto : sonar.fallo)(); botones.forEach((b, k) => { b.disabled = true; if (k === r.correctaIdx) b.classList.add('ok'); else if (k === i) b.classList.add('bad'); }); r.ok ? celebra.acertar(botones[i], card) : celebra.fallar(botones[i], botones[r.correctaIdx]);
  card.append(el('p', 'tk-fb' + (r.ok ? '' : ' bad'), r.ok ? '¡Correcto! Cargaste tu poder: ' + TIPOS[st.tipo].poder + '.' : 'No era esa. La correcta es la ' + 'ABCD'[r.correctaIdx] + '. Un rival cargó su poder.')); if (r.explicacion) card.append(el('p', 'tk-exp', r.explicacion.replace(/\*\*/g, '')));
  const f = el('div', 'ev-row'), b = el('button', 'ev-btn verde', 'A LA PLAZA ▸'); b.type = 'button'; b.addEventListener('click', () => empezarRonda()); f.append(b); card.append(f); b.scrollIntoView({ block: 'nearest' }); b.focus({ preventScroll: true });
  st.fase = 'listo'; guardar();
}

/* ══════════ Rondas ══════════ */
let cuenta = 0, espera = 0, quedaFin = 0;
/* Presentación de los dos equipos, solo antes de la primera ronda */
let presentando = null;
function presentar() {
  const v = $('tkVersus'), n = el('b', 'n', '3'), fila = eq => { const f = el('div', 'fila ' + (eq ? 'suya' : 'mia')), L = P.u.filter(u => u.eq === eq); (eq ? L : [L[1], L[0], L[2]]).forEach((u, i) => { const T = TIPOS[u.tipo], c = el('div', 'carta' + (u.humano ? ' yo' : '')); c.style.animationDelay = (eq ? 0 : 0.18) + i * 0.09 + 's'; c.append(foto(FOTOS[u.tipo + eq] || ''), el('b', null, T.nombre), el('small', null, u.humano ? 'TÚ · ' + T.rol : T.rol)); if (u.cargas) c.append(el('em', null, '⚡')); f.append(c); }); return f; };
  const m = el('div', 'medio'); m.append(el('span', null, 'RIVALES'), el('i', null, '⇅'), el('span', null, 'TU EQUIPO')); const c = el('p', 'cuenta', 'El mercado abre en '); c.append(n); v.replaceChildren(fila(1), m, fila(0), c); v.hidden = false; presentando = { t: 3.4, n };
}
function empezarRonda() { if (cerrada || terminado) return; celebra.limpiar(); capa.hidden = true; const primera = !st.rondas && st.fase === 'listo'; st.fase = 'arena'; guardar(); preparar(); if (primera) presentar(); cuenta = 3; espera = 0; acum = 0; ultimo = performance.now(); }
function acabarRonda() { st.marcador = P.marcador.slice(); st.ventas += P.propias; st.fuera = (st.fuera || 0) + P.fuera; st.cansados += P.cansados; st.cargas = P.u[0].cargas; st.rival = 0; st.rondas++; st.fase = 'entre'; guardar(); sonar.fin(); const d = st.marcador[0] - st.marcador[1]; gran(respondidas.size >= N ? '¡TERMINÓ EL MERCADO!' : d > 0 ? '¡VAN GANANDO!' : d < 0 ? 'VAN PERDIENDO' : 'EMPATE', st.marcador[0] + ' a ' + st.marcador[1], null, 1900); quedaFin = 1.9; }
const PASO = 1 / 60; let acum = 0;
/* Lo lejano se oye más bajo y lo que está escondido no se delata */
const cerca = (x, z) => Math.max(0, 1 - Math.hypot(x - P.u[0].x, z - P.u[0].z) / 13), oye = u => u.humano ? 1 : P.seVe(u) || u.eq === 0 ? cerca(u.x, u.z) * 0.45 : 0;
if (E3) E3.alPisar = () => sonar.paso();
function sucesos() {
  for (const e of P.eventos.splice(0)) { const u = e.u, yo = u && u.humano, aqui = e.w === P.vista; if (E3 && aqui) E3.suceso(e); if (!aqui && e.k !== 'vender' && !yo) continue;   /* lo de otras plazas no se ve ni se oye */
    if (e.k === 'tomar' && yo) sonar.tomar(); else if (e.k === 'lanzar') { const a = oye(u); if (a > 0.08) sonar.lanzar(u.tipo, a); } else if (e.k === 'cae') { const a = cerca(e.x, e.z) * 0.6; if (a > 0.1) sonar.cae(e.tipo, a); } else if (e.k === 'vuelve') { if (yo) sonar.vuelve(); } else if (e.k === 'toque' && (yo || e.por.humano)) { sonar.choque(e.por.tipo); flota(e.x, 1.6, e.z, '-' + e.dano, yo); }
    else if (e.k === 'vender') { if (aqui) (u.eq ? sonar.rival : () => sonar.vender(e.n))(); const m = document.querySelector(u.eq ? '.tk-marca.suya' : '.tk-marca.mia'); m.classList.remove('sube'); void m.offsetWidth; m.classList.add('sube'); if (aqui) flota(u.x, 2, u.z, '+' + e.v + (yo && e.x ? ' ¡de otra región!' : ''), u.eq === 1); }
    else if (e.k === 'entra') { if (yo) { tapar(e.a); soltarRaton(); } sonar.entra(yo ? 1 : cerca(u.x, u.z) * 0.4); } else if (e.k === 'sale') { sonar.sale(yo ? 1 : cerca(u.x, u.z) * 0.4); if (yo) { gran(MUNDOS[e.w].nombre.toUpperCase(), u.carga.length ? 'Lo que traes vale doble en esta plaza' : 'Lo de aquí vale doble en otra región', null, 1700); $('tkGran').classList.add('chico'); } }
    else if (e.k === 'poder') { sonar.poder(u.tipo, yo ? 1 : 0.3 + cerca(u.x, u.z) * 0.35); if (yo) { gran(TIPOS[u.tipo].poder.toUpperCase(), TIPOS[u.tipo].eco, null, 2200); $('tkGran').classList.add('chico'); } else flota(u.x, 2.4, u.z, '⚡ ' + TIPOS[u.tipo].poder, u.eq === 1); }
    else if (e.k === 'cansado') { sonar.cansado(yo ? 1 : 0.25 + cerca(u.x, u.z) * 0.4); if (yo) gran('SIN ENERGÍA', 'Vuelves en 3 segundos', null, 2400); else flota(u.x, 1.8, u.z, 'SIN ENERGÍA', u.eq === 0); } }
}
/* Al entrar en un túnel: se tapa la pantalla con el color del destino y, a mitad del viaje, cambia la plaza */
let vista = -1;
const donde = () => { const m = MUNDOS[P ? P.vista : st.mundo], d = $('tkDonde'); d.textContent = m.nombre; d.style.setProperty('--c', m.color); d.hidden = !st.tipo; };
function cambiarPlaza() { vista = P.vista; if (E3) { E3.mundo(vista); E3.llega(P.u[0]); } donde(); }
function tapar(a) { const v = $('tkPaso'), n = v.cloneNode(true); n.style.setProperty('--c', MUNDOS[a].color); n.firstElementChild.textContent = MUNDOS[a].nombre; n.hidden = false; n.addEventListener('animationend', () => { n.hidden = true; }); v.replaceWith(n); }
let refresco = 0;
function cuadro(now) {
  musica(pausado || cerrada || terminado || !P ? 0 : st.fase === 'arena' && !presentando ? 1 : 0.4);
  const dt = Math.min((now - ultimo) / 1000, 0.1); ultimo = now; let alfa = 1;
  if (P && !document.hidden) {
    if (!pausado && !cerrada && st.fase === 'arena') {
      if (presentando) { presentando.t -= dt; const s = Math.ceil(presentando.t - 0.4); if (s > 0 && presentando.n.textContent !== String(s)) { presentando.n.textContent = s; sonar.cuenta(); } if (presentando.t <= 0) { presentando = null; $('tkVersus').hidden = true; } }
      else if (cuenta > 0) { espera -= dt; if (espera <= 0) { if (cuenta === 3) gran('¡AL MERCADO!', PRODUCTOS[P.demanda].nombre + ' se vende al doble', PRODUCTOS[P.demanda].id, 1600); cuenta--; espera = cuenta === 2 ? 1.1 : 0.45; (cuenta ? sonar.cuenta : sonar.salida)(); } }
      else { acum += dt; let n = 0; while (acum >= PASO && n++ < 8 && !P.fin) { acum -= PASO; st.tiempoMs += PASO * 1000; P.paso(PASO, mando()); if (raton.baja) disparaRaton(); } if (n > 8) acum = 0; alfa = Math.min(1, acum / PASO); if (P.vista !== vista) cambiarPlaza(); sucesos(); const s = Math.ceil(P.quedan); if (s !== cuadro.s) { cuadro.s = s; if (s <= 5 && s > 0) sonar.cuenta(); } if (P.fin) acabarRonda(); }
    } else if (!pausado && !cerrada && st.fase === 'entre') { quedaFin -= dt; if (quedaFin <= 0) { st.fase = 'pasa'; siguiente(); } }
    if (E3) { E3.render(P, now / 1000, pausado ? 0 : dt, { alfa, apunta: apunta() }); colocar(); }
    if (now - refresco > 90) { refresco = now; tablero(); }
  }
  if (!terminado) requestAnimationFrame(cuadro);
}

/* ══════════ Controles ══════════ */
const teclas = new Set(), pal = { x: 0, z: 0, id: null }, tira = { x: 0, z: 0, id: null, lejos: false }, raton = { x: 0, y: 0, hay: false, baja: false };
const enArena = () => P && !presentando && st.fase === 'arena' && cuenta <= 0 && capa.hidden && !pausado && !cerrada && !P.fin;
function mando() { let x = pal.x, z = pal.z; if (teclas.has('a') || teclas.has('arrowleft')) x--; if (teclas.has('d') || teclas.has('arrowright')) x++; if (teclas.has('w') || teclas.has('arrowup')) z--; if (teclas.has('s') || teclas.has('arrowdown')) z++; return { x, z }; }
function soltarTodo() { teclas.clear(); pal.x = pal.z = 0; pal.id = tira.id = null; tira.lejos = raton.baja = false; document.querySelectorAll('.tk-palanca i,.tk-boton.tirar i').forEach(i => { i.style.transform = ''; }); }
const haciaRaton = () => { const q = E3 && E3.enSuelo(raton.x, raton.y); return q && { x: q.x - P.u[0].x, z: q.z - P.u[0].z }; };
function apunta() { if (!enArena()) return null; if (tira.lejos) return { x: tira.x, z: tira.z, fuerte: true, fijo: true }; if (!raton.hay) return null; const h = haciaRaton(); return h && Math.hypot(h.x, h.z) > 0.2 ? { ...h, fuerte: raton.baja } : null; }
const soltarRaton = () => { raton.baja = false; };
function disparaRaton() { const h = haciaRaton(); if (h) P.lanzar(h.x, h.z, Math.hypot(h.x, h.z)); }
addEventListener('keydown', e => { if (/INPUT|SELECT|TEXTAREA/.test(e.target.tagName || '') || e.metaKey || e.ctrlKey || e.altKey) return; const k = e.key.toLowerCase();
  if (k === 'p' && st.fase === 'arena' && !e.repeat) return pausar(); if (!enArena()) return; if (/^(arrow|[wasd]$)/.test(k)) { teclas.add(k); e.preventDefault(); } else if (e.code === 'Space') { e.preventDefault(); P.lanzarSolo(); } else if ((k === 'e' || k === 'q') && !e.repeat) usarPoder(); });
addEventListener('keyup', e => teclas.delete(e.key.toLowerCase())); addEventListener('blur', soltarTodo);
const tactil = si => document.body.classList.toggle('tactil', si); tactil(matchMedia('(pointer: coarse)').matches);
addEventListener('pointerdown', e => { if (e.pointerType === 'touch') { tactil(true); raton.hay = false; } }, true);
$('tkEscena').addEventListener('pointermove', e => { if (e.pointerType !== 'touch') { raton.x = e.clientX; raton.y = e.clientY; raton.hay = true; } });
$('tkEscena').addEventListener('pointerdown', e => { if (e.pointerType === 'touch' || e.button || !enArena()) return; raton.x = e.clientX; raton.y = e.clientY; raton.hay = raton.baja = true; disparaRaton(); }); addEventListener('pointerup', e => { if (e.pointerType !== 'touch') raton.baja = false; });
function palanca(caja, o, alSoltar) { const bola = caja.querySelector('i'), lee = e => { const r = caja.getBoundingClientRect(), R = r.width / 2; let x = (e.clientX - r.left - R) / (R * 0.8), z = (e.clientY - r.top - R) / (R * 0.8); const l = Math.hypot(x, z); if (l > 1) { x /= l; z /= l; } o.x = x; o.z = z; o.lejos = l > 0.32; bola.style.transform = `translate(${x * R * 0.6}px,${z * R * 0.6}px)`; };
  caja.addEventListener('pointerdown', e => { o.id = e.pointerId; try { caja.setPointerCapture(e.pointerId); } catch (x) {} lee(e); e.preventDefault(); }); caja.addEventListener('pointermove', e => { if (e.pointerId === o.id) lee(e); });
  const fin = e => { if (e.pointerId !== o.id) return; if (alSoltar && e.type === 'pointerup') alSoltar(); o.id = null; o.x = o.z = 0; o.lejos = false; bola.style.transform = ''; }; caja.addEventListener('pointerup', fin); caja.addEventListener('pointercancel', fin); }
palanca($('tkMover'), pal); palanca($('tkTirar'), tira, () => { if (!enArena()) return; tira.lejos ? P.lanzar(tira.x, tira.z, Math.hypot(tira.x, tira.z) * TIPOS[st.tipo].tiro.alcance) : P.lanzarSolo(); });
function usarPoder() { if (enArena() && !P.poder()) sonar.nada(); } $('tkPoder').addEventListener('pointerdown', e => { e.preventDefault(); usarPoder(); });
$('tkMudo').textContent = estaMudo() ? '🔇' : '🔊'; $('tkMudo').addEventListener('click', e => { $('tkMudo').textContent = alternarMudo() ? '🔇' : '🔊'; e.currentTarget.blur(); });
function pausar() { if (terminado) return; pausado = !pausado; soltarTodo(); $('tkPausa').textContent = pausado ? '▶' : '⏸'; const g = $('tkGran'); g.classList.remove('va'); g.textContent = pausado ? 'PAUSA' : ''; g.style.opacity = pausado ? 1 : ''; } $('tkPausa').addEventListener('click', e => { pausar(); e.currentTarget.blur(); });
document.addEventListener('visibilitychange', () => { ultimo = performance.now(); soltarTodo(); });

/* ══════════ Tablero y rótulos ══════════ */
function gran(t, s, icono, ms = 1500) { const g = $('tkGran'), m = el('small'); if (icono && FOTOS[icono]) m.append(foto(FOTOS[icono])); m.append(s || ''); g.replaceChildren(t, m); g.style.setProperty('--d', ms + 'ms'); g.classList.remove('va', 'chico'); void g.offsetWidth; g.classList.add('va'); }
function flota(x, y, z, t, mal) { if (!E3 || $('tkFlota').childElementCount > 9) return; const q = E3.aPantalla(x, y, z), b = el('b', mal ? 'mal' : '', t); b.style.transform = `translate(${q.x - 14}px,${q.y}px)`; $('tkFlota').append(b); setTimeout(() => b.remove(), 1000); }
let N3 = []; function nombres() { $('tkNombres').replaceChildren(); N3 = P.u.map(u => { const n = el('div', 'tk-nom' + (u.humano ? ' yo' : '')), v = el('span', 'v'), i = el('i'), m = el('span', 'm'); n.style.setProperty('--c', u.humano ? '#5fe07a' : EQUIPO[u.eq]); v.append(i); n.append(el('b', null, u.humano ? 'TÚ' : TIPOS[u.tipo].nombre), v); const k = u.humano ? [0, 1, 2].map(() => m.appendChild(el('i'))) : []; if (u.humano) n.append(m); $('tkNombres').append(n); return { n, i, k }; }); }
function colocar() { P.u.forEach((u, i) => { const o = N3[i], ve = !u.fuera && P.seVe(u); o.n.style.visibility = ve ? 'visible' : 'hidden'; if (!ve) return; const q = E3.aPantalla(u.x, u.carga.length ? 2.75 : 2.15, u.z); o.n.style.transform = `translate(${q.x.toFixed(1)}px,${(q.y - 24).toFixed(1)}px)`; o.i.style.transform = `scaleX(${u.energia / u.max})`; o.k.forEach((b, j) => b.style.setProperty('--k', Math.round(Math.max(0, Math.min(1, u.tiros + u.repone - j)) * 100) + '%')); }); }
function tablero(todo) {
  const m = P ? P.marcador : st.marcador; $('tkP0').textContent = m[0]; $('tkP1').textContent = m[1]; const s = P ? Math.ceil(P.quedan) : SEG; $('tkReloj').textContent = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); $('tkReloj').classList.toggle('poco', st.fase === 'arena' && s <= 5);
  const c = P ? P.u[0].cargas : st.cargas; $('tkPoder').classList.toggle('listo', c > 0); $('tkPoderC').textContent = c || '';
  if (todo) { $('tkPreg').textContent = 'Pregunta ' + Math.min(N, Math.max(1, st.fase === 'pregunta' ? respondidas.size + 1 : respondidas.size)) + ' de ' + N; const d = PR()[st.demanda]; $('tkDem').replaceChildren(foto(FOTOS[d.id] || ''), d.nombre + ' ×2'); $('tkDem').hidden = !respondidas.size; donde(); if (st.tipo) { $('tkIco0').src = FOTOS[st.tipo] || ''; $('tkPoderN').textContent = TIPOS[st.tipo].poder.toUpperCase(); } $('tkIco1').hidden = true; $('tkIco0').hidden = !st.tipo; }
}

/* ══════════ Cierre por hora o por plazo, y final ══════════ */
function cerrarPartida() { if (mapa.abierto) mapa.cerrar(); if (terminado || cerrada) return; capa.hidden = true; $('tkVersus').hidden = true; if (respondidas.size >= N) { if (P && st.fase === 'arena') { st.marcador = P.marcador.slice(); st.ventas += P.propias; st.fuera = (st.fuera || 0) + P.fuera; st.cansados += P.cansados; } finalizar(); return; } vel.interrumpir(); guardar(); cerrada = true; sesion.tarea ? avisoPlazo(respondidas.size, N) : avisoTiempo(respondidas.size, N); }
sesion.alCerrarse(cerrarPartida);
async function finalizar() {
  if (terminado) return; st.fase = 'fin'; guardar(); terminado = true; musica(0); const [a, b] = st.marcador, sg = Math.round(st.tiempoMs / 1000), tiempo = Math.floor(sg / 60) + ':' + String(sg % 60).padStart(2, '0');
  const res = await sesion.terminar({ metricas: { ...vel.metrica(), ventas: st.ventas, cansados: st.cansados, timeMs: Math.round(st.tiempoMs) } });
  $('juego').hidden = true; document.body.classList.add('en-final');
  sesion.mostrarResumen($('final'), res, { titulo: a > b ? '¡GANÓ TU EQUIPO!' : a < b ? 'GANARON LOS RIVALES' : '¡EMPATE EN LA PLAZA!', subtitulo: 'Tu equipo vendió ' + a + ' y los rivales, ' + b + '.', datos: [[a + ' a ' + b, 'Marcador'], [st.ventas, 'Tus ventas'], vel.activa ? [vel.texto(), 'Tiempo de respuesta'] : [tiempo, 'Tiempo en la plaza']],
    extras: [...(vel.activa ? [['Tiempo de respuesta (aciertos)', vel.texto()]] : []), ['Comerciante', TIPOS[st.tipo].nombre], ['Tus ventas', st.ventas], ['Vendidos en otra región', st.fuera || 0], ['Rivales sin energía', st.cansados], ['Tiempo en la plaza', tiempo]] });
}

/* ══════════ Arranque: al recargar en mitad de una ronda, esa ronda empieza de nuevo ══════════ */
tablero(true); if (st.tipo && st.fase !== 'pregunta') preparar();
if (!st.tipo) elegir(); else if (st.fase === 'arena' || st.fase === 'listo') empezarRonda(); else siguiente();
if (E3) { const sigue = () => { if (terminado || (st.fase === 'arena' && !presentando) || !capa.childElementCount) return void setTimeout(sigue, 900); if (E3.calentar()) setTimeout(sigue, 500); else E3.conEfk(() => terminado || st.fase !== 'arena'); }; setTimeout(sigue, 1200); }   /* prepara las otras plazas fuera de la partida */
requestAnimationFrame(t => { ultimo = t; requestAnimationFrame(cuadro); });
window.__tk = { st, sesion, respondidas, E3, get P() { return P; }, get cuenta() { return presentando ? 9 : cuenta; }, get terminado() { return terminado; } };   /* solo para pruebas */
