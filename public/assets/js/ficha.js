// Ficha de un Pokemon. Se arma una vez y se rellena cada vez que se abre. La direccion (#p25 o #p6-10034)
// dice que ficha esta abierta, asi el boton Atras de la tablet la cierra.

import { app, cambiar, perfil } from './estado-app.js'
import { alternar, anotar } from './perfiles.js'
import { $, h, icono, sprite, numero, avisar } from './dom.js'
import { etiquetaTipo, colorTipo, marcarTarjeta, dibujarContador } from './lista.js'
import { leGanaA, cuidadoCon, aguanta, fuerzas } from './tipos.js'
import { abrirJuego } from './juego-ui.js'

const SPR = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon'
const GRITO = 'https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon'
const NOMBRES_STATS = ['Vida', 'Ataque', 'Defensa', 'Ataque especial', 'Defensa especial', 'Velocidad']
const LATERAL = '(orientation: landscape) and (min-width: 900px)'

/** @type {{sp: import('./estado-app.js').Especie, forma: any, variocolor: boolean} | null} */
let actual = null
/** @type {Record<string, any>} */
const el = {}

const datosDe = () => actual?.forma ?? actual?.sp
const idImagen = () => (actual?.forma ? actual.forma.id : actual?.sp.id)

export function armarFicha() {
  const dlg = $('#ficha')
  el.nombre = h('h2', { attrs: { id: 'ficha-nombre' } })
  el.num = h('p', { class: 'ficha-num' })
  el.especie = h('p', { class: 'ficha-especie' })
  el.tipos = h('div', { class: 'ficha-tipos' })
  el.imagen = h('div', { class: 'ficha-imagen' })
  el.art = h('img', { class: 'ficha-art', attrs: { alt: '', width: 300, height: 300, decoding: 'async', hidden: true } })
  el.variocolor = h('button', { class: 'btn chico claro', attrs: { type: 'button', 'aria-pressed': 'false' } }, icono('brillo'), 'Variocolor')
  el.grito = h('button', { class: 'btn chico claro', attrs: { type: 'button' } }, icono('sonido'), 'Grito')
  el.leer = h('button', { class: 'btn chico claro', attrs: { type: 'button', 'aria-pressed': 'false', hidden: !('speechSynthesis' in window) } }, icono('leer'), 'Leer')
  // "Lo tengo" ya no se marca a mano: se gana adivinandolo en "¿Quién es?".
  el.tengo = h('div', { class: 'lo-tengo-caja', attrs: { 'aria-live': 'polite' } })
  el.fav = h('button', { class: 'btn-fav', attrs: { type: 'button', 'aria-pressed': 'false', 'aria-label': 'Favorito' } }, icono('corazon'))
  el.formas = h('div', { class: 'formas', attrs: { role: 'group', 'aria-label': 'Formas' } })
  el.descripcion = h('p', { class: 'descripcion' })
  el.datos = h('div', { class: 'datos' })
  el.habilidades = h('div', { class: 'habilidades' })
  el.stats = h('div', { class: 'stats' })
  el.danio = h('div', { class: 'danio' })
  el.evo = h('div', { class: 'evo' })
  el.cabeza = h('div', { class: 'ficha-cabeza' },
    h('div', { class: 'ficha-titulo' }, el.num, el.nombre, el.especie, el.tipos),
    el.imagen,
    h('div', { class: 'ficha-botones-imagen' }, el.variocolor, el.grito, el.leer))
  el.anterior = h('button', { class: 'btn-icono', attrs: { type: 'button', 'aria-label': 'Anterior' } }, icono('izquierda'))
  el.siguiente = h('button', { class: 'btn-icono', attrs: { type: 'button', 'aria-label': 'Siguiente' } }, icono('derecha'))
  const cerrar = h('button', { class: 'btn-icono', attrs: { type: 'button', 'aria-label': 'Cerrar y volver a la lista' } }, icono('cerrar'))

  const seccion = (/** @type {string} */ titulo, /** @type {Node} */ cuerpo) => h('section', { class: 'ficha-seccion' }, h('h3', { text: titulo }), cuerpo)
  el.hoja = h('div', { class: 'ficha-hoja' },
    h('div', { class: 'ficha-barra' }, cerrar, h('span', { class: 'separador' }), el.anterior, el.siguiente),
    el.cabeza,
    h('div', { class: 'ficha-acciones' }, el.tengo, el.fav),
    el.formas,
    h('div', { class: 'ficha-cuerpo' },
      seccion('Qué dice la Pokédex', el.descripcion),
      el.datos,
      seccion('Evoluciones', el.evo),
      seccion('En una pelea', el.danio),
      seccion('Qué tan fuerte es', el.stats),
      seccion('Habilidades', el.habilidades)))
  dlg.replaceChildren(el.hoja)

  cerrar.addEventListener('click', cerrarFicha)
  dlg.addEventListener('cancel', (/** @type {Event} */ e) => { e.preventDefault(); cerrarFicha() })
  dlg.addEventListener('click', (/** @type {MouseEvent} */ e) => { if (e.target === dlg) cerrarFicha() })
  dlg.addEventListener('close', () => {
    // El evento llega despues: si en el medio se abrio otra ficha (tocar otra tarjeta enseguida), no se limpia.
    if (dlg.open) return
    actual = null
    callarse()
    document.body.classList.remove('ficha-lateral')
  })
  el.anterior.addEventListener('click', () => pasar(-1))
  el.siguiente.addEventListener('click', () => pasar(1))
  el.variocolor.addEventListener('click', () => {
    if (!actual) return
    actual.variocolor = !actual.variocolor
    el.variocolor.setAttribute('aria-pressed', String(actual.variocolor))
    ponerImagen()
  })
  el.grito.addEventListener('click', escucharGrito)
  el.leer.addEventListener('click', leerEnVozAlta)
  armarDeslizar(el.cabeza)
  el.tengo.addEventListener('click', (/** @type {MouseEvent} */ e) => {
    if (/** @type {HTMLElement} */ (e.target).closest('[data-jugar]')) abrirJuego()
  })
  el.fav.addEventListener('click', () => marcar('fav'))
  el.formas.addEventListener('click', (/** @type {MouseEvent} */ e) => {
    const b = /** @type {HTMLElement} */ (e.target).closest('[data-forma]')
    if (!b || !actual) return
    const id = Number(b.getAttribute('data-forma'))
    ir(actual.sp, id ? actual.sp.alt?.find((a) => a.id === id) : null)
  })
  el.evo.addEventListener('click', (/** @type {MouseEvent} */ e) => {
    const b = /** @type {HTMLElement} */ (e.target).closest('[data-id]')
    const sp = b && app.porId.get(Number(b.getAttribute('data-id')))
    if (sp && sp !== actual?.sp) ir(sp)
  })
  document.addEventListener('keydown', (e) => {
    if (!dlg.open) return
    // Mientras escribe en el buscador (ficha al costado), las flechas mueven el cursor, no cambian de Pokemon.
    const t = /** @type {HTMLElement} */ (e.target)
    if (t.closest?.('input, textarea, select, [contenteditable="true"]')) return
    // Al costado de la lista (tablet acostada) la ficha no es modal y Escape no la cierra sola.
    if (e.key === 'Escape' && !dlg.matches(':modal')) { e.preventDefault(); cerrarFicha() }
    if (e.key === 'ArrowLeft') { e.preventDefault(); pasar(-1) }
    if (e.key === 'ArrowRight') { e.preventDefault(); pasar(1) }
  })
  window.addEventListener('hashchange', seguirDireccion)
}

/** Abre la ficha que dice la direccion, o la cierra si no dice ninguna. */
export function seguirDireccion() {
  const m = location.hash.match(/^#p(\d+)(?:-(\d+))?$/)
  const sp = m && app.porId.get(Number(m[1]))
  if (sp && perfil()) {
    const forma = m[2] ? sp.alt?.find((a) => a.id === Number(m[2])) ?? null : null
    mostrar(sp, forma)
  } else if ($('#ficha').open) {
    $('#ficha').close()
  }
}

/**
 * Abre una ficha. Desde la lista agrega una entrada al historial (asi Atras la cierra); al pasar de una a otra
 * la reemplaza.
 * @param {import('./estado-app.js').Especie} sp @param {any} [forma] @param {boolean} [nueva]
 */
export function ir(sp, forma = null, nueva = false) {
  const destino = `#p${sp.id}${forma ? '-' + forma.id : ''}`
  try {
    if (nueva) history.pushState({ olidex: 1 }, '', destino)
    else history.replaceState(history.state, '', destino)
  } catch { /* sin historial: se muestra igual */ }
  seguirDireccion()
}

export function cerrarFicha() {
  if (history.state?.olidex) history.back()
  else {
    try { history.replaceState(null, '', location.pathname + location.search) } catch { /* nada */ }
    $('#ficha').close()
  }
}

/** @param {number} paso */
function pasar(paso) {
  if (!actual) return
  const lista = app.vista.some((s) => s.id === actual?.sp.id) ? app.vista : app.datos.species
  const i = lista.findIndex((s) => s.id === actual?.sp.id) + paso
  if (lista[i]) ir(lista[i])
}

/** @param {'fav'} lista */
function marcar(lista) {
  const p = perfil()
  if (!p || !actual) return
  const id = actual.sp.id
  cambiar(alternar(app.estado, p.id, lista, id), 'marca')
  marcarTarjeta(id)
  dibujarContador()
  pintarMarcas()
}

/** Despues de ganar un Pokemon en el juego, la ficha abierta muestra que ya es suyo. */
export function refrescarFicha() {
  if ($('#ficha').open) pintarMarcas()
}

function pintarMarcas() {
  const p = perfil()
  if (!actual || !p) return
  const tengo = p.tengo.includes(actual.sp.id)
  const fav = p.fav.includes(actual.sp.id)
  if (tengo) el.tengo.replaceChildren(h('p', { class: 'lo-tengo ya' }, icono('check'), '¡Ya es tuyo!'))
  else {
    el.tengo.replaceChildren(
      h('button', { class: 'btn grande principal lo-tengo', attrs: { type: 'button', 'data-jugar': '' } }, icono('juego'), 'Ganalo jugando'),
      h('p', { class: 'lo-tengo-pista', text: 'Cada Pokémon que adivinás en "¿Quién es?" pasa a tu álbum.' }))
  }
  el.fav.setAttribute('aria-pressed', String(fav))
  el.fav.setAttribute('aria-label', fav ? 'Sacar de favoritos' : 'Agregar a favoritos')
}

/** @param {import('./estado-app.js').Especie} sp @param {any} forma */
function mostrar(sp, forma) {
  const dlg = $('#ficha')
  const misma = actual?.sp === sp
  actual = { sp, forma, variocolor: misma ? actual?.variocolor ?? false : false }
  const d = datosDe()

  el.cabeza.style.setProperty('--c1', colorTipo(d.t[0]))
  el.cabeza.style.setProperty('--c2', colorTipo(d.t[1] ?? d.t[0]))
  el.num.textContent = numero(sp.id)
  el.nombre.textContent = forma ? forma.n : sp.n
  const etiquetas = [sp.leg && 'Legendario', sp.myth && 'Singular', sp.baby && 'Bebé'].filter(Boolean)
  el.especie.textContent = [sp.g, ...etiquetas].filter(Boolean).join(' · ')
  el.tipos.replaceChildren(...d.t.map(etiquetaTipo))
  el.variocolor.setAttribute('aria-pressed', String(actual.variocolor))
  ponerImagen()
  pintarMarcas()

  el.formas.hidden = !sp.alt
  el.formas.replaceChildren(...(sp.alt ? [{ id: 0, n: 'Normal' }, ...sp.alt] : []).map((f) => h('button', {
    class: 'forma', text: f.n,
    attrs: { type: 'button', 'data-forma': f.id, 'aria-pressed': String(forma ? f.id === forma.id : f.id === 0) },
  })))

  el.descripcion.textContent = sp.f
  const gen = app.datos.gens.find((g) => g.id === sp.gen)
  el.datos.replaceChildren(
    dato(`${(d.h / 10).toLocaleString('es')} m`, 'Mide'),
    dato(`${(d.w / 10).toLocaleString('es')} kg`, 'Pesa'),
    dato(gen ? gen.name.replace('Generación ', 'Gen. ') : String(sp.gen), 'Generación'))
  el.habilidades.replaceChildren(...d.a.map(([nombre, oculta]) => h('span', { class: 'habilidad', text: nombre }, oculta ? h('small', { text: ' (secreta)' }) : null)))
  dibujarStats(d.s)
  dibujarDanio(d.t)
  dibujarEvo(sp)

  const lista = app.vista.some((s) => s.id === sp.id) ? app.vista : app.datos.species
  const i = lista.findIndex((s) => s.id === sp.id)
  el.anterior.disabled = i <= 0
  el.siguiente.disabled = i >= lista.length - 1

  const p = perfil()
  if (p) cambiar(anotar(app.estado, p.id, 'vistos', sp.id), 'progreso')
  callarse()
  if (!dlg.open) {
    // Con la tablet acostada la ficha va al costado y la lista sigue a mano; parada, ocupa la pantalla.
    if (matchMedia(LATERAL).matches) { document.body.classList.add('ficha-lateral'); dlg.show() } else dlg.showModal()
  }
  el.hoja.scrollTop = 0
}

/** @param {string} valor @param {string} etiqueta */
const dato = (valor, etiqueta) => h('div', { class: 'dato' }, h('b', { text: valor }), h('span', { text: etiqueta }))

function ponerImagen() {
  // Primero el sprite local, que siempre esta. Si hay red y llega la ilustracion oficial, la reemplaza.
  if (!actual) return
  const id = idImagen()
  const variocolor = actual.variocolor
  el.art.hidden = true
  el.art.onload = el.art.onerror = null
  const local = sprite(id, 240, variocolor, 'ficha-spr')
  el.imagen.replaceChildren(local, el.art)
  if (!navigator.onLine) return
  el.art.onload = () => {
    if (!actual || idImagen() !== id || actual.variocolor !== variocolor) return
    el.art.hidden = false
    local.hidden = true
  }
  el.art.src = `${SPR}/other/official-artwork/${variocolor ? 'shiny/' : ''}${id}.png`
}

function escucharGrito() {
  if (!actual) return
  const sp = actual.sp
  const audio = new Audio(`${GRITO}/latest/${idImagen()}.ogg`)
  audio.volume = 0.6
  const anotarGrito = () => {
    const p = perfil()
    if (p) cambiar(anotar(app.estado, p.id, 'gritos', sp.id), 'progreso')
  }
  audio.play().then(anotarGrito).catch(() => {
    const viejo = new Audio(`${GRITO}/legacy/${sp.id}.ogg`)
    viejo.volume = 0.6
    viejo.play().then(anotarGrito).catch(() => avisar(navigator.onLine ? 'Este grito no suena en esta tablet.' : 'Para escuchar el grito hace falta internet.'))
  })
}

/** @param {number[]} valores */
function dibujarStats(valores) {
  const resumen = fuerzas(valores).map(({ nombre, puntos }) => h('div', { class: 'fuerza', attrs: { role: 'img', 'aria-label': `${nombre}: ${puntos} de 5` } },
    h('span', { class: 'fuerza-nombre', text: nombre }),
    h('span', { class: 'puntitos', attrs: { 'aria-hidden': 'true' } }, ...[1, 2, 3, 4, 5].map((n) => h('i', { class: n <= puntos ? 'lleno' : '' })))))
  const numeros = h('details', { class: 'numeros' }, h('summary', { text: 'Ver los números' }), h('div', { class: 'stats' }, ...valores.map((v, i) => h('div', { class: 'stat' },
    h('span', { class: 'stat-nombre', text: NOMBRES_STATS[i] }),
    h('span', { class: 'stat-valor', text: String(v) }),
    h('span', { class: 'stat-barra' }, h('i', { vars: { '--p': `${Math.min(100, v / 2)}%` } }))))))
  el.stats.replaceChildren(...resumen, numeros)
}

/** @param {number[]} tipos */
function dibujarDanio(tipos) {
  const eff = app.datos.eff
  /** @param {string} titulo @param {string} explica @param {Node[]} chips @param {string} vacio */
  const fila = (titulo, explica, chips, vacio) => h('div', { class: 'danio-fila' },
    h('span', { class: 'danio-texto', text: titulo }),
    h('span', { class: 'danio-explica', text: explica }),
    h('div', { class: 'fila-tipos' }, ...(chips.length ? chips : [h('span', { class: 'suave', text: vacio })])))
  /** @param {number} tipo @param {string} [nota] */
  const conNota = (tipo, nota) => (nota ? h('span', { class: 'tipo-nota' }, etiquetaTipo(tipo), h('small', { text: nota })) : etiquetaTipo(tipo))
  el.danio.replaceChildren(
    fila('Le gana a', 'Sus ataques les hacen mucho daño a estos tipos.', leGanaA(eff, tipos).map((t) => etiquetaTipo(t)), 'Ningún tipo en especial.'),
    fila('¡Cuidado con!', 'Estos ataques le hacen mucho daño.', cuidadoCon(eff, tipos).map((x) => conNota(x.tipo, x.veces >= 4 ? '¡el doble!' : '')), 'Nada le hace mucho daño.'),
    fila('Aguanta', 'Estos ataques le hacen poco daño.', aguanta(eff, tipos).map((x) => conNota(x.tipo, x.veces === 0 ? 'no le hace nada' : '')), 'Ninguno en especial.'))
}

// ---------- Leer en voz alta ----------

function callarse() {
  if ('speechSynthesis' in window) speechSynthesis.cancel()
  el.leer?.setAttribute('aria-pressed', 'false')
}

/** Lee el nombre, la especie, los tipos y lo que dice la Pokedex, con una voz en castellano si la tablet tiene. */
function leerEnVozAlta() {
  if (!actual || !('speechSynthesis' in window)) return
  if (speechSynthesis.speaking) { callarse(); return }
  const d = datosDe()
  const tipos = d.t.map((/** @type {number} */ t) => app.tipos[t].name).join(' y ')
  const texto = `${el.nombre.textContent}. ${actual.sp.g ?? ''}. Tipo ${tipos}. ${actual.sp.f ?? ''}`
  const habla = new SpeechSynthesisUtterance(texto)
  const voces = speechSynthesis.getVoices()
  const voz = voces.find((v) => v.lang === 'es-AR') ?? voces.find((v) => v.lang.startsWith('es-4')) ?? voces.find((v) => v.lang.startsWith('es'))
  if (voz) habla.voice = voz
  habla.lang = voz?.lang ?? 'es-AR'
  habla.rate = 0.95
  habla.onend = habla.onerror = () => el.leer.setAttribute('aria-pressed', 'false')
  el.leer.setAttribute('aria-pressed', 'true')
  speechSynthesis.speak(habla)
}

// ---------- Deslizar para pasar ----------

/** Deslizar el dedo de costado sobre la cabeza de la ficha pasa al anterior o al siguiente. @param {HTMLElement} zona */
function armarDeslizar(zona) {
  /** @type {{x:number, y:number}|null} */
  let inicio = null
  zona.addEventListener('pointerdown', (/** @type {PointerEvent} */ e) => { if (e.isPrimary) inicio = { x: e.clientX, y: e.clientY } })
  zona.addEventListener('pointercancel', () => { inicio = null })
  zona.addEventListener('pointerup', (/** @type {PointerEvent} */ e) => {
    if (!inicio) return
    const dx = e.clientX - inicio.x
    const dy = e.clientY - inicio.y
    inicio = null
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) pasar(dx < 0 ? 1 : -1)
  })
}

/** @param {import('./estado-app.js').Especie} sp */
function dibujarEvo(sp) {
  const cadena = app.datos.species.filter((s) => s.c === sp.c)
  if (cadena.length === 1) {
    el.evo.replaceChildren(h('p', { class: 'suave', text: 'Este Pokémon no evoluciona.' }))
    return
  }
  const ids = new Set(cadena.map((s) => s.id))
  const raiz = cadena.find((s) => !s.from || !ids.has(s.from)) ?? sp
  const hijos = (/** @type {number} */ id) => cadena.filter((s) => s.from === id)
  const etapas = []
  let nivel = [raiz]
  while (nivel.length) {
    etapas.push(nivel)
    nivel = nivel.flatMap((s) => hijos(s.id))
  }
  const partes = []
  etapas.forEach((etapa, i) => {
    if (i) partes.push(h('span', { class: 'evo-flecha', attrs: { 'aria-hidden': 'true' } }, icono('derecha')))
    partes.push(h('div', { class: 'evo-etapa' }, ...etapa.map((s) => h('button', {
      class: `evo-poke${s.id === sp.id ? ' actual' : ''}`,
      attrs: { type: 'button', 'data-id': s.id },
    }, sprite(s.id, 80), h('span', { class: 'evo-nombre', text: s.n }), s.how && s !== raiz ? h('span', { class: 'evo-como', text: s.how }) : null))))
  })
  el.evo.replaceChildren(...partes)
}
