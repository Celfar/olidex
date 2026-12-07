// Estado de la app compartido entre pantallas: los datos de la Pokedex, el progreso de los perfiles y lo que
// esta filtrando la lista. Un solo lugar cambia el progreso (`cambiar`), que guarda y avisa a las pantallas.

import { perfilActivo } from './perfiles.js'
import { guardar } from './almacen.js'
import { avisar } from './dom.js'

/**
 * @typedef {{id:number, n:string, en?:string, g:string, gen:number, t:number[], s:number[], h:number, w:number,
 *   a:Array<[string, number?]>, f:string, c:number, from?:number, how?:string, leg?:number, myth?:number,
 *   baby?:number, alt?:Array<any>}} Especie
 */

export const app = {
  /** @type {{types:Array<{id:number,key:string,name:string}>, eff:number[][], gens:Array<{id:number,name:string}>, species:Especie[]}} */
  datos: /** @type {any} */ (null),
  /** @type {Map<number, Especie>} */
  porId: new Map(),
  /** @type {Record<number, {id:number,key:string,name:string}>} */
  tipos: {},
  /** @type {import('./perfiles.js').Estado} */
  estado: /** @type {any} */ (null),
  filtro: {
    q: '',
    pestana: 'todos',
    /** @type {Set<number>} */
    tipos: new Set(),
    gen: 0,
    orden: 'id',
    categoria: '',
  },
  /** @type {Especie[]} lo que muestra la lista ahora, en orden */
  vista: [],
}

/**
 * Por que cambio el progreso. 'perfil': cambio quien juega. 'edicion': se edito o borro un perfil. 'marca': gano un Pokemon
 * en el juego o cambio un favorito. 'progreso': vio una ficha o escucho un grito. 'medalla': gano medallas.
 * @typedef {'perfil'|'edicion'|'marca'|'progreso'|'medalla'} Motivo
 */
/** @type {Array<(motivo: Motivo) => void>} */
const oyentes = []

/** @param {(motivo: Motivo) => void} fn */
export const alCambiar = (fn) => { oyentes.push(fn) }

/**
 * Reemplaza el progreso, lo guarda en la tablet y avisa a las pantallas.
 * @param {import('./perfiles.js').Estado} nuevo
 * @param {Motivo} motivo
 */
export function cambiar(nuevo, motivo) {
  if (nuevo === app.estado) return
  app.estado = nuevo
  guardar(nuevo, avisar)
  for (const fn of oyentes) fn(motivo)
}

export const perfil = () => perfilActivo(app.estado)
