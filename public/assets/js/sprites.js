// Sprites locales: cada especie y cada forma tiene una celda de 96 px en hojas de 10 x 10
// (public/assets/sheets/n<hoja>.png normales, s<hoja>.png variocolor). El orden de las celdas es el de
// pokedex.json: cada especie seguida de sus formas (Venusaur, Mega Venusaur, Venusaur Gigamax, Charmander...).
// Asi la lista, la ficha y el juego andan sin internet.

export const POR_HOJA = 100
export const COLUMNAS = 10

/**
 * Indice de cada id (especie o forma) en las hojas.
 * @param {Array<{id:number, alt?:Array<{id:number}>}>} especies
 * @returns {Map<number, number>}
 */
export function indiceDeSprites(especies) {
  const indice = new Map()
  for (const s of especies) {
    indice.set(s.id, indice.size)
    for (const a of s.alt ?? []) indice.set(a.id, indice.size)
  }
  return indice
}

/**
 * Donde esta la celda numero `i`.
 * @param {number} i
 * @returns {{hoja:number, x:number, y:number}}
 */
export function posicion(i) {
  const celda = i % POR_HOJA
  return { hoja: Math.floor(i / POR_HOJA), x: celda % COLUMNAS, y: Math.floor(celda / COLUMNAS) }
}

/**
 * Direccion de la hoja.
 * @param {number} hoja
 * @param {boolean} variocolor
 */
export const rutaHoja = (hoja, variocolor) => `/assets/sheets/${variocolor ? 's' : 'n'}${hoja}.png`
