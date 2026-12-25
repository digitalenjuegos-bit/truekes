/* Los cuatro mundos de TRUEKES: regiones del Ecuador. Solo datos: trazado de la arena, productos y ambiente.
   Cada arena es igual para los dos equipos (se repite girada media vuelta). { x, z, w, d, m }: m es la clase de obstáculo.
   El agua no se cruza, pero los paquetes vuelan por encima. */
const par = l => l.flatMap(o => [o, { ...o, x: -o.x, z: -o.z, giro: true }]);
const caja = (x, z) => ({ x, z, w: 2, d: 1, m: 'caja' }), cajaV = (x, z) => ({ x, z, w: 1, d: 2, m: 'cajaV' }), poste = (x, z) => ({ x, z, w: 1, d: 1, m: 'poste' }), agua = (x, z, w, d) => ({ x, z, w, d, m: 'agua' }), mata = (x, z, w, d) => ({ x, z, w, d });
const arena = L => [{ x: 0, z: 0, w: 1.6, d: 1.6, m: 'centro' }, ...par([{ x: 0, z: 11.3, w: 3.2, d: 1.2, m: 'puesto' }, ...L])];
export const MUNDOS = [
  { id: 'costa', nombre: 'Costa', lugar: 'Mercado del malecón', color: '#12a594', productos: [{ id: 'banano', nombre: 'Banano' }, { id: 'cacao', nombre: 'Cacao' }, { id: 'camaron', nombre: 'Camarón' }],
    fijos: arena([caja(-4, 6), cajaV(4.4, 6.6), caja(1.6, 5), cajaV(-6, 1.6), agua(4.7, 1.4, 1.6, 3.2), poste(-7.2, 9.6)]), matas: par([mata(-6.4, 5.4, 2.6, 2.6), mata(6.8, 4.2, 2.2, 4), mata(-2.6, 2.8, 2.6, 1.6)]) },
  { id: 'sierra', nombre: 'Sierra', lugar: 'Feria de la montaña', color: '#c2364f', productos: [{ id: 'rosa', nombre: 'Rosas' }, { id: 'papa', nombre: 'Papa' }, { id: 'maiz', nombre: 'Maíz' }],
    fijos: arena([caja(-5, 6.4), caja(-3, 6.4), cajaV(2.6, 5.6), cajaV(6.2, 7.4), caja(0, 3.4), agua(-5.6, 1.5, 2.2, 1.8), poste(5.4, 1.6)]), matas: par([mata(6, 4, 3, 2.2), mata(-6.7, 9, 2.4, 2.2), mata(-3, 3.8, 2.2, 1.6)]) },
  { id: 'amazonia', nombre: 'Amazonía', lugar: 'Muelle de la selva', color: '#2f8a3e', productos: [{ id: 'canela', nombre: 'Canela' }, { id: 'yuca', nombre: 'Yuca' }, { id: 'guayusa', nombre: 'Guayusa' }],
    fijos: arena([agua(-5.4, 0, 3.2, 1.6), caja(-2.6, 5.6), cajaV(6.2, 6), poste(2.4, 7), poste(-6.4, 7.4), caja(4, 3)]), matas: par([mata(-6.2, 3.4, 3, 2.4), mata(1.6, 4.4, 2, 1.8), mata(6.8, 3.4, 2, 2.4), mata(-3.8, 8.6, 2, 1.6)]) },
  { id: 'galapagos', nombre: 'Galápagos', lugar: 'Puerto de las islas', color: '#1f8fc4', productos: [{ id: 'cafe', nombre: 'Café' }, { id: 'atun', nombre: 'Atún' }, { id: 'postal', nombre: 'Turismo' }],
    fijos: arena([caja(-2.2, 4.8), cajaV(-5.8, 4), caja(4.8, 7), poste(3, 3.6), poste(-4, 8), agua(6, 2, 2.4, 2.2)]), matas: par([mata(6.7, 9.4, 2.2, 2), mata(-6.8, 7.4, 2, 2.4), mata(1, 6.4, 2, 1.4), mata(5.4, 4.6, 2, 1.8)]) }
];
/* Las preguntas se reparten en partes parejas entre los mundos; con menos de cuatro preguntas hay menos mundos */
export const cuantos = n => Math.max(1, Math.min(MUNDOS.length, n));
export const mundoDe = (i, n) => Math.min(cuantos(n) - 1, Math.floor(i * cuantos(n) / Math.max(1, n)));
