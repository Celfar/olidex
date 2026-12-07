// Botones de la cabecera "Filtros" y "Sorprendeme", y la hoja de filtros (tipo, region, clase y orden).
// Los filtros viven en app.filtro; la lista los aplica (lista.js). Aca solo se eligen.

import { app } from './estado-app.js'
import { REGIONES } from './config.js'
import { $, h, icono } from './dom.js'
import { colorTipo } from './lista.js'

const CLASES = [
  { id: '', texto: 'Todos' },
  { id: 'leg', texto: 'Legendarios' },
  { id: 'myth', texto: 'Singulares' },
  { id: 'baby', texto: 'Bebés' },
  { id: 'mega', texto: 'Con megaevolución' },
]
const ORDENES = [
  { id: 'id', texto: 'Por número' },
  { id: 'nombre', texto: 'De la A a la Z' },
  { id: 'fuerza', texto: 'Los más fuertes primero' },
]

let marcar = () => {}
/** Actualiza el numerito del boton Filtros (cuando otro saca los filtros). */
export const marcarFiltros = () => marcar()

/** Cuantos filtros hay puestos (el orden no cuenta). */
export function filtrosPuestos() {
  const f = app.filtro
  return f.tipos.size + (f.gen ? 1 : 0) + (f.categoria ? 1 : 0)
}

/**
 * @param {() => void} redibujar vuelve a dibujar la lista con los filtros nuevos
 * @param {(sp: any) => void} abrir abre la ficha de un Pokemon
 */
export function armarFiltros(redibujar, abrir) {
  const botonFiltros = h('button', { class: 'btn chico btn-filtros con-icono', attrs: { type: 'button', 'aria-haspopup': 'dialog' } },
    icono('filtros'), h('span', { class: 'btn-texto', text: 'Filtros' }), h('span', { class: 'insignia', attrs: { hidden: true } }))
  const botonSorpresa = h('button', { class: 'btn chico con-icono', attrs: { type: 'button', 'aria-label': 'Sorprendeme: un Pokémon al azar' } },
    icono('dado'), h('span', { class: 'btn-texto', text: 'Sorprendeme' }))
  $('#acciones').prepend(botonFiltros, botonSorpresa)

  const dlg = $('#filtros')
  const marcarBoton = () => {
    const n = filtrosPuestos()
    const insignia = botonFiltros.querySelector('.insignia')
    insignia.hidden = !n
    insignia.textContent = String(n)
    botonFiltros.setAttribute('aria-label', n ? `Filtros, ${n} puestos` : 'Filtros')
  }

  marcar = () => marcarBoton()

  const aplicar = () => {
    redibujar()
    marcarBoton()
    dibujarHoja()
  }

  /** Grupo de botones que se prenden y apagan. @param {string} titulo @param {Node[]} botones */
  const grupo = (titulo, botones) => h('fieldset', { class: 'grupo-filtro' }, h('legend', { text: titulo }), h('div', { class: 'chips' }, ...botones))
  /** @param {string} texto @param {boolean} puesto @param {Record<string,string>} datos @param {Record<string,string>} [vars] */
  const chip = (texto, puesto, datos, vars) => h('button', {
    class: `chip${vars ? ' chip-tipo' : ''}`, text: texto, vars,
    attrs: { type: 'button', 'aria-pressed': String(puesto), ...datos },
  })

  function dibujarHoja() {
    if (!dlg.open) return
    const f = app.filtro
    const tipos = app.datos.types.map((t) => chip(t.name, f.tipos.has(t.id), { 'data-tipo': String(t.id) }, { '--c': colorTipo(t.id) }))
    const regiones = [chip('Todas', !f.gen, { 'data-gen': '0' }),
      ...app.datos.gens.map((g) => chip(REGIONES[g.id] ?? g.name, f.gen === g.id, { 'data-gen': String(g.id) }))]
    const clases = CLASES.map((c) => chip(c.texto, f.categoria === c.id, { 'data-clase': c.id }))
    const ordenes = ORDENES.map((o) => chip(o.texto, f.orden === o.id, { 'data-orden': o.id }))
    const cuantos = app.vista.length
    dlg.replaceChildren(h('div', { class: 'hoja-filtros' },
      h('div', { class: 'editor-barra' },
        h('h2', { attrs: { id: 'filtros-titulo' }, text: 'Filtros' }),
        h('button', { class: 'btn-icono', attrs: { type: 'button', 'aria-label': 'Cerrar', 'data-cerrar': '' } }, icono('cerrar'))),
      grupo('Tipo', tipos),
      grupo('Región', regiones),
      grupo('Clase', clases),
      grupo('Orden', ordenes),
      h('div', { class: 'botonera' },
        filtrosPuestos() ? h('button', { class: 'btn peligro-suave', text: 'Sacar los filtros', attrs: { type: 'button', 'data-limpiar': '' } }) : null,
        h('button', { class: 'btn grande principal', attrs: { type: 'button', 'data-cerrar': '' },
          text: cuantos ? `Ver ${cuantos === 1 ? 'el Pokémon' : `los ${cuantos} Pokémon`}` : 'No hay ninguno así' }))))
  }

  botonFiltros.addEventListener('click', () => {
    dlg.showModal()
    dibujarHoja()
  })

  dlg.addEventListener('click', (/** @type {MouseEvent} */ e) => {
    const t = /** @type {HTMLElement} */ (e.target)
    const f = app.filtro
    const b = t.closest('button')
    if (t === dlg || b?.hasAttribute('data-cerrar')) { dlg.close(); return }
    if (!b) return
    if (b.hasAttribute('data-limpiar')) { f.tipos.clear(); f.gen = 0; f.categoria = '' }
    else if (b.dataset.tipo) {
      // Hasta dos tipos, como un Pokemon: el tercero reemplaza al primero.
      const id = Number(b.dataset.tipo)
      if (f.tipos.has(id)) f.tipos.delete(id)
      else { if (f.tipos.size >= 2) f.tipos.delete(f.tipos.values().next().value); f.tipos.add(id) }
    } else if (b.dataset.gen != null) f.gen = Number(b.dataset.gen)
    else if (b.dataset.clase != null) f.categoria = b.dataset.clase
    else if (b.dataset.orden) f.orden = b.dataset.orden
    else return
    // La hoja se rearma entera: el foco vuelve al mismo boton (o al de ver la lista si se sacaron los filtros).
    const d = b.dataset
    const clave = d.tipo ? `[data-tipo="${d.tipo}"]` : d.gen != null ? `[data-gen="${d.gen}"]`
      : d.clase != null ? `[data-clase="${d.clase}"]` : d.orden ? `[data-orden="${d.orden}"]` : null
    aplicar()
    /** @type {HTMLElement|null} */ const foco = (clave && dlg.querySelector(clave)) || dlg.querySelector('.btn.principal')
    foco?.focus()
  })

  botonSorpresa.addEventListener('click', () => {
    const fuente = app.vista.length ? app.vista : app.datos.species
    abrir(fuente[Math.floor(Math.random() * fuente.length)])
  })

  marcarBoton()
}
