// Copia de seguridad del progreso de todos los perfiles en un archivo .json. Si se borra la app o se cambia de
// tablet, se recupera todo. Funciones puras: la pantalla baja y lee el archivo.
//
// Al importar, todo pasa por leerEstado (perfiles.js), que limpia igual que con lo guardado en la tablet. Lo que no
// es una copia de Olidex, de una version conocida y con al menos un perfil se rechaza sin tocar nada.

import { leerEstado, VERSION_ESTADO } from './perfiles.js'

/** Tope del archivo: 4 perfiles con los 1025 marcados en todas sus listas no llegan a 200 KB. */
export const MAX_COPIA = 1_000_000

/** Fecha del dia en la tablet, AAAA-MM-DD. @param {Date} d */
function dia(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

/** @param {Date} cuando */
export const nombreArchivo = (cuando) => `olidex-copia-${dia(cuando)}.json`

/**
 * @param {import('./perfiles.js').Estado} estado @param {Date} cuando
 * @returns {string}
 */
export function exportar(estado, cuando) {
  return JSON.stringify({ app: 'olidex', version: VERSION_ESTADO, fecha: dia(cuando), estado })
}

/**
 * @param {string} texto lo que tiene el archivo
 * @returns {{estado?: import('./perfiles.js').Estado, fecha?: string|null, error?: 'grande'|'rota'|'otra-app'|'version'|'vacia'}}
 */
export function importar(texto) {
  if (texto.length > MAX_COPIA) return { error: 'grande' }
  let obj
  try { obj = JSON.parse(texto) } catch { return { error: 'rota' } }
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return { error: 'rota' }
  if (obj.app !== 'olidex') return { error: 'otra-app' }
  if (obj.version !== VERSION_ESTADO) return { error: 'version' }
  const estado = leerEstado(JSON.stringify(obj.estado ?? null))
  if (!estado.perfiles.length) return { error: 'vacia' }
  const fecha = typeof obj.fecha === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(obj.fecha) ? obj.fecha : null
  return { estado: { ...estado, activo: null, heredado: [] }, fecha }
}
