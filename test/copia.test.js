import { test } from 'node:test'
import assert from 'node:assert/strict'
import { exportar, importar, nombreArchivo, MAX_COPIA } from '../public/assets/js/copia.js'
import { estadoVacio, crearPerfil, alternar, VERSION_ESTADO } from '../public/assets/js/perfiles.js'

let n = 0
const id = () => `p${++n}`

function estadoConDos() {
  let e = estadoVacio()
  e = crearPerfil(e, { nombre: 'Leo', avatar: 25, color: 'rojo' }, id).estado
  e = alternar(e, e.activo, 'tengo', 6)
  e = crearPerfil(e, { nombre: 'Sol', avatar: 4, color: 'azul' }, id).estado
  return e
}

test('exportar e importar devuelve los mismos perfiles', () => {
  const e = estadoConDos()
  const texto = exportar(e, new Date(2026, 11, 1, 15))
  const r = importar(texto)
  assert.equal(r.error, undefined)
  assert.deepEqual(r.estado?.perfiles, e.perfiles)
  assert.equal(r.fecha, '2026-12-01')
})

test('la copia dice de que app es, la version y la fecha', () => {
  const obj = JSON.parse(exportar(estadoConDos(), new Date(2026, 11, 1, 15)))
  assert.equal(obj.app, 'olidex')
  assert.equal(obj.version, VERSION_ESTADO)
  assert.equal(obj.fecha, '2026-12-01')
})

test('al importar nadie queda elegido: se vuelve a elegir quien juega', () => {
  const r = importar(exportar(estadoConDos(), new Date(2026, 11, 1, 12)))
  assert.equal(r.estado?.activo, null)
})

test('importar: un archivo roto no rompe nada', () => {
  assert.deepEqual(importar('{esto no es json'), { error: 'rota' })
  assert.deepEqual(importar(''), { error: 'rota' })
  assert.deepEqual(importar('null'), { error: 'rota' })
  assert.deepEqual(importar('[1,2,3]'), { error: 'rota' })
})

test('importar: un archivo de otra app se rechaza', () => {
  assert.deepEqual(importar(JSON.stringify({ app: 'otra', version: 1, estado: estadoConDos() })), { error: 'otra-app' })
  assert.deepEqual(importar(JSON.stringify(estadoConDos())), { error: 'otra-app' })
})

test('importar: una version que no conoce se rechaza', () => {
  assert.deepEqual(importar(JSON.stringify({ app: 'olidex', version: 99, fecha: '2030-01-01', estado: estadoConDos() })), { error: 'version' })
})

test('importar: un archivo gigante se rechaza sin leerlo', () => {
  const grande = 'x'.repeat(MAX_COPIA + 1)
  assert.deepEqual(importar(grande), { error: 'grande' })
})

test('importar: una copia sin perfiles se rechaza (no borra lo que hay por nada)', () => {
  assert.deepEqual(importar(exportar(estadoVacio(), new Date(2026, 11, 1, 12))), { error: 'vacia' })
})

test('importar: limpia lo que venga mal adentro de la copia', () => {
  const e = estadoConDos()
  const obj = JSON.parse(exportar(e, new Date(2026, 11, 1, 0)))
  obj.estado.perfiles[0].tengo.push(99999, 'hola', 6)
  obj.estado.perfiles[0].nombre = '<b>Leo</b>' + 'x'.repeat(50)
  const r = importar(JSON.stringify(obj))
  assert.deepEqual(r.estado?.perfiles[0].tengo, [6])
  assert.equal([...r.estado?.perfiles[0].nombre ?? ''].length, 20)
})

test('importar: una fecha rara no se muestra', () => {
  const obj = JSON.parse(exportar(estadoConDos(), new Date(2026, 11, 1, 12)))
  obj.fecha = '<script>'
  assert.equal(importar(JSON.stringify(obj)).fecha, null)
})

test('nombreArchivo: con la fecha, para encontrarlo facil', () => {
  assert.equal(nombreArchivo(new Date(2026, 11, 1, 15)), 'olidex-copia-2026-12-01.json')
})

test('importar: el tope es justo MAX_COPIA (un archivo de ese largo se lee, uno mas no)', () => {
  // Uno de largo exacto no es una copia, pero se lee: el error es 'rota', no 'grande'.
  assert.deepEqual(importar('x'.repeat(MAX_COPIA)), { error: 'rota' })
  assert.deepEqual(importar('x'.repeat(MAX_COPIA + 1)), { error: 'grande' })
})
