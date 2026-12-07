// Unico lugar que lee y escribe el progreso en la tablet. Si el navegador no deja guardar (modo privado, lleno),
// la app sigue andando y avisa una sola vez.

import { leerEstado, guardarEstado, heredarViejo } from './perfiles.js'

const CLAVE = 'olidex.v1'
const CLAVE_VIEJA = 'dex.caught'

/** @returns {import('./perfiles.js').Estado} */
export function cargar() {
  let texto = null
  let viejo = null
  try {
    texto = localStorage.getItem(CLAVE)
    viejo = localStorage.getItem(CLAVE_VIEJA)
  } catch { /* sin almacenamiento: arranca vacio */ }
  const estado = leerEstado(texto)
  return texto ? estado : heredarViejo(estado, viejo)
}

let avisoMostrado = false
/**
 * @param {import('./perfiles.js').Estado} estado
 * @param {(texto:string) => void} avisar
 * @returns {boolean}
 */
export function guardar(estado, avisar) {
  try {
    localStorage.setItem(CLAVE, guardarEstado(estado))
    return true
  } catch {
    if (!avisoMostrado) avisar('No se pudo guardar en esta tablet. Lo que hagas ahora se puede perder.')
    avisoMostrado = true
    return false
  }
}

/** Le pide al navegador que no borre los datos solo cuando falta espacio. */
export async function pedirPersistencia() {
  try { if (navigator.storage?.persist) await navigator.storage.persist() } catch { /* no importa */ }
}
