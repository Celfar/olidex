// Pantalla "¿Quien sos?" y el editor de perfil (crear y editar).

import { app, cambiar, perfil } from './estado-app.js'
import { crearPerfil, editarPerfil, borrarPerfil, elegirPerfil, MAX_PERFILES, MAX_NOMBRE } from './perfiles.js'
import { COLORES, COLORES_INICIALES, AVATARES_INICIALES, MARCOS } from './config.js'
import { $, h, icono, sprite, confirmar } from './dom.js'
import { marcarCopia } from './copia-ui.js'

/**
 * Que puede elegir este perfil. Lo que se desbloquea con medallas lo suma `desbloqueados` (logros, P5).
 * @type {(p: import('./perfiles.js').Perfil|null) => {avatares:number[], colores:string[], marcos:string[]}}
 */
let opciones = () => ({ avatares: AVATARES_INICIALES, colores: COLORES_INICIALES, marcos: ['ninguno'] })
/** @param {typeof opciones} fn */
export const usarOpciones = (fn) => { opciones = fn }

const nuevoId = () => `p${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`

/** Avatar con su color y marco. @param {import('./perfiles.js').Perfil} p @param {number} tam */
export function avatar(p, tam) {
  return h('span', { class: `avatar marco-${p.marco}`, vars: { '--color': COLORES[p.color] } }, sprite(p.avatar, tam))
}

export function mostrarQuienSos() {
  const lista = $('#lista-perfiles')
  const items = app.estado.perfiles.map((p) => h('li', {}, h('button', {
    class: 'tarjeta-perfil',
    attrs: { type: 'button', 'data-perfil': p.id },
    vars: { '--color': COLORES[p.color] },
  }, avatar(p, 96), h('span', { class: 'tarjeta-perfil-nombre', text: p.nombre }), h('span', { class: 'tarjeta-perfil-dato', text: `Tiene ${p.tengo.length}` })),
  h('button', { class: 'btn-editar', attrs: { type: 'button', 'data-editar': p.id, 'aria-label': `Cambiar el perfil de ${p.nombre}` } }, icono('lapiz'))))
  if (app.estado.perfiles.length < MAX_PERFILES) {
    items.push(h('li', {}, h('button', { class: 'tarjeta-perfil nuevo', attrs: { type: 'button', 'data-crear': '' } },
      h('span', { class: 'nuevo-icono' }, icono('mas')), h('span', { class: 'tarjeta-perfil-nombre', text: app.estado.perfiles.length ? 'Otro perfil' : 'Crear mi perfil' }))))
  }
  lista.replaceChildren(...items)
  $('#quien-sos-titulo').textContent = app.estado.perfiles.length ? '¿Quién sos?' : '¡Hola! Armemos tu perfil'
  marcarCopia()
  $('#quien-sos').hidden = false
  document.body.classList.add('sin-perfil')
}

export function ocultarQuienSos() {
  $('#quien-sos').hidden = true
  document.body.classList.remove('sin-perfil')
}

export function armarQuienSos() {
  $('#lista-perfiles').addEventListener('click', (/** @type {MouseEvent} */ e) => {
    const b = /** @type {HTMLElement} */ (e.target).closest('button')
    if (!b) return
    if (b.hasAttribute('data-crear')) { abrirEditor(null); return }
    if (b.hasAttribute('data-editar')) { abrirEditor(b.getAttribute('data-editar')); return }
    cambiar(elegirPerfil(app.estado, b.getAttribute('data-perfil')), 'perfil')
  })
}

/**
 * Editor de perfil. Con `id` null crea uno nuevo.
 * @param {string|null} id
 */
export function abrirEditor(id) {
  const dlg = $('#editor')
  const existente = id ? app.estado.perfiles.find((p) => p.id === id) ?? null : null
  const disp = opciones(existente)
  const elegido = {
    avatar: existente?.avatar ?? disp.avatares[0],
    color: existente?.color ?? disp.colores[0],
    marco: existente?.marco ?? 'ninguno',
  }

  const nombre = h('input', {
    class: 'campo', attrs: { id: 'editor-nombre', type: 'text', maxlength: MAX_NOMBRE, autocomplete: 'off', value: existente?.nombre ?? '', required: true },
  })
  const listo = h('button', { class: 'btn grande principal', text: existente ? 'Guardar' : '¡Listo!', attrs: { type: 'submit' } })
  const vista = h('div', { class: 'editor-vista' })
  const pintarVista = () => {
    vista.replaceChildren(avatar({ ...(existente ?? /** @type {any} */ ({})), ...elegido, nombre: '' }, 120))
    listo.disabled = !nombre.value.trim()
  }

  /** @param {string} campo @param {Array<string|number>} valores @param {(v:any) => Node} dibujo @param {string} etiqueta */
  const selector = (campo, valores, dibujo, etiqueta) => {
    const grupo = h('div', { class: `selector selector-${campo}`, attrs: { role: 'radiogroup', 'aria-label': etiqueta } },
      ...valores.map((v) => h('button', {
        class: 'opcion', attrs: { type: 'button', role: 'radio', 'aria-checked': String(elegido[campo] === v), 'data-valor': String(v), 'aria-label': String(v) },
      }, dibujo(v))))
    grupo.addEventListener('click', (/** @type {MouseEvent} */ e) => {
      const b = /** @type {HTMLElement} */ (e.target).closest('[data-valor]')
      if (!b) return
      const crudo = b.getAttribute('data-valor')
      elegido[campo] = campo === 'avatar' ? Number(crudo) : crudo
      for (const x of grupo.children) x.setAttribute('aria-checked', String(x === b))
      pintarVista()
    })
    return grupo
  }

  const nombreAvatar = (/** @type {number} */ n) => app.porId.get(n)?.n ?? String(n)
  const avatares = selector('avatar', disp.avatares, (n) => sprite(n, 64), 'Tu Pokémon')
  for (const b of avatares.children) b.setAttribute('aria-label', nombreAvatar(Number(b.getAttribute('data-valor'))))
  const colores = selector('color', disp.colores, (c) => h('span', { class: 'muestra-color', vars: { '--color': COLORES[c] } }), 'Tu color')
  const marcos = disp.marcos.length > 1 ? selector('marco', disp.marcos.filter((m) => MARCOS.includes(m)), (m) => h('span', { class: `muestra-marco marco-${m}` }), 'Tu marco') : null

  const form = h('form', { class: 'editor', attrs: { method: 'dialog' } },
    h('div', { class: 'editor-barra' },
      h('h2', { attrs: { id: 'editor-titulo' }, text: existente ? 'Cambiar mi perfil' : 'Tu perfil' }),
      app.estado.perfiles.length || existente ? h('button', { class: 'btn-icono', attrs: { type: 'button', 'aria-label': 'Cerrar', 'data-cerrar': '' } }, icono('cerrar')) : null),
    vista,
    h('label', { class: 'etiqueta', text: '¿Cómo te llamás?', attrs: { for: 'editor-nombre' } }),
    nombre,
    h('p', { class: 'etiqueta', text: 'Elegí tu Pokémon' }), avatares,
    h('p', { class: 'etiqueta', text: 'Elegí tu color' }), colores,
    marcos ? h('p', { class: 'etiqueta', text: 'Elegí tu marco' }) : null, marcos,
    h('div', { class: 'botonera' },
      existente ? h('button', { class: 'btn peligro-suave', text: 'Borrar perfil', attrs: { type: 'button', 'data-borrar': '' } }) : null,
      listo))

  nombre.addEventListener('input', pintarVista)
  form.addEventListener('submit', (/** @type {SubmitEvent} */ e) => {
    e.preventDefault()
    if (existente) {
      cambiar(editarPerfil(app.estado, existente.id, { nombre: nombre.value, ...elegido }), 'edicion')
      dlg.close()
      return
    }
    const r = crearPerfil(app.estado, { nombre: nombre.value, avatar: elegido.avatar, color: elegido.color }, nuevoId)
    if (r.error === 'nombre') { nombre.focus(); return }
    if (r.error === 'tope') { dlg.close(); return }
    dlg.close()
    cambiar(r.estado, 'perfil')
  })
  form.addEventListener('click', async (/** @type {MouseEvent} */ e) => {
    const t = /** @type {HTMLElement} */ (e.target)
    if (t.closest('[data-cerrar]')) dlg.close()
    if (t.closest('[data-borrar]') && existente) {
      const si = await confirmar(`¿Borrar el perfil de ${existente.nombre}? Se pierde todo lo que juntó.`, 'Sí, borrar')
      if (!si) return
      dlg.close()
      cambiar(borrarPerfil(app.estado, existente.id), 'edicion')
    }
  })
  dlg.oncancel = (/** @type {Event} */ e) => { if (!app.estado.perfiles.length) e.preventDefault() }

  dlg.replaceChildren(form)
  pintarVista()
  dlg.showModal()
  if (!existente) nombre.focus()
}

/** Boton de la cabecera con el avatar del perfil activo. */
export function dibujarBotonPerfil() {
  const p = perfil()
  const b = $('#btn-perfil')
  b.replaceChildren(...(p ? [avatar(p, 48), h('span', { class: 'btn-perfil-nombre', text: p.nombre })] : []))
  b.setAttribute('aria-label', p ? `Perfil de ${p.nombre}` : 'Elegir perfil')
}
