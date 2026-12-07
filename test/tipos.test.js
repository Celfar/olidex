import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { leGanaA, cuidadoCon, aguanta, escala, fuerzas } from '../public/assets/js/tipos.js'

const datos = JSON.parse(readFileSync(new URL('../public/data/pokedex.json', import.meta.url), 'utf8'))
const eff = datos.eff
const T = Object.fromEntries(datos.types.map((t) => [t.key, t.id]))
const tiposDe = (nombre) => datos.species.find((s) => s.n === nombre).t
const orden = (ids) => ids.slice().sort((a, b) => a - b)

test('Charizard: le gana a planta, bicho, acero, hielo y lucha; cuidado con roca (doble), agua y electrico', () => {
  const t = tiposDe('Charizard')
  assert.deepEqual(orden(leGanaA(eff, t)), orden([T.grass, T.bug, T.steel, T.ice, T.fighting]))
  assert.deepEqual(cuidadoCon(eff, t), [{ tipo: T.rock, veces: 4 }, { tipo: T.water, veces: 2 }, { tipo: T.electric, veces: 2 }])
})

test('Gyarados: cuidado con electrico (doble) y roca', () => {
  assert.deepEqual(cuidadoCon(eff, tiposDe('Gyarados')), [{ tipo: T.electric, veces: 4 }, { tipo: T.rock, veces: 2 }])
})

test('Gengar: cuidado con tierra, fantasma, psiquico y siniestro; no le hacen nada normal ni lucha', () => {
  const t = tiposDe('Gengar')
  assert.deepEqual(orden(cuidadoCon(eff, t).map((x) => x.tipo)), orden([T.ground, T.ghost, T.psychic, T.dark]))
  const nada = aguanta(eff, t).filter((x) => x.veces === 0).map((x) => x.tipo)
  assert.deepEqual(orden(nada), orden([T.normal, T.fighting]))
})

test('Pikachu: le gana a agua y volador; cuidado solo con tierra; aguanta electrico, volador y acero', () => {
  const t = tiposDe('Pikachu')
  assert.deepEqual(orden(leGanaA(eff, t)), orden([T.water, T.flying]))
  assert.deepEqual(cuidadoCon(eff, t), [{ tipo: T.ground, veces: 2 }])
  assert.deepEqual(orden(aguanta(eff, t).map((x) => x.tipo)), orden([T.electric, T.flying, T.steel]))
})

test('Snorlax: no le gana a nadie, cuidado con lucha, a fantasma no le hace nada', () => {
  const t = tiposDe('Snorlax')
  assert.deepEqual(leGanaA(eff, t), [])
  assert.deepEqual(cuidadoCon(eff, t), [{ tipo: T.fighting, veces: 2 }])
  assert.deepEqual(aguanta(eff, t), [{ tipo: T.ghost, veces: 0 }])
})

test('aguanta: primero lo que no le hace nada, despues lo que casi no le hace', () => {
  // Bronzong (acero y psiquico): veneno no le hace nada; varios le hacen un cuarto.
  const lista = aguanta(eff, tiposDe('Bronzong'))
  assert.equal(lista[0].veces, 0)
  for (let i = 1; i < lista.length; i++) assert.ok(lista[i].veces >= lista[i - 1].veces)
})

test('escala: de 1 a 5, con los bordes justos', () => {
  assert.equal(escala(1), 1)
  assert.equal(escala(49), 1)
  assert.equal(escala(50), 2)
  assert.equal(escala(69), 2)
  assert.equal(escala(70), 3)
  assert.equal(escala(89), 3)
  assert.equal(escala(90), 4)
  assert.equal(escala(109), 4)
  assert.equal(escala(110), 5)
  assert.equal(escala(255), 5)
})

test('fuerzas: vida, fuerza (el mejor ataque), defensa (promedio) y velocidad', () => {
  // [vida, ataque, defensa, ataque especial, defensa especial, velocidad]
  const r = fuerzas([45, 49, 49, 65, 65, 45])
  assert.deepEqual(r.map((x) => x.nombre), ['Vida', 'Fuerza', 'Defensa', 'Velocidad'])
  assert.deepEqual(r.map((x) => x.puntos), [1, 2, 2, 1])
  assert.deepEqual(fuerzas([160, 110, 65, 65, 110, 30]).map((x) => x.puntos), [5, 5, 3, 1])
  assert.deepEqual(fuerzas([50, 40, 90, 120, 90, 90]).map((x) => x.puntos), [2, 5, 4, 4])
})
