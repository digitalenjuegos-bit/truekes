/* Portada animada: dos equipos rivales frente a la balanza. Entran saltando, intercambian productos por el aire, cargan energía y chocan sus ataques.
   Un ciclo dura CICLO segundos y se repite. Con «menos movimiento» quedan quietos, en pose. */
const CICLO = 12, ENTRA = 1.9, RET = [0, 0.24, 0.12, 0.36], lim = x => Math.max(0, Math.min(1, x)), suave = x => { x = lim(x); return x * x * (3 - 2 * x); }, mez = (a, b, k) => a + (b - a) * k;
/* [tipo, equipo, x, z, producto que trae] — los dos primeros van delante */
const GENTE = [['kora', 0, -1.3, 2.6, 'cacao'], ['infla', 1, 1.3, 2.6, 'camaron'], ['lia', 0, -2.5, 0.7, 'banano'], ['arancel', 1, 2.6, 0.7, 'rosa']];
/* Intercambios del ciclo: segundo, quién con quién */
const TRUEQUE = [[0.62, 0, 1], [2.1, 2, 3], [3.82, 0, 1]], VUELO = 0.95, DUELO = 5.4, SUELTA = 8.5, CHOCA = 8.78;
/* Personaje con esqueleto (modelos/actores.py): un solo clip con la entrada y el ciclo; los huesos c_* mueven las expresiones */
function crearActor(THREE, gltf, mats) {
  const g = gltf.scene, H = {}, mallas = [], caras = []; g.traverse(o => { if (o.isBone) H[o.name] = o; if (o.isSkinnedMesh) mallas.push(o); });
  for (const o of mallas) { const m = o.name.split('_')[1]; o.material = mats[m] || mats.fijo; o.frustumCulled = false; o.castShadow = o.receiveShadow = false; if (o.morphTargetInfluences) caras.push(o);
    if (o.name.startsWith('cuerpo') && m !== 'brillo') { const b = new THREE.SkinnedMesh(o.geometry, mats.tinta); b.bind(o.skeleton, o.bindMatrix); b.frustumCulled = false; o.parent.add(b); } }
  const mix = new THREE.AnimationMixer(g), clip = gltf.animations[0], G = ['cierra', 'feliz', 'abre', 'mira'].map(k => [k, H['c_' + k], H['c_' + k].position.clone()]); mix.clipAction(clip).setLoop(THREE.LoopOnce).play().clampWhenFinished = true;
  return { g, H, pon(s) { mix.setTime(Math.min(s, clip.duration - 0.001)); for (const [k, h, r] of G) { const v = h.position.distanceTo(r); for (const o of caras) { const i = o.morphTargetDictionary[k]; if (i !== undefined) o.morphTargetInfluences[i] = v; } } g.updateMatrixWorld(true); } };
}
export function crearPortada({ actores = {}, materiales, THREE, scene, figura, poner, unir, pieza, plano, sombra, aura, fx, corona }) {
  const A = GENTE.map(([tipo, eq, x, z, k], i) => { const F = figura(tipo, eq), s = plano(...sombra, 0.03); s.scale.setScalar(1.25); const p = pieza(k); p.traverse(o => { o.castShadow = false; }); p.scale.setScalar(0.8); const act = actores[tipo] ? crearActor(THREE, actores[tipo], materiales(eq)) : null; if (act) { act.g.position.set(x, 0, z); act.g.scale.setScalar(1.12); scene.add(act.g, s, p); } else scene.add(F.g, s, p); return { act, falso: { g: { position: new THREE.Vector3() }, giro: 0 }, F, s, p, i, eq, x, z, lado: x < 0 ? 1 : -1, mano: i, cayo: false, aplasta: 0, u: { id: 'portada' + i, w: 0, fuera: 0, humano: true, cgc: 0, esc: 0.5 } }; }), prod = A.map(a => a.p);
  const esfera = c => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.42, 18, 12), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.85, depthWrite: false })); m.visible = false; scene.add(m); return m; }, bolas = [esfera('#ffd23c'), esfera('#ff6b2c')];
  let t0 = -1, vuelta = -1, hechos = 0, temblor = 0, fin = false; const v = new THREE.Vector3(), _f = new THREE.Vector3();
  /* 1 = mano principal (la que da al centro), 0 = la otra: en el equipo de la derecha se reflejan */
  let refleja = 1; const mano = (F, i, x, y, z, k) => F.manos[refleja > 0 ? i : 1 - i].position.lerp(v.set(x * refleja, y, z), lim(k));
  const enMano = (a, p) => { if (a.act) { a.act.H[a.lado > 0 ? 'manoD' : 'manoI'].getWorldPosition(p.position); p.position.y += 0.33; p.position.z += 0.1; return; } const m = a.F.manos[a.lado > 0 ? 1 : 0].position; v.set(m.x, m.y + 0.36, m.z + 0.1).applyEuler(a.F.g.rotation).multiplyScalar(a.F.g.scale.y).add(a.F.g.position); p.position.copy(v); };
  function cuadro(t, dt, vertical) {
    if (t0 < 0) t0 = t; const T = fx.calma ? 99 : t - t0, c = T < ENTRA ? -1 : (T - ENTRA) % CICLO, n = T < ENTRA ? -1 : Math.floor((T - ENTRA) / CICLO), quieto = fx.calma; temblor = Math.max(0, temblor - dt * 2.6);
    if (n !== vuelta) { vuelta = n; hechos = 0; }
    const carga = quieto ? 0 : lim((c - DUELO) / 2.9) * (c < SUELTA ? 1 : 0), duelo = quieto ? 0 : suave((c - DUELO + 0.5) / 0.5) * (1 - suave((c - 9.9) / 0.6)), golpe = c > CHOCA ? Math.max(0, 1 - (c - CHOCA) / 1.1) : 0, gana = quieto ? 1 : suave((c - 10.2) / 0.3) * (1 - suave((c - 11.7) / 0.3));
    /* qué lleva cada quien: los trueques ya hechos, más el que va por el aire */
    let aire = null; const tiene = [0, 1, 2, 3], par = Math.max(0, n) * TRUEQUE.length; for (let q = 0; q < par; q++) { const [, a, b] = TRUEQUE[q % 3]; [tiene[a], tiene[b]] = [tiene[b], tiene[a]]; if (q > 11) break; }
    if (!quieto && c >= 0) TRUEQUE.forEach(([s, a, b], q) => { if (c < s) return; if (c < s + VUELO) aire = { a, b, k: (c - s) / VUELO, pa: tiene[a], pb: tiene[b] }; [tiene[a], tiene[b]] = [tiene[b], tiene[a]]; if (c >= s + VUELO && hechos <= q) { hechos = q + 1; if (c < s + VUELO + 0.3) [a, b].forEach(i => { const f = A[i]; if (vertical && i > 1) return; fx.estallido(f.x + f.lado * 0.35, f.act ? 1.15 : 1.5, f.z + 0.5, '#ffd23c', 14, 0.9, { color2: '#ffffff' }); f.aplasta = 0.5; }); } });
    for (const a of A) {
      const { F, i, lado } = a; refleja = lado; const delante = i < 2, ve = delante || !vertical; F.g.visible = a.s.visible = ve; if (a.act) a.act.g.visible = ve; if (!ve) { a.p.visible = false; continue; }
      /* entrada: salta desde su lado y aterriza con polvo */
      const e = quieto ? 1 : lim((T - 0.15 - RET[i]) / 0.8), cae = e >= 1; let x = mez(a.x - lado * 5.5, a.x, e), y = Math.sin(e * Math.PI) * 2.3, z = a.z; if (cae && !a.cayo) { a.cayo = true; if (!quieto) { a.aplasta = 1; corona(a.x, a.z, 9, 0.42, 2.2); fx.onda(a.x, 0.1, a.z, a.eq ? '#ff7a5c' : '#2fd0c0', { radio: 1.6, vida: 0.4 }); temblor = 0.4; } } a.aplasta = Math.max(0, a.aplasta - dt * 3.4);
      if (a.act) {   /* con esqueleto: todo el cuerpo sale del clip */
        a.act.pon(quieto ? ENTRA + 11.02 : T < ENTRA ? T : ENTRA + c); const r = a.act.H.raiz.getWorldPosition(a.falso.g.position), y = r.y; a.s.position.set(r.x, 0.03, r.z); a.s.scale.setScalar(1.25 * (1 - Math.min(0.5, y * 0.2))); r.y = 0; a.falso.giro = lado * 1.18; if (delante) { a.u.cgc = carga; aura(a.u, a.falso, carga > 0, t, dt); } continue;
      }
      const vuela = !cae, lanza = aire && (aire.a === i || aire.b === i) ? aire.k : -1; let prepara = 0; if (!quieto) TRUEQUE.forEach(([s, p, q]) => { if ((p === i || q === i) && c > s - 0.32 && c < s) prepara = (c - s + 0.32) / 0.32; });
      const d = delante ? duelo : duelo * 0.6, giro = lado * mez(mez(0.5, 0.18, quieto ? 1 : 0), delante ? 1.2 : 0.95, d) * (1 - gana * 0.75); F.giro = F.giro + (giro - F.giro) * Math.min(1, dt * 9 || 1);
      if (delante) x -= lado * (golpe > 0 ? suave(golpe * 1.4) * 0.65 : 0) * (c > CHOCA ? Math.min(1, (c - CHOCA) * 9) : 0);
      if (prepara || lanza >= 0 || d > 0.05 || gana > 0.05 || !delante && lanza >= 0) F.ocio = 0; if (delante) F.ocio = 0;
      poner(F, { mov: 0, t: t + i * 1.7, tira: 0, dt }); F.g.rotation.set(vuela ? -0.25 : 0, F.giro, 0);
      /* respiración y rebote de pelea: nunca del todo quietos */
      const bote = cae && !quieto ? Math.abs(Math.sin((t + i * 0.37) * 4.2)) * 0.05 : 0; F.cuerpo.position.y += bote; F.cuerpo.rotation.z += Math.sin((t + i) * 2.1) * 0.025;
      if (vuela) { mano(F, 0, -0.55, 1.15, 0, 1); mano(F, 1, 0.55, 1.15, 0, 1); }
      else {
        mano(F, 0, -0.42, 0.62 + bote, 0.22, 1 - d); mano(F, 1, 0.42, 0.78 + bote, 0.32, 1 - d);
        if (prepara) { const k = suave(prepara); mano(F, 1, 0.5, 1.05, -0.42, k); mano(F, 0, -0.25, 0.8, 0.5, k); F.cuerpo.rotation.x -= 0.16 * k; F.cuerpo.rotation.y -= 0.35 * k * lado; }
        if (lanza >= 0) { const f = 1 - suave((lanza - 0.12) / 0.3), r = suave((lanza - 0.55) / 0.25); mano(F, 1, 0.22, 1.25, 0.72, f); F.cuerpo.rotation.x += 0.28 * f; mano(F, 0, -0.3, 1.2, 0.45, r); mano(F, 1, 0.3, 1.2, 0.45, r); y += Math.sin(lim((lanza - 0.72) / 0.28) * Math.PI) * 0.3; }
        if (d > 0.02) { if (delante) { const k = d, tiembla = carga > 0.6 ? Math.sin(t * 60) * 0.015 : 0; if (c < SUELTA) { mano(F, 0, -0.2 + tiembla, 0.72, 0.5, k); mano(F, 1, 0.2 + tiembla, 0.82, 0.5, k); F.cuerpo.rotation.x += 0.2 * k * (0.4 + carga); F.cuerpo.position.y -= 0.07 * carga; } else { const f = Math.max(0, 1 - (c - SUELTA) / 0.7); mano(F, 0, -0.16, 0.95, 0.8, f); mano(F, 1, 0.16, 0.95, 0.8, f); F.cuerpo.rotation.x += golpe > 0 ? -0.32 * golpe : 0.3 * f; } } else { mano(F, 0, -0.5, 1.15 + Math.sin(t * 13 + i) * 0.16, 0.15, d); mano(F, 1, 0.5, 1.15 - Math.sin(t * 13 + i) * 0.16, 0.15, d); y += Math.abs(Math.sin(t * 6.5 + i)) * 0.14 * d; } }
        if (gana > 0) { const q = i % 2; mano(F, 1, 0.42, delante ? 1.5 : 1.35, 0.15, gana); mano(F, 0, -0.44, 0.52, 0.12, gana); F.cuerpo.rotation.x -= 0.1 * gana; if (!quieto) y += Math.sin(lim((c - 10.2 - q * 0.15) / 0.45) * Math.PI) * 0.45; }
      }
      const ap = a.aplasta, b = 1.12; F.g.scale.set(b * (1 + ap * 0.16), b * (1 - ap * 0.22), b * (1 + ap * 0.16)); F.g.position.set(x, y, z); unir(F); a.s.position.set(x, 0.03, z); a.s.scale.setScalar(1.25 * (1 - Math.min(0.5, y * 0.2)));
      if (delante) { a.u.cgc = carga; aura(a.u, F, carga > 0, t, dt); }
    }
    /* productos: en la mano, o cruzándose por el aire con estela */
    prod.forEach((p, k) => { const i = tiene.indexOf(k), a = A[i], volando = aire && (aire.pa === k || aire.pb === k); let tam = 0.8; p.visible = !(vertical && i > 1);
      if (volando) { const de = A[aire.pa === k ? aire.a : aire.b], q = aire.k, alto = aire.pa === k ? 1.7 : 1; if (p.userData.vuelo !== aire.a + ':' + n) { p.userData.vuelo = aire.a + ':' + n; enMano(de, p); p.userData.sale = p.position.clone(); } enMano(a, p); p.position.lerpVectors(p.userData.sale, _f.copy(p.position), q); p.position.y += Math.sin(q * Math.PI) * alto; p.rotation.set(t * 5, t * 7, 0); tam = 0.8 + Math.sin(q * Math.PI) * 0.4; if (fx.azar() < 0.7) fx.luz(p.position.x, p.position.y, p.position.z, de.eq ? '#ffb08a' : '#8df0e4', { tam: 0.3, vida: 0.4 }); }
      else { p.userData.vuelo = 0; enMano(a, p); p.rotation.set(0, t * 1.4 + k, 0); const oculta = i < 2 ? duelo : 0; tam *= (a.act ? 0.85 : 1) * (a.cayo ? 1 : 0.001) * Math.max(0.001, 1 - oculta); } p.scale.setScalar(Math.max(0.001, tam)); });
    /* choque de los dos ataques en el centro */
    const q = (c - SUELTA) / (CHOCA - SUELTA), van = !quieto && q >= 0 && q < 1; bolas.forEach((m, i) => { m.visible = van; if (!van) return; const a = A[i]; m.position.set(mez(a.x + a.lado * 0.9, 0, q), 1.1, a.z + 0.2); m.scale.setScalar(0.95 + Math.sin(t * 50) * 0.08); fx.luz(m.position.x, 1.1, m.position.z, i ? '#ff8a4c' : '#ffe27a', { tam: 0.6, vida: 0.3 }); });
    if (!quieto && c >= CHOCA && !fin) { fin = true; if (c < CHOCA + 0.3) { const z = A[0].z + 0.2; fx.fogonazo(0, 1.1, z, '#ffffff', 3); fx.estallido(0, 1.1, z, '#ffd23c', 46, 2.1, { color2: '#ff6b2c', tam: 0.32 }); fx.estallido(0, 1.1, z, '#8df0e4', 24, 1.6, { color2: '#ffffff' }); fx.onda(0, 0.12, z, '#ffd23c', { radio: 3.4, vida: 0.6 }); fx.onda(0, 1.1, z, '#ffffff', { radio: 1.8, vida: 0.35, suelo: false }); corona(0, z, 12, 0.5, 3); temblor = 1; } } if (c >= 0 && c < CHOCA) fin = false;
    return { temblor: quieto ? 0 : temblor, entra: quieto ? 1 : suave(T / 2.6), foco: duelo * (1 - gana) };
  }
  return { cuadro, saltar(s) { t0 -= s; }, quitar() { A.forEach(a => { a.u.cgc = 0; aura(a.u, a.F, false, 0, 0); scene.remove(a.F.g, a.s, a.p); if (a.act) { aura(a.u, a.falso, false, 0, 0); scene.remove(a.act.g); } }); bolas.forEach(m => { scene.remove(m); m.geometry.dispose(); m.material.dispose(); }); } };
}
