/* Reglas de la arena de TRUEKES, sin pantalla ni navegador (se prueba con node qa/partida-test.mjs).
   Vista desde arriba, mapa vertical: tu puesto abajo, el de los rivales arriba. Dos equipos de tres recogen
   productos en la plaza y los venden en su puesto. En cada ronda un producto tiene más demanda y vale doble.
   Se lanzan paquetes (tres cargas que se reponen): cansan al rival; sin energía suelta lo que lleva y vuelve a su puesto.
   Las cuatro plazas están unidas por túneles: cada boca lleva a otra región, y lo que se vende fuera de su región vale doble.
   u.w es la plaza de cada uno (−1 mientras viaja) y p.vista, la del estudiante. Nada pasa de una plaza a otra salvo por un túnel.
   En la sala, varios estudiantes comparten la arena: p.modo = 'solo' (sin nadie más), 'manda' (este equipo lleva la cuenta de la
   arena) o 'sigue' (solo mueve a su personaje; lo demás llega de quien manda, ver red.js). u.gente = lugar de un estudiante;
   u.lejos = lo mueve otro equipo. Cada quien se ve abajo: para el segundo equipo el mapa está girado, y los mapas son simétricos.
   Nada de esto toca la nota: la nota sale solo de los aciertos. */
import { MUNDOS as MUNDOS2, mapaDe, ESQUINA, origen, RETO, TREN, trenEn, trenPara, TALLER, MEDICINA, RIO, enRio } from './mundos.js';
import { ITEMS } from './tienda.js';
export const ANCHO = 26, FONDO = 24, R = 0.45, CUPO = 3;
/* energia: aguante. tiro: n paquetes, abre (abanico en radianes), alcance, vel, dano, radio, empuja; y su truco:
   crece (se agranda), vuelve (regresa), globo (pasa sobre las cajas y golpea al caer), atraviesa, rebota, charco (deja una zona que frena).
   cerca: a qué distancia de un rival usa su poder un personaje del juego (0 = en cualquier momento) */
export const TIPOS = {
  kora: { nombre: 'Kora', rol: 'Veloz', vel: 1.07, energia: 90, tiro: { n: 1, abre: 0, alcance: 8, vel: 14, dano: 25, radio: 0.28, empuja: 2.5 }, lanza: 'Un paquete rápido que llega muy lejos', poder: 'Subsidio', desc: 'Tu equipo corre más rápido y recupera energía', eco: 'Un subsidio baja los costos y anima la actividad.', cerca: 0 },
  tasa: { nombre: 'Tasa', rol: 'Control', vel: 1, energia: 95, tiro: { n: 3, abre: 0.24, alcance: 6, vel: 11.5, dano: 14, radio: 0.26, empuja: 1.8 }, lanza: 'Tres sobres en abanico', poder: 'Alza de tasa', desc: 'Frena 4 segundos a los rivales cercanos', eco: 'Una tasa de interés más alta enfría el gasto.', cerca: 5 },
  arancel: { nombre: 'Don Arancel', rol: 'Defensa', vel: 0.94, energia: 120, tiro: { n: 1, abre: 0, alcance: 5.2, vel: 9.5, dano: 36, radio: 0.5, empuja: 7 }, lanza: 'Un baúl pesado que empuja', poder: 'Barrera', desc: 'Levanta una barrera que solo cruza tu equipo', eco: 'Un arancel dificulta la entrada de productos de fuera.', cerca: 4 },
  infla: { nombre: 'Infla', rol: 'Molesto', vel: 1.02, energia: 95, tiro: { n: 1, abre: 0, alcance: 6.4, vel: 8.5, dano: 28, radio: 0.24, empuja: 3, crece: 0.62 }, lanza: 'Un globo que se agranda mientras avanza', poder: 'Inflación', desc: 'Los rivales reponen sus lanzamientos mucho más lento', eco: 'Con inflación, el mismo dinero alcanza para menos.', cerca: 6 },
  lia: { nombre: 'Lía Demanda', rol: 'Recolectora', vel: 1.05, energia: 90, tiro: { n: 1, abre: 0, alcance: 5.6, vel: 11, dano: 19, radio: 0.32, empuja: 2, vuelve: true }, lanza: 'Una etiqueta que va y regresa', poder: 'Imán de demanda', desc: 'Atrae hacia ti los productos cercanos', eco: 'Cuando sube la demanda, más productos buscan ese mercado.', cerca: 0 },
  oferto: { nombre: 'Oferto', rol: 'Lanzador', vel: 0.97, energia: 105, tiro: { n: 1, abre: 0, alcance: 6.6, vel: 9, dano: 27, radio: 1.05, empuja: 4, globo: true }, lanza: 'Un saco por encima de las cajas', poder: 'Sobreoferta', desc: 'Hace aparecer tres productos a tu alrededor', eco: 'Si aumenta la oferta, hay más producto disponible.', cerca: 0 },
  nilo: { nombre: 'Nilo Ahorro', rol: 'Resistente', vel: 0.96, energia: 140, tiro: { n: 5, abre: 0.2, alcance: 3.6, vel: 11, dano: 12, radio: 0.22, empuja: 2 }, lanza: 'Un puñado de monedas a corta distancia', poder: 'Fondo de reserva', desc: 'Da un escudo a tu equipo', eco: 'Ahorrar en los buenos tiempos protege en los malos.', cerca: 5 },
  mona: { nombre: 'Mona Polio', rol: 'Estratega', vel: 0.99, energia: 95, tiro: { n: 1, abre: 0, alcance: 7.2, vel: 12, dano: 23, radio: 0.34, empuja: 2, atraviesa: true }, lanza: 'Un sello que atraviesa a varios rivales', poder: 'Monopolio', desc: 'Durante 4 segundos solo tu equipo puede recoger', eco: 'En un monopolio, una sola empresa controla la oferta.', cerca: 0 },
  chispa: { nombre: 'Chispa', rol: 'Inventor', vel: 1.03, energia: 90, tiro: { n: 1, abre: 0, alcance: 9.5, vel: 11.5, dano: 24, radio: 0.27, empuja: 2.2, rebota: true }, lanza: 'Una tuerca que rebota en las paredes', poder: 'Innovación', desc: 'Repone tus cargas y tus lanzamientos golpean más', eco: 'La innovación permite producir más con lo mismo.', cerca: 6 },
  eco: { nombre: 'Eco', rol: 'Apoyo', vel: 1, energia: 100, tiro: { n: 1, abre: 0, alcance: 6, vel: 10, dano: 20, radio: 0.32, empuja: 1.5, charco: true }, lanza: 'Una semilla que deja plantas que frenan', poder: 'Fondo verde', desc: 'Crea un jardín que devuelve energía a tu equipo', eco: 'Lo sustentable cuida hoy los recursos de mañana.', cerca: 0 }
};
/* Cuánto dura un combate: más energía y golpes más suaves para no cortar la batalla. Curas y escudos crecen igual que la energía */
export const AGUANTE = 2.85, SUAVE = 0.48;
/* Lanzamientos: 6 cargas que se reponen rápido; lanzando sin parar duran unos 15 segundos. Por eso cada golpe y su empujón son más suaves */
/* Mejoras del puesto (crece.js): 1 camina 8 % más rápido · 2 repone antes · 3 lleva un producto más */
export const cupo = u => CUPO + (u.nivel >= 3 ? 1 : 0);
export const CARGAS = 6, REPONE = 0.48, PAUSA = 0.42, EMPUJE = 0.55;
export const NIVEL = { suave: { vel: 0.79, reac: 0.55, tira: 0.4, falla: 0.28 }, normal: { vel: 0.87, reac: 0.4, tira: 0.6, falla: 0.17 }, dificil: { vel: 0.96, reac: 0.22, tira: 0.85, falla: 0.08 } };
/* Quién viaja: unos siguen al estudiante para que nunca juegue solo; otro de cada equipo comercia entre regiones */
const VIAJA = { 1: { sigue: 0.3 }, 2: {}, 3: { sigue: 0.9 }, 4: {}, 5: { sigue: 3 } };
/* Lanzamiento cargado por etapas (1, 2 y 3 segundos): cuánto crecen el golpe, el tamaño, el alcance y el empujón, y cuántos lanzamientos gasta */
export const ETAPAS = [null, { dano: 2, radio: 1.25, alcance: 1.15, empuja: 1.2, gasta: 1 }, { dano: 3.4, radio: 1.6, alcance: 1.35, empuja: 1.45, gasta: 2 }, { dano: 5, radio: 2.1, alcance: 1.6, empuja: 1.8, gasta: 2 }];
export const CARGADO = 100;   /* 100 por etapa, sumado a «hasta»: así viaja igual por la sala */
export const VIAJE = 0.7, PISA = 0.38;   /* segundos de viaje, y los que hay que quedarse en la boca: cruzar por encima no basta */
const ESPERA = 0.22, ADELANTA = 0.09;   /* segundos que compensan la demora de internet en una arena compartida */
const ALIADO = { vel: 0.9, reac: 0.4, tira: 0.5, falla: 0.2 };
/* Rivales de la batalla final: entre niveles hay menos distancia, porque aquí todo depende del combate */
const NIVEL_F = { suave: { vel: 0.84, reac: 0.46, tira: 0.5, falla: 0.22 }, normal: { vel: 0.9, reac: 0.34, tira: 0.68, falla: 0.14 }, dificil: { vel: 0.91, reac: 0.32, tira: 0.7, falla: 0.13 } };
/* En la batalla final los compañeros pelean más: el estudiante no puede quedarse solo contra tres */
const ALIADO_F = { vel: 0.9, reac: 0.37, tira: 0.58, falla: 0.18 };
/* Batalla final: vida de cada equipo por segundo previsto; normalmente termina antes del tope */
/* Vida extra del equipo (%): hasta ACIERTOS por responder bien y MISION por cada misión experta; se promedia entre sus estudiantes. Un equipo sin estudiantes lleva BONO_JUEGO */
export const ACIERTOS = 25, MISION = 5, BONO_JUEGO = 0.12;
/* En la batalla final, dominar el círculo de la Costa le quita vida al rival; en el último tramo (30 % del tiempo) cada golpe quita más */
export const DOMINA = 0.06, DECIDE = 0.3, FUERTE = 1.6;
export const VIDA = 18, REMONTA = 0.72;   /* al equipo que va perdiendo cada golpe le quita menos: la batalla se decide al final */
/* Deuda a plazo: segundos hasta que vence, energía que quita, segundos que espera en el suelo y distancia mínima a portales y puestos */
export const DEUDA = { plazo: 5, dano: 30, dura: 30, lejos: 1.6, puesto: 2.6 };
export const PUESTO = [{ x: 0, z: 9.6 }, { x: 0, z: -9.6 }], RADIO_PUESTO = 1.5;
/* Cuatro equipos: 0 y 2 abajo, 1 y 3 arriba (cada uno frente a otro, girado media vuelta). Vistos por el equipo `mi`: él es el 0 y queda abajo */
const PUESTO4 = [{ x: -ESQUINA, z: 9.6 }, { x: ESQUINA, z: -9.6 }, { x: ESQUINA, z: 9.6 }, { x: -ESQUINA, z: -9.6 }];
export const puestosDe = (equipos, mi = 0) => { const T = equipos > 2 ? PUESTO4 : PUESTO, g = mi % 2 ? -1 : 1; return T.map((_, e) => { const q = T[e === 0 ? mi : e === mi ? 0 : e]; return { x: q.x * g, z: q.z * g }; }); };
export const VIDA4 = 1;   /* vida por equipo cuando compiten cuatro, frente a la de dos */
const VAGON = [{ x: 0, z: 0, w: TREN.w, d: TREN.d, m: 'tren' }];
const C = 0.5, NX = ANCHO / C, NZ = FONDO / C, dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const dentro = (x, z, o, m) => Math.abs(x - o.x) < o.w / 2 + m && Math.abs(z - o.z) < o.d / 2 + m;
/* n personajes distintos, sin repetir los de `sin` */
export function sortear(n, sin = [], azar = Math.random) { const l = Object.keys(TIPOS).filter(k => !sin.includes(k)), r = []; while (r.length < n) r.push(l.splice(Math.floor(azar() * l.length), 1)[0]); return r; }
export function crearPartida({ tipo = 'kora', nivel = 'normal', marcador = [0, 0], cargas = 0, cargaRival = 0, segundos = 25, demanda = 0, aliados = null, contra = null, mundo = 0, azar = Math.random, equipo = null, modo = 'solo', bolsa = {}, final = false, vida = 0, antes = null, continua = false, equipos = 0 } = {}) {
  const NE = equipo ? equipo.length / 3 : equipos || 2, EQS = Array.from({ length: NE }, (_, i) => i), MUNDOS = mapaDe(NE), PUESTO = puestosDe(NE, equipo ? Math.floor(equipo[0].s / 3) : 0), lado = e => Math.sign(PUESTO[e].z), cada = v => EQS.map(() => v), previsto = vida / VIDA; if (NE > 2) vida = Math.round(vida * VIDA4);
  /* final: batalla por la vida del equipo (una sola barra para los tres). antes = la batalla anterior: se retoma donde quedó. continua = después sigue otra igual */
  const enMata = u => u.w >= 0 && MUNDOS[u.w].matas.some(o => dentro(u.x, u.z, o, -0.1));
  const al = equipo ? equipo.slice(1, 3).map(q => q.tipo) : aliados || sortear(2, [tipo], azar), ri = equipo ? equipo.slice(3).map(q => q.tipo) : contra || EQS.slice(1).flatMap(() => sortear(3, [], azar)), base = NIVEL[nivel] || NIVEL.normal, dif = final ? NIVEL_F[nivel] || NIVEL_F.normal : base;
  const nuevo = (id, eq, tipo, x, humano) => ({ id, eq, rol: id < 6 ? id : 3 + id % 3, tipo, w: mundo, va: null, pisa: 0, sale: false, humano: !!humano, nivel: 0, racha: 0, x: x += PUESTO[eq].x, z: PUESTO[eq].z, sx: x, x0: 0, z0: 0, vx: 0, vz: 0, dx: 0, dz: -lado(eq), carga: [], energia: TIPOS[tipo].energia * AGUANTE, max: TIPOS[tipo].energia * AGUANTE, escudo: 0, caro: 0, fuerte: 0, turbo: 0, quieto: 9, tiros: CARGAS, repone: 0, espera: 0, fuera: 0, lento: 0, rapido: 0, visto: 0, gx: 0, gz: 0, toque: 0, piensa: azar() * 0.3, meta: null, ia: eq ? dif : final ? ALIADO_F : ALIADO, cargas: 0, s: id, gente: !!humano, nombre: '', v: 0, lejos: false, desde: 0, muertes: 0, mia: [0, 0, 0], tx: x, tz: PUESTO[eq].z, visto_t: 0 });
  const p = { modo, equipos: NE, puestos: PUESTO, vida: cada(vida), vidaMax: vida, bono: cada(0), gana: null, hechas: null, bolsa: { ...bolsa }, bombas: [], diario: [], nEv: 1, acciones: [], nAc: 1, rival: cargaRival, mundo, enMata, noticia: null, brilla: k => k === MEDICINA || (p.noticia && p.noticia.k.includes(k) ? p.noticia.por > 0 : k === p.demanda), t: 0, quedan: segundos, marcador: cada(0).map((_, i) => marcador[i] || 0), propias: 0, cansados: 0, viajes: 0, fuera: 0, vista: mundo, desde: 0, demanda: mundo * 3 + demanda, productos: [], paquetes: [], barreras: [], eventos: [], sale: [0, 0.2, 0.4, 0.6], prox: 1, fin: false,
    u: [nuevo(0, 0, tipo, 0, true), nuevo(1, 0, al[0], -1.8), nuevo(2, 0, al[1], 1.8), ...EQS.slice(1).flatMap(e => [-1.8, 1.8, 0].map((x, i) => nuevo(e * 3 + i, e, ri[e * 3 - 3 + i], x)))], zonas: [], solo: null, retos: [0, 1, 2, 3].map(w => ({ eq: -1, v: 0, pausa: final ? 20 : 4, ...(w === 1 ? { t: 3, dir: 1, lado: 1, carga: cada(0), cobro: cada(0) } : w === 2 ? { hay: cada(0), hace: cada(0) } : {}) })) };
  if (equipo) p.u.forEach((u, i) => { const q = equipo[i]; Object.assign(u, { s: q.s, gente: q.gente, nombre: q.nombre, v: q.v, lejos: q.gente && i > 0 }); });
  const cargarRival = eq => { const l = p.u.filter(o => o.eq !== eq && !o.gente); if (l.length) l[Math.floor(azar() * l.length)].cargas = 1; };
  p.u[0].cargas = cargas; if (cargaRival && modo !== 'sigue') cargarRival(0);
  const di = (k, d) => { const e = { k, w: d.u ? d.u.w : -1, ...d }; p.eventos.push(e); if (p.modo === 'manda' && k !== 'cae' && k !== 'vuelve' && k !== 'sale' && k !== 'fin') p.diario.push({ ...e, cuantos: e.n, n: p.nEv++, t: p.t, ux: d.u.x, uz: d.u.z, dx: d.u.dx, dz: d.u.dz }); }, rivales = u => p.u.filter(o => o.eq !== u.eq && !o.fuera && o.w === u.w && u.w >= 0), nueva = k => p.noticia && k !== MEDICINA && p.noticia.k.includes(k), valor = (k, w) => { if (k === MEDICINA) return TALLER.vale; const n = nueva(k); return n && !p.noticia.por ? 1 : (k === p.demanda || origen(k) !== w ? 2 : 1) * (n ? p.noticia.por : 1); }, ajeno = (k, w) => k !== MEDICINA && origen(k) !== w;
  const bloques = (eq, w) => { let F = MUNDOS[w].fijos; if (w === 1 && trenPara(p.retos[1])) F = F.concat(VAGON); return p.barreras.length ? F.concat(p.barreras.filter(b => b.en === w && b.eq !== eq)) : F; };
  const libre = (x, z, eq = -1, m = R, w = mundo) => Math.abs(x) <= ANCHO / 2 - m && Math.abs(z) <= FONDO / 2 - m && !bloques(eq, w).some(o => dentro(x, z, o, m));
  /* Se ve a un rival si no está entre las matas, si está muy cerca o si acaba de lanzar o de recibir un paquete */
  const seVe = (v, eq) => v.w >= 0 && (v.eq === eq || v.visto > 0 || !enMata(v) || p.u.some(o => o.eq === eq && !o.fuera && o.w === v.w && dist(o, v) < 2.3));
  const tapa = (a, b, eq) => { const n = Math.ceil(dist(a, b) / 0.35); for (let i = 1; i < n; i++) { const x = a.x + (b.x - a.x) * i / n, z = a.z + (b.z - a.z) * i / n; if (bloques(eq, a.w).some(o => o.m !== 'agua' && dentro(x, z, o, 0.15))) return true; } return false; };

  /* Deuda a plazo: la trampa es un producto más, con la marca q.deuda = equipo que la dejó. El rival no ve ninguna diferencia; el equipo que la dejó no la recoge */
  const suya = (u, q) => q.deuda === undefined || q.deuda !== u.eq, sitioDeuda = u => libre(u.x, u.z, -1, 0.3, u.w) && !(u.w === 1 && Math.abs(u.z) < 1.3) && !MUNDOS[u.w].bocas.some(b => dist(b, u) < DEUDA.lejos) && !PUESTO.some(q => dist(q, u) < DEUDA.puesto);
  const acreedor = (e, u) => p.u.find(o => o.eq === e && activo(o)) || p.u.find(o => o.eq === e) || p.u.find(o => o.eq !== u.eq);
  function vencer(u) { const acr = u.acr ?? -1, n = u.carga.length; u.debe = 0; if (u.escudo > 0) { di('quiebra', { u, acr, n: 0, seguro: 1 }); return; } di('quiebra', { u, acr, n, seguro: 0 }); soltar(u); u.lento = 2; recibe(u, { u: acreedor(acr, u), dano: DEUDA.dano * AGUANTE, x: u.x, z: u.z, dx: 0, dz: 0, T: { empuja: 0 } }); }
  const sembrar = (w, x, z, k, de) => p.productos.push({ id: p.prox++, w, k, x, z, t: 0, de: de || null });
  function brotar(w) { for (let i = 0; i < 14; i++) { const a = azar() * 7, r = 1.7 + azar() * 2.4, x = Math.cos(a) * r * 1.7, z = Math.sin(a) * r; if (libre(x, z, -1, 0.35, w) && !(w === 1 && Math.abs(z) < 1.3) && !p.productos.some(q => q.w === w && dist(q, { x, z }) < 0.8) && !MUNDOS[w].bocas.some(b => dist(b, { x, z }) < 1.1)) return sembrar(w, x, z, w * 3 + Math.floor(azar() * 3)); } }
  for (let w = 0; w < 4; w++) for (let i = 0; i < (w === mundo ? 6 : 5) + (NE > 2 ? 3 : 0); i++) brotar(w);

  /* Camino: distancias desde la meta por la cuadrícula; el personaje va a la casilla vecina más cercana a ella */
  const D = new Float32Array(NX * NZ), Q = new Int32Array(NX * NZ * 4), mapas = {}; let sello = '';
  function mapa(eq, w) { const c = eq + NE * w; const s = p.barreras.map(b => b.id).join() + trenPara(p.retos[1]); if (s !== sello) { sello = s; for (const k in mapas) delete mapas[k]; }
    if (!mapas[c]) { const L = mapas[c] = new Uint8Array(NX * NZ); for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) L[j * NX + i] = libre((i + 0.5) * C - ANCHO / 2, (j + 0.5) * C - FONDO / 2, eq, R - 0.04, w) ? 1 : 0; } return mapas[c]; }
  function rumbo(u, m) {
    if (dist(u, m) < 0.9) return { x: m.x - u.x, z: m.z - u.z };
    const L = mapa(u.eq, u.w), ci = x => Math.max(0, Math.min(NX - 1, Math.floor((x + ANCHO / 2) / C))), cj = z => Math.max(0, Math.min(NZ - 1, Math.floor((z + FONDO / 2) / C)));
    D.fill(1e9); let a = 0, b = 0; const s = cj(m.z) * NX + ci(m.x), ui = ci(u.x), uj = cj(u.z); D[s] = 0; Q[b++] = s; let tope = 1e9;
    const pon = (q, d) => { if (L[q] && D[q] === 1e9) { D[q] = d; Q[b++] = q; } };
    while (a < b) { const q = Q[a++], i = q % NX, j = (q - i) / NX, d = D[q] + 1; if (d > tope) break; if (i === ui && j === uj) tope = d + 1;
      if (i > 0) pon(q - 1, d); if (i < NX - 1) pon(q + 1, d); if (j > 0) pon(q - NX, d); if (j < NZ - 1) pon(q + NX, d); }
    let mejor = null, md = 1e8;
    for (let e = -1; e <= 1; e++) for (let f = -1; f <= 1; f++) { const i = ui + f, j = uj + e; if ((!f && !e) || i < 0 || j < 0 || i >= NX || j >= NZ) continue;
      if (f && e && !(L[uj * NX + i] && L[j * NX + ui])) continue; const v = D[j * NX + i] + (f && e ? 0.4 : 0); if (v < md) { md = v; mejor = { i, j }; } }
    return mejor ? { x: (mejor.i + 0.5) * C - ANCHO / 2 - u.x, z: (mejor.j + 0.5) * C - FONDO / 2 - u.z } : { x: m.x - u.x, z: m.z - u.z };
  }
  /* Rival al que apunta solo: el más cercano que se ve, a tiro y sin cajas en medio */
  function blanco(u, extra = 0) { let m = null, md = TIPOS[u.tipo].tiro.alcance + extra; for (const v of rivales(u)) { const d = dist(u, v); if (d < md && seVe(v, u.eq) && !tapa(u, v, u.eq)) { md = d; m = v; } } return m; }
  /* Misión de la región para un personaje del juego: adónde ir, o null. Uno de cada equipo siempre la hace; los demás, si les queda de camino */
  /* Esperar moviéndose cerca de un punto, para no quedar de blanco fácil */
  function ronda(u, x, z, a, b) { if (u.meta && u.meta.ronda && dist(u, u.meta) > 0.7 && azar() < 0.7) return u.meta; for (let k = 0; k < 8; k++) { const q = { x: x + (azar() - 0.5) * 2 * a, z: z + (azar() - 0.5) * 2 * b, mision: true, ronda: true }; if (libre(q.x, q.z, u.eq, R + 0.05, u.w) && dist(q, u) > 0.7) return q; } return { x, z, mision: true }; }
  function mision(u) {
    const s = lado(u.eq), listo = u.rol === 2 || u.rol === 4 || (u.meta && u.meta.mision) || azar() < 0.3; if (!listo) return null;
    if (u.w === 1) { const r = p.retos[1], t = r.t - TREN.llega, fin = TREN.entra + TREN.para - 1; if (r.cobro[u.eq] && !p.u.some(o => o !== u && o.eq === u.eq && o.meta && o.meta.cobra)) return { x: r.lado * TREN.x, z: s * TREN.z, mision: true, cobra: true };
      if (u.carga.some(k => k !== MEDICINA) && r.carga[u.eq] < TREN.cupo && t > -4 && t < fin) return t < TREN.entra ? ronda(u, 0, (u.z >= 0 ? 1 : -1) * 2, 3.4, 0.5) : { x: Math.max(-3.2, Math.min(3.2, u.x)), z: (u.z >= 0 ? 1 : -1) * 1.6, mision: true }; }
    if (u.w === 2 && !u.carga.includes(MEDICINA)) { const r = p.retos[2], falta = k => origen(k) === 2 && !(r.hay[u.eq] & 1 << k % 3); if (r.hace[u.eq] > 0) return u.carga.length < cupo(u) ? ronda(u, 0, s * 2.1, 1.7, 0.4) : null;
      if (u.carga.some(falta)) return { x: Math.max(-1.6, Math.min(1.6, u.x)), z: (u.z >= 0 ? 1 : -1) * 1.9, mision: true };
      if (u.carga.length < cupo(u)) { const q = p.productos.filter(q => q.w === 2 && suya(u, q) && (q.k === MEDICINA || falta(q.k))).sort((a, b) => dist(a, u) - dist(b, u))[0]; if (q) return { x: q.x, z: q.z, id: q.id, mision: true }; } }
    return null;
  }
  const resta = () => (continua ? 99 : p.quedan);   /* si la batalla sigue después de la pregunta, nadie corre a vender antes de tiempo */
  /* Batalla final: cada personaje del juego busca al rival más cercano, aunque tenga que cambiar de región */
  function cazar(u) {
    const casa = { ...PUESTO[u.eq] }, L = p.u.filter(o => o.eq !== u.eq && !o.fuera && o.w >= 0), aqui = L.filter(o => o.w === u.w).sort((a, b) => dist(a, u) - dist(b, u))[0], al = TIPOS[u.tipo].tiro.alcance;
    if (u.energia < u.max * 0.28 && u.quieto < 2) return casa;
    if (aqui) return dist(aqui, u) > al * 0.75 || tapa(u, aqui, u.eq) ? { x: aqui.x, z: aqui.z } : ronda(u, u.x, u.z, 1.8, 1.8);
    if (!L.length) return ronda(u, 0, 0, 4, 4); const w = u.w > 0 ? 0 : L[u.s % L.length].w, b = MUNDOS[u.w].bocas.filter(q => q.a === w).sort((a, c) => dist(a, u) - dist(c, u))[0]; return b ? { x: b.x, z: b.z, boca: w } : casa;
  }
  function pensar(u) {
    const casa = { ...PUESTO[u.eq] }, v = blanco(u), mi = !final && resta() > 4 && u.energia > u.max * 0.3 ? mision(u) : null, otra = mi || final ? -1 : adonde(u);
    if (final) { u.meta = cazar(u); if (u.w === 0 && !p.retos[0].pausa && Math.hypot(u.x, u.z) < 9 && u === p.u.find(o => o.eq === u.eq && !activo(o) && !o.fuera && o.w === 0)) { if (!(u.punto && libre(u.punto.x, u.punto.z, u.eq, R + 0.1, 0)) || azar() < 0.2) for (let k = 0; k < 6; k++) { const a = azar() * 6.283, q = { x: Math.cos(a) * 2.3, z: Math.sin(a) * 2.3 }; if (libre(q.x, q.z, u.eq, R + 0.1, 0)) { u.punto = q; break; } } if (u.punto) u.meta = { ...u.punto, reto: true }; } }
    else if (mi) u.meta = mi;
    else if (otra >= 0) { const b = MUNDOS[u.w].bocas.filter(q => q.a === otra).sort((a, c) => dist(a, u) - dist(c, u))[0]; u.meta = { x: b.x, z: b.z, boca: otra }; }
    else if ((u.carga.length >= cupo(u)) || (u.carga.length && resta() < 5 + dist(u, casa) / 4) || (u.energia < u.max * 0.32 && u.quieto < 3)) u.meta = casa;
    else if (u.w % 3 === 0 && !p.retos[u.w].pausa && Math.hypot(u.x, u.z) < 9 && !p.u.some(o => o !== u && o.eq === u.eq && !o.humano && o.w === u.w && o.meta && o.meta.reto) && ((u.meta && u.meta.reto) || azar() < u.ia.tira * 0.35)) { if (!(u.meta && u.meta.reto) || dist(u, u.meta) < 0.9 || azar() < 0.25) for (let k = 0; k < 6; k++) { const a = azar() * 6.283, x = Math.cos(a) * 2.3, z = Math.sin(a) * 2.3; if (libre(x, z, u.eq, R + 0.1, u.w)) { u.meta = { x, z, reto: true }; break; } } }   /* va por el reto de la plaza */
    else { let m = null, mv = -1e9; for (const q of p.productos) { if (q.w !== u.w || !suya(u, q)) continue; let s = valor(q.k, u.w) * 2.4 - dist(u, q); if (p.u.some(o => o !== u && o.eq === u.eq && !o.humano && o.meta && o.meta.id === q.id)) s -= 5; if (s > mv) { mv = s; m = q; } }
      u.meta = u.carga.length === 2 && mv < -3 ? casa : m || (u.carga.length ? casa : { x: (azar() - 0.5) * 5, z: (azar() - 0.5) * 7 }); }
    if (v && u.tiros >= 1 && azar() < u.ia.tira) { const T = TIPOS[u.tipo].tiro, D0 = dist(u, v), t = dist(u, v) / T.vel * 0.7, a = Math.atan2(v.z + v.vz * t - u.z, v.x + v.vx * t - u.x) + (azar() - 0.5) * 2 * u.ia.falla; lanzar(u, Math.cos(a), Math.sin(a), D0); }
    const ce = TIPOS[u.tipo].cerca; if (u.cargas && p.t > 4 && (!ce ? u.tipo !== 'lia' || u.carga.length < 2 : rivales(u).some(o => dist(o, u) < ce))) poder(u);
  }
  function lanzar(u, x, z, hasta) { const pide = hasta || 0, carga = Math.min(3, Math.floor(pide / CARGADO)), C = ETAPAS[carga]; if (carga) hasta = pide - carga * CARGADO;
    if (u.tiros < 1 || u.espera > 0 || u.fuera || u.w < 0 || p.fin) return false; const l = Math.hypot(x, z); if (l < 1e-3) return false; x /= l; z /= l;
    const T0 = TIPOS[u.tipo].tiro, T = carga ? { ...T0, dano: T0.dano * C.dano, radio: T0.radio * C.radio, alcance: T0.alcance * C.alcance, empuja: T0.empuja * C.empuja, carga } : T0, a = Math.atan2(z, x); u.tiros = Math.max(0, u.tiros - (carga ? C.gasta : 1)); u.espera = PAUSA; u.visto = 1; u.dx = x; u.dz = z; u.mira = 0.35;
    for (let i = 0; i < T.n; i++) { const b = a + (i - (T.n - 1) / 2) * T.abre; p.paquetes.push({ id: p.prox++, w: u.w, u, eq: u.eq, tipo: u.tipo, x: u.x, z: u.z, dx: Math.cos(b), dz: Math.sin(b), queda: T.globo && hasta ? Math.max(1.2, Math.min(T.alcance, hasta)) : T.alcance, r: T.radio, dano: T.dano * SUAVE * (u.fuerte ? 1.5 : 1), dio: [], T }); const q = p.paquetes[p.paquetes.length - 1]; q.total = q.queda; }
    di('lanzar', { u, hasta: pide }); if (p.modo === 'sigue' && u.humano) p.acciones.push({ n: p.nAc++, t: p.t, k: 'l', x, z, hasta: pide }); return true;
  }
  function poder(u) {
    if (!u.cargas || u.fuera || u.w < 0 || p.fin) return false; u.cargas--;
    if (p.modo === 'sigue') { if (u.tipo === 'chispa') { u.tiros = CARGAS; u.fuerte = 6; } p.acciones.push({ n: p.nAc++, t: p.t, k: 'p' }); di('poder', { u }); return true; }   /* el efecto lo aplica quien manda */
    if (u.tipo === 'kora') p.u.forEach(o => { if (o.eq === u.eq && !o.fuera) { o.rapido = 5; o.energia = Math.min(o.max, o.energia + 35 * AGUANTE); } });
    else if (u.tipo === 'tasa') rivales(u).forEach(o => { if (dist(o, u) < 6) { o.lento = 4; o.visto = 1; } });
    else if (u.tipo === 'infla') p.u.forEach(o => { if (o.eq !== u.eq) o.caro = 6; });
    else if (u.tipo === 'lia') p.productos.forEach(q => { if (q.w === u.w && suya(u, q) && dist(q, u) < 7) q.va = u; });
    else if (u.tipo === 'oferto') for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.6; let x = u.x + Math.cos(a) * 1.5, z = u.z + Math.sin(a) * 1.5; if (!libre(x, z, -1, 0.3, u.w)) { x = u.x; z = u.z; } sembrar(u.w, x, z, i < 1 ? p.demanda : u.w * 3 + Math.floor(azar() * 3), { x: u.x, z: u.z }); }
    else if (u.tipo === 'nilo') p.u.forEach(o => { if (o.eq === u.eq && !o.fuera) o.escudo = 45 * AGUANTE; });
    else if (u.tipo === 'mona') p.solo = { eq: u.eq, t: 4 };
    else if (u.tipo === 'chispa') { u.tiros = CARGAS; u.fuerte = 6; }
    else if (u.tipo === 'eco') p.zonas.push({ id: p.prox++, w: u.w, x: u.x, z: u.z, r: 2.4, eq: u.eq, t: 6, cura: true });
    else { const h = Math.abs(u.dx) > Math.abs(u.dz), b = { x: u.x + (h ? Math.sign(u.dx) * 1.4 : 0), z: u.z + (h ? 0 : Math.sign(u.dz || 1) * 1.4), w: h ? 0.7 : 3.6, d: h ? 3.6 : 0.7, eq: u.eq, t: 7, id: p.prox++, m: 'barrera', en: u.w };
      b.x = Math.max(-ANCHO / 2 + 1, Math.min(ANCHO / 2 - 1, b.x)); b.z = Math.max(-FONDO / 2 + 1, Math.min(FONDO / 2 - 1, b.z)); p.barreras.push(b); }
    di('poder', { u }); return true;
  }
  /* Ítems de la tienda (tienda.js). Como los poderes: en una arena compartida, el efecto lo aplica quien manda */
  function usarItem(u, i) {
    const it = ITEMS[i]; if (!it || u.fuera || u.w < 0 || p.fin) return false; if (it.id === 'dron' && !u.carga.length) return false; if (it.id === 'deuda' && !u.lejos && !sitioDeuda(u)) return false;
    if (it.id === 'turbo') { u.turbo = u.fuerte = u.rapido = 10; u.tiros = CARGAS; }
    if (p.modo === 'sigue') { p.acciones.push({ n: p.nAc++, t: p.t, k: 'i', x: i }); di('item', { u, i, x: u.x, z: u.z }); return true; }
    di('item', { u, i, x: u.x, z: u.z });
    if (it.id === 'deuda') p.productos.push({ id: p.prox++, w: u.w, k: u.w * 3 + p.prox % 3, x: u.x, z: u.z, t: 0, de: null, deuda: u.eq, dura: DEUDA.dura });
    else if (it.id === 'choque') p.bombas.push({ id: it.id, u, eq: u.eq, w: u.w, x: u.x, z: u.z, t: 0.9 });
    else if (it.id === 'dron') { const n = u.carga.length, v = u.carga.reduce((s, k) => s + (k === MEDICINA ? TALLER.vale : Math.max(3, valor(k, u.w))), 0), x = u.carga.filter(k => ajeno(k, u.w)).length; u.carga = []; p.marcador[u.eq] += v; if (u.humano) { p.propias += v; p.fuera += x; } if (activo(u)) { u.mia[0] += v; u.mia[1] += x; } di('vender', { u, v, n, x: 0 }); }
    else if (it.id === 'cosecha') for (let k = 0; k < 6; k++) { const a = k * 1.047 + 0.3; let x = u.x + Math.cos(a) * 1.9, z = u.z + Math.sin(a) * 1.9; if (!libre(x, z, -1, 0.3, u.w)) { x = u.x + Math.cos(a) * 0.9; z = u.z + Math.sin(a) * 0.9; } if (!libre(x, z, -1, 0.3, u.w)) { x = u.x; z = u.z; } sembrar(u.w, x, z, p.demanda, { x: u.x, z: u.z }); }
    else if (it.id === 'seguro') { u.energia = u.max; u.escudo = 140 * AGUANTE; u.lento = u.caro = 0; }
    return true;
  }
  function estallar(b) { for (const v of p.u) { if (v.eq === b.eq || v.fuera || v.w !== b.w) continue; const d = dist(v, b) || 0.01; if (d > 6.5) continue;
    recibe(v, { u: b.u, dano: 75 * AGUANTE, x: v.x, z: v.z, dx: (v.x - b.x) / d, dz: (v.z - b.z) / d, T: { empuja: 6 / EMPUJE } }); } }
  function soltar(u) { u.carga.splice(0).forEach(k => { for (let j = 0; j < 9; j++) { const a = azar() * 7, r = 0.5 + azar() * 0.9, x = u.x + Math.cos(a) * r, z = u.z + Math.sin(a) * r; if (libre(x, z, -1, 0.3, u.w)) return sembrar(u.w, x, z, k, { x: u.x, z: u.z }); } sembrar(u.w, u.x, u.z, k, { x: u.x, z: u.z }); }); }
  /* Gana el último equipo con vida. Con cuatro, los que se quedan sin vida salen y la batalla sigue */
  const caido = e => final && p.vidaMax > 0 && p.vida[e] <= 0, decidir = () => { const L = EQS.filter(e => !caido(e)); if (L.length < 2 && p.gana === null) { p.gana = L[0] ?? 0; p.cayo = true; } };
  function recibe(v, q) {
    if (p.modo === 'sigue' || v.fuera || caido(v.eq) || p.gana !== null) return;   /* los golpes los decide quien manda */
    let dano = q.dano; if (v.escudo > 0) { const e = Math.min(v.escudo, dano); v.escudo -= e; dano -= e; } if (final && p.vidaMax) { p.vida[v.eq] = Math.max(0, p.vida[v.eq] - Math.min(dano, v.energia) * (p.decide() ? FUERTE : 1) * (Math.max(...p.vida) - p.vida[v.eq] > p.vidaMax * 0.08 ? REMONTA : 1)); if (!p.vida[v.eq]) decidir(); } v.energia -= dano; v.quieto = 0; v.toque = 0.18; v.visto = 1; v.gx += q.dx * q.T.empuja * EMPUJE; v.gz += q.dz * q.T.empuja * EMPUJE; di('toque', { u: v, por: q.u, dano: Math.round(q.dano), x: q.x, z: q.z, ix: q.dx * q.T.empuja * EMPUJE, iz: q.dz * q.T.empuja * EMPUJE });
    if (v.energia <= 0) { const n = v.carga.length; di('cansado', { u: v, por: q.u, n }); soltar(v); v.energia = 0; v.escudo = 0; v.debe = 0; v.fuera = 3; v.muertes++; v.meta = null; if (q.u.humano) p.cansados++; if (activo(q.u)) q.u.mia[2]++; }
  }
  function tomar(u, q) { u.carga.push(q.k); if (q.deuda !== undefined) { if (u.carga.length < cupo(u)) u.carga.push(q.k); u.debe = DEUDA.plazo; u.acr = q.deuda; di('deuda', { u, acr: q.deuda, n: u.carga.length }); } p.productos.splice(p.productos.indexOf(q), 1); u.piensa = Math.min(u.piensa, 0.05); di('tomar', { u, q }); }
  function vender(u) { const noti = u.carga.reduce((s, k) => s + (nueva(k) ? valor(k, u.w) : 0), 0), med = u.carga.filter(k => k === MEDICINA).length, v = u.carga.reduce((s, k) => s + valor(k, u.w), 0), n = u.carga.length, x = u.carga.filter(k => ajeno(k, u.w)).length; if (u.humano) p.fuera += x; if (activo(u)) { u.mia[0] += v; u.mia[1] += x; } u.carga = []; p.marcador[u.eq] += v; if (u.humano) p.propias += v; u.piensa = 0; di('vender', { u, v, n, x, med, noti }); }
  const abona = (u, v) => { p.marcador[u.eq] += v; if (u.humano) p.propias += v; if (activo(u)) u.mia[0] += v; };
  /* Sierra: se carga mientras está detenido; cuando sale, cada equipo cobra en la estación de llegada */
  function tren(dt, sigue) {
    const r = p.retos[1], antes = r.t; r.t += dt; if (sigue) { if (r.t >= TREN.ciclo) { r.t -= TREN.ciclo; r.dir = -r.dir; } return; } const sale = TREN.llega + TREN.entra + TREN.para;
    if (trenPara(r)) for (const u of p.u) if (u.w === 1 && !u.fuera && u.carga.length && Math.abs(u.x) < TREN.w / 2 + 0.3 && Math.abs(u.z) < 1.95) { let n = 0; const queda = []; for (const k of u.carga) if (k !== MEDICINA && r.carga[u.eq] < TREN.cupo) { r.carga[u.eq]++; n++; } else queda.push(k); if (n) { u.carga = queda; u.piensa = 0; di('sube', { u, v: n }); } }
    if (antes < sale + TREN.sale && r.t >= sale + TREN.sale) { r.lado = r.dir; for (const e of EQS) { r.cobro[e] += r.carga[e] * TREN.paga; r.carga[e] = 0; } }
    for (const u of p.u) if (u.w === 1 && !u.fuera && r.cobro[u.eq] && Math.hypot(u.x - r.lado * TREN.x, u.z - lado(u.eq) * TREN.z) < 1.3) { const v = r.cobro[u.eq]; r.cobro[u.eq] = 0; abona(u, v); u.piensa = 0; di('gana', { u, v }); }
    if (r.t >= TREN.ciclo) { r.t -= TREN.ciclo; r.dir = -r.dir; }
  }
  /* Amazonía: el taller guarda uno de cada ingrediente por equipo; con los tres, prepara una medicina. Quien la recoja, la vende */
  function taller(dt, sigue) {
    const r = p.retos[2]; for (const e of EQS) if (r.hace[e] > 0) { r.hace[e] -= dt; if (r.hace[e] <= 0 && !sigue) { r.hace[e] = 0; r.hay[e] = 0; sembrar(2, NE > 2 ? Math.sign(PUESTO[e].x) * 1.1 : 0, lado(e) * 2.1, MEDICINA, { x: 0, z: 0 }); di('hecha', { u: p.u.find(u => u.eq === e), w: 2 }); } else r.hace[e] = Math.max(0.01, r.hace[e]); }
    if (sigue) return;
    for (const u of p.u) if (u.w === 2 && !u.fuera && u.carga.length && !r.hace[u.eq] && Math.hypot(u.x, u.z) < TALLER.r) for (const k of u.carga.slice()) if (origen(k) === 2 && !(r.hay[u.eq] & 1 << k % 3)) { r.hay[u.eq] |= 1 << k % 3; u.carga = u.carga.slice(); u.carga.splice(u.carga.indexOf(k), 1); u.piensa = 0; di('aporta', { u, i: k }); if (r.hay[u.eq] === 7) r.hace[u.eq] = TALLER.seg; }
  }
  /* Al cerrar la batalla no se pierde lo que ya iba en el tren */
  function liquidar() { const r = p.retos[1]; for (const e of EQS) { p.marcador[e] += r.cobro[e] + r.carga[e] * TREN.paga; r.cobro[e] = r.carga[e] = 0; } p.liquidado = true; }
  /* Reto de la región: lo cuenta quien manda. Avanza el equipo con más gente en el círculo; si hay empate, se detiene */
  function reto(w, dt) {
    const r = p.retos[w]; if (r.pausa > 0) { r.pausa = Math.max(0, r.pausa - dt); return; } const en = p.u.filter(u => u.w === w && !u.fuera && Math.hypot(u.x, u.z) < RETO.r), c = EQS.map(e => en.filter(u => u.eq === e).length), a = Math.max(...c), eq = c.indexOf(a), b = Math.max(0, ...c.filter((_, e) => e !== eq));
    if (a && a === b) return; if (!en.length) { r.v = Math.max(0, r.v - dt * 0.12); return; } const n = a - b;
    if (r.eq !== eq) { r.v -= dt * 0.5; if (r.v <= 0) { r.v = 0; r.eq = eq; } return; }
    r.v += dt * (0.55 + 0.45 * n) / RETO.seg; if (r.v < 1) return; r.v = 0; r.eq = -1; r.pausa = final ? 30 : RETO.descanso; const mios = p.u.filter(u => u.eq === eq && !u.fuera), u = en.find(activo) || en[0];
    if (final) { if (p.vidaMax && p.gana === null) EQS.forEach(e => { if (e !== eq && !caido(e)) p.vida[e] = Math.max(1, p.vida[e] - DOMINA * p.vidaMax); }); }
    else if (w === 0) for (let k = 0; k < 6; k++) { const a = k * 1.047 + 0.4, x = Math.cos(a) * 2.6, z = Math.sin(a) * 2.6; sembrar(w, x, z, Math.floor(azar() * 3), { x: 0, z: 0 }); }
    else { p.marcador[eq] += RETO.puntos; const h = en.filter(activo); h.forEach((o, i) => { const v = Math.floor(RETO.puntos / h.length) + (i < RETO.puntos % h.length ? 1 : 0); if (o.humano) p.propias += v; o.mia[0] += v; }); }
    di('reto', { u, r: w, w });
  }
  const activo = u => u.humano || u.lejos;   /* lo mueve un estudiante, no el juego */
  /* Personaje que mueve otro equipo: se acerca con suavidad a su última posición conocida y sigue su rumbo entre un aviso y otro */
  function seguir(u, dt) {
    u.x0 = u.x; u.z0 = u.z; for (const k of ['espera', 'caro', 'fuerte', 'lento', 'rapido', 'visto', 'toque', 'mira', 'turbo']) u[k] = Math.max(0, (u[k] || 0) - dt);
    u.quieto += dt; if (u.quieto > 3) u.energia = Math.min(u.max, u.energia + 22 * dt); u.visto_t += dt;
    if (u.visto_t < 0.4) { u.tx += u.vx * dt; u.tz += u.vz * dt; } else u.vx = u.vz = 0;
    u.tx = Math.max(-ANCHO / 2 + R, Math.min(ANCHO / 2 - R, u.tx)); u.tz = Math.max(-FONDO / 2 + R, Math.min(FONDO / 2 - R, u.tz));
    const lejos = Math.hypot(u.tx - u.x, u.tz - u.z) > 3.5, f = lejos ? 1 : Math.min(1, dt * 13); u.x += (u.tx - u.x) * f; u.z += (u.tz - u.z) * f; if (lejos) { u.x0 = u.x; u.z0 = u.z; }
  }
  function mover(u, mx, mz, dt) {
    u.x0 = u.x; u.z0 = u.z; for (const k of ['espera', 'caro', 'fuerte', 'lento', 'rapido', 'visto', 'toque', 'mira', 'turbo']) u[k] = Math.max(0, (u[k] || 0) - dt);
    u.quieto += dt; if (u.quieto > 3) u.energia = Math.min(u.max, u.energia + 22 * dt);
    if (u.tiros < CARGAS) { u.repone += dt / (u.turbo ? REPONE * 0.4 : u.caro ? REPONE * 2.6 : u.nivel >= 2 ? REPONE * 0.8 : REPONE); if (u.repone >= 1) { u.tiros++; u.repone = 0; } } else u.repone = 0;
    const l = Math.hypot(mx, mz); if (l > 1) { mx /= l; mz /= l; }
    if (l > 0.12 && !u.mira) { const n = Math.hypot(mx, mz); u.dx = mx / n; u.dz = mz / n; }
    const v = 4.5 * (u.nivel >= 1 ? 1.08 : 1) * TIPOS[u.tipo].vel * (u.humano ? 1 : u.ia.vel) * (1 - 0.05 * u.carga.length) * (u.rapido ? 1.35 : 1) * (u.lento ? 0.5 : 1), f = Math.min(1, dt * 14);
    u.vx += (mx * v - u.vx) * f; u.vz += (mz * v - u.vz) * f; u.x += (u.vx + u.gx) * dt; u.z += (u.vz + u.gz) * dt; u.gx *= 1 - 7 * dt; u.gz *= 1 - 7 * dt;
    if (u.w === 2) { const s = enRio(u.x, u.z); if (s) { u.x += s * RIO.v * dt; u.x -= u.vx * 0.22 * dt; u.z -= u.vz * 0.22 * dt; } }
    if (u.w === 1) { const t = trenEn(p.retos[1]); if (t !== null && !trenPara(p.retos[1]) && Math.abs(u.x - t) < TREN.w / 2 + R && Math.abs(u.z) < TREN.d / 2 + R) { const s = u.z >= 0 ? 1 : -1; u.z = s * (TREN.d / 2 + R); u.gz = s * 7; } }
    for (const o of bloques(u.eq, u.w)) if (dentro(u.x, u.z, o, R)) { const a = o.w / 2 + R - Math.abs(u.x - o.x), b = o.d / 2 + R - Math.abs(u.z - o.z); if (a < b) u.x += (u.x < o.x ? -a : a); else u.z += (u.z < o.z ? -b : b); }
    u.x = Math.max(-ANCHO / 2 + R, Math.min(ANCHO / 2 - R, u.x)); u.z = Math.max(-FONDO / 2 + R, Math.min(FONDO / 2 - R, u.z));
  }
  /* Túneles. Se entra pisando la boca un instante; al salir hay que apartarse antes de volver a entrar */
  function adonde(u) { const a = destino(u); return a > 0 && u.w > 0 ? 0 : a; }   /* de una región a otra siempre se pasa por la base */
  function destino(u) {   /* plaza a la que quiere ir un personaje del juego, o −1 */
    const L = resta() > 5 ? VIAJA[u.rol] : null; if (!L) return -1;
    if (L.sigue !== undefined) { const H = p.u.filter(activo), o = H[u.s % H.length]; if (o && o.w >= 0 && o.w !== u.w && p.t - o.desde > L.sigue) return o.w; }
    if (L.sigue === undefined && u.carga.length >= 2 && resta() > 8 && u.carga.every(k => origen(k) === u.w)) { if (u.rumboA === undefined || u.rumboA === u.w) do u.rumboA = Math.floor(azar() * 4); while (u.rumboA === u.w); return u.rumboA; }
    return -1; }
  function entrar(u, a, base) { const de = u.w, b = base ? { x: PUESTO[u.eq].x, z: PUESTO[u.eq].z - 2.2 * lado(u.eq) } : MUNDOS[a].bocas.find(q => q.a === de && (q.z > 0) === (u.z > 0)) || MUNDOS[a].bocas.find(q => q.a === de); di('entra', { u, w: de, a }); u.w = -1; u.va = { a, de, x: b.x, z: b.z, t: VIAJE }; u.vx = u.vz = u.gx = u.gz = 0; u.pisa = 0; u.meta = u.r = null; if (u.humano) p.viajes++; }
  function viajar(u, dt) { const v = u.va; v.t -= dt; for (const k of ['espera', 'caro', 'fuerte', 'lento', 'rapido', 'visto', 'toque', 'mira', 'turbo']) u[k] = Math.max(0, (u[k] || 0) - dt);
    if (u.humano && v.t <= VIAJE / 2 && p.vista !== v.a) { p.vista = v.a; p.desde = p.t; } if (v.t <= VIAJE / 2 && !v.ya) { v.ya = true; u.desde = p.t; } if (v.t <= VIAJE / 2) { u.x = u.x0 = u.tx = v.x; u.z = u.z0 = u.tz = v.z; }
    if (v.t <= 0) { u.w = v.a; u.va = null; u.sale = true; u.piensa = 0.1; di('sale', { u, w: u.w, de: v.de }); } }
  function boca(u, dt) { const b = MUNDOS[u.w].bocas.find(q => dist(q, u) < 0.95); if (!b) { u.sale = u.avisado = false; u.pisa = 0; return; } if (u.sale || dist(b, u) > 0.55 || (!u.humano && !(u.meta && u.meta.boca === b.a))) { u.pisa = 0; return; } u.pisa += dt; if (u.humano && p.hechas && p.hechas[b.a] && b.a > 0) { if (u.pisa > PISA) { u.sale = true; di('hecho', { u, a: b.a }); } return; } /* región apartada por otra persona del equipo: avisa y solo deja pasar a quien se queda a propósito, para ayudar */
    if (u.humano && b.a > 0 && p.ocupa && p.ocupa[b.a] && u.pisa < PISA + 2) { if (u.pisa > PISA && !u.avisado) { u.avisado = true; di('ocupada', { u, a: b.a }); } return; } if (u.pisa > (u.humano ? PISA : 0.12)) entrar(u, b.a); }
  /* Un paso fijo de 1/60 s. mando = { x, z } del estudiante */
  function paso(dt, mando) {
    if (p.fin) return; p.t += dt; p.quedan -= dt; const sigue = p.modo === 'sigue';
    if (!sigue) for (let w = 0; w < 4; w++) if ((p.sale[w] -= dt) <= 0) { p.sale[w] = NE > 2 ? 0.6 : 0.95; if (p.productos.reduce((n, q) => n + (q.w === w), 0) < (NE > 2 ? 13 : 9)) brotar(w); }
    for (const u of p.u) if (u.debe > 0) { if (sigue) u.debe = Math.max(0.05, u.debe - dt); else if (u.fuera) u.debe = 0; else if (!u.va && u.w >= 0 && (u.debe -= dt) <= 0) vencer(u); }
    if (!sigue) p.productos = p.productos.filter(q => q.deuda === undefined || (q.dura -= dt) > 0);
    p.productos.forEach(q => { q.t += dt; if (sigue) return; if (q.va) { const d = dist(q, q.va); if (q.va.fuera || q.va.w !== q.w || q.va.carga.length >= cupo(q.va) || d < 0.5) q.va = null; else { q.x += (q.va.x - q.x) / d * 8 * dt; q.z += (q.va.z - q.z) / d * 8 * dt; } } if (!q.va && !libre(q.x, q.z, -1, 0.2, q.w)) { q.x += (0.01 - q.x) * dt; q.z += (q.z > 0 ? 1 : -1) * dt * 2; } });
    tren(dt, sigue); taller(dt, sigue); if (!sigue) { reto(0, dt); if (!final) reto(3, dt); if (!continua && p.quedan < 0.8 && !p.liquidado) liquidar(); }
    if (!sigue) p.bombas = p.bombas.filter(b => (b.t -= dt) > 0 || estallar(b));
    if (p.solo && (p.solo.t -= dt) <= 0) p.solo = null; p.zonas = p.zonas.filter(o => (o.t -= dt) > 0); for (const o of p.zonas) for (const u of p.u) if (!u.fuera && u.w === o.w && dist(u, o) < o.r) { if (o.cura && u.eq === o.eq) u.energia = Math.min(u.max, u.energia + 26 * AGUANTE * dt); else if (!o.cura && u.eq !== o.eq) u.lento = Math.max(u.lento, 0.15); } p.barreras = p.barreras.filter(b => (b.t -= dt) > 0);
    for (const u of p.u) {
      if (NE > 2 && caido(u.eq)) { if (u.w < 0) u.w = p.vista; u.va = null; u.fuera = 99; u.carga = []; continue; }
      if (u.fuera) { u.fuera -= dt; if (u.fuera <= 0) { u.fuera = 0; u.x = u.tx = u.sx; u.z = u.tz = PUESTO[u.eq].z; u.energia = u.max; u.tiros = CARGAS; u.vx = u.vz = u.gx = u.gz = 0; u.quieto = 9; di('vuelve', { u }); } continue; }
      if (u.va) { viajar(u, dt); continue; }
      if (u.regreso > 0 && (u.regreso -= dt) <= 0 && u.w > 0 && resta() > 2) { entrar(u, 0, true); continue; }   /* misión cumplida: vuelve a su puesto de la Costa */
      if (u.lejos || (sigue && !u.humano)) { seguir(u, dt); continue; }
      let mx = 0, mz = 0;
      if (u.humano) { mx = mando.x; mz = mando.z; }
      else { u.piensa -= dt; const k = Math.floor(p.t * 8); if (u.piensa <= 0) { u.piensa = u.ia.reac * (0.8 + azar() * 0.4); pensar(u); u.rt = -1; } if (u.meta && k !== u.rt) { u.rt = k; u.r = rumbo(u, u.meta); } if (u.r) { const l = Math.hypot(u.r.x, u.r.z); if (l > 0.08) { mx = u.r.x / l; mz = u.r.z / l; } } }
      mover(u, mx, mz, dt); boca(u, dt);
    }
    /* Mi equipo ya salió: la cámara acompaña a alguien que sigue en pie */
    if (NE > 2 && caido(0)) { const m = p.mira; if (!m || m.fuera || m.w < 0 || caido(m.eq)) p.mira = p.u.filter(u => !u.fuera && u.w >= 0).sort((a, b) => (b.w === 0) - (a.w === 0) || a.id - b.id)[0] || m || null; if (p.mira && p.mira.w >= 0) p.vista = p.mira.w; }
    for (const q of p.paquetes) { const T = q.T, d = T.vel * dt; q.x += q.dx * d; q.z += q.dz * d; q.queda -= d; if (T.crece) q.r = T.radio + T.crece * (1 - q.queda / T.alcance);
      const acaba = () => { q.fin = true; di('cae', { w: q.w, x: q.x, z: q.z, tipo: q.tipo, r: q.r }); if (T.charco && !sigue) p.zonas.push({ id: p.prox++, w: q.w, x: q.x, z: q.z, r: 1.25, eq: q.eq, t: 3 }); };
      if (T.globo) { if (q.queda > 0) continue; for (const v of p.u) if (v.eq !== q.eq && !v.fuera && v.w === q.w && dist(v, q) < T.radio + R) recibe(v, q); acaba(); continue; }   /* solo golpea al caer */
      if (q.regresa) { const e = dist(q, q.u); if (e < 0.7 || q.u.fuera || q.u.w !== q.w || q.queda < -12) { q.fin = true; continue; } q.dx = (q.u.x - q.x) / e; q.dz = (q.u.z - q.z) / e; }
      const muro = Math.abs(q.x) > ANCHO / 2 || Math.abs(q.z) > FONDO / 2 || bloques(q.eq, q.w).some(o => o.m !== 'agua' && dentro(q.x, q.z, o, 0.05));
      if (muro && T.rebota && (q.botes = (q.botes || 0) + 1) < 4) { q.x -= q.dx * d; q.z -= q.dz * d; const choca = (x, z) => Math.abs(x) > ANCHO / 2 || Math.abs(z) > FONDO / 2 || bloques(q.eq, q.w).some(o => o.m !== 'agua' && dentro(x, z, o, 0.05)); const ex = choca(q.x + q.dx * d * 1.5, q.z), ez = choca(q.x, q.z + q.dz * d * 1.5); if (ex || !ez) q.dx = -q.dx; if (ez || !ex) q.dz = -q.dz; q.dio = []; continue; }
      if (!q.regresa && (muro || q.queda <= 0)) { if (T.vuelve) { q.regresa = true; q.dio = []; continue; } acaba(); continue; }
      const v = p.u.find(o => o.eq !== q.eq && !o.fuera && o.w === q.w && !q.dio.includes(o.id) && dist(o, q) < R + 0.12 + q.r); if (v) { recibe(v, q); if (T.atraviesa || T.vuelve) q.dio.push(v.id); else { q.fin = true; if (T.charco) acaba(); } } }
    p.paquetes = p.paquetes.filter(q => !q.fin);
    for (let i = 0; i < p.u.length; i++) for (let j = i + 1; j < p.u.length; j++) { const a = p.u[i], b = p.u[j]; if (a.fuera || b.fuera || a.w < 0 || a.w !== b.w) continue; const d = dist(a, b) || 0.01;
      if (d < 0.86) { const k = (0.86 - d) * 0.25 / d, X = a.x - b.x, Z = a.z - b.z; for (const [q, s] of [[a, 1], [b, -1]]) { if (q.lejos || (sigue && !q.humano)) continue; const x = q.x + X * k * s, z = q.z + Z * k * s; if (libre(x, z, q.eq, R - 0.01, q.w)) { q.x = x; q.z = z; } } } }
    if (sigue) {   /* recoger y vender se siente al instante; quien manda lo confirma */
      const u = p.u[0]; for (const q of p.productos) if (q.tomado && p.t - q.tomado > 1.2) q.tomado = 0;
      if (!u.fuera && u.w >= 0) {
        if (u.carga.length < cupo(u) && !(p.solo && p.solo.eq !== u.eq)) { const q = p.productos.find(q => !q.tomado && suya(u, q) && q.w === u.w && q.t > 0.45 && dist(q, u) < 0.85); if (q) { q.tomado = p.t; u.carga = u.carga.concat(q.k); p.acciones.push({ n: p.nAc++, t: p.t, k: 't', x: q.id }); di('tomar', { u, q }); } }
        if (u.carga.length && dist(u, PUESTO[0]) < RADIO_PUESTO && p.t > (p.vendi || 0)) { p.vendi = p.t + 0.4; p.acciones.push({ n: p.nAc++, t: p.t, k: 'v', x: 0 }); }
      }
    }
    /* Arena compartida: el producto se entrega un instante después de tocarlo, para que quien manda no gane siempre por estar más cerca de la cuenta.
       En ese lapso llega el aviso de otro estudiante que lo tocó antes */
    if (p.modo === 'manda') for (const q of p.productos.slice()) if (q.quien && p.t - q.pide > ESPERA) { const u = q.quien; q.quien = null; if (!u.fuera && u.w === q.w && u.carga.length < cupo(u) && !(p.solo && p.solo.eq !== u.eq)) tomar(u, q); }
    if (!sigue) for (const u of p.u) { if (u.fuera || u.w < 0) continue;
      if (u.carga.length < cupo(u) && !(p.solo && p.solo.eq !== u.eq)) { const q = p.productos.find(q => q.w === u.w && suya(u, q) && q.t > 0.45 && dist(q, u) < 0.85); if (q && p.modo !== 'manda') tomar(u, q); else if (q && !u.lejos) { if (!q.quien || q.quien.fuera || dist(q, q.quien) > 1.6) { q.quien = u; q.pide = p.t; } }
        else if (q && (!q.quien || q.quien.fuera)) { q.quien = u; q.pide = p.t + 0.1; } }
      if (u.carga.length && dist(u, PUESTO[u.eq]) < RADIO_PUESTO) vender(u);
    }
    if (p.cayo && !p.fin) { p.fin = true; di('fin', {}); return; }
    if (p.quedan <= 0) { p.quedan = 0; p.fin = true; di('fin', {}); }
  }
  /* Lo que usa la red: acciones de otro estudiante, y repetir en pantalla lo que contó quien manda */
  const red = {
    activo, cargarRival, entrar,
    lanza(u, x, z, hasta) { const n = p.paquetes.length; u.tiros = CARGAS; u.espera = 0; if (!lanzar(u, x, z, hasta)) return false;
      for (const q of p.paquetes.slice(n)) { const d = Math.min(q.T.vel * ADELANTA, q.queda * 0.5), a = { x: q.x + q.dx * d, z: q.z + q.dz * d }; if (!tapa({ x: q.x, z: q.z, w: u.w }, a, u.eq)) { q.x = a.x; q.z = a.z; q.queda -= d; } } return true; },   /* salió hace un instante: ya va en camino */
    toma(u, id) { const q = p.productos.find(q => q.id === id); if (q && q.w === u.w && suya(u, q) && u.carga.length < cupo(u) && Math.hypot(q.x - u.tx, q.z - u.tz) < 2.6 && !(p.solo && p.solo.eq !== u.eq)) tomar(u, q); },
    vende(u) { if (u.carga.length && Math.hypot(u.tx - PUESTO[u.eq].x, u.tz - PUESTO[u.eq].z) < 3.4) vender(u); },
    usa(u) { u.cargas = 1; return poder(u); }, item: usarItem,
    ver(k, d) { p.eventos.push({ k, w: d.u.w, ...d }); }
  };
  /* Retomar: cada quien donde estaba, con lo que llevaba; el tren, el taller y los productos siguen igual */
  if (antes && !final) {
    p.productos = antes.productos.filter(q => !q.tomado).map(q => ({ id: q.id, w: q.w, k: q.k, x: q.x, z: q.z, t: 1, de: null, ...(q.deuda === undefined ? {} : { deuda: q.deuda, dura: q.dura }) })); p.prox = antes.prox; p.retos = antes.retos.map(r => ({ ...r }));
    for (const u of p.u) { const a = antes.u.find(o => o.s === u.s); if (!a) continue; const w = a.va ? a.va.a : a.w; u.w = w < 0 ? 0 : w; if (a.fuera) continue; u.x = u.x0 = u.tx = a.va ? a.va.x : a.x; u.z = u.z0 = u.tz = a.va ? a.va.z : a.z; u.sale = true; u.dx = a.dx; u.dz = a.dz; u.carga = a.carga.slice(); u.energia = Math.max(0.35, a.energia / a.max) * u.max; u.tiros = Math.max(3, a.tiros); u.regreso = a.regreso; u.debe = a.debe || 0; u.acr = a.acr; }
    p.vista = p.u[0].w;
  }
  p.decide = () => final && p.vidaMax > 0 && p.quedan <= previsto * DECIDE;
  /* Suma la vida extra que falte (los aciertos de un compañero pueden llegar un instante después) */
  p.abonar = () => { if (!final || !p.vidaMax || p.gana !== null) return; EQS.forEach(e => { const L = p.u.filter(u => u.eq === e && (u.gente || u.humano)), b = L.length ? L.reduce((s, u) => s + (u.aporte || 0), 0) / L.length / 100 : BONO_JUEGO; if (b > p.bono[e] + 1e-6) { p.vida[e] += (b - p.bono[e]) * p.vidaMax; p.bono[e] = b; } }); };
  return Object.assign(p, { red, paso, caido, decidir, seVe: v => v.w === p.vista && ((NE > 2 && caido(0)) || seVe(v, 0)), aqui: q => (q.en ?? q.w) === p.vista && !q.tomado, libre, rumbo, poder: () => poder(p.u[0]),
    item(id) { if (!(p.bolsa[id] > 0) || !usarItem(p.u[0], ITEMS.findIndex(x => x.id === id))) return false; p.bolsa[id]--; return true; }, lanzar: (x, z, hasta) => lanzar(p.u[0], x, z, hasta),
    /* sin apuntar: al rival más cercano; si no hay, hacia donde mira */
    lanzarSolo(mas = 0) { const u = p.u[0]; if (u.w < 0) return false; const et = ETAPAS[Math.min(3, Math.floor(mas / CARGADO))], v = blanco(u, 1.5 + (et ? TIPOS[u.tipo].tiro.alcance * (et.alcance - 1) : 0)); if (!v) return lanzar(u, u.dx, u.dz, mas); const t = dist(u, v) / TIPOS[u.tipo].tiro.vel * 0.6; return lanzar(u, v.x + v.vx * t - u.x, v.z + v.vz * t - u.z, dist(u, v) + mas); }, blanco: () => blanco(p.u[0]) });
}
/* Unos tres minutos de arena en total, repartidos entre las preguntas */
export const segundosPorRonda = n => Math.round(Math.max(18, Math.min(40, 200 / Math.max(1, n))));
