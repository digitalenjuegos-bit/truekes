/* Mapa de mundos: una parada por pregunta. Solo muestra por dónde va el estudiante; no decide nada ni toca la nota. */
import { MUNDOS, mundoDe, cuantos } from './mundos.js';
import { CAMINOS, PASOS } from './caminos.js';
const suave = k => k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2, el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; };
/* punto a la fracción f de una línea, medido por su largo */
function medir(L) { const d = [0]; for (let i = 1; i < L.length; i++) d.push(d[i - 1] + Math.hypot((L[i][0] - L[i - 1][0]) * 1.6, L[i][1] - L[i - 1][1])); const T = d[d.length - 1]; return { T, en(f) { const q = Math.max(0, Math.min(1, f)) * T; let i = 1; while (i < L.length - 1 && d[i] < q) i++; const k = (q - d[i - 1]) / ((d[i] - d[i - 1]) || 1); return [L[i - 1][0] + (L[i][0] - L[i - 1][0]) * k, L[i - 1][1] + (L[i][1] - L[i - 1][1]) * k]; } }; }
export function crearMapa(raiz, N, { sonido = null } = {}) {
  const K = cuantos(N), CAM = CAMINOS.map(medir), grupos = Array.from({ length: K }, () => []); for (let i = 0; i < N; i++) grupos[mundoDe(i, N)].push(i);
  const lugar = i => { const m = mundoDe(i, N), G = grupos[m], j = G.indexOf(i); return { m, f: G.length < 2 ? 0.5 : 0.03 + 0.94 * j / (G.length - 1) }; }, punto = i => { const q = lugar(i); return CAM[q.m].en(q.f); };
  const lienzo = el('div', 'lienzo'), foto = el('img'), ficha = el('div', 'ficha'), cara = el('img'), cartel = el('div', 'cartel'), pie = el('p', 'pie'), salta = el('button', 'salta', 'Continuar ▸'); foto.src = new URL('./mapa.webp', import.meta.url).href; foto.alt = ''; cara.alt = ''; salta.type = 'button'; ficha.append(cara); lienzo.append(foto);
  const letreros = MUNDOS.map((M, m) => { const p = CAM[m].en(0.5), l = el('span', 'letrero' + (m >= K ? ' cerrado' : '')); l.style.left = p[0] + '%'; l.style.top = p[1] + [11, 12.5, 11, -11][m] + '%'; l.style.setProperty('--c', M.color); l.append(el('b', null, m + 1), M.nombre); lienzo.append(l); return l; });
  const paradas = Array.from({ length: N }, (_, i) => { const p = punto(i), b = el('i', 'parada'); b.style.left = p[0] + '%'; b.style.top = p[1] + '%'; b.style.setProperty('--c', MUNDOS[mundoDe(i, N)].color); if (N > 16) b.style.setProperty('--t', '1.5%'); lienzo.append(b); return b; });
  lienzo.append(ficha); raiz.append(lienzo, cartel, pie, salta);
  let vuelo = 0, fin = null;
  function encuadrar(x, y, z) { const w = innerWidth, h = innerHeight, A = Math.max(w, h * 1.6) * z, H = A / 1.6, ox = Math.min(0, Math.max(w - A, w / 2 - x / 100 * A)), oy = Math.min(0, Math.max(h - H, h * 0.52 - y / 100 * H)); lienzo.style.width = A + 'px'; lienzo.style.height = H + 'px'; lienzo.style.transform = `translate(${ox}px,${oy}px)`; }
  const cerrar = () => { cancelAnimationFrame(vuelo); raiz.hidden = true; if (fin) { const f = fin; fin = null; f(); } };
  salta.addEventListener('click', cerrar); raiz.addEventListener('pointerdown', e => { if (e.target !== salta && fin && performance.now() - fin.t0 > 500) cerrar(); }); addEventListener('keydown', e => { if (!raiz.hidden && fin && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); cerrar(); } });
  /* Lleva la ficha hasta la parada i (de 0 a N − 1). Termina solo o al tocar la pantalla */
  function ir(i, retrato) {
    cancelAnimationFrame(vuelo); const { m } = lugar(i), M = MUNDOS[m], nuevo = !i || lugar(i - 1).m !== m, calma = matchMedia('(prefers-reduced-motion: reduce)').matches; raiz.hidden = false; cara.src = retrato || ''; cara.hidden = !retrato;
    paradas.forEach((b, j) => { b.classList.toggle('hecha', j < i); b.classList.toggle('actual', j === i); }); letreros.forEach((l, j) => l.classList.toggle('aqui', j === m)); pie.textContent = 'Mundo ' + (m + 1) + ' de ' + K + ' · ' + M.nombre + ' · Pregunta ' + (i + 1) + ' de ' + N;
    cartel.className = 'cartel' + (nuevo ? ' va' : ''); cartel.style.setProperty('--c', M.color); cartel.replaceChildren(el('small', null, 'MUNDO ' + (m + 1)), el('b', null, M.nombre.toUpperCase()), el('span', null, M.lugar));
    let L = [punto(i), punto(i)]; if (i) { const a = lugar(i - 1), b = lugar(i); L = []; if (a.m === b.m) for (let k = 0; k <= 20; k++) L.push(CAM[a.m].en(a.f + (b.f - a.f) * k / 20)); else { for (let k = 0; k <= 8; k++) L.push(CAM[a.m].en(a.f + (1 - a.f) * k / 8)); L.push(...PASOS[a.m]); for (let k = 0; k <= 8; k++) L.push(CAM[b.m].en(b.f * k / 8)); } }
    const R = medir(L), anda = calma || !i ? 0 : nuevo ? 1700 : 850, mira = nuevo ? 700 : 0, total = calma ? 900 : mira + anda + (nuevo ? 1500 : 650), t0 = performance.now(), Z = innerWidth < innerHeight ? 1 : 1.45; let saltos = 0;
    const cuadro = now => { const t = now - t0, k = anda ? suave(Math.max(0, Math.min(1, (t - mira * 0.6) / anda))) : 1, p = R.T ? R.en(k) : L[0], e = nuevo ? suave(Math.max(0, Math.min(1, (t - mira * 0.4) / 900))) : 1, camina = k > 0 && k < 1, s = camina ? Math.abs(Math.sin(t / 95)) : 0; ficha.style.left = p[0] + '%'; ficha.style.top = p[1] + '%'; ficha.style.setProperty('--y', -s * 22 + '%'); encuadrar(p[0], p[1], 1 + (Z - 1) * e); if (sonido && camina && Math.floor(t / 298) > saltos) { saltos = Math.floor(t / 298); sonido(); }
      if (t < total) vuelo = requestAnimationFrame(cuadro); else cerrar(); };
    return new Promise(r => { fin = r; fin.t0 = t0; cuadro(t0); });
  }
  return { ir, cerrar, get abierto() { return !raiz.hidden; } };
}
