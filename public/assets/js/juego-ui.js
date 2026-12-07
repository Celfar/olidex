// Pantalla del juego "¿Quien es?". Las rondas las arma juego.js; aca se dibuja y se anota el acierto en el
// perfil (que despues revisa las medallas como cualquier otro progreso).

import { app, cambiar, perfil } from './estado-app.js'
import { acertar } from './perfiles.js'
import { NIVELES_JUEGO, armarRonda, responder } from './juego.js'
import { $, h, icono, sprite } from './dom.js'

/** Cuantos de los ultimos que salieron no se repiten. */
const MEMORIA = 30

let nivel = 'facil'
/** @type {number[]} */
let recientes = []
let bien = 0
let jugadas = 0
/** @type {{correcta: import('./estado-app.js').Especie, opciones: import('./estado-app.js').Especie[]} | null} */
let ronda = null
let respondida = false

function nuevaRonda() {
  ronda = armarRonda(app.datos.species, nivel, Math.random, recientes, perfil()?.tengo ?? [])
  recientes = [ronda.correcta.id, ...recientes].slice(0, MEMORIA)
  respondida = false
  dibujar()
  /** @type {HTMLElement|null} */ const primera = $('#juego .opcion-juego')
  primera?.focus()
}

function dibujar() {
  if (!ronda) return
  const r = ronda
  const dlg = $('#juego')
  const niveles = NIVELES_JUEGO.map((n) => h('button', {
    class: 'chip', attrs: { type: 'button', 'aria-pressed': String(n.id === nivel), 'data-nivel': n.id, title: n.explica },
  }, n.texto))
  dlg.replaceChildren(h('div', { class: 'juego' },
    h('div', { class: 'editor-barra' },
      h('h2', { attrs: { id: 'juego-titulo' }, text: '¿Quién es?' }),
      h('button', { class: 'btn-icono', attrs: { type: 'button', 'aria-label': 'Salir del juego', 'data-cerrar': '' } }, icono('cerrar'))),
    h('div', { class: 'chips juego-niveles', attrs: { role: 'group', 'aria-label': 'Dificultad' } }, ...niveles),
    h('div', { class: `silueta${respondida ? ' revelada' : ''}`, attrs: { role: 'img', 'aria-label': respondida ? r.correcta.n : 'Silueta de un Pokémon misterioso' } },
      sprite(r.correcta.id, 240)),
    h('p', { class: 'juego-mensaje', attrs: { 'aria-live': 'polite' } }),
    h('div', { class: 'opciones-juego' }, ...r.opciones.map((o) => h('button', {
      class: 'opcion-juego', text: o.n, attrs: { type: 'button', 'data-respuesta': o.id },
    }))),
    h('div', { class: 'juego-pie' },
      h('span', { class: 'juego-cuenta', text: jugadas ? `Adivinaste ${bien} de ${jugadas}` : 'Mirá la sombra y elegí el nombre' }),
      h('button', { class: 'btn grande principal', text: 'Otro', attrs: { type: 'button', 'data-otra': '', hidden: !respondida } }))))
}

/** @param {number} id */
function contestar(id) {
  if (!ronda || respondida) return
  const { acierto, correcta } = responder(ronda, id)
  const p = perfil()
  const nuevo = acierto && !!p && !p.tengo.includes(correcta.id)
  respondida = true
  jugadas++
  if (acierto) bien++
  const dlg = $('#juego')
  for (const b of dlg.querySelectorAll('[data-respuesta]')) {
    const este = Number(b.getAttribute('data-respuesta'))
    b.disabled = true
    if (este === correcta.id) b.classList.add('bien')
    else if (este === id) b.classList.add('mal')
  }
  const silueta = dlg.querySelector('.silueta')
  silueta.classList.add('revelada')
  silueta.setAttribute('aria-label', correcta.n)
  dlg.querySelector('.juego-mensaje').textContent = !acierto ? `¡Casi! Era ${correcta.n}.`
    : nuevo ? `¡Sí! Es ${correcta.n}. ¡Ya es tuyo!` : `¡Sí! Es ${correcta.n}. Ya lo tenías.`
  dlg.querySelector('.juego-cuenta').textContent = `Adivinaste ${bien} de ${jugadas}`
  const otra = dlg.querySelector('[data-otra]')
  otra.hidden = false
  otra.focus()
  // Acertar gana el Pokemon: pasa al album (la lista y las medallas se actualizan con 'marca').
  if (acierto && p) cambiar(acertar(app.estado, p.id, correcta.id), 'marca')
}

export function abrirJuego() {
  const dlg = $('#juego')
  bien = 0
  jugadas = 0
  nuevaRonda()
  if (!dlg.open) dlg.showModal()
  /** @type {HTMLElement|null} */ const primera = dlg.querySelector('.opcion-juego')
  primera?.focus()
}

export function armarJuego() {
  const boton = h('button', { class: 'btn chico', attrs: { type: 'button', 'aria-label': 'Jugar a ¿Quién es?' } },
    icono('juego'), h('span', { class: 'btn-texto', text: '¿Quién es?' }))
  $('#acciones').prepend(boton)
  boton.addEventListener('click', abrirJuego)

  const dlg = $('#juego')
  dlg.addEventListener('click', (/** @type {MouseEvent} */ e) => {
    const b = /** @type {HTMLElement} */ (e.target).closest('button')
    if (!b) return
    if (b.hasAttribute('data-cerrar')) dlg.close()
    else if (b.hasAttribute('data-otra')) nuevaRonda()
    else if (b.dataset.nivel && b.dataset.nivel !== nivel) { nivel = b.dataset.nivel; nuevaRonda() }
    else if (b.dataset.respuesta) contestar(Number(b.dataset.respuesta))
  })
}
