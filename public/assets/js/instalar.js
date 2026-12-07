// Como se instala Olidex segun el aparato y el navegador. Sin DOM: se prueba con node.
// Chrome y Edge pueden instalar con un toque (beforeinstallprompt); el resto necesita que alguien siga los pasos
// del menu del navegador, y esos pasos cambian de un navegador a otro.

/** @typedef {'ios'|'samsung'|'firefox'|'android'|'escritorio'} Aparato */

/**
 * @param {{ ua: string, plataforma?: string, toques?: number }} nav
 * @returns {Aparato}
 */
export function comoInstalar({ ua, plataforma = '', toques = 0 }) {
  // El iPad nuevo dice ser una Mac: se lo reconoce porque tiene pantalla tactil.
  if (/iPad|iPhone|iPod/.test(ua) || (plataforma === 'MacIntel' && toques > 1)) return 'ios'
  if (/SamsungBrowser/.test(ua)) return 'samsung'
  if (/Firefox\//.test(ua) && /Android/.test(ua)) return 'firefox'
  if (/Android/.test(ua)) return 'android'
  return 'escritorio'
}

/** Pasos para instalar a mano, en el orden en que se hacen. @type {Record<Aparato, string[]>} */
export const PASOS = {
  ios: [
    'Tocá el botón Compartir (el cuadrado con una flecha para arriba).',
    'Bajá un poco y tocá "Agregar a inicio".',
    'Tocá "Agregar" arriba a la derecha.',
  ],
  samsung: [
    'Tocá el menú (las tres rayitas, abajo a la derecha).',
    'Tocá "Agregar página a".',
    'Elegí "Pantalla de inicio".',
  ],
  firefox: [
    'Tocá los tres puntitos del navegador.',
    'Tocá "Instalar" o "Agregar a pantalla de inicio".',
    'Confirmá con "Agregar".',
  ],
  android: [
    'Tocá los tres puntitos, arriba a la derecha.',
    'Tocá "Instalar app" o "Agregar a la pantalla principal".',
    'Confirmá con "Instalar".',
  ],
  escritorio: [
    'Buscá en la barra de direcciones el ícono de instalar (una pantallita con una flecha).',
    'Si no está, abrí el menú del navegador y elegí "Instalar Olidex".',
    'Confirmá con "Instalar".',
  ],
}

/** La app ya esta instalada si se abrio desde su icono. @param {{ standalone: boolean, iosStandalone?: boolean }} m */
export const yaInstalada = ({ standalone, iosStandalone = false }) => standalone || iosStandalone
