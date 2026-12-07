// "¿Quien es?": se ve la silueta de un Pokemon y hay que elegir el nombre entre cuatro. Funciones puras: el azar
// entra como parametro (rng), asi los tests son repetibles.
//
// Reglas:
// - Las cuatro opciones salen del mismo nivel (Facil: Kanto; Medio: hasta Sinnoh; Dificil: todos).
// - Las otras tres no son de la misma familia de evolucion que la correcta (Charmander contra Charmeleon es
//   injusto con una silueta), salvo que no alcancen.
// - Primero salen los que todavia no tiene (acertar es la forma de ganarlos); entre esos, se evita repetir los
//   que salieron hace poco. Si ya tiene todos los del nivel, sale cualquiera.
// - Se evita repetir los que salieron hace poco.

/** @typedef {{id:number, n:string, c:number}} Jugable */

export const NIVELES_JUEGO = [
  { id: 'facil', texto: 'Fácil', explica: 'Los 151 de Kanto', hasta: 151 },
  { id: 'medio', texto: 'Medio', explica: 'Hasta Sinnoh', hasta: 493 },
  { id: 'dificil', texto: 'Difícil', explica: 'Los 1025', hasta: Infinity },
]

/**
 * Los Pokemon de un nivel. Un nivel desconocido cuenta como Facil.
 * @template {Jugable} T @param {T[]} especies @param {string} nivel @returns {T[]}
 */
export function poolDe(especies, nivel) {
  const n = NIVELES_JUEGO.find((x) => x.id === nivel) ?? NIVELES_JUEGO[0]
  return especies.filter((s) => s.id <= n.hasta)
}

/**
 * Mezcla una copia de la lista (Fisher-Yates) y devuelve los primeros `cuantos`.
 * @template T @param {T[]} lista @param {number} cuantos @param {() => number} rng @returns {T[]}
 */
function elegir(lista, cuantos, rng) {
  const copia = lista.slice()
  const tope = Math.min(cuantos, copia.length)
  for (let i = 0; i < tope; i++) { // mutar:ignorar (una vuelta mas solo toca lo que el slice descarta)
    const j = i + Math.floor(rng() * (copia.length - i))
    ;[copia[i], copia[j]] = [copia[j], copia[i]]
  }
  return copia.slice(0, tope)
}

/**
 * Arma una ronda: la correcta y cuatro opciones mezcladas.
 * @template {Jugable} T
 * @param {T[]} especies @param {string} nivel @param {() => number} [rng] @param {number[]} [recientes] @param {number[]} [tengo] los que ya tiene el perfil
 * @returns {{correcta: T, opciones: T[]}}
 */
export function armarRonda(especies, nivel, rng = Math.random, recientes = [], tengo = []) {
  const pool = poolDe(especies, nivel)
  const nuevos = pool.filter((s) => !recientes.includes(s.id))
  const faltan = (/** @type {T[]} */ l) => l.filter((s) => !tengo.includes(s.id))
  // En orden: le falta y no salio hace poco; le falta; no salio hace poco; cualquiera del nivel.
  const candidatos = [faltan(nuevos), faltan(pool), nuevos, pool].find((l) => l.length) ?? pool
  const [correcta] = elegir(candidatos, 1, rng)
  const otraFamilia = pool.filter((s) => s.c !== correcta.c)
  const distintos = pool.filter((s) => s.id !== correcta.id)
  let otras = elegir(otraFamilia, 3, rng)
  if (otras.length < 3) otras = otras.concat(elegir(distintos.filter((s) => !otras.includes(s)), 3 - otras.length, rng)) // mutar:ignorar (con 3 suma una lista vacia)
  return { correcta, opciones: elegir([correcta, ...otras], 4, rng) }
}

/**
 * @template {Jugable} T @param {{correcta: T}} ronda @param {number} id
 * @returns {{acierto: boolean, correcta: T}}
 */
export function responder(ronda, id) {
  return { acierto: id === ronda.correcta.id, correcta: ronda.correcta }
}
