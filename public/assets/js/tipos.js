// Tipos y fuerza dichos para un chico: a quien le gana, con quien tener cuidado, que aguanta, y la fuerza en
// una escala de 1 a 5. Funciones puras sobre la tabla de danio de la Pokedex (eff[atacante][defensor], con los
// ids de tipo empezando en 1).

/** @typedef {{tipo:number, veces:number}} Danio */

/** Cuanto danio le hace un ataque de cada tipo a un Pokemon con estos tipos. @param {number[][]} eff @param {number[]} tipos */
function recibe(eff, tipos) {
  return eff.map((fila, a) => ({ tipo: a + 1, veces: tipos.reduce((m, d) => m * fila[d - 1], 1) }))
}

/**
 * Tipos de Pokemon a los que sus ataques de su propio tipo les hacen mucho danio.
 * @param {number[][]} eff @param {number[]} tipos
 * @returns {number[]}
 */
export function leGanaA(eff, tipos) {
  const gana = new Set()
  for (const a of tipos) eff[a - 1].forEach((m, d) => { if (m >= 2) gana.add(d + 1) })
  return [...gana]
}

/**
 * Tipos de ataque que le hacen mucho danio, el mas peligroso primero (4 veces antes que 2).
 * @param {number[][]} eff @param {number[]} tipos
 * @returns {Danio[]}
 */
export function cuidadoCon(eff, tipos) {
  return recibe(eff, tipos).filter((x) => x.veces >= 2).sort((a, b) => b.veces - a.veces || a.tipo - b.tipo)
}

/**
 * Tipos de ataque que le hacen poco danio o nada, primero los que no le hacen nada.
 * @param {number[][]} eff @param {number[]} tipos
 * @returns {Danio[]}
 */
export function aguanta(eff, tipos) {
  return recibe(eff, tipos).filter((x) => x.veces < 1).sort((a, b) => a.veces - b.veces || a.tipo - b.tipo)
}

/** Un valor de la Pokedex (1 a 255) en una escala de 1 a 5 que un chico entiende de un vistazo. @param {number} valor */
export function escala(valor) {
  if (valor >= 110) return 5
  if (valor >= 90) return 4
  if (valor >= 70) return 3
  if (valor >= 50) return 2
  return 1
}

/**
 * Las seis estadisticas resumidas en cuatro: vida, fuerza (el mejor de los dos ataques), defensa (promedio de
 * las dos) y velocidad.
 * @param {number[]} s [vida, ataque, defensa, ataque especial, defensa especial, velocidad]
 */
export function fuerzas(s) {
  return [
    { nombre: 'Vida', puntos: escala(s[0]) },
    { nombre: 'Fuerza', puntos: escala(Math.max(s[1], s[3])) },
    { nombre: 'Defensa', puntos: escala((s[2] + s[4]) / 2) },
    { nombre: 'Velocidad', puntos: escala(s[5]) },
  ]
}
