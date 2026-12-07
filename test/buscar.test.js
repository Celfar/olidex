import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { MAX_BUSQUEDA, buscar, sugerir, normalizar, distancia } from '../public/assets/js/buscar.js'

const datos = JSON.parse(readFileSync(new URL('../public/data/pokedex.json', import.meta.url), 'utf8'))
const todos = datos.species
const primero = (q) => buscar(todos, q)[0]?.n

test('normalizar: sin tildes, sin mayusculas, sin espacios ni signos', () => {
  assert.equal(normalizar('Flabébé'), 'flabebe')
  assert.equal(normalizar('Mr. Mime'), 'mrmime')
  assert.equal(normalizar('Ho-Oh'), 'hooh')
  assert.equal(normalizar('Farfetch\u2019d'), 'farfetchd')
  assert.equal(normalizar('  PIKA  '), 'pika')
})

test('distancia: cuenta letras cambiadas, de mas, de menos y dos dadas vuelta', () => {
  assert.equal(distancia('pikachu', 'pikachu'), 0)
  assert.equal(distancia('picachu', 'pikachu'), 1)
  assert.equal(distancia('pikchu', 'pikachu'), 1)
  assert.equal(distancia('pikaachu', 'pikachu'), 1)
  assert.equal(distancia('pikahcu', 'pikachu'), 1)
  assert.equal(distancia('', 'abc'), 3)
  assert.equal(distancia('abc', ''), 3)
  assert.equal(distancia('gato', 'pato'), 1)
  assert.equal(distancia('ab', 'ba'), 1)
  assert.equal(distancia('kitten', 'sitting'), 3)
})

test('distancia con tope: corta apenas se pasa y devuelve tope + 1', () => {
  assert.equal(distancia('abcdef', 'uvwxyz', 1), 2)
  assert.equal(distancia('kitten', 'sitting', 2), 3)
  assert.equal(distancia('kitten', 'sitting', 3), 3)
  assert.equal(distancia('pikachu', 'pikachu', 0), 0)
  assert.equal(distancia('picachu', 'pikachu', 1), 1)
})

test('buscar: nombre exacto, sin importar mayusculas ni tildes', () => {
  assert.equal(primero('pikachu'), 'Pikachu')
  assert.equal(primero('PIKACHU'), 'Pikachu')
  assert.equal(primero('flabebe'), 'Flabébé')
})

test('buscar: el principio del nombre va antes que una parte del medio', () => {
  const r = buscar(todos, 'pika').map((s) => s.n)
  assert.equal(r[0], 'Pikachu')
  assert.ok(r.includes('Pikipek') === false || r.indexOf('Pikachu') < r.indexOf('Pikipek'))
  const char = buscar(todos, 'char').map((s) => s.n)
  assert.deepEqual(char.slice(0, 3), ['Charmander', 'Charmeleon', 'Charizard'])
})

test('buscar: perdona errores de escritura de un chico', () => {
  assert.equal(primero('picachu'), 'Pikachu')
  assert.equal(primero('pikahcu'), 'Pikachu')
  assert.equal(primero('charizar'), 'Charizard')
  assert.equal(primero('charisard'), 'Charizard')
  assert.equal(primero('bulvasaur'), 'Bulbasaur')
  assert.equal(primero('squirtel'), 'Squirtle')
  assert.equal(primero('mewto'), 'Mewtwo')
  assert.equal(primero('jigglipuff'), 'Jigglypuff')
  // Sin vocales: dos letras de menos, justo el margen para 8 letras.
  assert.equal(primero('chrmnder'), 'Charmander')
})

test('buscar: con signos y espacios en el nombre', () => {
  assert.equal(primero('mr mime'), 'Mr. Mime')
  assert.equal(primero('ho oh'), 'Ho-Oh')
  assert.equal(primero('tapu koko'), 'Tapu Koko')
  assert.deepEqual(buscar(todos, 'nidoran').slice(0, 2).map((s) => s.id).sort(), [29, 32])
})

test('buscar: por numero, con o sin numeral y ceros', () => {
  assert.equal(primero('25'), 'Pikachu')
  assert.equal(primero('#25'), 'Pikachu')
  assert.equal(primero('0025'), 'Pikachu')
  assert.equal(primero('#0006'), 'Charizard')
  const r = buscar(todos, '15').map((s) => s.id)
  assert.equal(r[0], 15)
  assert.ok(r.every((id) => String(id).startsWith('15')))
  assert.ok(r.includes(150) && r.includes(151))
})

test('buscar: tambien en ingles cuando el nombre cambia en castellano', () => {
  const conIngles = todos.find((s) => s.en)
  assert.ok(conIngles)
  assert.ok(buscar(todos, conIngles.en).some((s) => s.id === conIngles.id))
})

test('buscar: con letras cortas no adivina (evita resultados de cualquier cosa)', () => {
  assert.deepEqual(buscar(todos, 'zzz'), [])
  assert.deepEqual(buscar(todos, 'xqzw'), [])
  assert.deepEqual(buscar(todos, '   '), todos)
})

test('buscar: respeta la lista que recibe (por ejemplo, solo los que tiene)', () => {
  const pocos = todos.filter((s) => [1, 4, 7].includes(s.id))
  assert.deepEqual(buscar(pocos, 'char').map((s) => s.id), [4])
  assert.deepEqual(buscar(pocos, 'pikachu'), [])
})

test('sugerir: cuando no encuentra nada, propone el nombre mas parecido', () => {
  assert.equal(sugerir(todos, 'pickachuu')?.n, 'Pikachu')
  assert.equal(sugerir(todos, 'charmandderr')?.n, 'Charmander')
  assert.equal(sugerir(todos, 'qwertyuiop'), null)
  assert.equal(sugerir(todos, '25'), null)
  assert.equal(sugerir(todos, 'ab'), null)
  assert.equal(sugerir(todos, 'abc'), null)
})

test('sugerir: con 4 letras ya sugiere, y con dos errores justos tambien', () => {
  assert.equal(sugerir(todos, 'onyx')?.n, 'Onix')
  assert.equal(sugerir(todos, 'pkachuu')?.n, 'Pikachu')
})

test('sugerir: si dos se parecen igual, gana el de numero mas chico', () => {
  assert.equal(sugerir(todos, 'nidoranx')?.id, 29)
})

test('buscar: por numero, una lista ordenada por nombre igual sale por numero', () => {
  const porNombre = todos.slice().sort((a, b) => a.n.localeCompare(b.n))
  assert.deepEqual(buscar(porNombre, '25').slice(0, 3).map((s) => s.id), [25, 250, 251])
})

test('buscar: con 6 letras ya perdona dos errores (el borde de la tolerancia)', () => {
  // "bulbsr" contra "bulbas" y "snrolx" contra "snorlax" son dos errores: con 5 letras no alcanzaria.
  assert.equal(primero('bulbsr'), 'Bulbasaur')
  assert.equal(primero('snrolx'), 'Snorlax')
  // Con 5 letras, uno solo: "gengr" anda, "gnegr" (dos errores) no adivina.
  assert.equal(primero('gengr'), 'Gengar')
  assert.deepEqual(buscar(todos, 'gnegr').map((s) => s.n).includes('Gengar'), false)
})

test('buscar: un nombre en ingles vacio o que no es texto se ignora sin romper', () => {
  const raros = [{ id: 1, n: 'Bulbasaur', en: '' }, { id: 2, n: 'Ivysaur', en: /** @type {any} */ (123) }, { id: 3, n: 'Venusaur' }]
  assert.deepEqual(buscar(raros, 'saur').map((s) => s.id), [1, 2, 3])
  assert.deepEqual(buscar(raros, 'ivysaurr').map((s) => s.id), [2])
  assert.equal(sugerir(raros, 'venusaurr')?.id, 3)
})

test('regresion: pegar un texto enorme no traba el buscador', () => {
  const largo = 'pikachu'.repeat(300)
  const t0 = performance.now()
  buscar(todos, largo)
  sugerir(todos, largo)
  assert.ok(performance.now() - t0 < 400, 'tarda demasiado')
  assert.equal(MAX_BUSQUEDA, 40)
  // Lo que pasa de 40 letras no cuenta: con 40 letras de Pikachu y basura atras, encuentra lo mismo.
  const cuarenta = 'pikachu'.repeat(6).slice(0, 40)
  assert.deepEqual(buscar(todos, cuarenta + 'zzzz').map((s) => s.id), buscar(todos, cuarenta).map((s) => s.id))
})
