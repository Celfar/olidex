// Ayudas para armar la pantalla sin HTML en texto: todo lo que viene de datos entra como textContent, y lo que
// cambia por Pokemon (colores, posicion del sprite) va por element.style, que la CSP `style-src 'self'` permite.

import { posicion, rutaHoja } from './sprites.js'

/** @param {string} sel @param {ParentNode} [raiz] @returns {any} */
export const $ = (sel, raiz = document) => raiz.querySelector(sel)

/**
 * Crea un elemento. `props`: class, text, attrs (atributos), vars (propiedades CSS), on (eventos).
 * Los hijos pueden ser nodos, textos o null (se saltean).
 * @param {string} tag
 * @param {{class?:string, text?:string, attrs?:Record<string,string|number|boolean>, vars?:Record<string,string|number>, on?:Record<string,(e:any)=>void>}} [props]
 * @param {...(Node|string|null|undefined|false)} hijos
 * @returns {any}
 */
export function h(tag, props = {}, ...hijos) {
  const el = document.createElement(tag)
  if (props.class) el.className = props.class
  if (props.text != null) el.textContent = props.text
  for (const [k, v] of Object.entries(props.attrs ?? {})) {
    if (v === false || v == null) continue
    el.setAttribute(k, v === true ? '' : String(v))
  }
  for (const [k, v] of Object.entries(props.vars ?? {})) el.style.setProperty(k, String(v))
  for (const [k, fn] of Object.entries(props.on ?? {})) el.addEventListener(k, fn)
  for (const hijo of hijos) if (hijo != null && hijo !== false) el.append(hijo)
  return el
}

// Iconos propios en SVG con currentColor (nada de caracteres que en iPad salen como emoji).
const TRAZOS = {
  corazon: '<path d="M12 21s-7.5-4.6-9.5-9.3C1.1 8.4 3 5 6.4 5c2 0 3.6 1.2 4.4 2.6h2.4C14 6.2 15.6 5 17.6 5 21 5 22.9 8.4 21.5 11.7 19.5 16.4 12 21 12 21z"/>',
  check: '<path d="M4 12.5 9.5 18 20 6.5" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>',
  lupa: '<path d="M10 3a7 7 0 1 0 4.4 12.4l5.1 5.1 1.6-1.6-5.1-5.1A7 7 0 0 0 10 3Zm0 2.4a4.6 4.6 0 1 1 0 9.2 4.6 4.6 0 0 1 0-9.2Z"/>',
  cerrar: '<path d="M6 6l12 12M18 6 6 18" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"/>',
  atras: '<path d="M15 5 8 12l7 7" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>',
  izquierda: '<path d="M15 5 8 12l7 7" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>',
  derecha: '<path d="m9 5 7 7-7 7" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>',
  sonido: '<path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  leer: '<path d="M4 5h6a3 3 0 0 1 2 1 3 3 0 0 1 2-1h6v13h-6a2 2 0 0 0-2 1 2 2 0 0 0-2-1H4z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M12 6v13" stroke="currentColor" stroke-width="2"/>',
  brillo: '<path d="M12 2l2.2 6.3L20.5 10l-6.3 2.2L12 18.5l-2.2-6.3L3.5 10l6.3-1.7z"/><path d="M19 15l.9 2.1 2.1.9-2.1.9L19 21l-.9-2.1-2.1-.9 2.1-.9z"/>',
  filtros: '<path d="M4 6h16M7 12h10M10 18h4" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>',
  dado: '<rect x="3.5" y="3.5" width="17" height="17" rx="4" fill="none" stroke="currentColor" stroke-width="2.2"/><circle cx="8.5" cy="8.5" r="1.6"/><circle cx="15.5" cy="15.5" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="15.5" cy="8.5" r="1.6"/><circle cx="8.5" cy="15.5" r="1.6"/>',
  juego: '<path d="M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Z" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M9.5 9.5a2.6 2.6 0 1 1 3.6 2.4c-.7.3-1.1.9-1.1 1.6v.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><circle cx="12" cy="17" r="1.3"/>',
  medalla: '<path d="M8 2h8l-2 6h-4z"/><circle cx="12" cy="15" r="6.5" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="m12 11.6 1 2.1 2.3.3-1.7 1.6.4 2.3-2-1.1-2 1.1.4-2.3-1.7-1.6 2.3-.3z"/>',
  mas: '<path d="M12 5v14M5 12h14" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"/>',
  lapiz: '<path d="M4 20h4L19 9l-4-4L4 16z" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/>',
  instalar: '<path d="M12 3v11m0 0-4-4m4 4 4-4M5 17v3h14v-3" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>',
  info: '<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M12 11v6" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><circle cx="12" cy="7.5" r="1.4"/>',
}

/**
 * @param {keyof typeof TRAZOS} nombre
 * @param {string} [clase]
 * @returns {SVGElement}
 */
export function icono(nombre, clase = 'icono') {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  svg.setAttribute('viewBox', '0 0 24 24')
  svg.setAttribute('aria-hidden', 'true')
  svg.setAttribute('fill', 'currentColor')
  svg.setAttribute('class', clase)
  svg.innerHTML = TRAZOS[nombre] // texto fijo de este archivo, nunca datos
  return svg
}

/** @type {Map<number, number>} */
let indiceSprites = new Map()
/** @param {Map<number, number>} indice */
export const usarIndiceDeSprites = (indice) => { indiceSprites = indice }

/**
 * Sprite local de una especie o forma.
 * @param {number} id @param {number} tam @param {boolean} [variocolor] @param {string} [clase]
 */
export function sprite(id, tam, variocolor = false, clase = '') {
  const p = posicion(indiceSprites.get(id) ?? 0)
  return h('span', {
    class: `spr ${clase}`.trim(),
    attrs: { 'aria-hidden': 'true' },
    vars: { '--sz': `${tam}px`, '--x': p.x, '--y': p.y, 'background-image': `url(${rutaHoja(p.hoja, variocolor)})` },
  })
}

/** Numero con cuatro cifras, como en el album. */
export const numero = (/** @type {number} */ n) => '#' + String(n).padStart(4, '0')

let timerAviso
/** Cartel corto abajo de la pantalla. @param {string} texto @param {number} [ms] */
export function avisar(texto, ms = 3000) {
  const el = $('#aviso')
  // La region queda siempre en la pagina (vacia no se ve): asi los lectores de pantalla anuncian cada aviso.
  el.textContent = texto
  clearTimeout(timerAviso)
  timerAviso = setTimeout(() => { el.textContent = '' }, ms)
}

/**
 * Pregunta si o no con un dialogo propio. Resuelve en el clic (no en el evento close, que falla con un
 * dialogo modal encima de otro: leccion foco-y-dialogos-en-la-gestion).
 * @param {string} pregunta @param {string} textoSi @returns {Promise<boolean>}
 */
export function confirmar(pregunta, textoSi) {
  return new Promise((resolver) => {
    const dlg = $('#confirmar')
    $('#confirmar-texto', dlg).textContent = pregunta
    const si = $('#confirmar-si', dlg)
    const no = $('#confirmar-no', dlg)
    si.textContent = textoSi
    const terminar = (/** @type {boolean} */ r) => {
      si.onclick = no.onclick = dlg.oncancel = null
      dlg.close()
      resolver(r)
    }
    si.onclick = () => terminar(true)
    no.onclick = () => terminar(false)
    dlg.oncancel = (/** @type {Event} */ e) => { e.preventDefault(); terminar(false) }
    dlg.showModal()
    no.focus()
  })
}
