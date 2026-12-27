/* Batalla en directo de una arena de la sala. Un equipo «manda»: lleva productos, golpes, ventas y personajes del juego, y unas
   7 veces por segundo publica una foto corta. Los demás mueven a su propio personaje al instante, le mandan dónde están y qué
   lanzan, y dibujan lo que cuenta la foto. Si quien manda se calla (cerró, perdió internet), otro toma su lugar solo.
   Datos: sala/arena/<n>/e = la foto; sala/arena/<n>/m/<lugar> = lo de cada estudiante. Son textos cortos que se pisan.
   Las posiciones viajan en el mapa «verdadero» (equipo 0 abajo); cada quien las gira para verse abajo.
   Solo es competencia: aquí no hay preguntas, aciertos ni notas. Sin red, cada uno sigue jugando con personajes del juego. */
export const CADA = 140, CALLA = 1500, AUSENTE = 2600, VENTANA = 0.9;
const r1 = n => +(+n || 0).toFixed(1), r2 = n => +(+n || 0).toFixed(2), N = Number, c36 = (n, l) => Math.max(0, Math.round(n)).toString(36).padStart(l, '0'), d36 = t => parseInt(t, 36);

/* ══════════ Textos ══════════ */
/* Mi equipo siempre es el 0 para mí: cambia de número con el 0 verdadero. Vale para dos y para cuatro equipos, de ida y de vuelta */
const miEq = yo => Math.floor(yo / 3), eqV = (yo, eq) => { const m = miEq(yo); return eq === m ? 0 : eq === 0 ? m : eq; }, dos = (yo, l) => l.map((_, i) => l[eqV(yo, i)]);
/* yo = lugar de quien escribe o lee: para los equipos de arriba (1 y 3) el mapa va girado */
const signo = yo => (miEq(yo) % 2 ? -1 : 1);
const gala = u => (u.aporte || 0) * 100 + (u.nivel || 0) * 10 + (u.racha || 0);   /* vida que aporta, puesto y racha, en un número */
export function escribirFoto(p, { yo, turno, epoca, seq }) {
  const g = signo(yo), U = p.u.slice().sort((a, b) => a.s - b.s), pos = (x, z) => r2(x * g) + ',' + r2(z * g);
  const u = U.map(u => [u.w, pos(u.x, u.z), r1(u.vx * g), r1(u.vz * g), r2(u.dx * g), r2(u.dz * g), Math.round(u.energia), Math.round(u.escudo), r1(u.fuera), r1(u.lento), r1(u.rapido), r1(u.caro), r1(u.fuerte), u.carga.map(k => k.toString(36)).join(''), u.mia.join(','), u.muertes, gala(u), r1(u.debe || 0), u.cg || 0].join(',')).join(';');
  const q = p.productos.map(q => q.id.toString(36) + '.' + q.w + q.k.toString(36) + c36((q.x * g + 14) * 10, 2) + c36((q.z * g + 14) * 10, 2) + (q.deuda === undefined ? '' : eqV(yo, q.deuda) + c36(q.dura, 1))).join(',');
  const b = p.barreras.map(b => [b.id, pos(b.x, b.z), b.w, b.d, eqV(yo, b.eq), r1(b.t), b.en].join(',')).join(';'), z = p.zonas.map(z => [z.id, z.w, pos(z.x, z.z), z.r, eqV(yo, z.eq), r1(z.t), z.cura ? 1 : 0].join(',')).join(';');
  p.diario = p.diario.filter(e => p.t - e.t < VENTANA);
  const e = p.diario.map(e => { const s = e.u.s, c = e.n + ',' + e.k[0] + (e.k === 'cansado' ? 'a' : ''); 
    return e.k === 'lanzar' ? [c, s, pos(e.ux, e.uz), r2(e.dx * g), r2(e.dz * g), r1(e.hasta)].join(',') : e.k === 'toque' ? [c, s, e.por.s, e.dano, pos(e.x, e.z), r1(e.ix * g), r1(e.iz * g)].join(',')
      : e.k === 'cansado' ? [c, s, e.por.s, e.cuantos || 0].join(',') : e.k === 'entra' ? [c, s, e.a].join(',') : e.k === 'vender' ? [c, s, e.v, e.cuantos || 0, e.x, e.med || 0, e.noti || 0].join(',') : e.k === 'item' ? [c, s, e.i].join(',') : e.k === 'reto' ? [c, s, e.r].join(',') : e.k === 'sube' || e.k === 'gana' ? [c, s, e.v].join(',') : e.k === 'aporta' ? [c, s, e.i].join(',') : e.k === 'hecha' ? [c, s].join(',') : e.k === 'deuda' || e.k === 'quiebra' ? [c, s, eqV(yo, Math.max(0, e.acr)), e.cuantos || 0, e.seguro ? 1 : 0].join(',') : e.k === 'poder' ? [c, s].join(',') : e.k === 'tomar' ? [c.replace(',t', ',o'), s].join(',') : ''; }).filter(Boolean).join(';');
  return [yo, epoca, seq, turno, p.marcador[eqV(yo, 0)], dos(yo, p.marcador).slice(1).join(','), u, q, b, z, p.solo ? eqV(yo, p.solo.eq) + ',' + r1(p.solo.t) : '', e, p.retos.map((r, w) => (w === 1 ? [r2(r.t), r.dir * g, r.lado * g, ...dos(yo, r.carga), ...dos(yo, r.cobro)] : w === 2 ? [...dos(yo, r.hay), ...dos(yo, r.hace).map(r1)] : [r.eq < 0 ? -1 : eqV(yo, r.eq), r2(r.v), r1(r.pausa)]).join(',')).join(';'), p.vidaMax ? [...dos(yo, p.vida).map(Math.round), ...dos(yo, p.bono).map(b => +b.toFixed(3))].join(',') : ''].join('|');
}
const partir = (t, s) => (t ? t.split(s) : []);
export function leerFoto(txt) {
  const a = String(txt || '').split('|'); if (a.length < 12) return null; const f = { de: N(a[0]), epoca: N(a[1]), seq: N(a[2]), turno: a[3], m: [N(a[4]), ...a[5].split(',').map(N)] };
  if (!(f.de >= 0 && f.de < 12) || !Number.isFinite(f.epoca) || !Number.isFinite(f.seq)) return null;
  f.u = partir(a[6], ';').map(t => { const b = t.split(','), n = b.map(N); return { w: n[0], x: n[1], z: n[2], vx: n[3], vz: n[4], dx: n[5], dz: n[6], energia: n[7], escudo: n[8], fuera: n[9], lento: n[10], rapido: n[11], caro: n[12], fuerte: n[13], carga: (b[14] || '').split('').map(d36), mia: [n[15], n[16], n[17]], muertes: n[18], gala: n[19] || 0, debe: n[20] || 0, cg: n[21] || 0 }; });
  if ((f.u.length !== 6 && f.u.length !== 12) || f.m.length !== f.u.length / 3 || f.u.some(u => !Number.isFinite(u.x) || !Number.isFinite(u.muertes))) return null;
  f.q = partir(a[7], ',').map(t => { const [id, r] = t.split('.'); return { id: d36(id), w: N(r[0]), k: d36(r[1]), x: d36(r.slice(2, 4)) / 10 - 14, z: d36(r.slice(4, 6)) / 10 - 14, ...(r.length > 7 ? { deuda: N(r[6]), dura: d36(r[7]) } : {}) }; });
  f.b = partir(a[8], ';').map(t => { const n = t.split(',').map(N); return { id: n[0], x: n[1], z: n[2], w: n[3], d: n[4], eq: n[5], t: n[6], en: n[7] }; });
  f.z = partir(a[9], ';').map(t => { const n = t.split(',').map(N); return { id: n[0], w: n[1], x: n[2], z: n[3], r: n[4], eq: n[5], t: n[6], cura: !!n[7] }; });
  f.solo = a[10] ? { eq: N(a[10].split(',')[0]), t: N(a[10].split(',')[1]) } : null; f.e = partir(a[11], ';').map(t => { const b = t.split(','); return { n: N(b[0]), k: b[1], a: b.slice(2).map(N) }; });
  f.r = partir(a[12], ';').map(t => t.split(',').map(N)); f.v = a[13] ? a[13].split(',').map(N) : null;
  return f;
}
export function escribirMio(p, { yo, turno, seq }) {
  const u = p.u[0], g = signo(yo); p.acciones = p.acciones.filter(a => p.t - a.t < VENTANA);
  return [turno, seq, u.w, r2(u.x * g), r2(u.z * g), r1(u.vx * g), r1(u.vz * g), r2(u.dx * g), r2(u.dz * g), u.va ? u.va.a : '', u.muertes, u.fuera ? 1 : 0, p.rival ? 1 : 0, p.acciones.map(a => a.n + ':' + a.k + (a.k === 'l' ? ':' + r2(a.x * g) + ':' + r2(a.z * g) + ':' + r1(a.hasta) : a.k === 'p' ? '' : ':' + a.x)).join(';'), gala(u), u.cg || 0].join('|');
}
export function leerMio(txt) {
  const a = String(txt || '').split('|'); if (a.length < 14) return null; const n = a.map(N);
  return { turno: a[0], seq: n[1], w: n[2], x: n[3], z: n[4], vx: n[5], vz: n[6], dx: n[7], dz: n[8], va: a[9] === '' ? -1 : n[9], muertes: n[10], fuera: !!n[11], rival: !!n[12], gala: n[14] || 0, cg: Math.max(0, Math.min(3, n[15] || 0)), ac: partir(a[13], ';').map(t => { const b = t.split(':'); return { n: N(b[0]), k: b[1], x: N(b[2]), z: N(b[3]), hasta: N(b[4]) }; }) };
}

/* ══════════ Poner en la arena lo que llega ══════════ */
const galaDe = (u, g) => { u.aporte = Math.max(0, Math.min(45, Math.floor(g / 100) || 0)); u.nivel = Math.max(0, Math.min(3, Math.floor(g / 10) % 10 || 0)); u.racha = Math.max(0, Math.min(4, g % 10 || 0)); };   /* puesto y racha de otro estudiante */
export function aplicarFoto(p, f, yo, m) {   /* m = memoria del turno: { ev, mia } */
  const g = signo(yo), de = s => p.u.find(u => u.s === s), me = p.u[0], primera = !m.lista, ne = p.equipos; if (f.u.length !== p.u.length) return;
  p.marcador = dos(yo, f.m); if (f.v && p.vidaMax) { p.vida = dos(yo, f.v.slice(0, ne)); if (f.v.length >= ne * 2) p.bono = dos(yo, f.v.slice(ne, ne * 2)); p.decidir(); if (p.gana !== null) p.fin = true; } p.solo = f.solo ? { eq: eqV(yo, f.solo.eq), t: f.solo.t } : null;
  f.u.forEach((q, s) => {
    const u = de(s); Object.assign(u, { energia: q.energia, escudo: q.escudo, lento: q.lento, rapido: q.rapido, caro: q.caro, carga: q.carga, debe: q.debe });
    if (q.muertes > u.muertes && q.fuera > 0.2) { u.fuera = q.fuera; u.va = null; if (u === me && u.w < 0) u.w = p.vista; } u.muertes = Math.max(u.muertes, q.muertes); if (!q.fuera && u.fuera && u !== me) u.fuera = Math.min(u.fuera, 0.02);
    if (u === me) { u.fuerte = Math.max(u.fuerte, q.fuerte); if (!primera) { p.propias += Math.max(0, q.mia[0] - m.mia[0]); p.fuera += Math.max(0, q.mia[1] - m.mia[1]); p.cansados += Math.max(0, q.mia[2] - m.mia[2]); } m.mia = q.mia; u.mia = q.mia.slice(); return; }
    galaDe(u, q.gala); u.cg = q.cg; u.fuerte = q.fuerte; u.mia = q.mia; if (u.fuera || u.va) return;
    if (q.w >= 0 && q.w !== u.w) { u.w = q.w; u.x = u.x0 = q.x * g; u.z = u.z0 = q.z * g; } if (q.w < 0) return;
    u.tx = q.x * g; u.tz = q.z * g; u.vx = q.vx * g; u.vz = q.vz * g; u.visto_t = 0; if (!u.mira) { u.dx = q.dx * g; u.dz = q.dz * g; } if (primera) { u.x = u.x0 = u.tx; u.z = u.z0 = u.tz; }
  });
  const viejos = new Map(p.productos.map(q => [q.id, q])); p.productos = f.q.map(q => { const v = viejos.get(q.id), x = q.x * g, z = q.z * g; if (v) { v.x = x; v.z = z; v.k = q.k; v.w = q.w; return v; } return { id: q.id, w: q.w, k: q.k, x, z, t: primera ? 1 : 0, de: null, ...(q.deuda === undefined ? {} : { deuda: eqV(yo, q.deuda), dura: q.dura }) }; });
  if (!me.fuera) for (const q of p.productos) if (q.tomado && me.carga.length < (me.nivel >= 3 ? 4 : 3)) me.carga = me.carga.concat(q.k);   /* lo recogido que quien manda aún no confirma */
  p.barreras = f.b.map(b => ({ ...b, x: b.x * g, z: b.z * g, eq: eqV(yo, b.eq), m: 'barrera' })); p.zonas = f.z.map(z => ({ ...z, x: z.x * g, z: z.z * g, eq: eqV(yo, z.eq) }));
  if (f.r.length === 4) p.retos = f.r.map((n, w) => ({ eq: -1, v: 0, pausa: 0, ...(w === 1 ? { t: n[0], dir: n[1] * g, lado: n[2] * g, carga: dos(yo, n.slice(3, 3 + ne)), cobro: dos(yo, n.slice(3 + ne, 3 + ne * 2)) } : w === 2 ? { hay: dos(yo, n.slice(0, ne)), hace: dos(yo, n.slice(ne, ne * 2)) } : { eq: n[0] < 0 ? -1 : eqV(yo, n[0]), v: n[1], pausa: n[2] }) }));
  /* Lo que pasó desde la foto anterior. Lo propio ya se vio al instante: solo falta lo que decide quien manda */
  for (const e of f.e) { if (e.n <= m.ev) continue; m.ev = e.n; if (primera) continue; const u = de(e.a[0]); if (!u) continue; const a = e.a;
    if (e.k === 'l') { if (u !== me && !u.fuera && u.w >= 0) { const x = u.x, z = u.z; u.x = a[1] * g; u.z = a[2] * g; p.red.lanza(u, a[3] * g, a[4] * g, a[5]); u.x = x; u.z = z; } }
    else if (e.k === 'p') { if (u !== me) p.red.ver('poder', { u }); }
    else if (e.k === 'i') { if (u !== me) p.red.ver('item', { u, i: a[1], x: u.x, z: u.z }); }
    else if (e.k === 's' || e.k === 'g') p.red.ver(e.k === 's' ? 'sube' : 'gana', { u, v: a[1] });
    else if (e.k === 'a') p.red.ver('aporta', { u, i: a[1] });
    else if (e.k === 'd' || e.k === 'q') { u.acr = eqV(yo, a[1]); p.red.ver(e.k === 'd' ? 'deuda' : 'quiebra', { u, acr: u.acr, n: a[2], seguro: a[3] }); }
    else if (e.k === 'h') p.red.ver('hecha', { u, w: 2 });
    else if (e.k === 'r') p.red.ver('reto', { u, r: a[1], w: a[1] });
    else if (e.k === 'e') { if (u !== me && u.w >= 0 && !u.va && !u.fuera) p.red.entrar(u, a[1]); }
    else if (e.k === 't') { u.toque = 0.18; u.visto = 1; u.quieto = 0; if (u === me) { u.gx += a[5] * g; u.gz += a[6] * g; } p.red.ver('toque', { u, por: de(a[1]), dano: a[2], x: a[3] * g, z: a[4] * g }); }
    else if (e.k === 'ca') p.red.ver('cansado', { u, por: de(a[1]), n: a[2] });
    else if (e.k === 'o') { if (u !== me) p.red.ver('tomar', { u, q: { x: u.x, z: u.z, k: u.carga.at(-1) || 0 } }); }
    else if (e.k === 'v') p.red.ver('vender', { u, v: a[1], n: a[2], x: a[3], med: a[4] || 0, noti: a[5] || 0 }); }
  m.lista = true;
}
export function aplicarMio(p, d, s, yo, m, ahora) {   /* lo de otro estudiante, en el equipo que manda. m = { [lugar]: { t, seq, ac, rival } } */
  const u = p.u.find(o => o.s === s); if (!u || u.humano) return; const g = signo(yo), k = m[s] = m[s] || { seq: -1, ac: -1, rival: false }; k.t = ahora; if (!u.lejos) { u.lejos = true; u.tx = u.x; u.tz = u.z; u.meta = null; }
  galaDe(u, d.gala); u.cg = d.cg; if (p.abonar) p.abonar();
  if (d.rival && !k.rival) { k.rival = true; p.red.cargarRival(u.eq); }
  if (!u.fuera && !d.fuera && d.muertes === u.muertes) {
    if (d.va >= 0 && !u.va && u.w >= 0 && u.w !== d.va) p.red.entrar(u, d.va);
    else if (!u.va && d.w >= 0) { if (d.w !== u.w) { u.w = d.w; u.x = u.x0 = d.x * g; u.z = u.z0 = d.z * g; } u.tx = d.x * g; u.tz = d.z * g; u.vx = d.vx * g; u.vz = d.vz * g; u.visto_t = 0; if (!u.mira) { u.dx = d.dx * g; u.dz = d.dz * g; } }
  }
  for (const a of d.ac) { if (a.n <= k.ac) continue; k.ac = a.n; if (u.fuera || u.w < 0) continue; if (a.k === 'l') p.red.lanza(u, a.x * g, a.z * g, a.hasta); else if (a.k === 'p') p.red.usa(u); else if (a.k === 't') p.red.toma(u, a.x); else if (a.k === 'v') p.red.vende(u); else if (a.k === 'i') p.red.item(u, a.x); }
}

/* ══════════ Conexión de una arena ══════════ */
/* ver(ruta, f) y guardar(ruta, txt): de base/store.js. ahora(): ms del equipo */
export function crearRed({ arena, yo, ver, guardar, ahora = () => performance.now() }) {
  let manda = -1, epoca = 0, seq = 0, ultimaSeq = -1, foto = null, envio = 0, vuelo = 0, p = null, turno = '', gente = [], oida = 0, mem = {}, otros = {}, mios = new Map(), cerrar = [], oyendoM = false, conectada = false, latido = 0, cuadros = 0, mioTxt = '';
  const oirM = () => { if (oyendoM) return; oyendoM = true; cerrar.push(ver(arena + '/m', (r, d) => { if (r === '/') { if (d && typeof d === 'object') Object.entries(d).forEach(([s, t]) => mios.set(N(s), t)); } else mios.set(N(r.slice(1)), d); })); };
  cerrar.push(ver(arena + '/e', (r, d) => { conectada = true; const f = r === '/' && leerFoto(d); if (!f) return;
    if (f.epoca < epoca || (f.epoca === epoca && manda >= 0 && f.de > manda)) return;                                   /* de alguien que ya no manda */
    if (f.epoca > epoca || f.de !== manda) { epoca = f.epoca; manda = f.de; ultimaSeq = -1; if (f.de !== yo && p && p.modo === 'manda') pasar('sigue'); }
    if (f.de === yo) return; if (f.seq <= ultimaSeq) return; ultimaSeq = f.seq; foto = f; if (f.turno === turno) oida = ahora(); }));
  const pasar = modo => { p.modo = modo; if (modo === 'manda') { manda = yo; oirM(); otros = {}; p.nEv = Math.max(p.nEv, (mem.ev || 0) + 1); p.diario = []; p.u.forEach(u => { u.lejos = u.gente && !u.humano; u.meta = null; u.piensa = 0.2; if (u.va) u.va = { ...u.va }; }); gente.forEach(s => { otros[s] = { t: ahora(), seq: -1, ac: -1, rival: true }; }); p.prox = Math.max(p.prox, ...p.productos.map(q => q.id + 1), 1); } else { p.u.forEach(u => { u.lejos = false; }); mem = { ev: 0, mia: [0, 0, 0] }; p.acciones = []; } };
  const mandar = (ruta, txt) => { if (vuelo > 3) return false; vuelo++; guardar(arena + '/' + ruta, txt).catch(() => {}).finally(() => { vuelo--; }); return true; };
  return {
    get manda() { return manda; }, get epoca() { return epoca; }, get conectada() { return conectada; }, get fotos() { return cuadros; },
    /* Empieza un turno: P recién creada, `gente` = lugares con estudiante. Devuelve el modo que le toca a este equipo */
    empezar(P, t, lugares) {
      p = P; turno = String(t); gente = lugares.filter(s => s !== yo); if (manda < 0 || (manda !== yo && !lugares.includes(manda))) { manda = Math.min(...lugares); }
      mem = { ev: 0, mia: [0, 0, 0] }; otros = {}; oida = ahora(); mioTxt = ''; const m = manda === yo ? 'manda' : 'sigue'; if (m === 'sigue') { p.modo = 'solo'; pasar('sigue'); } else { pasar('manda'); gente.forEach(s => { otros[s].rival = false; }); } return m;
    },
    /* Una vez por cuadro durante la batalla, antes de avanzar la partida */
    tic() {
      if (!p || p.fin) return; const t = ahora(); if (t - latido > 1200) { oida = Math.max(oida, t); for (const s in otros) otros[s].t = t; } latido = t;   /* este equipo estuvo dormido: no culpar a los demás */
      if (p.modo === 'sigue') {
        if (foto && foto.turno === turno) { if (foto.de !== mem.de) { mem = { ev: 0, mia: [0, 0, 0], de: foto.de }; } aplicarFoto(p, foto, yo, mem); foto = null; cuadros++; }
        const orden = gente.concat(yo).filter(s => s !== manda).sort((a, b) => a - b).indexOf(yo); if (t - oida > CALLA + 700 * Math.max(0, orden)) { epoca++; pasar('manda'); seq = 0; }
      }
      if (p.modo === 'manda') {
        mios.forEach((txt, s) => { const d = leerMio(txt), k = otros[s]; if (d && d.turno === turno && gente.includes(s) && (!k || d.seq !== k.seq)) { aplicarMio(p, d, s, yo, otros, t); otros[s].seq = d.seq; } }); mios.clear();
        p.u.forEach(u => { if (u.lejos && t - (otros[u.s] ? otros[u.s].t : 0) > AUSENTE) { u.lejos = false; u.vx = u.vz = 0; u.piensa = 0; u.cargas = 0; } });   /* se fue: lo maneja el juego hasta que vuelva */
      }
      if (t - envio < CADA) return;
      if (p.modo === 'manda') { if (mandar('e', escribirFoto(p, { yo, turno, epoca, seq: seq + 1 }))) { seq++; envio = t; } }
      else { const s = escribirMio(p, { yo, turno, seq: 0 }); if (s === mioTxt && t - envio < 700) return; if (mandar('m/' + yo, escribirMio(p, { yo, turno, seq: ++seq }))) { mioTxt = s; envio = t; } }
    },
    /* Al caer un equipo: la última foto sale enseguida para que los demás también terminen */
    ultima() { if (p && p.modo === 'manda') { vuelo = 0; mandar('e', escribirFoto(p, { yo, turno, epoca, seq: ++seq })); } },
    soltar() { p = null; }, cerrar() { p = null; cerrar.forEach(f => f()); cerrar = []; }
  };
}
