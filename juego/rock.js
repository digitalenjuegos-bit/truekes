/* Tema de rock del escape: composición propia, en fa sostenido y a 120 pulsos por minuto. Se calcula aquí, sin grabaciones.
   Sigue al video (cine.js, HUIDA): 0 s golpes de guitarra con silencios · 2 s el avión rueda y entran batería y bajo · 4 s despega y sube la guitarra
   solista · 8 s acorde final, que se apaga solo. Guitarra: cuerdas pulsadas (Karplus-Strong) con distorsión y filtro de parlante. */
export const HZ = 32000, PULSO = 0.5, DURA = 11;
const hz = m => 440 * Math.pow(2, (m - 69) / 12), FA = 42, RE = 38, MI = 40, SOL = 43, LA = 45, SI = 47, DO = 49;
/* [pulso, duración, nota grave, apagada] */
export const GUITARRA = [[0, 0.7, FA], [1.5, 0.35, FA], [2, 0.8, RE], [3.5, 0.4, MI],
  [4, 0.45, FA], [4.5, 0.2, FA, 1], [4.75, 0.2, FA, 1], [5, 0.2, FA, 1], [5.5, 0.45, RE], [6, 0.2, FA, 1], [6.25, 0.2, FA, 1], [6.5, 0.2, FA, 1], [7, 0.45, MI], [7.5, 0.45, SOL],
  [8, 1.4, RE], [9.5, 0.45, MI], [10, 0.2, FA, 1], [10.25, 0.2, FA, 1], [10.5, 0.4, MI], [11, 0.95, FA], [12, 1.4, RE], [13.5, 0.45, MI], [14, 0.95, LA], [15, 0.45, SI], [15.5, 0.45, DO], [16, 6, FA]];
/* [pulso, duración, nota] */
export const SOLISTA = [[8, 0.5, 66], [8.5, 0.5, 69], [9, 1, 71], [10, 0.5, 73], [10.5, 0.5, 71], [11, 1, 73], [12, 0.5, 74], [12.5, 0.5, 76], [13, 1, 78], [14, 0.5, 76], [14.5, 0.5, 78], [15, 0.5, 81], [15.5, 0.5, 80], [16, 5, 78]];
export async function componerRock(respiro = null) {
  const L = HZ * DURA, G = new Float32Array(L), D = new Float32Array(L), S = new Float32Array(L), en = b => Math.round(b * PULSO * HZ); let sem = 11; const azar = () => (sem = sem * 16807 % 2147483647) / 1073741823 - 1;
  const cuerda = (t, largo, m, vol, mudo) => { const P = HZ / hz(m), n = Math.ceil(P) + 2, B = new Float32Array(n), dec = mudo ? 0.965 : 0.9975, br = mudo ? 0.5 : 0.82; let a = 0; for (let i = 0; i < n; i++) { a += (azar() - a) * 0.6; B[i] = a; } let w = 0, y1 = 0; const N = Math.min(L - t, Math.round((largo + 0.05) * HZ)), fin = N - 0.05 * HZ;
    for (let i = 0; i < N; i++) { let r = w - P; while (r < 0) r += n; const k = Math.floor(r), f = r - k, x = B[k % n] * (1 - f) + B[(k + 1) % n] * f, y = (br * x + (1 - br) * y1) * dec; y1 = x; B[w] = i < n ? B[w] : y; const s = i < n ? B[w] : y; w = (w + 1) % n; G[t + i] += s * vol * (i > fin ? (N - i) / (N - fin) : 1); } };
  for (const [b, d, m, mudo] of GUITARRA) { for (const [q, v] of [[0, 1], [7, 0.8], [12, 0.55]]) { cuerda(en(b), d * PULSO, m + q, v, mudo); cuerda(en(b) + 190, d * PULSO, m + q + 0.07, v * 0.8, mudo); } if (respiro) await respiro(); }
  /* distorsión y parlante: quita lo muy grave antes, redondea después */
  let h = 0, a1 = 0, a2 = 0, g = 0; for (let i = 0; i < L; i++) { h += (G[i] - h) * 0.016; const x = Math.tanh((G[i] - h) * 7) + 0.12 * Math.tanh((G[i] - h) * 2 + 0.5); a1 += (x - a1) * 0.5; a2 += (a1 - a2) * 0.5; g += (a2 - g) * 0.012; S[i] += (a2 - g) * (i < 4 * HZ ? 0.32 : 0.2); }   /* deja sitio a la solista */
  if (respiro) await respiro();
  /* bajo: acompaña a la guitarra desde que entra la batería */
  for (const [b, d, m] of GUITARRA) { if (b < 4) continue; const t = en(b), N = Math.min(L - t, Math.round(d * PULSO * HZ)), p = hz(m - 12) / HZ; let f = 0; for (let i = 0; i < N; i++) { f += p; const s = i / HZ; S[t + i] += Math.tanh(1.8 * (Math.sin(6.2832 * f) + 0.35 * Math.sin(12.5664 * f))) * 0.2 * Math.min(1, i / 90, (N - i) / 400) * Math.exp(-s * 0.8); } }
  /* solista: cuerda sostenida con estirón al entrar y vibrato en las largas */
  { let f = 0, l1 = 0, l2 = 0, l0 = 0; for (const [b, d, m] of SOLISTA) { const t = en(b), N = Math.min(L - t, Math.round(d * PULSO * HZ)); for (let i = 0; i < N; i++) { const s = i / HZ, dob = d >= 1 ? -Math.exp(-s * 22) * 1.6 : -Math.exp(-s * 60) * 0.5, vib = d >= 1 && s > 0.18 ? Math.sin((s - 0.18) * 36) * 0.16 : 0; f += hz(m + dob + vib) / HZ; if (f >= 1) f -= 1; const x = Math.tanh(((2 * f - 1) + 0.6 * Math.sin(6.2832 * f)) * 2.6) * Math.min(1, i / 160, (N - i) / 260) * (d > 2 ? Math.exp(-Math.max(0, s - 0.8) * 1.5) : 1); l1 += (x - l1) * 0.42; l2 += (l1 - l2) * 0.42; l0 += (l2 - l0) * 0.03; const y = (l2 - l0) * 0.36; S[t + i] += y; const e1 = t + i + 8000, e2 = t + i + 16000; if (e1 < L) S[e1] += y * 0.24; if (e2 < L) S[e2] += y * 0.09; } } }
  if (respiro) await respiro();
  const bombo = (b, v = 1) => { const t = en(b); let f = 0; for (let i = 0; i < HZ * 0.24 && t + i < L; i++) { const s = i / HZ; f += (46 + 150 * Math.exp(-s * 42)) / HZ; D[t + i] += (Math.sin(6.2832 * f) * 0.62 * Math.exp(-s * 15) + azar() * 0.12 * Math.exp(-s * 260)) * v; } };
  const caja = (b, v = 1) => { const t = en(b); let a = 0; for (let i = 0; i < HZ * 0.26 && t + i < L; i++) { const s = i / HZ, r = azar(); a += (r - a) * 0.6; D[t + i] += (a * 0.42 * Math.exp(-s * 15) + Math.sin(6.2832 * 190 * s) * 0.26 * Math.exp(-s * 26)) * v; } };
  const plato = (b, v, cae) => { const t = en(b); let a = 0; for (let i = 0; i < HZ * 4.5 / cae && t + i < L; i++) { const r = azar(), y = r - a; a = r; D[t + i] += y * v * Math.exp(-i / HZ * cae); } };
  for (const b of [0, 1.5, 2, 3.5]) { bombo(b); caja(b, 0.55); plato(b, 0.05, 9); } [3.75].forEach(b => caja(b, 0.6));
  for (let b = 4; b < 16; b += 0.5) { const q = b % 4; if (q === 0 || q === 2 || q === 2.5 || (b > 8 && q === 0.5)) bombo(b); if (q === 1 || q === 3) caja(b); plato(b, b % 1 ? 0.026 : 0.045, b >= 8 ? 14 : 34); }
  for (const b of [4, 8, 11, 12, 16]) plato(b, b === 16 ? 0.15 : 0.11, b === 16 ? 1.7 : 3.4); [15, 15.25, 15.5, 15.75].forEach((b, i) => caja(b, 0.6 + i * 0.15)); bombo(16, 1.2); caja(16);
  /* mezcla: tope suave y salida que se apaga */
  let pico = 0; for (let i = 0; i < L; i++) { S[i] = Math.tanh((S[i] * 1.05 + D[i] * 0.8) * 1.15); const s = i / HZ; if (s > 9) S[i] *= Math.max(0, 1 - (s - 9) / 2) ** 1.4; pico = Math.max(pico, Math.abs(S[i])); } for (let i = 0; i < L; i++) S[i] *= 0.92 / pico;
  return S;
}
