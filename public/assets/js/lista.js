// La lista es una pagina del album: los que el chico tiene se ven como figurita pegada, los que le faltan como
// hueco con el numero. Las tarjetas se arman una sola vez y despues solo se filtran, ordenan y marcan.

import { app, perfil } from './estado-app.js'
import { $, h, icono, sprite, numero } from './dom.js'

/** @type {Map<number, HTMLLIElement>} */
const tarjetas = new Map()

export const PESTANAS = [
  { id: 'todos', texto: 'Todos' },
  { id: 'tengo', texto: 'Los tengo' },
  { id: 'faltan', texto: 'Me faltan' },
  { id: 'fav', texto: 'Favoritos' },
]

/** @param {number} id */
export const colorTipo = (id) => `var(--${app.tipos[id].key})`

/** @param {number} id */
export function etiquetaTipo(id) {
  return h('span', { class: 'tipo', text: app.tipos[id].name, vars: { '--c': colorTipo(id) } })
}

/** @param {import('./estado-app.js').Especie} s */
function armarTarjeta(s) {
  const boton = h('button', {
    class: 'fig',
    attrs: { type: 'button', 'data-id': s.id },
    vars: { '--c1': colorTipo(s.t[0]), '--c2': colorTipo(s.t[1] ?? s.t[0]) },
  },
  h('span', { class: 'fig-num', text: numero(s.id) }),
  h('span', { class: 'fig-marcas' }, icono('corazon', 'icono marca-fav'), icono('check', 'icono marca-tengo')),
  sprite(s.id, 96),
  h('span', { class: 'fig-nombre', text: s.n }),
  h('span', { class: 'fig-tipos' }, ...s.t.map(etiquetaTipo)))
  return h('li', {}, boton)
}

/** Marca una tarjeta segun el perfil activo. @param {number} id */
export function marcarTarjeta(id) {
  const li = tarjetas.get(id)
  if (!li) return
  const p = perfil()
  const tengo = !!p?.tengo.includes(id)
  const fav = !!p?.fav.includes(id)
  const boton = li.firstElementChild
  boton.classList.toggle('tengo', tengo)
  boton.classList.toggle('fav', fav)
  const s = app.porId.get(id)
  boton.setAttribute('aria-label', `${s?.n}, número ${id}${tengo ? ', lo tenés' : ''}${fav ? ', favorito' : ''}`)
}

/**
 * Lo que muestra la lista con el filtro actual. La busqueda la decide `buscar` (la lista no sabe como se busca).
 * @param {(lista: import('./estado-app.js').Especie[], q: string) => import('./estado-app.js').Especie[]} buscar
 */
export function filtrar(buscar) {
  const f = app.filtro
  const p = perfil()
  let lista = app.datos.species.filter((s) => {
    if (f.pestana === 'tengo' && !p?.tengo.includes(s.id)) return false
    if (f.pestana === 'faltan' && p?.tengo.includes(s.id)) return false
    if (f.pestana === 'fav' && !p?.fav.includes(s.id)) return false
    if (f.gen && s.gen !== f.gen) return false
    for (const t of f.tipos) if (!s.t.includes(t)) return false
    if (f.categoria === 'leg' && !s.leg) return false
    if (f.categoria === 'myth' && !s.myth) return false
    if (f.categoria === 'baby' && !s.baby) return false
    if (f.categoria === 'mega' && !s.alt?.some((a) => a.mega)) return false
    return true
  })
  if (f.q.trim()) return buscar(lista, f.q)
  const total = (/** @type {number[]} */ v) => v.reduce((a, b) => a + b, 0)
  const ordenes = {
    id: (/** @type {any} */ a, /** @type {any} */ b) => a.id - b.id,
    nombre: (/** @type {any} */ a, /** @type {any} */ b) => a.n.localeCompare(b.n, 'es'),
    fuerza: (/** @type {any} */ a, /** @type {any} */ b) => total(b.s) - total(a.s) || a.id - b.id,
  }
  return lista.sort(ordenes[f.orden] ?? ordenes.id)
}

const MENSAJES_VACIO = {
  tengo: 'Todavía no ganaste ninguno. Jugá a "¿Quién es?": cada Pokémon que adivinás pasa a tu álbum.',
  fav: 'Todavía no tenés favoritos. Abrí un Pokémon y tocá el corazón.',
  faltan: '¡Los tenés a todos! Sos un crack.',
}

/**
 * @param {(lista: any[], q: string) => any[]} buscar
 * @param {(lista: any[], q: string) => any} [sugerir] para el "¿Quisiste decir...?" cuando no encuentra nada
 */
export function dibujarLista(buscar, sugerir) {
  if (!tarjetas.size) for (const s of app.datos.species) tarjetas.set(s.id, armarTarjeta(s))
  app.vista = filtrar(buscar)
  const fragmento = document.createDocumentFragment()
  for (const s of app.vista) {
    marcarTarjeta(s.id)
    fragmento.append(tarjetas.get(s.id))
  }
  $('#album').replaceChildren(fragmento)
  const vacio = $('#estado-lista')
  if (app.vista.length) vacio.textContent = ''
  else if (app.filtro.q.trim()) {
    const f = app.filtro
    const recortada = f.pestana !== 'todos' || f.tipos.size > 0 || !!f.gen || !!f.categoria
    const enTodos = recortada ? buscar(app.datos.species, f.q) : []
    const parecido = enTodos.length ? null : sugerir?.(app.datos.species, f.q)
    const boton = (/** @type {string} */ texto, /** @type {Record<string,string>} */ datos) =>
      h('button', { class: 'btn chico', text: texto, attrs: { type: 'button', ...datos } })
    // Si esta en otra lista (Los tengo, Favoritos, con filtros), la sugerencia lleva a Todos: si no, no encontraria nada.
    const aTodos = recortada ? { 'data-en-todos': '' } : {}
    if (enTodos.length) {
      vacio.replaceChildren(`${enTodos[0].n} no está en esta lista. `, boton('Verlo en Todos', { 'data-quisiste': f.q, ...aTodos }))
    } else if (parecido) {
      vacio.replaceChildren('No encontré ese Pokémon. ',
        h('span', { class: 'quisiste' }, '¿Quisiste decir', boton(parecido.n, { 'data-quisiste': parecido.n, ...aTodos }), '?'))
    } else {
      vacio.replaceChildren('No encontré ese Pokémon. Probá escribirlo de otra forma. ', boton('Borrar lo que escribí', { 'data-quisiste': '' }))
    }
  }
  else vacio.textContent = MENSAJES_VACIO[app.filtro.pestana] ?? 'No hay Pokémon con esos filtros.'
  dibujarContador()
}

export function dibujarContador() {
  const p = perfil()
  const total = app.datos.species.length
  $('#contador').textContent = p ? `Tenés ${p.tengo.length} de ${total}` : `${total} Pokémon`
}

/** @param {() => void} alCambiarPestana */
export function armarPestanas(alCambiarPestana) {
  const cont = $('#pestanas')
  cont.replaceChildren(...PESTANAS.map((p) => h('button', {
    class: 'pestana',
    text: p.texto,
    attrs: { type: 'button', 'data-pestana': p.id, 'aria-pressed': p.id === app.filtro.pestana ? 'true' : 'false' },
  })))
  cont.addEventListener('click', (/** @type {MouseEvent} */ e) => {
    const b = /** @type {HTMLElement} */ (e.target).closest('[data-pestana]')
    if (!b) return
    app.filtro.pestana = b.getAttribute('data-pestana') ?? 'todos'
    marcarPestanas()
    alCambiarPestana()
  })
}

/** Deja prendida la pestana que dice app.filtro.pestana. */
export function marcarPestanas() {
  for (const x of $('#pestanas').children) x.setAttribute('aria-pressed', String(x.getAttribute('data-pestana') === app.filtro.pestana))
}
