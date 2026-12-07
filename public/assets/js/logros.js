// Medallas, puntos, nivel y premios de un perfil. Funciones puras: reciben el perfil (perfiles.js) y un catalogo
// con los tipos y la region de cada Pokemon, y devuelven numeros. No guardan nada.
//
// Reglas:
// - Todo cuenta cosas distintas (repetir la misma ficha no suma), porque las listas del perfil no repiten.
// - Una medalla ganada queda en perfil.medallas y no se pierde aunque despues desmarque Pokemon.
// - Los puntos salen solo de las medallas ganadas, asi el nivel nunca baja.

import { MEDALLAS, NIVELES } from './config-logros.js'
import { AVATARES_INICIALES, COLORES_INICIALES } from './config.js'

/**
 * @typedef {import('./perfiles.js').Perfil} Perfil
 * @typedef {import('./config-logros.js').Medalla} Medalla
 * @typedef {Map<number, {t:number[], gen:number, leg?:boolean|number, myth?:boolean|number}>} Catalogo
 * @typedef {Record<import('./config-logros.js').Cuenta, number>} Conteo
 */

/**
 * Cuanto lleva el perfil en cada cosa que se mide.
 * @param {Perfil} p @param {Catalogo} catalogo
 * @returns {Conteo}
 */
export function contar(p, catalogo) {
  const tipos = new Set()
  const regiones = new Set()
  let leyendas = 0
  for (const id of p.vistos) {
    const s = catalogo.get(id)
    if (!s) continue
    for (const t of s.t) tipos.add(t)
    regiones.add(s.gen)
    if (s.leg || s.myth) leyendas++
  }
  return {
    vistos: p.vistos.length,
    gritos: p.gritos.length,
    tengo: p.tengo.length,
    fav: p.fav.length,
    aciertos: p.aciertos,
    tipos: tipos.size,
    regiones: regiones.size,
    leyendas,
  }
}

/**
 * Ids de las medallas que alcanzo y todavia no tiene anotadas.
 * @param {Perfil} p @param {Catalogo} catalogo @param {Medalla[]} [medallas]
 */
export function medallasNuevas(p, catalogo, medallas = MEDALLAS) {
  const c = contar(p, catalogo)
  return medallas.filter((m) => !p.medallas.includes(m.id) && c[m.cuenta] >= m.meta).map((m) => m.id)
}

/**
 * Una fila por medalla para la pantalla "Mi perfil": si la gano y cuanto lleva (sin pasarse de la meta).
 * @param {Perfil} p @param {Catalogo} catalogo
 */
export function progreso(p, catalogo) {
  const c = contar(p, catalogo)
  return MEDALLAS.map((medalla) => {
    const ganada = p.medallas.includes(medalla.id)
    return { medalla, ganada, actual: ganada ? medalla.meta : Math.min(c[medalla.cuenta], medalla.meta) }
  })
}

/** Puntos de las medallas ganadas. @param {Perfil} p */
export function puntos(p) {
  return MEDALLAS.reduce((suma, m) => (p.medallas.includes(m.id) ? suma + m.puntos : suma), 0)
}

/**
 * Nivel para una cantidad de puntos, con los puntos donde empieza y donde termina (null en el ultimo).
 * @param {number} pts
 */
export function nivel(pts) {
  let i = 0
  while (pts >= (NIVELES[i + 1] ?? Infinity)) i++
  return { nivel: i + 1, puntos: pts, desde: NIVELES[i], hasta: i + 1 < NIVELES.length ? NIVELES[i + 1] : null }
}

/**
 * Avatares, colores y marcos que puede elegir: los de entrada mas los premios de sus medallas.
 * @param {Perfil|null} p
 */
export function desbloqueados(p) {
  const avatares = [...AVATARES_INICIALES]
  const colores = [...COLORES_INICIALES]
  const marcos = ['ninguno']
  for (const m of MEDALLAS) {
    if (!m.premio || !p?.medallas.includes(m.id)) continue
    const lista = m.premio.tipo === 'avatar' ? avatares : m.premio.tipo === 'color' ? colores : marcos
    if (!lista.includes(/** @type {never} */ (m.premio.valor))) lista.push(/** @type {never} */ (m.premio.valor))
  }
  return { avatares, colores, marcos }
}

/** La medalla por id (para el festejo). @param {string} id */
export const medalla = (id) => MEDALLAS.find((m) => m.id === id) ?? null
