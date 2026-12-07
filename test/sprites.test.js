import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { indiceDeSprites, posicion, rutaHoja } from '../public/assets/js/sprites.js'

const DATA = JSON.parse(readFileSync('public/data/pokedex.json', 'utf8'))

test('regresion: cada especie va seguida de sus formas (asi estan armadas las hojas)', () => {
  // Paso el 2026-12-01: con todas las formas al final, Pikachu mostraba a Pidgey.
  const idx = indiceDeSprites(DATA.species)
  assert.equal(idx.get(1), 0)
  assert.equal(idx.get(3), 2)
  const formasVenusaur = DATA.species[2].alt.length
  assert.equal(idx.get(DATA.species[2].alt[0].id), 3)
  assert.equal(idx.get(4), 3 + formasVenusaur)
  assert.equal(idx.size, 1351)
  assert.equal(Math.max(...idx.values()), 1350)
})

test('una especie sin formas no deja huecos', () => {
  const idx = indiceDeSprites([{ id: 1 }, { id: 2, alt: [{ id: 900 }] }, { id: 3 }])
  assert.deepEqual([...idx], [[1, 0], [2, 1], [900, 2], [3, 3]])
})

test('posicion en la hoja', () => {
  assert.deepEqual(posicion(0), { hoja: 0, x: 0, y: 0 })
  assert.deepEqual(posicion(24), { hoja: 0, x: 4, y: 2 })
  assert.deepEqual(posicion(99), { hoja: 0, x: 9, y: 9 })
  assert.deepEqual(posicion(100), { hoja: 1, x: 0, y: 0 })
  assert.deepEqual(posicion(1350), { hoja: 13, x: 0, y: 5 })
})

test('ruta de hoja normal y variocolor', () => {
  assert.equal(rutaHoja(3, false), '/assets/sheets/n3.png')
  assert.equal(rutaHoja(3, true), '/assets/sheets/s3.png')
})
