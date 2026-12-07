/**
 * Sirve .deploy/ en la PC aplicando public/_headers, para ver lo mismo que va a
 * ver Netlify (CSP, cache, noindex) antes de publicar.
 *
 *   node scripts/servir.mjs [puerto]       por defecto 8816
 *
 * Solo para desarrollo: escucha en 127.0.0.1 y no sale a la red.
 */
import { createServer } from 'node:http'
import { existsSync, readFileSync, statSync } from 'node:fs'
import { extname, join, normalize, sep } from 'node:path'

const RAIZ = '.deploy'
const PUERTO = Number(process.argv[2] || 8870)
const TIPOS = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml', '.webp': 'image/webp',
  '.png': 'image/png', '.json': 'application/json; charset=utf-8', '.webmanifest': 'application/manifest+json', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8',
}

/** Lee _headers: lineas sin sangria son rutas, con sangria son cabeceras de esa ruta. */
function leerCabeceras() {
  const reglas = []
  let actual = null
  for (const linea of readFileSync(join(RAIZ, '_headers'), 'utf8').split(/\r?\n/)) {
    if (!linea.trim() || linea.trim().startsWith('#')) continue
    if (!/^\s/.test(linea)) {
      actual = { patron: linea.trim(), cabeceras: [] }
      reglas.push(actual)
    } else if (actual) {
      const i = linea.indexOf(':')
      actual.cabeceras.push([linea.slice(0, i).trim(), linea.slice(i + 1).trim()])
    }
  }
  return reglas
}

const coincide = (patron, ruta) =>
  new RegExp('^' + patron.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*') + '$').test(ruta)

createServer((req, res) => {
  let ruta
  try { ruta = decodeURIComponent(new URL(req.url, 'http://x').pathname) } catch { res.writeHead(400).end(); return }
  let archivo = normalize(join(RAIZ, ruta))
  // Tiene que quedar adentro de .deploy (no alcanza con que empiece igual: .deploy-otra tambien empieza asi).
  if (archivo !== RAIZ && !archivo.startsWith(RAIZ + sep)) { res.writeHead(403).end(); return }
  if (existsSync(archivo) && statSync(archivo).isDirectory()) archivo = join(archivo, 'index.html')
  const hay = existsSync(archivo)
  if (!hay) archivo = join(RAIZ, '404.html')

  for (const regla of leerCabeceras()) {
    if (coincide(regla.patron, ruta)) for (const [k, v] of regla.cabeceras) res.setHeader(k, v)
  }
  res.writeHead(hay ? 200 : 404, { 'Content-Type': TIPOS[extname(archivo)] || 'application/octet-stream' })
  res.end(readFileSync(archivo))
}).listen(PUERTO, '127.0.0.1', () => console.log(`http://127.0.0.1:${PUERTO}  (sirviendo ${RAIZ}/ con _headers)`))
