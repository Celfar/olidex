// Pantalla "Mi perfil" (nivel, numeros y medallas) y el festejo cuando gana una medalla.
// Las cuentas las hace logros.js; aca solo se dibuja.

import { app, perfil } from './estado-app.js'
import { progreso, puntos, nivel, contar, medalla } from './logros.js'
import { MEDALLAS } from './config-logros.js'
import { COLORES } from './config.js'
import { $, h, icono, sprite } from './dom.js'
import { avatar, abrirEditor, mostrarQuienSos } from './perfiles-ui.js'

/** Cuantas medallas por ganar se ven de entrada: muchas juntas abruman. */
const PROXIMAS = 4
let verTodas = false

const NOMBRE_MARCO = { plata: 'de plata', oro: 'de oro', estrellas: 'de estrellas', rayo: 'de rayo' }

const catalogo = () => /** @type {import('./logros.js').Catalogo} */ (/** @type {unknown} */ (app.porId))

/** Texto del premio de una medalla, para un chico. @param {import('./config-logros.js').Medalla} m */
function textoPremio(m) {
  if (!m.premio) return ''
  const { tipo, valor } = m.premio
  if (tipo === 'avatar') return `${app.porId.get(Number(valor))?.n ?? 'Un Pokémon'} para tu perfil`
  if (tipo === 'color') return `El color ${valor} para tu perfil`
  return `El marco ${NOMBRE_MARCO[valor] ?? valor} para tu foto`
}

/** Dibujo del premio: el Pokemon, la muestra de color o la del marco. @param {import('./config-logros.js').Medalla} m */
function dibujoPremio(m) {
  if (!m.premio) return null
  if (m.premio.tipo === 'avatar') return sprite(Number(m.premio.valor), 64)
  if (m.premio.tipo === 'color') return h('span', { class: 'muestra-color', vars: { '--color': COLORES[m.premio.valor] } })
  return h('span', { class: `muestra-marco marco-${m.premio.valor}` })
}

/** @param {{medalla: import('./config-logros.js').Medalla, ganada: boolean, actual: number}} fila */
function tarjetaMedalla({ medalla: m, ganada, actual }) {
  return h('li', { class: `medalla${ganada ? ' ganada' : ''}` },
    h('span', { class: 'medalla-disco' }, icono(m.icono)),
    h('span', { class: 'medalla-texto' },
      h('b', { text: m.nombre }),
      h('span', { class: 'medalla-pista', text: ganada ? (textoPremio(m) || '¡La ganaste!') : m.pista }),
      ganada ? null : h('span', { class: 'medalla-avance' },
        h('span', { class: 'barra' }, h('i', { vars: { '--p': `${Math.round((actual / m.meta) * 100)}%` } })),
        h('span', { text: `${actual} de ${m.meta}` }))))
}

/** Arma el contenido de "Mi perfil" con el perfil activo. */
function dibujar() {
  const p = perfil()
  const dlg = $('#mi-perfil')
  if (!p) { if (dlg.open) dlg.close(); return }
  const n = nivel(puntos(p))
  const c = contar(p, catalogo())
  const filas = progreso(p, catalogo())
  const ganadas = filas.filter((f) => f.ganada)
  // Las que le faltan van ordenadas por cuantos pasos le quedan (la de un toque queda arriba) y, si empatan,
  // por cuanto avanzo.
  const faltan = filas.filter((f) => !f.ganada).sort((a, b) =>
    (a.medalla.meta - a.actual) - (b.medalla.meta - b.actual) || b.actual / b.medalla.meta - a.actual / a.medalla.meta)
  const avanceNivel = n.hasta === null ? 100 : Math.round(((n.puntos - n.desde) / (n.hasta - n.desde)) * 100)

  dlg.replaceChildren(h('div', { class: 'mp' },
    h('div', { class: 'editor-barra' },
      h('h2', { attrs: { id: 'mi-perfil-titulo' }, text: 'Mi perfil' }),
      h('button', { class: 'btn-icono', attrs: { type: 'button', 'aria-label': 'Cerrar', 'data-cerrar': '' } }, icono('cerrar'))),
    h('div', { class: 'mp-cabeza' },
      avatar(p, 120),
      h('div', { class: 'mp-nivel' },
        h('p', { class: 'mp-nombre', text: p.nombre }),
        h('p', { class: 'mp-nivel-num', text: `Nivel ${n.nivel}` }),
        h('span', { class: 'barra grande', attrs: { role: 'img', 'aria-label': `${avanceNivel} por ciento del nivel` } },
          h('i', { vars: { '--p': `${avanceNivel}%` } })),
        h('p', { class: 'suave', text: n.hasta === null ? '¡Llegaste al nivel más alto!' : `Te faltan ${n.hasta - n.puntos} puntos para el nivel ${n.nivel + 1}. Cada medalla suma.` }))),
    h('div', { class: 'datos mp-datos' },
      ...[['Vistos', c.vistos], ['Los tengo', c.tengo], ['Favoritos', c.fav], ['Gritos', c.gritos], ['Adivinados', c.aciertos]]
        .map(([texto, num]) => h('div', { class: 'dato' }, h('b', { text: String(num) }), h('span', { text: String(texto) })))),
    h('h3', { class: 'mp-titulo', text: `Medallas: ${ganadas.length} de ${MEDALLAS.length}` }),
    faltan.length ? h('p', { class: 'etiqueta', text: 'Las próximas que podés ganar' }) : null,
    faltan.length ? h('ul', { class: 'medallas' }, ...faltan.slice(0, verTodas ? faltan.length : PROXIMAS).map(tarjetaMedalla)) : null,
    faltan.length > PROXIMAS && !verTodas
      ? h('button', { class: 'btn chico ver-todas', text: `Ver las ${faltan.length} que faltan`, attrs: { type: 'button', 'data-ver-todas': '' } })
      : null,
    ganadas.length ? h('p', { class: 'etiqueta', text: 'Las que ganaste' }) : null,
    ganadas.length ? h('ul', { class: 'medallas' }, ...ganadas.map(tarjetaMedalla)) : null,
    h('div', { class: 'botonera' },
      h('button', { class: 'btn', text: 'Cambiar de jugador', attrs: { type: 'button', 'data-jugador': '' } }),
      h('button', { class: 'btn principal', attrs: { type: 'button', 'data-editar': '' } }, icono('lapiz'), 'Cambiar mi perfil'))))
}

export function abrirMiPerfil() {
  verTodas = false
  dibujar()
  const dlg = $('#mi-perfil')
  if (!dlg.open) dlg.showModal()
}

/** Si esta abierta, la redibuja (despues de ganar una medalla o editar el perfil). */
export function refrescarMiPerfil() {
  if ($('#mi-perfil').open) dibujar()
}

export function cerrarMiPerfil() {
  const dlg = $('#mi-perfil')
  if (dlg.open) dlg.close()
}

export function armarMiPerfil() {
  const dlg = $('#mi-perfil')
  dlg.addEventListener('click', (/** @type {MouseEvent} */ e) => {
    const t = /** @type {HTMLElement} */ (e.target)
    if (t.closest('[data-cerrar]') || t === dlg) dlg.close()
    else if (t.closest('[data-jugador]')) { dlg.close(); mostrarQuienSos() }
    else if (t.closest('[data-ver-todas]')) {
      verTodas = true
      dibujar()
      // El boton desaparece: el foco pasa a la primera medalla que no se veia.
      /** @type {HTMLElement|undefined} */ const primeraNueva = /** @type {any} */ (dlg.querySelector('.medallas')?.children[PROXIMAS])
      if (primeraNueva) { primeraNueva.tabIndex = -1; primeraNueva.focus() }
    }
    else if (t.closest('[data-editar]')) { const p = perfil(); if (p) abrirEditor(p.id) }
  })
  armarFestejo()
}

// ---------- Festejo ----------

/** @type {Array<{medalla: import('./config-logros.js').Medalla, nivelNuevo: number|null}>} */
const cola = []

function armarFestejo() {
  const dlg = $('#festejo')
  dlg.addEventListener('click', (/** @type {MouseEvent} */ e) => {
    if (/** @type {HTMLElement} */ (e.target).closest('[data-seguir]')) mostrarSiguiente()
  })
  dlg.addEventListener('cancel', (/** @type {Event} */ e) => { e.preventDefault(); mostrarSiguiente() })
}

function mostrarSiguiente() {
  const dlg = $('#festejo')
  const item = cola.shift()
  if (!item) { dlg.close(); return }
  const m = item.medalla
  dlg.replaceChildren(h('div', { class: 'festejo-caja' },
    h('span', { class: 'festejo-disco' }, icono(m.icono)),
    h('p', { class: 'festejo-arriba', text: '¡Medalla nueva!' }),
    h('h2', { attrs: { id: 'festejo-titulo' }, text: m.nombre }),
    h('p', { class: 'suave', text: m.pista }),
    m.premio ? h('div', { class: 'festejo-premio' }, dibujoPremio(m), h('span', { text: `Ganaste: ${textoPremio(m)}` })) : null,
    item.nivelNuevo ? h('p', { class: 'festejo-nivel', text: `¡Subiste al nivel ${item.nivelNuevo}!` }) : null,
    h('button', { class: 'btn grande principal', text: cola.length ? 'Ver la otra' : '¡Genial!', attrs: { type: 'button', 'data-seguir': '' } })))
  if (!dlg.open) dlg.showModal()
  const seguir = /** @type {HTMLElement|null} */ (dlg.querySelector('[data-seguir]'))
  seguir?.focus()
}

/**
 * Muestra una por una las medallas nuevas. El aviso de nivel va en la ultima.
 * @param {string[]} ids @param {number} nivelAntes @param {number} nivelDespues
 */
export function festejar(ids, nivelAntes, nivelDespues) {
  const nuevas = ids.map(medalla).filter((m) => m !== null)
  nuevas.forEach((m, i) => cola.push({ medalla: m, nivelNuevo: i === nuevas.length - 1 && nivelDespues > nivelAntes ? nivelDespues : null }))
  if (!$('#festejo').open) mostrarSiguiente()
}
