// Botones "Guardar copia" y "Recuperar copia" de la pantalla de perfiles. La forma del archivo la decide copia.js.

import { app, cambiar } from './estado-app.js'
import { exportar, importar, nombreArchivo, MAX_COPIA } from './copia.js'
import { $, avisar, confirmar } from './dom.js'

const ERRORES = {
  grande: 'Ese archivo es muy grande para ser una copia de Olidex.',
  rota: 'Ese archivo no se puede leer. ¿Es la copia que guardaste?',
  'otra-app': 'Ese archivo no es una copia de Olidex.',
  version: 'Esa copia es de otra versión de Olidex.',
  vacia: 'Esa copia no tiene perfiles.',
}

function guardarCopia() {
  if (!app.estado.perfiles.length) return
  const ahora = new Date()
  const url = URL.createObjectURL(new Blob([exportar(app.estado, ahora)], { type: 'application/json' }))
  const a = document.createElement('a')
  a.href = url
  a.download = nombreArchivo(ahora)
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
  avisar('Listo. Guardá el archivo en un lugar seguro (por ejemplo, en Archivos o en Drive).', 6000)
}

/** @param {File} archivo */
async function recuperarCopia(archivo) {
  if (archivo.size > MAX_COPIA) { avisar(ERRORES.grande, 5000); return }
  const r = importar(await archivo.text())
  if (r.error || !r.estado) { avisar(ERRORES[r.error ?? 'rota'], 5000); return }
  const estado = r.estado
  const cuantos = estado.perfiles.length
  const pregunta = `Esto cambia todo lo de esta tablet por la copia${r.fecha ? ` del ${r.fecha.split('-').reverse().join('/')}` : ''} (${cuantos} ${cuantos === 1 ? 'perfil' : 'perfiles'}). ¿Seguimos?`
  if (!await confirmar(pregunta, 'Sí, recuperar')) return
  cambiar(estado, 'perfil')
  avisar('¡Copia recuperada! Elegí quién juega.')
}

export function armarCopia() {
  const campo = /** @type {HTMLInputElement} */ ($('#copia-archivo'))
  $('#copia-guardar').addEventListener('click', guardarCopia)
  campo.addEventListener('change', () => {
    const archivo = campo.files?.[0]
    campo.value = ''
    if (archivo) recuperarCopia(archivo)
  })
}

/** Guardar copia solo tiene sentido si hay algun perfil. */
export function marcarCopia() {
  $('#copia-guardar').disabled = !app.estado.perfiles.length
}
