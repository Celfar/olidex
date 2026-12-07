import { test } from 'node:test'
import assert from 'node:assert/strict'
import { contar, medallasNuevas, progreso, puntos, nivel, desbloqueados, medalla } from '../public/assets/js/logros.js'
import { MEDALLAS, NIVELES } from '../public/assets/js/config-logros.js'
import { AVATARES_INICIALES, COLORES_INICIALES } from '../public/assets/js/config.js'

// Catalogo chico de prueba: id -> tipos, generacion y si es legendario o singular.
const catalogo = new Map([
  [1, { t: [12, 4], gen: 1 }],
  [4, { t: [10], gen: 1 }],
  [25, { t: [13], gen: 1 }],
  [150, { t: [14], gen: 1, leg: true }],
  [151, { t: [14], gen: 1, myth: true }],
  [152, { t: [12], gen: 2 }],
  [249, { t: [14, 3], gen: 2, leg: true }],
])

/** @param {Partial<import('../public/assets/js/perfiles.js').Perfil>} datos */
const perfil = (datos = {}) => ({
  id: 'a', nombre: 'Leo', avatar: 25, color: 'rojo', marco: 'ninguno', creado: '',
  tengo: [], fav: [], vistos: [], gritos: [], aciertos: 0, medallas: [], ...datos,
})

const rango = (n) => Array.from({ length: n }, (_, i) => i + 1)

test('contar: cuenta cosas distintas y los tipos, regiones y leyendas de lo que vio', () => {
  const c = contar(perfil({ vistos: [1, 4, 150, 152, 249], gritos: [25], tengo: [1, 4], fav: [25], aciertos: 3 }), catalogo)
  assert.deepEqual(c, { vistos: 5, gritos: 1, tengo: 2, fav: 1, aciertos: 3, tipos: 5, regiones: 2, leyendas: 2 })
})

test('contar: un Pokemon que no esta en el catalogo no suma tipos ni regiones', () => {
  const c = contar(perfil({ vistos: [999] }), catalogo)
  assert.equal(c.vistos, 1)
  assert.equal(c.tipos, 0)
  assert.equal(c.regiones, 0)
  assert.equal(c.leyendas, 0)
})

test('contar: legendario y singular cuentan como leyenda', () => {
  assert.equal(contar(perfil({ vistos: [150, 151] }), catalogo).leyendas, 2)
})

test('medallasNuevas: al ver 10 distintos sale la primera medalla de vistos, una sola vez', () => {
  const primera = MEDALLAS.filter((m) => m.cuenta === 'vistos').sort((a, b) => a.meta - b.meta)[0]
  assert.equal(primera.meta, 10)
  const nueve = perfil({ vistos: rango(9) })
  assert.ok(!medallasNuevas(nueve, catalogo).includes(primera.id))
  const diez = perfil({ vistos: rango(10) })
  assert.ok(medallasNuevas(diez, catalogo).includes(primera.id))
  const yaLaTiene = perfil({ vistos: rango(10), medallas: [primera.id] })
  assert.ok(!medallasNuevas(yaLaTiene, catalogo).includes(primera.id))
})

test('medallasNuevas: llegar justo a la meta alcanza (no hace falta pasarla)', () => {
  for (const m of MEDALLAS) {
    const datos = { vistos: [], gritos: [], tengo: [], fav: [], aciertos: 0 }
    if (['vistos', 'gritos', 'tengo', 'fav'].includes(m.cuenta)) datos[m.cuenta] = rango(m.meta)
    else if (m.cuenta === 'aciertos') datos.aciertos = m.meta
    else continue
    assert.ok(medallasNuevas(perfil(datos), catalogo).includes(m.id), m.id)
    if (m.cuenta === 'aciertos') datos.aciertos = m.meta - 1
    else datos[m.cuenta] = rango(m.meta - 1)
    assert.ok(!medallasNuevas(perfil(datos), catalogo).includes(m.id), `${m.id} con uno menos`)
  }
})

test('medallasNuevas: perfil vacio no gana nada', () => {
  assert.deepEqual(medallasNuevas(perfil(), catalogo), [])
})

test('medallas de tipos, regiones y leyendas con su catalogo', () => {
  const tipos = MEDALLAS.find((m) => m.cuenta === 'tipos')
  const regiones = MEDALLAS.find((m) => m.cuenta === 'regiones')
  const leyendas = MEDALLAS.find((m) => m.cuenta === 'leyendas')
  assert.ok(tipos && regiones && leyendas)
  // Catalogo donde cada Pokemon tiene un tipo distinto y una region distinta.
  const grande = new Map(rango(30).map((i) => [i, { t: [((i - 1) % 18) + 1], gen: ((i - 1) % 9) + 1, leg: i <= 20 }]))
  const gano = medallasNuevas(perfil({ vistos: rango(30) }), grande)
  assert.ok(gano.includes(tipos.id))
  assert.ok(gano.includes(regiones.id))
  assert.ok(gano.includes(leyendas.id))
  const poco = medallasNuevas(perfil({ vistos: rango(8) }), grande)
  assert.ok(!poco.includes(tipos.id))
  assert.ok(!poco.includes(regiones.id))
  assert.ok(!poco.includes(leyendas.id))
})

test('desmarcar no quita una medalla ganada: la medalla queda y sigue sin volver a salir', () => {
  const m = MEDALLAS.find((x) => x.cuenta === 'tengo' && x.meta === 10)
  assert.ok(m)
  const desmarcado = perfil({ tengo: rango(3), medallas: [m.id] })
  assert.ok(!medallasNuevas(desmarcado, catalogo).includes(m.id))
  assert.ok(progreso(desmarcado, catalogo).find((p) => p.medalla.id === m.id)?.ganada)
  assert.ok(puntos(desmarcado) >= m.puntos)
})

test('progreso: una fila por medalla, con lo que lleva y la meta, sin pasarse de la meta', () => {
  const filas = progreso(perfil({ vistos: rango(15) }), catalogo)
  assert.equal(filas.length, MEDALLAS.length)
  const diez = filas.find((f) => f.medalla.cuenta === 'vistos' && f.medalla.meta === 10)
  assert.deepEqual([diez?.actual, diez?.ganada], [10, false])
  const cincuenta = filas.find((f) => f.medalla.cuenta === 'vistos' && f.medalla.meta === 50)
  assert.equal(cincuenta?.actual, 15)
})

test('puntos: suma solo las medallas ganadas que existen', () => {
  const [a, b] = MEDALLAS
  assert.equal(puntos(perfil()), 0)
  assert.equal(puntos(perfil({ medallas: [a.id] })), a.puntos)
  assert.equal(puntos(perfil({ medallas: [a.id, b.id, 'no-existe'] })), a.puntos + b.puntos)
})

test('nivel: arranca en 1 y sube al llegar justo al umbral', () => {
  assert.deepEqual(nivel(0), { nivel: 1, puntos: 0, desde: 0, hasta: NIVELES[1] })
  assert.equal(nivel(NIVELES[1] - 1).nivel, 1)
  assert.equal(nivel(NIVELES[1]).nivel, 2)
  assert.equal(nivel(NIVELES[2]).desde, NIVELES[2])
})

test('nivel: en el ultimo nivel no hay siguiente', () => {
  const tope = NIVELES[NIVELES.length - 1]
  const n = nivel(tope + 500)
  assert.equal(n.nivel, NIVELES.length)
  assert.equal(n.hasta, null)
})

test('desbloqueados: arranca con lo inicial y suma los premios de las medallas ganadas', () => {
  const base = desbloqueados(perfil())
  assert.deepEqual(base.avatares, AVATARES_INICIALES)
  assert.deepEqual(base.colores, COLORES_INICIALES)
  assert.deepEqual(base.marcos, ['ninguno'])
  const conPremio = MEDALLAS.filter((m) => m.premio)
  const todo = desbloqueados(perfil({ medallas: conPremio.map((m) => m.id) }))
  for (const m of conPremio) {
    /** @type {Array<string|number>} */
    const lista = { avatar: todo.avatares, color: todo.colores, marco: todo.marcos }[m.premio.tipo]
    assert.ok(lista.includes(m.premio.valor), m.id)
  }
  assert.equal(new Set(todo.avatares).size, todo.avatares.length)
})

test('definiciones: ids unicos, metas positivas, cuenta conocida, premio valido y una pista para cada una', () => {
  const ids = new Set()
  const cuentas = ['vistos', 'gritos', 'tengo', 'fav', 'aciertos', 'tipos', 'regiones', 'leyendas']
  for (const m of MEDALLAS) {
    assert.ok(!ids.has(m.id), `repetida ${m.id}`)
    ids.add(m.id)
    assert.ok(cuentas.includes(m.cuenta), m.id)
    assert.ok(Number.isInteger(m.meta) && m.meta > 0, m.id)
    assert.ok(Number.isInteger(m.puntos) && m.puntos > 0, m.id)
    assert.ok(m.nombre && m.pista, m.id)
    if (m.premio) assert.ok(['avatar', 'color', 'marco'].includes(m.premio.tipo), m.id)
  }
  for (let i = 1; i < NIVELES.length; i++) assert.ok(NIVELES[i] > NIVELES[i - 1])
  // El ultimo nivel pide justo todas las medallas: si se agrega una, hay que mover los niveles.
  assert.equal(NIVELES[NIVELES.length - 1], MEDALLAS.reduce((s, m) => s + m.puntos, 0))
  assert.equal(NIVELES[0], 0)
})

test('medalla: encuentra por id y devuelve null si no existe', () => {
  assert.equal(medalla('vistos-50')?.nombre, MEDALLAS.find((m) => m.id === 'vistos-50')?.nombre)
  assert.equal(medalla('vistos-50')?.id, 'vistos-50')
  assert.equal(medalla('no-existe'), null)
})
