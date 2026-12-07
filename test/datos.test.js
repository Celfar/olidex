// Integridad de los datos y de las hojas de sprites: si alguien regenera pokedex.json y cambia el orden o la
// cantidad de formas, los sprites locales quedarian corridos (Pikachu mostrando a otro). Esto lo frena.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'

const DATA = JSON.parse(readFileSync('public/data/pokedex.json', 'utf8'))
const POR_HOJA = 100

test('hay 1025 especies con numero consecutivo', () => {
  assert.equal(DATA.species.length, 1025)
  DATA.species.forEach((s, i) => assert.equal(s.id, i + 1))
})

test('cada especie tiene nombre, tipos validos, estadisticas y descripcion', () => {
  const tipos = new Set(DATA.types.map((t) => t.id))
  for (const s of DATA.species) {
    assert.ok(s.n, `sin nombre: ${s.id}`)
    assert.ok(s.t.length >= 1 && s.t.length <= 2, `tipos raros: ${s.id}`)
    for (const t of s.t) assert.ok(tipos.has(t), `tipo inexistente en ${s.id}`)
    assert.equal(s.s.length, 6)
    assert.ok(s.f, `sin descripcion: ${s.id}`)
  }
})

test('la tabla de danio es cuadrada y del tamanio de los tipos', () => {
  assert.equal(DATA.eff.length, DATA.types.length)
  for (const fila of DATA.eff) assert.equal(fila.length, DATA.types.length)
})

test('hay hojas de sprites para todas las especies y formas, normales y variocolor', () => {
  const total = DATA.species.reduce((a, s) => a + 1 + (s.alt?.length ?? 0), 0)
  const hojas = Math.ceil(total / POR_HOJA)
  const archivos = new Set(readdirSync('public/assets/sheets'))
  for (let i = 0; i < hojas; i++) {
    assert.ok(archivos.has(`n${i}.png`), `falta n${i}.png`)
    assert.ok(archivos.has(`s${i}.png`), `falta s${i}.png`)
  }
  assert.equal(archivos.size, hojas * 2, 'sobran o faltan hojas')
})

test('cada evolucion apunta a una especie que existe', () => {
  const ids = new Set(DATA.species.map((s) => s.id))
  for (const s of DATA.species) if (s.from) assert.ok(ids.has(s.from), `${s.id} evoluciona de ${s.from}`)
})
