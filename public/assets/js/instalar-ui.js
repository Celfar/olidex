// Botones "Descargar app" (en la cabecera y en "¿Quién sos?"). Si el navegador deja instalar con un toque, lo usa;
// si no, abre una ventana con los pasos para ese aparato. Que pasos mostrar lo decide instalar.js.

import { comoInstalar, PASOS, yaInstalada } from './instalar.js'
import { $, h, icono, avisar } from './dom.js'

/** @type {any} El aviso de instalar que guarda Chrome o Edge para usarlo cuando se toca el boton. */
let pedido = null

const instalada = () => yaInstalada({
  standalone: matchMedia('(display-mode: standalone)').matches,
  iosStandalone: /** @type {any} */ (navigator).standalone === true,
})

function abrirPasos() {
  const aparato = comoInstalar({ ua: navigator.userAgent, plataforma: navigator.platform, toques: navigator.maxTouchPoints })
  const dlg = $('#instalar')
  const listo = h('button', { class: 'btn principal', text: 'Entendido', attrs: { type: 'button' } })
  listo.addEventListener('click', () => dlg.close())
  dlg.replaceChildren(
    h('h2', { text: 'Descargar Olidex', attrs: { id: 'instalar-titulo' } }),
    h('p', { text: 'Así queda con su ícono en la pantalla y abre aunque no haya internet:' }),
    h('ol', { class: 'pasos-instalar' }, ...PASOS[aparato].map((p) => h('li', { text: p }))),
    ...(aparato === 'ios' ? [h('p', { class: 'suave', text: 'Si no ves "Agregar a inicio", abrí la página en Safari.' })] : []),
    h('div', { class: 'botonera' }, listo))
  dlg.showModal()
  listo.focus()
}

async function instalar() {
  if (!pedido) { abrirPasos(); return }
  const aviso = pedido
  pedido = null
  aviso.prompt()
  const { outcome } = await aviso.userChoice.catch(() => ({ outcome: 'dismissed' }))
  // Si dijo que no, el navegador no vuelve a dar el aviso hasta mas tarde: quedan los pasos a mano.
  if (outcome !== 'accepted') avisar('Cuando quieras, tocá de nuevo "Descargar app".', 5000)
}

export function armarInstalar() {
  // En el celular la cabecera solo muestra iconos: el nombre queda para el lector de pantalla.
  const arriba = h('button', { class: 'btn chico', attrs: { type: 'button', 'aria-label': 'Descargar app' } },
    icono('instalar'), h('span', { class: 'btn-texto', text: 'Descargar app' }))
  $('#acciones').append(arriba)
  const abajo = /** @type {HTMLButtonElement} */ ($('#instalar-app'))
  abajo.prepend(icono('instalar'))
  const botones = [arriba, abajo]
  const mostrar = () => { for (const b of botones) b.hidden = instalada() }
  for (const b of botones) b.addEventListener('click', instalar)
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); pedido = e })
  window.addEventListener('appinstalled', () => {
    pedido = null
    for (const b of botones) b.hidden = true
    avisar('¡Listo! Olidex quedó en la pantalla de inicio.', 5000)
  })
  matchMedia('(display-mode: standalone)').addEventListener('change', mostrar)
  mostrar()
}
