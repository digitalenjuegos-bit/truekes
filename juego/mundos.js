/* Los cuatro mundos de TRUEKES: regiones del Ecuador. Solo datos: trazado de la arena, productos y ambiente.
   Cada arena es igual para los dos equipos (se repite girada media vuelta). { x, z, w, d, m }: m es la clase de obstáculo.
   El agua no se cruza, pero los paquetes vuelan por encima. */
const par = l => l.flatMap(o => [o, { ...o, x: -o.x, z: -o.z, giro: true }]);
const caja = (x, z) => ({ x, z, w: 2, d: 1, m: 'caja' }), cajaV = (x, z) => ({ x, z, w: 1, d: 2, m: 'cajaV' }), poste = (x, z) => ({ x, z, w: 1, d: 1, m: 'poste' }), agua = (x, z, w, d) => ({ x, z, w, d, m: 'agua' }), mata = (x, z, w, d) => ({ x, z, w, d }), boca = (x, z, a) => ({ x, z, a });   /* boca de túnel hacia el mundo a */
/* Los trazados se dibujaron para una plaza de 16 de ancho; ahora mide 26 y se reparten a lo ancho. orilla(…) va tal cual, para llenar los costados */
const A = 1.55, abre = l => l.map(o => o.fijo ? o : { ...o, x: +(o.x * A).toFixed(2), ...(o.m || o.a !== undefined ? {} : { w: +(o.w * 1.25).toFixed(2) }) }), orilla = o => ({ ...o, fijo: true });
const arena = L => [{ x: 0, z: 0, w: 1.6, d: 1.6, m: 'centro' }, ...par([{ x: 0, z: 11.3, w: 3.2, d: 1.2, m: 'puesto' }, ...abre(L)])];
export const MUNDOS = [
  { id: 'costa', bocas: par(abre([boca(-4.4, 1.5, 1), boca(-1.2, 5.2, 2), boca(4, 4.4, 3)])), nombre: 'Costa', lugar: 'Mercado del malecón', color: '#12a594', productos: [{ id: 'banano', nombre: 'Banano' }, { id: 'cacao', nombre: 'Cacao' }, { id: 'camaron', nombre: 'Camarón' }],
    fijos: arena([caja(-4, 6), cajaV(4.4, 6.6), caja(1.6, 5), cajaV(-6, 1.6), agua(4.7, 1.4, 1.6, 3.2), poste(-7.2, 9.6), orilla(caja(-7.6, 8.4)), orilla(cajaV(11.6, 9.4)), orilla(poste(6.4, 9.4)), orilla(poste(-2.6, 7.4))]), matas: par(abre([mata(-6.4, 5.4, 2.6, 2.6), mata(6.8, 4.2, 2.2, 4), mata(-2.6, 2.8, 2.6, 1.6), orilla(mata(-11.6, 1.6, 2, 3)), orilla(mata(4.6, 10.6, 2.6, 1.8))])) },
  { id: 'sierra', bocas: par(abre([boca(-6.8, 4, 0), boca(-0.4, 5.6, 2), boca(3.6, 2.4, 3)])), nombre: 'Sierra', lugar: 'Feria de la montaña', color: '#c2364f', productos: [{ id: 'rosa', nombre: 'Rosas' }, { id: 'papa', nombre: 'Papa' }, { id: 'maiz', nombre: 'Maíz' }],
    fijos: arena([caja(-5, 6.4), caja(-3, 6.4), cajaV(2.6, 5.6), cajaV(6.2, 7.4), caja(0, 3.4), agua(-5.6, 1.5, 2.2, 1.8), poste(5.4, 1.6), orilla(cajaV(-11.8, 6.4)), orilla(caja(6.6, 10)), orilla(poste(11.6, 7))]), matas: par(abre([mata(6, 4, 3, 2.2), mata(-6.7, 9, 2.4, 2.2), mata(-3, 3.8, 2.2, 1.6), orilla(mata(12, 1.2, 1.8, 3)), orilla(mata(-5.6, 9.4, 2.4, 1.8))])) },
  { id: 'amazonia', bocas: par(abre([boca(-3.6, 2.4, 0), boca(-0.8, 7.6, 1), boca(4, 5.2, 3)])), nombre: 'Amazonía', lugar: 'Muelle de la selva', color: '#2f8a3e', productos: [{ id: 'canela', nombre: 'Canela' }, { id: 'yuca', nombre: 'Yuca' }, { id: 'guayusa', nombre: 'Guayusa' }],
    fijos: arena([agua(-5.4, 0, 3.2, 1.6), caja(-2.6, 5.6), cajaV(6.2, 6), poste(2.4, 7), poste(-6.4, 7.4), caja(4, 3), orilla(cajaV(-11.6, 6)), orilla(caja(-6.4, 10)), orilla(poste(6.6, 10))]), matas: par(abre([mata(-6.2, 3.4, 3, 2.4), mata(1.6, 4.4, 2, 1.8), mata(6.8, 3.4, 2, 2.4), mata(-3.8, 8.6, 2, 1.6), orilla(mata(12, 0.6, 1.8, 2.8)), orilla(mata(10.6, 10.4, 3, 1.8))])) },
  { id: 'galapagos', bocas: par(abre([boca(-6.8, 0.8, 0), boca(-4.4, 6, 1), boca(0.4, 4.4, 2)])), nombre: 'Galápagos', lugar: 'Puerto de las islas', color: '#1f8fc4', productos: [{ id: 'cafe', nombre: 'Café' }, { id: 'atun', nombre: 'Atún' }, { id: 'postal', nombre: 'Turismo' }],
    fijos: arena([caja(-2.2, 4.8), cajaV(-5.8, 4), caja(4.8, 7), poste(3, 3.6), poste(-4, 8), agua(6, 2, 2.4, 2.2), orilla(caja(-11.4, 3.2)), orilla(cajaV(3.8, 9.6)), orilla(poste(12, 5.6))]), matas: par(abre([mata(6.7, 9.4, 2.2, 2), mata(-6.8, 7.4, 2, 2.4), mata(1, 6.4, 2, 1.4), mata(5.4, 4.6, 2, 1.8), orilla(mata(-5.2, 10.4, 2.8, 1.8)), orilla(mata(12.3, 0.4, 1.2, 2))])) }
];
/* Reto de cada región: ocupar el círculo del centro SEG segundos (menos si van varios; con rivales dentro se detiene). Luego descansa */
export const RETOS = [
  { id: 'barco', nombre: 'Barco de carga', logro: '¡LLEGÓ EL BARCO!', eco: 'Más oferta: seis productos para recoger', fx: 'item_cosecha', son: 'cosecha' },
  { id: 'tren', nombre: 'Tren de los Andes', logro: '¡PARTIÓ EL TREN!', eco: 'Mejor transporte: tu equipo corre y golpea más por 8 segundos', fx: 'item_turbo', son: 'turbo' },
  { id: 'medicina', nombre: 'Medicina de la selva', logro: '¡MEDICINA LISTA!', eco: 'Bioeconomía: tu equipo recupera su energía y gana un escudo', fx: 'item_seguro', son: 'seguro' },
  { id: 'turistas', nombre: 'Vuelo de turistas', logro: '¡LLEGARON TURISTAS!', eco: 'Exportar servicios también vende: 6 puntos', fx: 'item_dron', son: 'dron' }];
export const RETO = { r: 3.7, seg: 5, descanso: 22, puntos: 6 };
/* Los doce productos con un número propio: así conservan su origen al viajar por los túneles */
export const PRODUCTOS = MUNDOS.flatMap((m, w) => m.productos.map(q => ({ ...q, w }))), origen = k => Math.floor(k / 3);
/* Las preguntas se reparten en partes parejas entre los mundos; con menos de cuatro preguntas hay menos mundos */
export const cuantos = n => Math.max(1, Math.min(MUNDOS.length, n));
export const mundoDe = (i, n) => Math.min(cuantos(n) - 1, Math.floor(i * cuantos(n) / Math.max(1, n)));
