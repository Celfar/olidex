import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { NIVELES_JUEGO, poolDe, armarRonda, responder } from '../public/assets/js/juego.js'

const datos = JSON.parse(readFileSync(new URL('../public/data/pokedex.json', import.meta.url), 'utf8'))
const todos = datos.species

/** Numeros al azar repetibles para los tests. @param {number} semilla */
function azar(semilla) {
  let a = semilla >>> 0
  return () => {
    a = (a + 0x6D2B79F5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

test('niveles: facil es Kanto, medio hasta Sinnoh, dificil todos', () => {
  assert.deepEqual(NIVELES_JUEGO.map((n) => n.id), ['facil', 'medio', 'dificil'])
  assert.equal(poolDe(todos, 'facil').length, 151)
  assert.equal(poolDe(todos, 'medio').length, 493)
  assert.equal(poolDe(todos, 'dificil').length, 1025)
  assert.equal(poolDe(todos, 'otro').length, 151)
})

test('ronda: cuatro opciones distintas, una es la correcta, todas del mismo nivel', () => {
  for (let semilla = 1; semilla <= 50; semilla++) {
    const r = armarRonda(todos, 'facil', azar(semilla))
    assert.equal(r.opciones.length, 4)
    assert.equal(new Set(r.opciones.map((o) => o.id)).size, 4)
    assert.ok(r.opciones.some((o) => o.id === r.correcta.id))
    assert.ok(r.opciones.every((o) => o.id <= 151))
  }
})

test('ronda: las otras opciones no son de la misma familia de evolucion', () => {
  for (let semilla = 1; semilla <= 50; semilla++) {
    const r = armarRonda(todos, 'medio', azar(semilla))
    for (const o of r.opciones) if (o.id !== r.correcta.id) assert.notEqual(o.c, r.correcta.c)
  }
})

test('ronda: con la misma semilla sale lo mismo; con otra, otra cosa', () => {
  const a = armarRonda(todos, 'dificil', azar(7))
  const b = armarRonda(todos, 'dificil', azar(7))
  assert.deepEqual(a.opciones.map((o) => o.id), b.opciones.map((o) => o.id))
  const distintos = new Set(Array.from({ length: 20 }, (_, i) => armarRonda(todos, 'dificil', azar(i + 100)).correcta.id))
  assert.ok(distintos.size > 10)
})

test('ronda: la correcta no siempre esta en el mismo lugar', () => {
  const lugares = new Set(Array.from({ length: 40 }, (_, i) => {
    const r = armarRonda(todos, 'facil', azar(i + 1))
    return r.opciones.findIndex((o) => o.id === r.correcta.id)
  }))
  assert.equal(lugares.size, 4)
})

test('ronda: evita repetir los que ya salieron hace poco', () => {
  const recientes = poolDe(todos, 'facil').slice(0, 150).map((s) => s.id)
  const r = armarRonda(todos, 'facil', azar(3), recientes)
  assert.equal(r.correcta.id, 151)
})

test('ronda: si todos salieron hace poco, igual arma una', () => {
  const recientes = poolDe(todos, 'facil').map((s) => s.id)
  const r = armarRonda(todos, 'facil', azar(3), recientes)
  assert.ok(r.correcta.id >= 1 && r.correcta.id <= 151)
})

test('ronda: con pocas familias, completa con lo que haya sin repetir', () => {
  // Bulbasaur, Charmander y Squirtle con sus evoluciones: solo dos familias distintas a la correcta.
  const pocos = todos.filter((s) => s.id <= 9)
  for (let semilla = 1; semilla <= 20; semilla++) {
    const r = armarRonda(pocos, 'dificil', azar(semilla))
    assert.equal(new Set(r.opciones.map((o) => o.id)).size, 4)
  }
  // Con una sola familia tambien completa las cuatro.
  const unaFamilia = todos.filter((s) => s.c === todos[0].c).concat(todos.filter((s) => s.id === 25))
  assert.equal(new Set(armarRonda(unaFamilia, 'dificil', azar(2)).opciones.map((o) => o.id)).size, 4)
})

test('responder: dice si acerto y cual era', () => {
  const r = armarRonda(todos, 'facil', azar(9))
  const otra = r.opciones.find((o) => o.id !== r.correcta.id)
  assert.deepEqual(responder(r, r.correcta.id), { acierto: true, correcta: r.correcta })
  assert.deepEqual(responder(r, otra.id), { acierto: false, correcta: r.correcta })
})

test('ronda: si las otras familias no alcanzan, completa justo lo que falta y la correcta nunca queda afuera', () => {
  // Una familia grande (6) y un solo Pokemon de otra: si sale uno de la familia grande, hay 1 de otra familia
  // y faltan 2. Completar de mas haria que la mezcla final de 4 pueda dejar afuera a la correcta.
  const especies = [1, 2, 3, 4, 5, 6].map((id) => ({ id, n: `F${id}`, c: 1 })).concat([{ id: 7, n: 'Otro', c: 2 }])
  let conRelleno = 0
  for (let semilla = 1; semilla <= 60; semilla++) {
    const r = armarRonda(especies, 'dificil', azar(semilla))
    assert.equal(r.opciones.length, 4)
    assert.equal(new Set(r.opciones.map((o) => o.id)).size, 4)
    assert.ok(r.opciones.some((o) => o.id === r.correcta.id), `semilla ${semilla}: falta la correcta`)
    if (r.correcta.c === 1) {
      conRelleno++
      // El de otra familia va siempre: solo se rellena con la misma familia lo que no alcanza.
      assert.ok(r.opciones.some((o) => o.id === 7), `semilla ${semilla}: falta el de otra familia`)
    }
  }
  assert.ok(conRelleno > 20)
})

test('ronda: primero salen los que todavia no tiene', () => {
  const tengo = poolDe(todos, 'facil').slice(0, 148).map((s) => s.id)
  for (let semilla = 1; semilla <= 20; semilla++) {
    const r = armarRonda(todos, 'facil', azar(semilla), [], tengo)
    assert.ok([149, 150, 151].includes(r.correcta.id), `salio ${r.correcta.id}`)
  }
})

test('ronda: entre los que no tiene, evita los recientes; si no queda otro, repite uno que le falta', () => {
  const tengo = poolDe(todos, 'facil').slice(0, 148).map((s) => s.id)
  assert.equal(armarRonda(todos, 'facil', azar(4), [149, 150], tengo).correcta.id, 151)
  const r = armarRonda(todos, 'facil', azar(4), [149, 150, 151], tengo)
  assert.ok([149, 150, 151].includes(r.correcta.id))
})

test('ronda: si ya tiene todos los del nivel, sigue saliendo cualquiera sin repetir los recientes', () => {
  const tengo = poolDe(todos, 'facil').map((s) => s.id)
  const recientes = tengo.slice(0, 150)
  assert.equal(armarRonda(todos, 'facil', azar(5), recientes, tengo).correcta.id, 151)
})
