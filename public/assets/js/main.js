// Arranque: carga los datos y el progreso, arma las pantallas y las conecta. No tiene logica propia.

import { app, alCambiar, cambiar, perfil } from './estado-app.js'
import { cargar, pedirPersistencia } from './almacen.js'
import { indiceDeSprites } from './sprites.js'
import { $, usarIndiceDeSprites } from './dom.js'
import { dibujarLista, armarPestanas, marcarPestanas } from './lista.js'
import { buscar, sugerir } from './buscar.js'
import { armarFiltros, marcarFiltros } from './filtros.js'
import { armarJuego } from './juego-ui.js'
import { armarCopia } from './copia-ui.js'
import { armarInstalar } from './instalar-ui.js'
import { armarFicha, ir, seguirDireccion, refrescarFicha } from './ficha.js'
import { armarQuienSos, mostrarQuienSos, ocultarQuienSos, dibujarBotonPerfil, usarOpciones } from './perfiles-ui.js'
import { armarMiPerfil, abrirMiPerfil, refrescarMiPerfil, cerrarMiPerfil, festejar } from './mi-perfil.js'
import { medallasNuevas, puntos, nivel, desbloqueados } from './logros.js'
import { ganarMedallas } from './perfiles.js'

const redibujar = () => dibujarLista(buscar, sugerir)

async function iniciar() {
  try {
    const r = await fetch('/data/pokedex.json')
    app.datos = await r.json()
  } catch {
    $('#estado-lista').textContent = 'No se pudo abrir el álbum. Cerrá la app y volvé a abrirla.'
    return
  }
  app.porId = new Map(app.datos.species.map((s) => [s.id, s]))
  app.tipos = Object.fromEntries(app.datos.types.map((t) => [t.id, t]))
  usarIndiceDeSprites(indiceDeSprites(app.datos.species))
  app.estado = cargar()

  armarPestanas(redibujar)
  armarFicha()
  armarQuienSos()
  armarMiPerfil()
  usarOpciones(desbloqueados)
  armarBuscador()
  armarFiltros(redibujar, (sp) => ir(sp, null, true))
  armarJuego()
  armarCopia()
  armarInstalar()

  $('#album').addEventListener('click', (/** @type {MouseEvent} */ e) => {
    const b = /** @type {HTMLElement} */ (e.target).closest('.fig')
    const sp = b && app.porId.get(Number(b.getAttribute('data-id')))
    // Si la ficha ya esta abierta al costado, cambia de Pokemon sin sumar otra entrada al historial.
    if (sp) ir(sp, null, !$('#ficha').open)
  })
  $('#btn-perfil').addEventListener('click', abrirMiPerfil)

  alCambiar((motivo) => {
    if (motivo === 'perfil') { mostrarSegunPerfil(); revisarMedallas() }
    if (motivo === 'edicion') {
      dibujarBotonPerfil()
      // Si se edito desde "Quien sos" (o se borro el que jugaba), se queda ahi para elegir; si no, vuelve a Mi perfil.
      if (!app.estado.activo || !$('#quien-sos').hidden) { cerrarMiPerfil(); mostrarQuienSos() } else refrescarMiPerfil()
    }
    if (motivo === 'marca') { redibujar(); refrescarFicha(); revisarMedallas() }
    if (motivo === 'progreso') revisarMedallas()
    if (motivo === 'medalla') refrescarMiPerfil()
  })
  mostrarSegunPerfil()
  revisarMedallas()
  pedirPersistencia()
}

/** Anota las medallas que alcanzo el perfil activo y las festeja. */
function revisarMedallas() {
  const p = perfil()
  if (!p) return
  const nuevas = medallasNuevas(p, /** @type {any} */ (app.porId))
  if (!nuevas.length) return
  const antes = nivel(puntos(p)).nivel
  cambiar(ganarMedallas(app.estado, p.id, nuevas), 'medalla')
  const ahora = perfil()
  festejar(nuevas, antes, ahora ? nivel(puntos(ahora)).nivel : antes)
}

function mostrarSegunPerfil() {
  dibujarBotonPerfil()
  if (!app.estado.activo) {
    $('#ficha').open && $('#ficha').close()
    cerrarMiPerfil()
    mostrarQuienSos()
    return
  }
  ocultarQuienSos()
  redibujar()
  seguirDireccion()
}

function armarBuscador() {
  const campo = /** @type {HTMLInputElement} */ ($('#q'))
  /** @type {ReturnType<typeof setTimeout>|undefined} */
  let espera
  campo.addEventListener('input', () => {
    clearTimeout(espera)
    espera = setTimeout(() => {
      app.filtro.q = campo.value
      redibujar()
    }, 150)
  })
  // "¿Quisiste decir Pikachu?": tocar la sugerencia la escribe en el buscador (y si hace falta, vuelve a Todos).
  $('#estado-lista').addEventListener('click', (/** @type {MouseEvent} */ e) => {
    const b = /** @type {HTMLElement} */ (e.target).closest('[data-quisiste]')
    if (!b) return
    campo.value = b.getAttribute('data-quisiste') ?? ''
    app.filtro.q = campo.value
    if (b.hasAttribute('data-en-todos')) {
      const f = app.filtro
      f.pestana = 'todos'
      f.tipos.clear(); f.gen = 0; f.categoria = ''
      marcarPestanas()
      marcarFiltros()
    }
    redibujar()
    if (!campo.value) campo.focus()
  })
}

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' }).catch(() => { /* sin sw la app anda igual con internet */ })
  })
}

iniciar()
