/* Sonidos y música propios, sintetizados con Web Audio (sin archivos). Cada personaje tiene su lanzamiento, su golpe y su poder. */
import { LS } from '../base/config.js';
import { CORO, MEL } from './temas.js';
import { componerRock, HZ as HZ_ROCK } from './rock.js';

const listos = [];
/* Para la música de la sala (musica.js): el contexto ya abierto y la salida general, que respeta el botón de silencio */
export const salidaSonido = abrir => { if (abrir) ac(); return ctx ? { c: ctx, a: sale } : null; };
export const alPreparar = f => { listos.push(f); if (ctx) ctx.addEventListener('statechange', () => { if (ctx.state === 'running') f(); }); };
let ctx = null, sale = null, bajo = null, mudo = localStorage.getItem(LS + 'mudo') === '1', nivel = 1, nieve = null;
function armar(c) { ctx = c; const k = c.createDynamicsCompressor(); k.threshold.value = -16; k.ratio.value = 5; k.connect(c.destination); sale = c.createGain(); sale.gain.value = mudo ? 0 : 2.2; sale.connect(k); bajo = c.createGain(); bajo.gain.value = 0; bajo.connect(sale);
  listos.forEach(f => c.addEventListener && c.addEventListener('statechange', () => { if (c.state === 'running') f(); }));
  nieve = c.createBuffer(1, c.sampleRate, c.sampleRate); const d = nieve.getChannelData(0); let s = 7; for (let i = 0; i < d.length; i++) { s = s * 16807 % 2147483647; d[i] = s / 1073741823 - 1; } }
export const usarContexto = armar;   /* solo para pruebas */
function ac() {
  if (!ctx) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return null; armar(new C()); }
  if (ctx.state === 'suspended' && ctx.resume && !document.hidden && !ctx.startRendering) ctx.resume();
  return ctx;
}
addEventListener('pointerdown', () => ac(), { once: true, capture: true }); addEventListener('keydown', () => ac(), { once: true, capture: true });
export const estaMudo = () => mudo;
export function alternarMudo() { mudo = !mudo; localStorage.setItem(LS + 'mudo', mudo ? '1' : '0'); if (sale) sale.gain.value = mudo ? 0 : 2.2; return mudo; }
const sobre = (c, t, dur, vol, sube, a) => { const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + sube); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); g.connect(a); return g; };
function tono(f, dur, { tipo = 'sine', vol = 0.15, a = 0, fin = null, sube = 0.01, vib = 0, en = null, por = null } = {}) {
  const c = ac(); if (!c || mudo) return;
  const t = en === null ? c.currentTime + a : en, o = c.createOscillator();
  o.type = tipo; o.frequency.setValueAtTime(f, t); if (fin) o.frequency.exponentialRampToValueAtTime(fin, t + dur);
  if (vib) { const l = c.createOscillator(), h = c.createGain(); l.frequency.value = vib; h.gain.value = f * 0.06; l.connect(h).connect(o.frequency); l.start(t); l.stop(t + dur); }
  o.connect(sobre(c, t, dur, vol * (por ? 1 : nivel), sube, por || sale)); o.start(t); o.stop(t + dur + 0.02);
}
function ruido(dur, { vol = 0.1, a = 0, f = 1200, fin = null, q = 1, filtro = 'bandpass', sube = 0.005, en = null, por = null } = {}) {
  const c = ac(); if (!c || mudo) return;
  const t = en === null ? c.currentTime + a : en, n = c.createBufferSource(), b = c.createBiquadFilter(); n.buffer = nieve; n.loop = true; b.type = filtro; b.Q.value = q; b.frequency.setValueAtTime(f, t); if (fin) b.frequency.exponentialRampToValueAtTime(fin, t + dur);
  n.connect(b).connect(sobre(c, t, dur, vol * (por ? 1 : nivel), sube, por || sale)); n.start(t, (f * 0.00037) % 0.9); n.stop(t + dur + 0.02);
}
const serie = (F, paso, dur, o = {}) => F.forEach((f, i) => tono(f, dur, { ...o, a: (o.a || 0) + i * paso })), metal = (f, dur, vol, a = 0) => [1, 2.76, 5.4].forEach((k, i) => tono(f * k, dur / (1 + i * 0.5), { vol: vol / (1 + i), a }));
const revienta = (a = 0, vol = 0.3) => { ruido(0.12, { vol, f: 1800, filtro: 'lowpass', fin: 300, a }); tono(500, 0.09, { tipo: 'square', vol: vol * 0.25, fin: 90, a }); };

const LANZA = {
  kora() { ruido(0.16, { vol: 0.22, f: 900, fin: 3800, q: 2 }); tono(520, 0.1, { tipo: 'triangle', vol: 0.06, fin: 980 }); },
  tasa() { [0, 0.045, 0.09].forEach(a => ruido(0.06, { vol: 0.2, f: 4200, q: 1.5, a })); },
  arancel() { tono(120, 0.24, { vol: 0.24, fin: 62 }); ruido(0.18, { vol: 0.16, f: 320, q: 1 }); },
  infla() { tono(520, 0.26, { tipo: 'sawtooth', vol: 0.1, fin: 1150, vib: 34 }); ruido(0.2, { vol: 0.07, f: 2400, fin: 3600, q: 6 }); },
  lia() { tono(740, 0.1, { tipo: 'triangle', vol: 0.12 }); tono(1110, 0.18, { tipo: 'triangle', vol: 0.09, a: 0.07 }); ruido(0.28, { vol: 0.06, f: 1500, fin: 2600, q: 5 }); },
  oferto() { tono(190, 0.2, { tipo: 'triangle', vol: 0.2, fin: 420 }); ruido(0.22, { vol: 0.1, f: 600, fin: 1100 }); },
  nilo() { [0, 0.03, 0.055, 0.085, 0.11].forEach((a, i) => tono(2100 + (i * 730) % 1300, 0.1, { vol: 0.045, a })); },
  mona() { tono(330, 0.14, { tipo: 'square', vol: 0.09, fin: 660 }); ruido(0.09, { vol: 0.15, f: 700 }); },
  chispa() { metal(620, 0.22, 0.09); tono(180, 0.08, { tipo: 'square', vol: 0.05 }); },
  eco() { tono(420, 0.09, { vol: 0.15, fin: 760 }); ruido(0.2, { vol: 0.08, f: 5200, q: 0.7, sube: 0.05 }); }
};
const PODER = {
  kora() { serie([523, 659, 784, 1047], 0.06, 0.2, { tipo: 'triangle', vol: 0.13 }); ruido(0.45, { vol: 0.12, f: 700, fin: 3200, q: 1, sube: 0.2 }); },
  tasa() { serie([2093, 1760, 1397, 1175, 880], 0.055, 0.3, { vol: 0.07 }); ruido(0.6, { vol: 0.1, f: 6500, fin: 2600, q: 3, sube: 0.05 }); },
  arancel() { [0, 0.16].forEach(a => { tono(110, 0.26, { tipo: 'square', vol: 0.09, fin: 60, a }); ruido(0.14, { vol: 0.24, f: 260, filtro: 'lowpass', a }); }); metal(240, 0.4, 0.06, 0.3); },
  infla() { tono(280, 0.85, { tipo: 'sawtooth', vol: 0.05, fin: 1300, vib: 22, sube: 0.1 }); ruido(0.85, { vol: 0.08, f: 900, fin: 2600, q: 2, sube: 0.4 }); revienta(0.9, 0.34); },
  lia() { tono(180, 0.7, { tipo: 'triangle', vol: 0.16, fin: 760, vib: 14, sube: 0.08 }); tono(90, 0.7, { vol: 0.14, vib: 9 }); },
  oferto() { serie([196, 262, 330, 392], 0.08, 0.14, { tipo: 'triangle', vol: 0.17 }); [0.34, 0.44, 0.56].forEach((a, i) => tono(200 - i * 25, 0.11, { vol: 0.2, fin: 95, a })); },
  nilo() { metal(1250, 0.3, 0.07); metal(1580, 0.4, 0.07, 0.12); serie([262, 392], 0.0, 0.7, { vol: 0.09, a: 0.2, sube: 0.12 }); },
  mona() { [0, 0.13].forEach(a => { ruido(0.05, { vol: 0.24, f: 2600, q: 2, a }); metal(420 - a * 700, 0.16, 0.08, a); }); serie([233, 277, 349], 0.0, 0.7, { tipo: 'triangle', vol: 0.07, a: 0.26, sube: 0.03 }); },
  chispa() { [0, 0.07, 0.14].forEach(a => tono(900 + a * 4000, 0.05, { tipo: 'square', vol: 0.045, a })); ruido(0.3, { vol: 0.1, f: 3200, q: 0.8, a: 0.05 }); metal(1318, 0.6, 0.09, 0.24); },
  eco() { serie([392, 494, 587, 784], 0.1, 0.4, { vol: 0.1, sube: 0.04 }); [0.1, 0.28, 0.43].forEach(a => tono(1900, 0.09, { vol: 0.035, fin: 2700, a })); ruido(0.7, { vol: 0.05, f: 5000, q: 0.6, sube: 0.3 }); }
};
const GOLPE = { arancel: () => { tono(95, 0.26, { vol: 0.3, fin: 45 }); ruido(0.12, { vol: 0.2, f: 400 }); }, infla: () => revienta(0, 0.24), nilo: () => { tono(1900, 0.09, { vol: 0.07 }); ruido(0.07, { vol: 0.14, f: 900 }); }, chispa: () => { metal(480, 0.2, 0.1); ruido(0.05, { vol: 0.16, f: 1800 }); }, tasa: () => ruido(0.09, { vol: 0.26, f: 2300, q: 0.8 }), oferto: () => { ruido(0.22, { vol: 0.28, f: 420, filtro: 'lowpass' }); tono(130, 0.16, { vol: 0.2, fin: 60 }); }, eco: () => { ruido(0.16, { vol: 0.17, f: 3600, q: 0.6 }); tono(240, 0.1, { vol: 0.12, fin: 130 }); } };
const golpe = () => { tono(190, 0.14, { tipo: 'triangle', vol: 0.18, fin: 70 }); ruido(0.08, { vol: 0.18, f: 1000 }); };
/* a: qué tan cerca suena (0 a 1) */
const con = (a, f) => { nivel = a; try { f(); } finally { nivel = 1; } };
/* Rock del escape: se prepara antes de la batalla final y suena una sola vez con el video. espera = segundos hasta el próximo pulso común */
let rock = null, rockYa = null; const VOL_ROCK = { 0: 0.17, 1: 0.08, 2: 0.14, 3: 0.2 };
export function prepararRock() { if (!rock) rock = componerRock(() => new Promise(f => setTimeout(f, 12))).catch(() => { rock = null; return null; }); return rock; }
export async function tocarRock(vol = 0, espera = 0) { const c = ac(), t0 = performance.now(); if (!c) return false; pararRock(0.05); const yo = rockYa = { f: null, g: null }, S = await prepararRock(); if (!S || rockYa !== yo) return false; const tarde = (performance.now() - t0) / 1000 - espera, b = c.createBuffer(1, S.length, HZ_ROCK); b.copyToChannel(S, 0); yo.f = c.createBufferSource(); yo.f.buffer = b; yo.g = c.createGain(); yo.g.gain.value = VOL_ROCK[vol] || VOL_ROCK[0]; yo.f.connect(yo.g).connect(sale); yo.f.onended = () => { if (rockYa === yo) rockYa = null; }; yo.f.start(c.currentTime + Math.max(0, -tarde), Math.max(0, tarde)); yo.en = performance.timeOrigin + performance.now() - tarde * 1000; return true; }
export function pararRock(s = 0.35) { const r = rockYa; rockYa = null; if (!r || !r.f || !ctx) return; r.g.gain.setTargetAtTime(0, ctx.currentTime, s / 3); try { r.f.stop(ctx.currentTime + s * 1.5); } catch (e) {} }
export const suenaRock = () => !!(rockYa && rockYa.f), inicioRock = () => rockYa ? rockYa.en || 0 : 0;   /* inicioRock: solo para pruebas */
export const sonar = {
  /* Escenas: motores, explosiones y despegue */
  heli() { for (let i = 0; i < 58; i++) { const a = i * 0.095, k = Math.min(1, a / 1.4, (5.6 - a) / 1.6); ruido(0.07, { vol: 0.15 * k, f: 210, q: 0.9, a }); tono(82, 0.06, { vol: 0.1 * k, fin: 58, a }); } },
  boom(f = 1) { ruido(0.9, { vol: 0.3 * Math.min(1.3, f), f: 900, fin: 90, filtro: 'lowpass' }); tono(110, 0.55, { vol: 0.28, fin: 34 }); },
  gigante() { ruido(2.6, { vol: 0.42, f: 1500, fin: 60, filtro: 'lowpass' }); tono(90, 1.6, { vol: 0.34, fin: 26 }); ruido(1.6, { vol: 0.14, f: 300, a: 0.5, sube: 0.2 }); },
  avion(rock) { tono(70, 5.2, { tipo: 'sawtooth', vol: 0.05, fin: 190, a: 0.6, sube: 1.2, vib: 21 }); ruido(5.4, { vol: 0.08, f: 260, fin: 900, q: 0.8, a: 0.6, sube: 1.6 }); if (!rock) serie([392, 523, 659, 784, 1047], 0.13, 0.5, { tipo: 'triangle', vol: 0.12, a: 6.6 }); },
  lanzar(tipo, a = 1) { con(a * 1.9, LANZA[tipo] || LANZA.kora); }, poder(tipo, a = 1) { con(a, PODER[tipo] || PODER.kora); }, choque(tipo, a = 1) { con(a * 1.7, GOLPE[tipo] || golpe); },
  cae(tipo, a = 1) { if (tipo === 'infla' || tipo === 'oferto') con(a, GOLPE[tipo]); else if (tipo === 'chispa') con(a * 0.6, () => metal(700, 0.12, 0.07)); },
  paso(a = 1) { con(a, () => { ruido(0.09, { vol: 0.26, f: 420 + Math.random() * 160, q: 0.8 }); }); },
  cansado(a = 1) { con(a, () => { tono(620, 0.5, { tipo: 'triangle', vol: 0.13, fin: 130, vib: 9 }); tono(100, 0.2, { vol: 0.24, fin: 50, a: 0.42 }); ruido(0.12, { vol: 0.13, f: 350, a: 0.42 }); }); },
  /* Tienda: campanilla al abrir, caja registradora al comprar y un sonido propio por ítem */
  tienda() { [784, 988, 1175, 1568].forEach((f, i) => metal(f, 0.5, 0.06, i * 0.11)); },
  compra() { metal(1320, 0.14, 0.06); metal(1760, 0.4, 0.07, 0.09); ruido(0.08, { vol: 0.12, f: 3200, q: 1 }); }, devuelve() { tono(520, 0.12, { tipo: 'triangle', vol: 0.09, fin: 340 }); },
  item(id, a = 1) { con(a, () => {
    if (id === 'deuda') { ruido(0.1, { vol: 0.2, f: 420, q: 0.9 }); metal(880, 0.3, 0.05, 0.06); tono(220, 0.25, { tipo: 'triangle', vol: 0.1, fin: 160, a: 0.1 }); }
    else if (id === 'choque') { tono(880, 0.85, { tipo: 'sawtooth', vol: 0.05, fin: 170 }); for (let i = 0; i < 6; i++) { ruido(0.12, { vol: 0.24, f: 520 - i * 40, q: 0.9, a: 0.72 + i * 0.05 }); } tono(90, 0.7, { vol: 0.42, fin: 34, a: 0.9 }); ruido(0.7, { vol: 0.4, f: 900, fin: 110, q: 0.6, a: 0.9 }); }
    else if (id === 'dron') { tono(150, 0.9, { tipo: 'sawtooth', vol: 0.05, fin: 420, vib: 28 }); [1047, 1319, 1568, 2093].forEach((f, i) => metal(f, 0.3, 0.05, 0.25 + i * 0.08)); }
    else if (id === 'cosecha') { serie([523, 659, 784, 1047, 1319], 0.07, 0.2, { tipo: 'triangle', vol: 0.11 }); ruido(0.5, { vol: 0.12, f: 5200, q: 0.7 }); }
    else if (id === 'seguro') { serie([392, 494, 587, 784], 0.05, 0.6, { tipo: 'sine', vol: 0.11 }); metal(1175, 0.8, 0.05, 0.2); }
    else { tono(120, 0.6, { tipo: 'sawtooth', vol: 0.09, fin: 900 }); ruido(0.55, { vol: 0.2, f: 500, fin: 4200, q: 1 }); metal(1568, 0.3, 0.05, 0.5); } }); },
  /* Deuda a plazo: monedas al recibirla, reloj mientras corre y golpe al vencer */
  credito(a = 1) { con(a, () => { [1319, 1568, 2093].forEach((f, i) => metal(f, 0.3, 0.06, i * 0.07)); tono(330, 0.3, { tipo: 'sawtooth', vol: 0.05, fin: 180, a: 0.28 }); }); },
  tic(fuerte) { tono(fuerte ? 1180 : 880, 0.06, { tipo: 'square', vol: 0.05 }); },
  vence(a = 1) { con(a, () => { tono(520, 0.6, { tipo: 'sawtooth', vol: 0.08, fin: 90 }); ruido(0.45, { vol: 0.34, f: 1400, fin: 160, q: 0.7 }); tono(80, 0.5, { vol: 0.34, fin: 36, a: 0.04 }); [1568, 1175, 784].forEach((f, i) => metal(f, 0.25, 0.04, 0.12 + i * 0.09)); }); },
  /* Carga por etapas: cada una suena más aguda y llena; al soltar, un golpe acorde */
  etapa(n) { serie([[523, 659], [659, 880], [784, 1047, 1568]][n - 1], 0.05, 0.16 + n * 0.05, { tipo: 'triangle', vol: 0.08 + n * 0.02 }); if (n === 3) metal(2093, 0.5, 0.05, 0.12); },
  soltar(n, a = 1) { con(a, () => { tono(140 + n * 20, 0.25 + n * 0.1, { tipo: 'sawtooth', vol: 0.05 + n * 0.03, fin: 50 }); ruido(0.18 + n * 0.1, { vol: 0.14 + n * 0.09, f: 2600, fin: 240, q: 0.7 }); }); },
  tren(a = 1) { con(a, () => { for (const [k, d] of [[0, 0.35], [0.45, 0.7]]) { tono(587, d, { tipo: 'triangle', vol: 0.1, a: k, vib: 5 }); tono(740, d, { tipo: 'triangle', vol: 0.08, a: k, vib: 5 }); ruido(d, { vol: 0.07, f: 2400, q: 1.2, a: k }); } for (let i = 0; i < 8; i++) ruido(0.1, { vol: 0.16, f: 380, q: 0.8, a: 1.1 + i * 0.17 }); }); },
  carga(a = 1) { con(a, () => { ruido(0.12, { vol: 0.25, f: 300, q: 0.8 }); tono(196, 0.12, { tipo: 'triangle', vol: 0.14 }); tono(392, 0.14, { tipo: 'triangle', vol: 0.1, a: 0.09 }); }); },
  mezcla(a = 1) { con(a, () => { tono(300, 0.22, { tipo: 'sine', vol: 0.13, fin: 620, vib: 16 }); ruido(0.2, { vol: 0.12, f: 1500, q: 1.2, a: 0.05 }); }); },
  vuelve() { serie([392, 587, 784], 0.06, 0.14, { tipo: 'triangle', vol: 0.09 }); },
  /* viaje por el túnel: el aire que baja y las campanas de la otra plaza */
  entra(a = 1) { con(a, () => { ruido(0.42, { vol: 0.24, f: 1900, fin: 240, q: 1.4, sube: 0.05 }); tono(520, 0.34, { tipo: 'triangle', vol: 0.08, fin: 150, vib: 11 }); }); },
  sale(a = 1) { con(a, () => { ruido(0.3, { vol: 0.18, f: 260, fin: 1700, q: 1.4, sube: 0.08 }); [440, 660, 990].forEach((f, i) => metal(f, 0.32, 0.05, 0.1 + i * 0.07)); }); },
  tomar() { tono(620, 0.07, { tipo: 'triangle', vol: 0.09, fin: 820 }); },
  vender(n = 1) { for (let i = 0; i < Math.min(4, n + 1); i++) tono(880 + i * 180, 0.09, { tipo: 'triangle', vol: 0.09, a: i * 0.06 }); metal(1760, 0.3, 0.035, 0.1); },
  rival() { tono(260, 0.12, { tipo: 'triangle', vol: 0.06, fin: 200 }); },
  acierto() { [523, 659, 784].forEach((f, i) => tono(f, 0.16, { tipo: 'triangle', vol: 0.14, a: i * 0.09 })); },
  fallo() { tono(330, 0.18, { tipo: 'triangle', vol: 0.12 }); tono(247, 0.3, { tipo: 'triangle', vol: 0.12, a: 0.15 }); },
  cuenta() { tono(520, 0.1, { tipo: 'triangle', vol: 0.09 }); },
  salida() { tono(780, 0.28, { tipo: 'triangle', vol: 0.12 }); },
  fin() { [784, 659, 784, 1047].forEach((f, i) => tono(f, 0.15, { tipo: 'triangle', vol: 0.1, a: i * 0.1 })); },
  nada() { tono(150, 0.14, { tipo: 'sawtooth', vol: 0.08 }); }
};

/* ── Música de mercado: marimba, bajo y maraca; ocho compases que se repiten. Melodía propia ── */
const NEGRA = 60 / 104, nota = n => 261.6 * Math.pow(2, n / 12);
let pulso = 0, prox = 0, quiere = 0, reloj = 0;
function escribir(c, i, t) { const k = i >> 3 & 7, s = i & 7, m = MEL[k][s], b = CORO[k], corchea = NEGRA / 2;
  if (m && m !== '.') { const n = parseInt(m, 16) + (i >> 6 & 1 && s % 4 === 0 ? 12 : 0); tono(nota(n), 0.32, { en: t, por: bajo, vol: 0.2, sube: 0.004 }); tono(nota(n) * 4, 0.07, { en: t, por: bajo, vol: 0.05, sube: 0.002 }); }
  if (s === 0 || s === 3 || s === 6) tono(nota(b - 24 + (s === 6 ? 7 : 0)), corchea * 1.7, { tipo: 'triangle', en: t, por: bajo, vol: 0.3 });
  if (s === 2 || s === 5) [0, 4, 7].forEach(n => tono(nota(b - 12 + n), 0.14, { tipo: 'triangle', en: t, por: bajo, vol: 0.055 }));
  ruido(0.045, { en: t, por: bajo, vol: s % 2 ? 0.05 : 0.09, f: 6800, q: 0.8 }); }
function tocar() { const c = ctx; if (!c || mudo || !quiere || document.hidden) { prox = 0; return; } if (!prox || prox < c.currentTime) prox = c.currentTime + 0.06; while (prox < c.currentTime + 0.4) { escribir(c, pulso, prox); prox += NEGRA / 2; pulso = (pulso + 1) % 128; } }
/* 0 calla, 0,4 de fondo en la pregunta, 1 en la plaza */
export function musica(n) { if (n === quiere) return; quiere = n; const c = ctx || (n ? ac() : null); if (!c) { quiere = 0; return; } bajo.gain.setTargetAtTime(n * 0.36, c.currentTime, 0.18); if (n && !reloj) reloj = setInterval(tocar, 120); if (!n && reloj) { clearInterval(reloj); reloj = 0; prox = 0; } }
export const ensayoMusica = (c, s) => { bajo.gain.value = 0.36; for (let i = 0, t = 0; t < s; i++, t += NEGRA / 2) escribir(c, i, t); };   /* solo para pruebas */
document.addEventListener('visibilitychange', () => { if (ctx && ctx.suspend) document.hidden ? ctx.suspend() : ctx.resume(); });
