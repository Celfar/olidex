// Perfiles y progreso de cada chico. Funciones puras sobre un objeto de estado: no tocan localStorage ni el
// DOM (eso lo hace almacen.js), asi se prueban con node --test.
//
// Reglas:
// - Hasta MAX_PERFILES perfiles. Cada uno guarda sus favoritos, los que tiene, los Pokemon que vio, los gritos
//   que escucho, los aciertos del juego y las medallas ganadas.
// - Todo lo que llega de afuera (localStorage, una copia de seguridad) pasa por leerEstado, que limpia y nunca
//   tira error: con datos rotos se arranca vacio en vez de romper la app.
// - Las funciones devuelven un estado nuevo; el anterior no se modifica.

import { ULTIMO_POKEMON, COLORES, MARCOS, AVATAR_POR_DEFECTO, COLOR_POR_DEFECTO } from './config.js'
import { MEDALLAS } from './config-logros.js'

export const VERSION_ESTADO = 1
export const MAX_PERFILES = 4
export const MAX_NOMBRE = 20
/** Techo de aciertos del juego: una copia armada a mano no regala medallas con un numero gigante. */
export const MAX_ACIERTOS = 1_000_000
/** Solo medallas que existen: una copia armada a mano no llena la tablet con ids inventados. */
const ID_MEDALLAS = new Set(MEDALLAS.map((m) => m.id))
const LISTAS = ['tengo', 'fav']
const ANOTABLES = ['vistos', 'gritos']

/**
 * @typedef {{id:string, nombre:string, avatar:number, color:string, marco:string, creado:string,
 *   tengo:number[], fav:number[], vistos:number[], gritos:number[], aciertos:number, medallas:string[]}} Perfil
 * @typedef {{version:number, activo:string|null, perfiles:Perfil[], heredado:number[]}} Estado
 */

/** @returns {Estado} */
export const estadoVacio = () => ({ version: VERSION_ESTADO, activo: null, perfiles: [], heredado: [] })

const esPokemon = (/** @type {unknown} */ n) => Number.isInteger(n) && /** @type {number} */ (n) >= 1 && /** @type {number} */ (n) <= ULTIMO_POKEMON

/** Lista de ids de Pokemon sin repetidos ni basura, en el orden en que llegaron. */
function idsLimpios(/** @type {unknown} */ lista) {
  if (!Array.isArray(lista)) return []
  return [...new Set(lista.filter(esPokemon))]
}

/** @param {unknown} texto */
export function limpiarNombre(texto) {
  if (typeof texto !== 'string') return ''
  // Primero los espacios (un tab o un salto de linea separan palabras), despues lo invisible.
  const sinRaros = texto
    .replace(/\s+/g, ' ')
    .replace(/[\u0000-\u001F\u007F-\u009F\u200B-\u200F\u2028-\u202E\u2060-\u206F\uFEFF]/g, '')
    .replace(/ {2,}/g, ' ')
    .trim()
  return [...sinRaros].slice(0, MAX_NOMBRE).join('').trim()
}

const colorValido = (/** @type {unknown} */ c) => (typeof c === 'string' && Object.hasOwn(COLORES, c) ? c : null)
const marcoValido = (/** @type {unknown} */ m) => (typeof m === 'string' && MARCOS.includes(m) ? m : null)

/**
 * Perfil limpio a partir de cualquier cosa. null si no se puede rescatar (sin id o sin nombre).
 * @param {any} p
 * @returns {Perfil|null}
 */
function perfilLimpio(p) {
  if (!p || typeof p !== 'object' || typeof p.id !== 'string' || !p.id || p.id.length > 40) return null
  const nombre = limpiarNombre(p.nombre)
  if (!nombre) return null
  return {
    id: p.id,
    nombre,
    avatar: esPokemon(p.avatar) ? p.avatar : AVATAR_POR_DEFECTO,
    color: colorValido(p.color) ?? COLOR_POR_DEFECTO,
    marco: marcoValido(p.marco) ?? 'ninguno',
    creado: typeof p.creado === 'string' ? p.creado.slice(0, 10) : '',
    tengo: idsLimpios(p.tengo),
    fav: idsLimpios(p.fav),
    vistos: idsLimpios(p.vistos),
    gritos: idsLimpios(p.gritos),
    aciertos: Number.isInteger(p.aciertos) && p.aciertos > 0 ? Math.min(p.aciertos, MAX_ACIERTOS) : 0, // mutar:ignorar (con 0 da 0 igual)
    medallas: Array.isArray(p.medallas) ? [...new Set(p.medallas.filter((m) => ID_MEDALLAS.has(m)))] : [],
  }
}

/**
 * Lee el estado guardado (texto JSON). Nunca tira error.
 * @param {unknown} texto
 * @returns {Estado}
 */
export function leerEstado(texto) {
  let crudo
  try { crudo = typeof texto === 'string' ? JSON.parse(texto) : null } catch { return estadoVacio() }
  if (!crudo || typeof crudo !== 'object' || Array.isArray(crudo)) return estadoVacio()
  if (crudo.version !== VERSION_ESTADO || !Array.isArray(crudo.perfiles)) return estadoVacio()
  /** @type {Perfil[]} */
  const perfiles = []
  for (const p of crudo.perfiles) {
    const limpio = perfilLimpio(p)
    if (limpio && !perfiles.some((x) => x.id === limpio.id) && perfiles.length < MAX_PERFILES) perfiles.push(limpio)
  }
  const activo = perfiles.some((p) => p.id === crudo.activo) ? crudo.activo : null
  return { version: VERSION_ESTADO, activo, perfiles, heredado: idsLimpios(crudo.heredado) }
}

/** @param {Estado} estado */
export const guardarEstado = (estado) => JSON.stringify(estado)

/** @param {Estado} estado */
export const perfilActivo = (estado) => estado.perfiles.find((p) => p.id === estado.activo) ?? null

/**
 * Cambia un perfil con `cambiar` y devuelve el estado nuevo. Si el perfil no existe, devuelve el mismo estado.
 * @param {Estado} estado
 * @param {string} id
 * @param {(p: Perfil) => Perfil} cambiar
 */
function conPerfil(estado, id, cambiar) {
  const i = estado.perfiles.findIndex((p) => p.id === id)
  if (i === -1) return estado
  const perfiles = estado.perfiles.slice()
  perfiles[i] = cambiar(perfiles[i])
  return { ...estado, perfiles }
}

/**
 * Los capturados de la version vieja de la app (localStorage 'dex.caught') quedan esperando al primer perfil.
 * @param {Estado} estado
 * @param {unknown} textoViejo
 */
export function heredarViejo(estado, textoViejo) {
  if (estado.perfiles.length) return estado
  let lista
  try { lista = typeof textoViejo === 'string' ? JSON.parse(textoViejo) : [] } catch { lista = [] }
  return { ...estado, heredado: idsLimpios(lista) }
}

/**
 * @param {Estado} estado
 * @param {{nombre:unknown, avatar:unknown, color:unknown}} datos
 * @param {() => string} nuevoId
 * @returns {{estado:Estado, perfil?:Perfil, error?:'tope'|'nombre'}}
 */
export function crearPerfil(estado, datos, nuevoId) {
  if (estado.perfiles.length >= MAX_PERFILES) return { estado, error: 'tope' }
  const nombre = limpiarNombre(datos.nombre)
  if (!nombre) return { estado, error: 'nombre' }
  /** @type {Perfil} */
  const perfil = {
    id: nuevoId(),
    nombre,
    avatar: esPokemon(datos.avatar) ? /** @type {number} */ (datos.avatar) : AVATAR_POR_DEFECTO,
    color: colorValido(datos.color) ?? COLOR_POR_DEFECTO,
    marco: 'ninguno',
    creado: new Date().toISOString().slice(0, 10),
    tengo: estado.heredado.slice(),
    fav: [],
    vistos: [],
    gritos: [],
    aciertos: 0,
    medallas: [],
  }
  return { estado: { ...estado, perfiles: [...estado.perfiles, perfil], activo: perfil.id, heredado: [] }, perfil }
}

/**
 * Cambia nombre, avatar, color o marco. Lo que no se manda o no es valido queda como estaba.
 * @param {Estado} estado
 * @param {string} id
 * @param {{nombre?:unknown, avatar?:unknown, color?:unknown, marco?:unknown}} cambios
 */
export function editarPerfil(estado, id, cambios) {
  return conPerfil(estado, id, (p) => ({
    ...p,
    nombre: limpiarNombre(cambios.nombre) || p.nombre,
    avatar: esPokemon(cambios.avatar) ? /** @type {number} */ (cambios.avatar) : p.avatar,
    color: colorValido(cambios.color) ?? p.color,
    marco: marcoValido(cambios.marco) ?? p.marco,
  }))
}

/** @param {Estado} estado @param {string} id */
export function borrarPerfil(estado, id) {
  const perfiles = estado.perfiles.filter((p) => p.id !== id)
  return { ...estado, perfiles, activo: estado.activo === id ? null : estado.activo }
}

/** @param {Estado} estado @param {string|null} id */
export function elegirPerfil(estado, id) {
  return { ...estado, activo: estado.perfiles.some((p) => p.id === id) ? id : null }
}

/**
 * Marca o desmarca un Pokemon en 'tengo' o 'fav'.
 * @param {Estado} estado @param {string} id @param {string} lista @param {number} pokemon
 */
export function alternar(estado, id, lista, pokemon) {
  if (!LISTAS.includes(lista) || !esPokemon(pokemon)) return estado
  return conPerfil(estado, id, (p) => {
    const actual = p[lista]
    return { ...p, [lista]: actual.includes(pokemon) ? actual.filter((x) => x !== pokemon) : [...actual, pokemon] }
  })
}

/**
 * Anota que vio una ficha o escucho un grito. Cuenta Pokemon distintos: repetir no suma.
 * @param {Estado} estado @param {string} id @param {string} que @param {number} pokemon
 */
export function anotar(estado, id, que, pokemon) {
  if (!ANOTABLES.includes(que) || !esPokemon(pokemon)) return estado
  const perfil = estado.perfiles.find((p) => p.id === id)
  if (!perfil || perfil[que].includes(pokemon)) return estado
  return conPerfil(estado, id, (p) => ({ ...p, [que]: [...p[que], pokemon] }))
}

/**
 * Acierto en "¿Quién es?": suma el acierto y el Pokemon pasa al album (asi se ganan los que tiene). Si ya lo
 * tenia, solo suma el acierto; nunca lo saca.
 * @param {Estado} estado @param {string} id @param {number} pokemon
 */
export function acertar(estado, id, pokemon) {
  if (!esPokemon(pokemon)) return estado
  return conPerfil(estado, id, (p) => ({
    ...p,
    aciertos: p.aciertos + 1,
    tengo: p.tengo.includes(pokemon) ? p.tengo : [...p.tengo, pokemon],
  }))
}

/**
 * Agrega medallas ganadas (sin repetir). Nunca saca: una medalla ganada queda.
 * @param {Estado} estado @param {string} id @param {string[]} nuevas
 */
export function ganarMedallas(estado, id, nuevas) {
  if (!nuevas.length) return estado
  return conPerfil(estado, id, (p) => ({ ...p, medallas: [...new Set([...p.medallas, ...nuevas])] }))
}
