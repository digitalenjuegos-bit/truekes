/* Escenas cortas dentro del juego, con los personajes reales de la partida: la entrada en helicóptero y la huida en avión.
   Helicóptero y avión: modelos/cine.py (Blender). Explosiones, fuego y viento: efk/cine_*.efk (Effekseer); si no cargaron, usa los destellos.
   Solo dibuja: no cambia reglas, puntos ni nota. */
import * as THREE from 'three';
import { cargar, hay, modelo, MAT } from './modelos3d.js';
export const ENTRADA = 5.8, HUIDA = 9.2, ALTA = 4.3;   /* ALTA: cuándo empieza la toma desde el aire */
const lim = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), suave = x => { x = lim(x); return x * x * (3 - 2 * x); }, mez = (a, b, k) => a + (b - a) * k, sale = x => 1 - (1 - lim(x)) ** 3, entra = x => lim(x) ** 2.2;
export function crearCine({ scene, camera, renderer, fx, matEq, figuras, efk, poner, unir, polvo, medir, final, puestos }) {
  cargar('cine'); let e = null; const A = new THREE.Vector3(), B = new THREE.Vector3(), sal = () => (fx.azar() - 0.5);
  const pieza = (n, eq) => { const g = modelo(n, { tinte: matEq[eq] }); g.traverse(o => { o.castShadow = false; }); return g; };
  const nave = (n, eq, helices) => { const g = new THREE.Group(), c = new THREE.Group(); c.add(pieza(n, eq)); const h = helices.map(([k, x, y, z]) => { const m = pieza(k, eq); m.position.set(x, y, z); c.add(m); return m; }); g.add(c); g.rotation.order = 'YXZ'; scene.add(g); return { g, c, h }; };
  const lanza = (n, x, y, z, giro = 0, esc = 1) => { const q = efk(); return q && q.lanza(n, x, y, z, giro, esc); };
  const boom = (x, z, esc = 1, y = 0.1) => { if (!lanza('cine_boom', x, y, z, 0, esc)) { fx.fogonazo(x, y + 1, z, '#ffb31c', 7 * esc); fx.estallido(x, y + 0.8, z, '#ff6a00', 34, 2.2 * esc, { color2: '#ffe27a', tam: 0.5 }); fx.onda(x, 0.12, z, '#ffb31c', { radio: 4 * esc, vida: 0.5 }); } for (let i = 0; i < 5; i++) polvo(x + sal() * 2, z + sal() * 2, 0.7 * esc, sal() * 6, sal() * 6, 0.8); e.tiembla = Math.max(e.tiembla, 0.9 * esc); if (e.oye) e.oye('boom', esc); };
  const mira = (px, py, pz, lx, ly, lz, fov = 38) => { const v = camera.aspect < 1, s = fx.calma ? 0 : e.tiembla * 0.22; if (v) fov = Math.min(74, fov * 1.55); if (camera.fov !== fov) { camera.fov = fov; camera.updateProjectionMatrix(); } camera.position.set(px + sal() * s, py + sal() * s, pz + sal() * s); camera.lookAt(lx + sal() * s, ly + sal() * s, lz); };
  const pon = (F, x, y, z, giro, mov, dt, brazos = 0) => { F.g.visible = true; F.g.scale.setScalar(1); F.g.position.set(0, 0, 0); F.g.rotation.set(0, giro, 0); poner(F, { mov, t: e.t + F.giro, dt }); if (brazos) { F.manos.forEach((m, i) => { m.position.set((i ? 1 : -1) * 0.5, 1.3 + Math.sin(e.t * 9 + i * 2) * 0.12, 0.15); }); unir(F); } F.g.position.set(x, y, z); };
  /* Cielo con horizonte: la batalla se ve desde arriba y no lo necesita */
  const cielo = (a, b, c) => { const k = document.createElement('canvas'); k.width = 4; k.height = 256; const g = k.getContext('2d'), d = g.createLinearGradient(0, 0, 0, 256); d.addColorStop(0, a); d.addColorStop(0.62, b); d.addColorStop(1, c); g.fillStyle = d; g.fillRect(0, 0, 4, 256); const t = new THREE.CanvasTexture(k); t.colorSpace = THREE.SRGBColorSpace; e.antes = [scene.background, scene.fog]; scene.background = t; scene.fog = new THREE.Fog(c, 38, 88); e.rotulos = []; scene.traverse(o => { if (o.name === 'rotulo' && o.visible) { o.visible = false; e.rotulos.push(o); } }); };
  const guardar = () => { const U = figuras(); U.forEach(F => { F.aro.visible = F.som.visible = false; F.cupula.visible = false; if (F.hielo) F.hielo.visible = false; if (F.astros) F.astros.visible = false; F.lleva.forEach(m => { m.visible = false; }); }); return U; };
  const cerrar = () => { if (!e) return; e.cosas.forEach(o => scene.remove(o)); scene.background.dispose(); [scene.background, scene.fog] = e.antes; e.rotulos.forEach(o => { o.visible = true; }); puestos().forEach(g => { g.visible = true; }); figuras().forEach(F => { F.g.rotation.set(0, F.giro, 0); F.lleva.forEach(m => { m.visible = true; }); }); camera.fov = 32; camera.updateProjectionMatrix(); const q = efk(); if (q) q.limpiar(); final(); e = null; };

  /* ── Entrada: un helicóptero por equipo ── */
  const pasoEntrada = dt => {
    const t = e.t, U = e.U; e.sitios.forEach((sitio, eq) => {
      const N = e.naves[eq], s = Math.sign(sitio.z), cx = sitio.x, Z = s * 9.6, llega = 2.35, baja = suave(t / llega), va = entra((t - 4) / 1.9), x0 = cx - s * 15, x = mez(x0, cx, sale(t / llega)) + va * s * 20, y = mez(12, 3.1, baja) + va * 11 + Math.sin(t * 3 + eq) * 0.07, z = mez(Z + s * 9, Z - s * 0.2, sale(t / llega)) + va * s * 5;
      const vel = t < llega ? 1 - suave(t / llega) : va; N.g.position.set(x, y, z); N.g.rotation.set(0, s < 0 ? Math.PI : 0, -vel * 0.28); N.h[0].rotation.y = t * 34; N.h[1].rotation.z = t * 40;
      if (t > 1.5 && !N.viento) { N.viento = lanza('cine_viento', cx, 0.12, Z) || true; } if (t > 1.6 && t < 4.6 && fx.azar() < 0.35) { const a = fx.azar() * 6.283; polvo(cx + Math.cos(a) * 1.2, Z + Math.sin(a) * 1.2, 0.5, Math.cos(a) * 5, Math.sin(a) * 5, 0.6); }
      U.filter(o => o.u.eq === eq).forEach((o, i) => { const F = o.F, bx = (i - 1) * 0.95, s0 = 2.55 + i * 0.28, k = lim((t - s0) / 0.55), X = o.u.x, zf = o.u.z;
        if (k <= 0) { const c = Math.cos(N.g.rotation.z), n = Math.sin(N.g.rotation.z), lx = s < 0 ? -bx : bx; pon(F, x + lx * c, y + 0.42 + (s < 0 ? -lx : lx) * n, z + s * -0.12, s < 0 ? 0 : Math.PI, 0, dt); F.som.visible = false; }
        else if (k < 1) { pon(F, mez(cx + (s < 0 ? -bx : bx), X, k), mez(3.52, 0, k * k) + Math.sin(k * Math.PI) * 0.7, mez(z, zf, k), s < 0 ? 0 : Math.PI, 0, dt, 1); F.som.visible = true; F.som.position.set(F.g.position.x, 0.028, F.g.position.z); }
        else { const d = t - s0 - 0.55, a = Math.max(0, 1 - d / 0.22); pon(F, X, 0, zf, s < 0 ? 0 : Math.PI, 0, dt, d > 0.5 ? 1 : 0); F.g.scale.set(1 + a * 0.18, 1 - a * 0.28, 1 + a * 0.18); F.som.visible = true; F.som.position.set(X, 0.028, zf); if (!o.cayo) { o.cayo = true; for (let q = 0; q < 7; q++) polvo(X + sal(), zf + sal(), 0.4, sal() * 5, sal() * 5, 0.5); e.tiembla = Math.max(e.tiembla, 0.35); if (e.oye) e.oye('cae'); } } }); });
    /* tomas: llegada desde abajo, salto junto a mi puesto y regreso a la cámara de juego */
    const X0 = e.sitios[0].x;
    if (t < 2) { const k = suave(t / 2); mira(X0 + mez(7.5, 5.5, k), mez(1.7, 2.6, k), mez(17.5, 18.6, k), X0 + mez(-5, 0, k), mez(5.6, 3.6, k), mez(5, 7, k), 44); }
    else if (t < 4.35) { const k = (t - 2) / 2.35; mira(X0 + mez(3.4, 1.2, k), mez(3.3, 2.7, k), mez(3.2, 3.6, k), X0, mez(2.7, 1.35, suave(k * 1.25)), 9.4, mez(58, 42, suave(k))); }
    else { const k = suave((t - 4.35) / 1.45); A.set(X0 + 1.6, 6, 24); B.copy(e.casa); mira(mez(A.x, B.x, k), mez(A.y, B.y, k), mez(A.z, B.z, k), mez(X0, e.foco.x, k), mez(2, 0, k), mez(0, e.foco.z, k), mez(44, 32, k)); }
  };

  /* ── Huida: el mercado estalla y el equipo ganador despega ── */
  const PLAN = [[0.15, 0, -1, 1.2], [0.5, 6, -5, 1], [0.8, -7, -4.5, 1], [1.1, 0, -9.4, 1.25], [1.45, 8.5, 1, 1], [1.8, -8.5, -0.5, 1.1], [2.15, 3.5, 1.2, 1], [2.55, -9.5, 7, 1.1], [2.95, -6, 5.2, 1.1], [3.3, -2.5, 5, 1.1], [3.65, 1, 5.2, 1.2], [3.95, 5, 5, 1.1], [4.25, 9, 5.4, 1.2], [4.5, -4, -2, 1], [4.85, 5, -4, 1.1], [5.2, 8, 2, 1], [6.5, -7, 2, 1.3], [6.9, 6, 6, 1.2], [7.3, -2, -7, 1.4], [7.7, 9, -5, 1.3], [8.1, 1, 3, 1.5], [8.5, -6, -4, 1.4]];
  const pasoHuida = dt => {
    const t = e.t, N = e.naves[0], sube = 2.15, a = Math.max(0, t - sube), x = -7.2 + 0.5 * 7.6 * Math.min(a, 2.4) ** 2 + Math.max(0, a - 2.4) * 18.2, alto = Math.max(0, x - 1.5), y = alto > 0 ? alto ** 1.35 * 0.19 : 0, rem = t >= ALTA; e.tiembla = Math.max(e.tiembla, rem ? 0.1 : 0.22);
    while (e.i < PLAN.length && t >= PLAN[e.i][0]) { const [, bx, bz, s] = PLAN[e.i++]; boom(bx, bz, s); if (e.i % 2) lanza('cine_fuego', bx, 0.1, bz, 0, 1.1); if (e.i === 4) e.casas.forEach(g => { g.visible = false; }); for (let k = 0; k < 3; k++) { const m = e.sueltos[(e.i * 3 + k) % e.sueltos.length]; Object.assign(m.userData, { vx: sal() * 9, vy: 8 + fx.azar() * 6, vz: sal() * 9, vive: 1 }); m.position.set(bx, 0.6, bz); m.visible = true; } }
    e.sueltos.forEach(m => { const u = m.userData; if (!u.vive) return; u.vy -= 17 * dt; m.position.x += u.vx * dt; m.position.y += u.vy * dt; m.position.z += u.vz * dt; m.rotation.x += dt * 7; m.rotation.z += dt * 5; if (m.position.y < 0.2) { m.position.y = 0.2; u.vy *= -0.35; u.vx *= 0.6; u.vz *= 0.6; } });
    e.quema.material.opacity = lim(t / 4) * 0.58;
    if (t > ALTA + 1 && !e.grande) { e.grande = true; if (!lanza('cine_gigante', 0, 0.3, 0)) { boom(0, 0, 3); boom(-5, 3, 2); boom(5, -3, 2); } e.tiembla = 2.4; if (e.oye) e.oye('gigante'); e.casas.forEach(g => { g.visible = false; }); }
    /* el avión: corre por la plaza y, en la última toma, vuela hacia la cámara con el mercado en llamas detrás */
    const v = t - ALTA, L = HUIDA - ALTA, X = rem ? mez(-4, 4.6, v / L) : x, Y = rem ? 8 + v * 0.42 + Math.sin(t * 2.2) * 0.16 : y, Z = rem ? mez(9, 14, v / L) : 6.2; N.g.position.set(X, Y, Z); N.g.rotation.set(rem ? Math.sin(t * 1.7) * 0.07 : 0, rem ? -0.55 : 0, rem ? 0.1 : Math.min(0.34, alto * 0.05)); N.h.forEach(h => { h.rotation.x = Math.max(0, t - 0.6) * 38; });
    if (!rem && a > 0 && y < 1 && fx.azar() < 0.6) polvo(X - 3, Z + sal() * 2, 0.55, -6, sal() * 2, 0.6);
    const g = N.g.rotation.y, co = Math.cos(g), se = Math.sin(g), ca = Math.cos(N.g.rotation.z), sa = Math.sin(N.g.rotation.z);
    e.U.filter(o => o.u.eq === e.gana).forEach((o, i) => { const bx = (i - 1) * 1.02, s0 = 0.75 + i * 0.3, sx = 1.5 + i * 1.7, sz = 1.8 + i * 0.7, k = lim(t / s0), j = lim((t - s0) / 0.55), px = X + bx * ca * co - 0.95 * sa * co, pz = Z - bx * ca * se + 0.95 * sa * se, py = Y + 1.3 + bx * sa;
      if (j <= 0) { const xx = mez(sx, -6.2 + bx, k), zz = mez(sz, 4.6, k); pon(o.F, xx, 0, zz, Math.atan2(-6.2 + bx - sx, 4.6 - sz), 7, dt); if (fx.azar() < 0.3) polvo(xx, zz, 0.25, 0, 0, 0.4); } else if (j < 1) pon(o.F, mez(-6.2 + bx, px, j), Math.sin(j * Math.PI) * 1.4 + py * j, mez(4.6, pz, j), 0, 0, dt, 1); else pon(o.F, px, py, pz, rem ? 0.25 : Math.PI / 2, 0, dt, t > 2.6 ? 1 : 0); });
    /* los del otro equipo quedan mareados y salen corriendo: caricatura, sin heridos */
    e.U.filter(o => o.u.eq !== e.gana).forEach((o, n) => { const i = n % 3, fila = Math.floor(n / 3) * 1.9; if (rem) { o.F.g.visible = false; return; } const w = Math.max(0, t - 1.2 - i * 0.2), a0 = t * 7 + n * 2; w <= 0 ? pon(o.F, -1 + i * 2.2 - fila * 0.5, 0, -3.4 - (i % 2) - fila, a0, 1.5, dt, 1) : pon(o.F, -1 + i * 2.2 - fila * 0.5 + (i - 0.6) * w * 3.6, 0, -3.4 - fila - w * 3.4, Math.atan2((i - 0.6) * 3.6, -3.4), 7, dt, 1); });
    if (t < 2.1) { const k = suave(t / 2.1); mira(mez(5, 2.2, k), mez(5.2, 3.2, k), mez(15.5, 14.2, k), mez(-0.5, -5.4, k), 1.2, mez(0.5, 5, k), 46); }
    else if (!rem) { const k = lim((t - 2.1) / (ALTA - 2.1)); mira(mez(-1, 9.5, k), mez(1.6, 3.4, k), mez(16.4, 17.5, k), X + 0.8, Y + 1.1, Z - 1, mez(46, 50, k)); }
    else { const k = suave(v / L); mira(mez(3.5, 8.6, k), mez(12.6, 14.6, k), mez(20.5, 25, k), mez(-1.6, 3.2, k), mez(7.6, 7.8, k), mez(6, 7, k), 48); }
  };
  return {
    get lista() { return hay('cine') && hay('cn_heli') && !fx.calma; }, get activa() { return !!e; }, get t() { return e ? e.t : 0; },
    entrada(p, casa, oye) { if (!hay('cn_heli') || fx.calma) return false; const F = guardar(); e = { que: pasoEntrada, dura: ENTRADA, t: 0, tiembla: 0, cosas: [], sueltos: [], casas: [], U: p.u.map((u, i) => ({ u, F: F[i] })), casa: casa.ojo, foco: casa.foco, sitios: p.puestos, oye }; cielo('#3f9fe0', '#a9e0f5', '#e4f6e6'); e.naves = p.puestos.map((_, q) => nave('cn_heli', q, [['cn_rotor', -0.15, 2.86, 0], ['cn_cola', -4.45, 2.75, 0.16]])); e.cosas = e.naves.map(n => n.g); if (oye) { oye('heli'); } return true; },
    huida(p, gana, oye) { if (!hay('cn_avion') || fx.calma) return false; const q = efk(); if (q) q.limpiar(); const F = guardar(); e = { que: pasoHuida, dura: HUIDA, t: 0, tiembla: 0.4, i: 0, gana, U: p.u.map((u, i) => ({ u, F: F[i] })), casas: puestos(), oye }; cielo('#4a2a5e', '#e8683a', '#ffc27a'); e.casas.forEach(g => { if (g.position.z > 0) g.visible = false; }); e.naves = [nave('cn_avion', gana, [['cn_helice', 1.72, 0.92, 2.3], ['cn_helice', 1.72, 0.92, -2.3]])];
      e.quema = new THREE.Mesh(new THREE.PlaneGeometry(140, 140), new THREE.MeshBasicMaterial({ color: '#3a1420', transparent: true, opacity: 0, depthWrite: false })); e.quema.rotation.x = -Math.PI / 2; e.quema.position.y = 0.07; e.quema.renderOrder = 4; scene.add(e.quema);
      e.sueltos = Array.from({ length: 14 }, (_, i) => { const m = modelo(['banano', 'cacao', 'camaron', 'rosa', 'cafe'][i % 5]); m.traverse(o => { o.castShadow = false; }); m.scale.setScalar(1.3); m.visible = false; scene.add(m); return m; }); e.cosas = [e.naves[0].g, e.quema, ...e.sueltos]; if (oye) oye('avion'); return true; },
    /* un cuadro; devuelve false al terminar */
    cuadro(dt) { if (!e) return false; e.t += dt; if (e.t >= e.dura) { cerrar(); return false; } e.tiembla = Math.max(0, e.tiembla - dt * 2.6); medir(); e.que(dt); return true; },
    cerrar
  };
}
