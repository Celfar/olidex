/**
 * Arma la carpeta que se publica: copia public/ a .deploy/ y le pega a cada
 * imagen, modulo y hoja de estilos una version que sale del contenido.
 *
 *   node scripts/preparar-deploy.mjs
 *
 * Por que: un arreglo publicado no sirve si quien ya entro sigue viendo el
 * archivo viejo guardado en su navegador. Con `papers.css?v=a1b2c3d4e5` la
 * direccion cambia cuando cambia el archivo, asi que no hay copia vieja que
 * valga, y si no cambio el navegador reusa la que ya tiene. Eso permite
 * servir css, js e imagenes con cache larga (ver public/_headers).
 *
 * .deploy/ es salida de maquina y no va a git. En public/ los archivos quedan
 * como los escribio una persona.
 *
 * Orden (importa, la version tiene que salir de los bytes que se sirven):
 *   1. imagenes: no se reescriben, su version ya es final
 *   2. las rutas de imagenes que viajan como texto en los modulos de datos
 *   3. los import entre modulos (se repite hasta que las versiones se estabilizan)
 *   4. el html, que apunta a los archivos ya terminados
 * Al final se comprueba que cada version dicha coincida con el archivo real.
 */
import { createHash } from 'node:crypto'
import { cpSync, existsSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { join, posix, relative } from 'node:path'

const ORIGEN = 'public'
const DESTINO = '.deploy'

const version = (ruta) => createHash('sha256').update(readFileSync(ruta)).digest('hex').slice(0, 10)

function listar(carpeta, base = carpeta) {
  const salida = []
  for (const entrada of readdirSync(carpeta)) {
    const completa = join(carpeta, entrada)
    if (statSync(completa).isDirectory()) salida.push(...listar(completa, base))
    else salida.push(relative(base, completa).split('\\').join('/'))
  }
  return salida
}

if (!existsSync(ORIGEN)) {
  console.error(`No encuentro ${ORIGEN}/`)
  process.exit(1)
}
rmSync(DESTINO, { recursive: true, force: true })
cpSync(ORIGEN, DESTINO, { recursive: true })

const todos = listar(DESTINO)
const versiones = new Map()
let referencias = 0

function anotar(filtro) {
  for (const rel of todos) if (filtro.test(rel)) versiones.set(`/${rel}`, version(join(DESTINO, rel)))
}

function conVersion(rutaDelSitio) {
  const limpia = rutaDelSitio.split('?')[0]
  const v = versiones.get(limpia)
  if (!v) return null
  referencias += 1
  return `${limpia}?v=${v}`
}

function reescribir(rel, patron, resolverRuta) {
  const completa = join(DESTINO, rel)
  const antes = readFileSync(completa, 'utf8')
  const despues = antes.replace(patron, (todo, izq, ruta, der) => {
    const nueva = conVersion(resolverRuta(ruta, rel))
    return nueva ? `${izq}${nueva}${der}` : todo
  })
  if (despues === antes) return false
  writeFileSync(completa, despues, 'utf8')
  return true
}

const absoluta = (ruta) => ruta
const relativaA = (ruta, rel) => posix.normalize(posix.join(posix.dirname(`/${rel}`), ruta))

// 1 y 2: imagenes, y sus rutas escritas como texto en los modulos de datos
anotar(/\.(svg|webp|png|jpg)$/)
for (const rel of todos.filter((r) => r.endsWith('.js'))) {
  reescribir(rel, /(['"])(\/assets\/img\/[^'"?]+\.(?:svg|webp|png|jpg))(['"])/g, absoluta)
}

// 3: import entre modulos. La version de un modulo depende de la de lo que importa, y esa puede cambiar cuando
// lo importado se reescribe: se repite hasta que una pasada no cambia nada. Con cadenas de cualquier largo
// (main -> datos -> pedido). Si dos modulos se importan en circulo nunca se estabiliza y el script corta.
// Reconoce rutas relativas y absolutas: despues de la primera pasada los import quedan absolutos y con version.
const IMPORT = /((?:from|import)\s*\(?\s*['"])((?:\.\.?\/|\/)[^'"?]+\.js)(?:\?v=[a-f0-9]+)?(['"])/g
const rutaDeImport = (ruta, rel) => (ruta.startsWith('/') ? ruta : relativaA(ruta, rel))
for (let vuelta = 0; ; vuelta += 1) {
  if (vuelta === 10) {
    console.error('Los modulos se importan en circulo: la version no se estabiliza.')
    process.exit(1)
  }
  anotar(/\.js$/)
  let cambio = false
  for (const rel of todos.filter((r) => r.endsWith('.js'))) cambio = reescribir(rel, IMPORT, rutaDeImport) || cambio
  if (!cambio) break
}

// 4: html. Ahora css y js estan terminados y su version es la final.
anotar(/\.(css|js)$/)
for (const rel of todos.filter((r) => r.endsWith('.html'))) {
  reescribir(
    rel,
    /(<(?:link|script|img)\b[^>]*?(?:href|src)=")(\/assets\/(?:css|js|img)\/[^"?]+\.(?:css|js|svg|webp|png|jpg))("[^>]*>)/g,
    absoluta
  )
}

// Comprobacion: lo que dice cada ?v= es lo que hay en el archivo.
const problemas = []
for (const rel of todos.filter((r) => /\.(html|css|js)$/.test(r))) {
  const texto = readFileSync(join(DESTINO, rel), 'utf8')
  for (const m of texto.matchAll(/((?:\/|\.\.?\/)[^"'()\s?]*?\.(?:css|js|svg|webp|png|jpg))\?v=([a-f0-9]+)/g)) {
    const ruta = m[1].startsWith('/') ? m[1] : relativaA(m[1], rel)
    if (!existsSync(join(DESTINO, ruta))) problemas.push(`${rel}: ${m[1]} lleva version y el archivo no existe`)
    else if (version(join(DESTINO, ruta)) !== m[2]) problemas.push(`${rel}: ${m[1]} dice ${m[2]} y el archivo es otro`)
  }
}
// Y que el html no haya quedado con css o js sin version.
const indice = readFileSync(join(DESTINO, 'index.html'), 'utf8')
for (const m of indice.matchAll(/(?:href|src)="(\/assets\/(?:css|js)\/[^"]+)"/g)) {
  if (!m[1].includes('?v=')) problemas.push(`index.html: ${m[1]} quedo sin version`)
}

// 5: service worker. Lista de lo que se precarga (css y js con su ?v=, el resto tal cual) y una version que
// sale de todo eso: si cambia un solo archivo, cambia la version y la tablet baja la app nueva.
const NO_PRECARGAR = /^(sw\.js|_headers|404\.html|robots\.txt)$|\.(txt|md)$/
const precarga = ['/']
for (const rel of todos.filter((r) => !NO_PRECARGAR.test(r))) {
  const ruta = `/${rel}`
  precarga.push(/\.(css|js)$/.test(rel) ? `${ruta}?v=${version(join(DESTINO, rel))}` : ruta)
}
const huella = createHash('sha256')
for (const rel of todos.filter((r) => r !== 'sw.js').sort()) huella.update(rel).update(version(join(DESTINO, rel)))
const versionApp = huella.digest('hex').slice(0, 12)
const rutaSw = join(DESTINO, 'sw.js')
const swAntes = readFileSync(rutaSw, 'utf8')
const swDespues = swAntes
  .replace("const VERSION = 'desarrollo'", `const VERSION = '${versionApp}'`)
  .replace('const PRECARGA = []', `const PRECARGA = ${JSON.stringify(precarga)}`)
if (swDespues === swAntes || !swDespues.includes(versionApp)) problemas.push('sw.js: no encontre donde poner la version y la precarga')
writeFileSync(rutaSw, swDespues, 'utf8')

console.log(`${DESTINO}/ listo: ${todos.length} archivos, ${referencias} referencias con version, sw ${versionApp} con ${precarga.length} archivos`)
if (problemas.length) {
  console.error('\nLa version no coincide con lo que se va a servir:')
  for (const p of problemas) console.error(`  ${p}`)
  process.exit(1)
}
