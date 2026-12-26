/* Reloj de arena de la partida, en minutos y segundos. crearArenita(caja) → { pon(segundos, total) }. Dibujo propio */
export function crearArenita(caja) {
  caja.innerHTML = '<svg viewBox="0 0 48 60" aria-hidden="true"><defs><clipPath id="tkVidrio"><path d="M9 8h30c0 12-11 15-11 22s11 10 11 22H9c0-12 11-15 11-22S9 20 9 8z"/></clipPath></defs>' +
    '<path d="M9 8h30c0 12-11 15-11 22s11 10 11 22H9c0-12 11-15 11-22S9 20 9 8z" fill="#dff4fb" stroke="#fff6e4" stroke-width="2.5"/>' +
    '<g clip-path="url(#tkVidrio)" fill="#ffb52e"><rect class="ar" x="6" width="36" y="10" height="20"/><path class="ab" d="M4 60V8Q24 -4 44 8V60z"/><rect class="hilo" x="23" y="28" width="2" height="24"/></g>' +
    '<g fill="#b9743a" stroke="#6d3f1c" stroke-width="1.5"><rect x="4" y="2" width="40" height="7" rx="3"/><rect x="4" y="51" width="40" height="7" rx="3"/></g></svg><b role="timer">0:00</b>';
  const ar = caja.querySelector('.ar'), ab = caja.querySelector('.ab'), hilo = caja.querySelector('.hilo'), b = caja.querySelector('b'); let antes = '';
  return { pon(seg, total) {
    const s = Math.max(0, Math.ceil(seg)), t = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); if (t === antes) return; antes = t; b.textContent = t;
    const f = Math.max(0, Math.min(1, seg / total)), alto = 19 * Math.sqrt(f); ar.setAttribute('y', 29 - alto); ar.setAttribute('height', alto); ab.setAttribute('transform', 'translate(0 ' + (50 - 21 * (1 - f)) + ')'); hilo.style.display = s > 0 ? '' : 'none';
    caja.classList.toggle('poco', s <= 60 && s > 0); caja.classList.toggle('cero', !s);
  } };
}
