// Service worker de Olidex: la app entera queda en la tablet y anda sin internet.
//
// - Al instalarse precarga todo lo propio: paginas, css, js (con su ?v=), datos, hojas de sprites, fuentes e
//   iconos. La lista y la version las escribe scripts/preparar-deploy.mjs al armar .deploy/: si cambia
//   cualquier archivo cambia la version, el navegador baja este sw nuevo y precarga de nuevo.
// - Paginas: primero la red (con tiempo maximo), si no hay, la copia guardada. Asi un arreglo publicado llega
//   en la proxima apertura con wifi, y sin wifi la app abre igual.
// - Resto de lo propio: la copia guardada, exacta (con ?v=). Si no esta, la red.
// - Ilustraciones y gritos de PokeAPI: se guardan a medida que se ven, con tope.
//
// El progreso del chico NO pasa por aca: vive en localStorage y el sw no lo toca.

/** @type {any} Contexto del service worker (los tipos de WebWorker chocan con los de DOM en un solo jsconfig). */
const sw = /** @type {any} */ (self)

const VERSION = 'desarrollo'
/** @type {string[]} */
const PRECARGA = []

const SHELL = `olidex-shell-${VERSION}`
const MEDIA = 'olidex-media'
const MEDIA_MAX = 1500
const ESPERA_RED_MS = 3500

sw.addEventListener('install', (/** @type {any} */ e) => {
  e.waitUntil((async () => {
    const cache = await caches.open(SHELL)
    // cache: 'reload' para no guardar una copia vieja que el navegador tenia de antes.
    await cache.addAll(PRECARGA.map((url) => new Request(url, { cache: 'reload' })))
    await sw.skipWaiting()
  })())
})

sw.addEventListener('activate', (/** @type {any} */ e) => {
  e.waitUntil((async () => {
    const claves = await caches.keys()
    await Promise.all(claves
      .filter((k) => (k.startsWith('olidex-shell-') && k !== SHELL) || k.startsWith('dex-'))
      .map((k) => caches.delete(k)))
    await sw.clients.claim()
  })())
})

/** @param {Cache} cache */
async function recortar(cache) {
  const claves = await cache.keys()
  if (claves.length > MEDIA_MAX) await Promise.all(claves.slice(0, claves.length - MEDIA_MAX).map((k) => cache.delete(k)))
}

/** @param {Request} req */
async function pagina(req) {
  const cache = await caches.open(SHELL)
  try {
    const red = await Promise.race([
      fetch(req),
      new Promise((_, rechazar) => { setTimeout(() => rechazar(new Error('lento')), ESPERA_RED_MS) }),
    ])
    if (red.ok) return red
    return (await cache.match('/index.html')) ?? red
  } catch {
    return (await cache.match(req, { ignoreSearch: true })) ?? (await cache.match('/index.html')) ?? Response.error()
  }
}

/** @param {Request} req */
async function propio(req) {
  const cache = await caches.open(SHELL)
  const guardado = await cache.match(req)
  if (guardado) return guardado
  const red = await fetch(req)
  if (red.ok && new URL(req.url).search) cache.put(req, red.clone())
  return red
}

/** @param {Request} req */
async function media(req) {
  const cache = await caches.open(MEDIA)
  const guardado = await cache.match(req)
  if (guardado) return guardado
  const red = await fetch(req)
  if (red.ok) {
    await cache.put(req, red.clone())
    recortar(cache)
  }
  return red
}

sw.addEventListener('fetch', (/** @type {any} */ e) => {
  const req = e.request
  if (req.method !== 'GET') return
  const url = new URL(req.url)

  if (url.hostname === 'raw.githubusercontent.com') {
    if (req.headers.has('range')) return // audio con rangos: que lo maneje el navegador
    e.respondWith(media(req))
    return
  }
  if (url.origin !== sw.location.origin) return
  e.respondWith(req.mode === 'navigate' ? pagina(req) : propio(req))
})
