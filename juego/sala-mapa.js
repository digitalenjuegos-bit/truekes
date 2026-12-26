/* Dibujo de la sala para proyectar: los que van adelante, cada uno sobre su pila de cajas, tan alta como sus puntos.
   Contrato de base/sala-docente.js: { montar(caja), pintar(jugadores, sala, tono), limpiar() } */
import { TIPOS } from './partida.js';
const CUANTOS = 8;
export function crearMapaSala() {
  let caja = null; const puestos = new Map();
  return {
    montar(c) { caja = c; caja.classList.add('tk-pilas'); caja.textContent = ''; const m = document.createElement('p'); m.className = 'mas'; caja.append(m); },
    limpiar() { puestos.forEach(p => p.remove()); puestos.clear(); if (caja) caja.querySelector('.mas').textContent = ''; },
    pintar(js, sala, tono) {
      const van = js.slice(0, CUANTOS), n = Math.max(4, van.length), tope = Math.max(12, van.length ? van[0].puntos : 0), vistos = new Set(van.map(j => j.id));
      puestos.forEach((p, k) => { if (!vistos.has(k)) { p.remove(); puestos.delete(k); } });
      van.forEach((j, i) => {
        let p = puestos.get(j.id);
        if (!p) { p = document.createElement('div'); p.className = 'pila'; p.innerHTML = '<div class="cara"></div><b></b><div class="cajas"><strong></strong></div>'; if (TIPOS[String(j.personaje).split('-')[0]] && p.dataset.p !== j.personaje) { p.dataset.p = j.personaje; p.firstChild.style.backgroundImage = 'url("' + new URL('./podio/' + j.personaje + '.webp', import.meta.url).href + '")'; } caja.append(p); puestos.set(j.id, p); }
        p.style.width = 100 / n + '%'; p.style.left = (100 - 100 / n * van.length) / 2 + 100 / n * i + '%'; p.style.setProperty('--h', 8 + 50 * j.puntos / tope + '%'); p.style.setProperty('--c', tono(j));
        const [cara, nombre, cajas] = p.children; if (nombre.textContent !== j.nombre) nombre.textContent = j.nombre; const t = String(j.puntos); if (cajas.firstChild.textContent !== t) { const sube = +cajas.firstChild.textContent < j.puntos && cajas.firstChild.textContent; cajas.firstChild.textContent = t; if (sube) { cara.classList.remove('salta'); void cara.offsetWidth; cara.classList.add('salta'); } }
        p.classList.toggle('off', !j.activo); p.classList.toggle('primero', j.pos === 1 && j.puntos > 0);
      });
      caja.querySelector('.mas').textContent = js.length > CUANTOS ? 'y ' + (js.length - CUANTOS) + ' más en la tabla' : '';
    }
  };
}
