/* Los cuatro mundos de TRUEKES: regiones del Ecuador. Solo datos: trazado de la arena, productos y ambiente.
   Cada arena es igual para los dos equipos (se repite girada media vuelta). { x, z, w, d, m }: m es la clase de obstáculo.
   El agua no se cruza, pero los paquetes vuelan por encima. */
/* La Costa es la base: desde ahí salen los túneles a las otras tres regiones, y en cada una solo hay túnel de regreso */
const par = l => l.flatMap(o => [o, { ...o, x: -o.x, z: -o.z, giro: true }]);
const caja = (x, z) => ({ x, z, w: 2, d: 1, m: 'caja' }), cajaV = (x, z) => ({ x, z, w: 1, d: 2, m: 'cajaV' }), poste = (x, z) => ({ x, z, w: 1, d: 1, m: 'poste' }), agua = (x, z, w, d) => ({ x, z, w, d, m: 'agua' }), mata = (x, z, w, d) => ({ x, z, w, d }), boca = (x, z, a) => ({ x, z, a });   /* boca de túnel hacia el mundo a */
/* Los trazados se dibujaron para una plaza de 16 de ancho; ahora mide 26 y se reparten a lo ancho. orilla(…) va tal cual, para llenar los costados */
const A = 1.55, abre = l => l.map(o => o.fijo ? o : { ...o, x: +(o.x * A).toFixed(2), ...(o.m || o.a !== undefined ? {} : { w: +(o.w * 1.25).toFixed(2) }) }), orilla = o => ({ ...o, fijo: true });
const arena = (L, c = 1.6) => [...(c ? [{ x: 0, z: 0, w: c, d: Math.min(c, 1.8), m: 'centro' }] : []), ...par([{ x: 0, z: 11.3, w: 3.2, d: 1.2, m: 'puesto' }, ...abre(L)])];
export const MUNDOS = [
  { id: 'costa', bocas: par(abre([boca(-4.4, 1.5, 1), boca(-1.2, 5.2, 2), boca(4, 4.4, 3)])), nombre: 'Costa', lugar: 'Mercado del malecón', color: '#12a594', productos: [{ id: 'banano', nombre: 'Banano' }, { id: 'cacao', nombre: 'Cacao' }, { id: 'camaron', nombre: 'Camarón' }],
    fijos: arena([caja(-4, 6), cajaV(4.4, 6.6), caja(1.6, 5), cajaV(-6, 1.6), agua(4.7, 1.4, 1.6, 3.2), poste(-7.2, 9.6), orilla(caja(-7.6, 8.4)), orilla(cajaV(11.6, 9.4)), orilla(poste(6.4, 9.4)), orilla(poste(-2.6, 7.4))]), matas: par(abre([mata(-6.4, 5.4, 2.6, 2.6), mata(6.8, 4.2, 2.2, 4), mata(-2.6, 2.8, 2.6, 1.6), orilla(mata(-11.6, 1.6, 2, 3)), orilla(mata(4.6, 10.6, 2.6, 1.8))])) },
  { id: 'sierra', bocas: par(abre([boca(-6.8, 4, 0)])), nombre: 'Sierra', lugar: 'Feria de la montaña', color: '#c2364f', productos: [{ id: 'rosa', nombre: 'Rosas' }, { id: 'papa', nombre: 'Papa' }, { id: 'maiz', nombre: 'Maíz' }],
    fijos: arena([caja(-5, 6.4), caja(-3, 6.4), cajaV(2.6, 5.6), cajaV(6.2, 7.4), caja(0, 3.4), orilla(agua(-7.3, 2.9, 2.4, 1.6)), poste(5.4, 2.3), orilla(cajaV(-11.8, 6.4)), orilla(caja(6.6, 10)), orilla(poste(11.6, 7))], 0), matas: par(abre([mata(6, 4, 3, 2.2), mata(-6.7, 9, 2.4, 2.2), mata(-3, 3.8, 2.2, 1.6), orilla(mata(11.8, 9.6, 2, 2.2)), orilla(mata(-5.6, 9.4, 2.4, 1.8))])) },
  { id: 'amazonia', bocas: par(abre([boca(-3.6, 1.1, 0)])), nombre: 'Amazonía', lugar: 'Muelle de la selva', color: '#2f8a3e', productos: [{ id: 'canela', nombre: 'Canela' }, { id: 'yuca', nombre: 'Yuca' }, { id: 'guayusa', nombre: 'Guayusa' }],
    fijos: arena([agua(-5.4, 0, 3.2, 1.6), caja(-2.6, 5.6), cajaV(6.2, 6), poste(2.4, 7.4), poste(-6.4, 8.6), orilla(cajaV(-11.6, 6)), orilla(caja(-6.4, 10)), orilla(poste(6.6, 10))], 2.6), matas: par(abre([orilla(mata(-8.6, 6.1, 3.4, 2)), mata(1.6, 5.9, 2, 1.4), orilla(mata(11.6, 6, 2.4, 2.2)), mata(-3.8, 8.6, 2, 1.6), orilla(mata(12, 0.6, 1.8, 2.8)), orilla(mata(10.6, 10.4, 3, 1.8))])) },
  { id: 'galapagos', bocas: par(abre([boca(-6.8, 0.8, 0)])), nombre: 'Galápagos', lugar: 'Puerto de las islas', color: '#1f8fc4', productos: [{ id: 'cafe', nombre: 'Café' }, { id: 'atun', nombre: 'Atún' }, { id: 'postal', nombre: 'Turismo' }],
    fijos: arena([caja(-2.2, 4.8), cajaV(-5.8, 4), caja(4.8, 7), poste(3, 3.6), poste(-4, 8), agua(6, 2, 2.4, 2.2), orilla(caja(-11.4, 3.2)), orilla(cajaV(3.8, 9.6)), orilla(poste(12, 5.6))]), matas: par(abre([mata(6.7, 9.4, 2.2, 2), mata(-6.8, 7.4, 2, 2.4), mata(1, 6.4, 2, 1.4), mata(5.4, 4.6, 2, 1.8), orilla(mata(-5.2, 10.4, 2.8, 1.8)), orilla(mata(12.3, 0.4, 1.2, 2))])) }
];
/* Con cuatro equipos hay un puesto cerca de cada esquina; se quita lo que estorbe delante. Sigue siendo igual al girarla media vuelta */
export const ESQUINA = 7;
const cerca4 = (o, m, k) => Math.abs(Math.abs(o.x) - ESQUINA) < o.w / 2 + m && Math.abs(Math.abs(o.z) - 10) < o.d / 2 + k;
const CUATRO = MUNDOS.map(m => ({ ...m, matas: m.matas.filter(o => !cerca4(o, 1.7, 1.5)), fijos: m.fijos.filter(o => o.m !== 'puesto' && !cerca4(o, 2.5, 2.1)).concat([[-1, 1], [1, -1], [1, 1], [-1, -1]].map(([a, b]) => ({ x: a * ESQUINA, z: b * 11.3, w: 3.2, d: 1.2, m: 'puesto', giro: b < 0 }))) }));
export const mapaDe = equipos => equipos > 2 ? CUATRO : MUNDOS;
/* Reto de cada región: ocupar el círculo del centro SEG segundos (menos si van varios; con rivales dentro se detiene). Luego descansa */
export const RETOS = [
  { id: 'barco', nombre: 'Barco de carga', logro: '¡LLEGÓ EL BARCO!', eco: 'Más oferta: seis productos para recoger', fx: 'item_cosecha', son: 'cosecha' },
  { id: 'tren', nombre: 'Tren de los Andes', logro: '¡PAGO COBRADO!', eco: 'El transporte lleva tus productos a un mercado mejor', fx: 'item_dron', son: 'dron' },
  { id: 'medicina', nombre: 'Taller de medicina', logro: '¡MEDICINA LISTA!', eco: 'Transformar da más valor: véndela por 9 puntos', fx: 'item_seguro', son: 'seguro' },
  { id: 'turistas', nombre: 'Vuelo de turistas', logro: '¡LLEGARON TURISTAS!', eco: 'Exportar servicios también vende: 6 puntos', fx: 'item_dron', son: 'dron' }];
export const RETO = { r: 3.7, seg: 5, descanso: 22, puntos: 6 };
/* Tren de la Sierra (mundo 1): segundos del ciclo y cuánto paga cada producto. Va por z = 0; largo y ancho en la plaza */
export const TREN = { ciclo: 22, llega: 9, entra: 2, para: 8, sale: 2, paga: 3, cupo: 6, w: 8.4, d: 1.5, via: 1.15, x: 11.3, z: 2.3 };
export const trenEn = r => { const t = r.t - TREN.llega; if (t < 0 || t > TREN.entra + TREN.para + TREN.sale) return null; const L = 24, a = t / TREN.entra, b = (t - TREN.entra - TREN.para) / TREN.sale; return r.dir * (a < 1 ? -L * (1 - a) * (1 - a) : b > 0 ? L * b * b : 0); };
export const trenPara = r => r.t >= TREN.llega + TREN.entra && r.t < TREN.llega + TREN.entra + TREN.para;
/* Taller y ríos de la Amazonía (mundo 2): los tres productos de la región se convierten en medicina. El río arrastra, salvo en los puentes */
export const TALLER = { r: 2.5, seg: 4, vale: 9 }, MEDICINA = 12, RIO = { z: 3.4, m: 0.95, v: 1.5, puentes: [-3, 8] };
export const enRio = (x, z) => { const s = z > 0 ? 1 : -1; return Math.abs(z * s - RIO.z) < RIO.m && !RIO.puentes.some(q => Math.abs(x * s - q) < 0.95) ? s : 0; };
/* Los doce productos con un número propio: así conservan su origen al viajar por los túneles */
/* Misiones: cada una tiene dos pasos y se cumple una sola vez por partida. [clave del suceso, cuántos, texto de la lista, instrucción completa] */
const CIRCULO = q => 'Entra al círculo del centro y quédate 5 segundos, con más gente de tu equipo que de los rivales. ' + q, VENDE = 'Recoge productos pasando por encima (llevas hasta 3) y llévalos a tu puesto, el verde. Se venden solos al llegar. Meta: {n} vendidos.', TIRA = 'Lanza paquetes a los rivales mientras estás en esta región. Cuenta cada paquete que les dé. Meta: {n} aciertos.', FUERA = de => 'Recoge productos en ' + de + ', vuelve por los túneles y véndelos en tu puesto de aquí. Meta: {n} vendidos.';
/* Todas las misiones son del equipo: lo que hace cada estudiante suma al mismo avance. {n} = la meta. crece: sube con el número de estudiantes del equipo (metaDe) */
export const CRECE = ['vende', 'sube', 'aporta', 'importa', 'golpe', 'express', 'medfuera'], metaDe = (q, estudiantes) => CRECE.includes(q[0]) ? Math.round(q[1] * (1 + 0.5 * (Math.max(1, Math.min(3, estudiantes)) - 1))) : q[1];
export const MISIONES = [
  [['barco', 2, 'Círculo: traigan barcos', CIRCULO('Llega un barco con productos. Meta: {n} barcos.')], ['vende', 6, 'Vendan en el puesto', VENDE]],
  [['sube', 6, 'Suban productos al tren', 'Recoge productos y espera junto a la vía. Cuando el tren se detenga, acércate con ellos y se suben solos. Meta: {n} productos.'], ['cobra', 2, 'Cobren en la estación', 'Cuando el tren se va, el pago de tu equipo aparece en un cofre, en la estación de su lado de la vía. Pasa por encima. Meta: {n} cobros.']],
  [['aporta', 6, 'Ingredientes a la olla', 'Recoge canela, yuca y guayusa y acércate a la olla del centro. Con una de cada una se prepara una medicina. Meta: {n} ingredientes.'], ['medicina', 3, 'Vendan medicinas', 'La medicina aparece junto a la olla. Pasa por encima para cogerla y llévala a tu puesto. Meta: {n} medicinas vendidas aquí.']],
  [['vuelo', 2, 'Círculo: traigan turistas', CIRCULO('Llega un vuelo con turistas; no tienes que buscarlos. Meta: {n} vuelos.')], ['vende', 6, 'Vendan en el puesto', VENDE]]];
/* Ronda experta: se abre al cumplir las cuatro. Cada una da puntos para el ranking y vida al equipo en la batalla final */
export const EXPERTAS = [
  [['importa', 8, 'Vendan aquí lo de otras regiones', FUERA('la Sierra, la Amazonía o Galápagos')], ['golpe', 8, 'Den a rivales con paquetes', TIRA]],
  [['express', 3, 'Suban 3 productos juntos al tren', 'Junta 3 productos antes de que llegue el tren y súbelos todos de una vez. Meta: {n} veces.'], ['golpe', 8, 'Den a rivales con paquetes', TIRA]],
  [['medfuera', 3, 'Vendan medicinas en otra región', 'Prepara medicinas en la olla, llévalas por el túnel y véndelas en tu puesto de la Costa, la Sierra o Galápagos. Meta: {n} medicinas.'], ['golpe', 8, 'Den a rivales con paquetes', TIRA]],
  [['vuelo', 3, 'Círculo: traigan turistas', CIRCULO('Llega un vuelo con turistas. Meta: {n} vuelos.')], ['importa', 6, 'Vendan aquí lo de otras regiones', FUERA('la Costa, la Sierra o la Amazonía')]]];
/* Letreros con la misión escrita: uno por paso, cerca de donde se hace, y su par girado media vuelta para el otro lado. Son solo dibujo: no estorban. { x, z, k: paso } */
export const LETREROS = [[[-3.6, 4.1], [3, 9]], [[-3.9, 2], [6.7, 4.7]], [[-3.4, 1.9], [3, 8.6]], [[-3.9, 2], [2.3, 8.8]]].map(l => l.flatMap(([x, z], k) => [{ x, z, k }, { x: -x, z: -z, k }]));
export const PRODUCTOS = MUNDOS.flatMap((m, w) => m.productos.map(q => ({ ...q, w }))), origen = k => Math.floor(k / 3); PRODUCTOS[MEDICINA] = { id: 'medicina', nombre: 'Medicina', w: 2 };
/* Las preguntas se reparten en partes parejas entre los mundos; con menos de cuatro preguntas hay menos mundos */
export const cuantos = n => Math.max(1, Math.min(MUNDOS.length, n));
export const mundoDe = (i, n) => Math.min(cuantos(n) - 1, Math.floor(i * cuantos(n) / Math.max(1, n)));
