import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  MAX_PERFILES, MAX_NOMBRE, MAX_ACIERTOS, estadoVacio, leerEstado, guardarEstado, crearPerfil, editarPerfil, borrarPerfil,
  elegirPerfil, perfilActivo, alternar, anotar, acertar, heredarViejo, limpiarNombre, ganarMedallas,
} from '../public/assets/js/perfiles.js'

let n = 0
const nuevoId = () => `p${++n}`
const base = (nombre = 'Leo') => crearPerfil(estadoVacio(), { nombre, avatar: 25, color: 'rojo' }, nuevoId)

test('crear un perfil lo deja activo y vacio', () => {
  const r = base()
  assert.equal(r.error, undefined)
  assert.equal(r.estado.perfiles.length, 1)
  assert.equal(r.estado.activo, r.perfil.id)
  assert.deepEqual(r.perfil.tengo, [])
  assert.deepEqual(r.perfil.fav, [])
  assert.equal(perfilActivo(r.estado)?.nombre, 'Leo')
})

test('no se crean mas de 4 perfiles', () => {
  let estado = estadoVacio()
  for (let i = 0; i < MAX_PERFILES; i++) {
    const r = crearPerfil(estado, { nombre: `Chico ${i}`, avatar: 1, color: 'azul' }, nuevoId)
    assert.equal(r.error, undefined)
    estado = r.estado
  }
  const quinto = crearPerfil(estado, { nombre: 'Otro', avatar: 1, color: 'azul' }, nuevoId)
  assert.equal(quinto.error, 'tope')
  assert.equal(quinto.estado.perfiles.length, MAX_PERFILES)
})

test('el nombre se limpia: espacios, controles, invisibles y largo', () => {
  assert.equal(limpiarNombre('  Leo   Gomez  '), 'Leo Gomez')
  assert.equal(limpiarNombre('L\u0000e\u200Bo'), 'Leo')
  assert.equal(limpiarNombre('a'.repeat(50)).length, MAX_NOMBRE)
  assert.equal([...limpiarNombre('😀'.repeat(30))].length, MAX_NOMBRE)
  assert.equal(limpiarNombre(42), '')
})

test('nombre vacio no crea perfil', () => {
  const r = crearPerfil(estadoVacio(), { nombre: '   ', avatar: 25, color: 'rojo' }, nuevoId)
  assert.equal(r.error, 'nombre')
  assert.equal(r.estado.perfiles.length, 0)
})

test('avatar o color invalidos caen en los de siempre', () => {
  const r = crearPerfil(estadoVacio(), { nombre: 'Leo', avatar: 99999, color: '<script>' }, nuevoId)
  assert.equal(r.perfil.avatar, 25)
  assert.equal(r.perfil.color, 'rojo')
})

test('alternar marca y desmarca, sin duplicar, por perfil', () => {
  let { estado, perfil } = base()
  estado = crearPerfil(estado, { nombre: 'Hermano', avatar: 4, color: 'azul' }, nuevoId).estado
  estado = alternar(estado, perfil.id, 'tengo', 25)
  estado = alternar(estado, perfil.id, 'tengo', 6)
  estado = alternar(estado, perfil.id, 'fav', 25)
  const oli = estado.perfiles.find((p) => p.id === perfil.id)
  const hermano = estado.perfiles.find((p) => p.id !== perfil.id)
  assert.deepEqual(oli.tengo, [25, 6])
  assert.deepEqual(oli.fav, [25])
  assert.deepEqual(hermano.tengo, [])
  estado = alternar(estado, perfil.id, 'tengo', 25)
  assert.deepEqual(estado.perfiles.find((p) => p.id === perfil.id).tengo, [6])
})

test('alternar ignora ids que no son Pokemon y listas que no existen', () => {
  const { estado, perfil } = base()
  assert.deepEqual(alternar(estado, perfil.id, 'tengo', 0).perfiles[0].tengo, [])
  assert.deepEqual(alternar(estado, perfil.id, 'tengo', 1026).perfiles[0].tengo, [])
  assert.deepEqual(alternar(estado, perfil.id, 'tengo', 2.5).perfiles[0].tengo, [])
  assert.equal(alternar(estado, perfil.id, 'otra', 1), estado)
  assert.equal(alternar(estado, 'no-existe', 'tengo', 1), estado)
})

test('anotar cuenta Pokemon distintos, no veces', () => {
  let { estado, perfil } = base()
  for (let i = 0; i < 5; i++) estado = anotar(estado, perfil.id, 'vistos', 25)
  estado = anotar(estado, perfil.id, 'vistos', 1)
  estado = anotar(estado, perfil.id, 'gritos', 25)
  assert.deepEqual(perfilActivo(estado).vistos, [25, 1])
  assert.deepEqual(perfilActivo(estado).gritos, [25])
})

test('acertar en el juego suma el acierto y el Pokemon pasa al album', () => {
  let { estado, perfil } = base()
  estado = acertar(estado, perfil.id, 25)
  estado = acertar(estado, perfil.id, 6)
  assert.equal(perfilActivo(estado).aciertos, 2)
  assert.deepEqual(perfilActivo(estado).tengo, [25, 6])
})

test('acertar uno que ya tenia suma el acierto pero no lo repite ni lo saca del album', () => {
  let { estado, perfil } = base()
  estado = acertar(estado, perfil.id, 25)
  estado = acertar(estado, perfil.id, 25)
  assert.equal(perfilActivo(estado).aciertos, 2)
  assert.deepEqual(perfilActivo(estado).tengo, [25])
})

test('acertar con un numero que no es un Pokemon no cambia nada', () => {
  const { estado, perfil } = base()
  assert.equal(acertar(estado, perfil.id, 0), estado)
  assert.equal(acertar(estado, perfil.id, 99999), estado)
})

test('editar cambia solo lo que se manda y valida', () => {
  let { estado, perfil } = base()
  estado = alternar(estado, perfil.id, 'tengo', 7)
  estado = editarPerfil(estado, perfil.id, { color: 'verde' })
  const p = perfilActivo(estado)
  assert.equal(p.color, 'verde')
  assert.equal(p.nombre, 'Leo')
  assert.deepEqual(p.tengo, [7])
  assert.equal(perfilActivo(editarPerfil(estado, perfil.id, { nombre: '  ' })).nombre, 'Leo')
  assert.equal(perfilActivo(editarPerfil(estado, perfil.id, { avatar: 133 })).avatar, 133)
  assert.equal(perfilActivo(editarPerfil(estado, perfil.id, { marco: 'oro' })).marco, 'oro')
})

test('borrar un perfil y elegir otro', () => {
  let { estado, perfil } = base()
  const r2 = crearPerfil(estado, { nombre: 'Hermano', avatar: 4, color: 'azul' }, nuevoId)
  estado = elegirPerfil(r2.estado, perfil.id)
  assert.equal(estado.activo, perfil.id)
  estado = borrarPerfil(estado, perfil.id)
  assert.equal(estado.perfiles.length, 1)
  assert.equal(estado.activo, null)
  assert.equal(elegirPerfil(estado, 'no-existe').activo, null)
})

test('guardar y leer devuelve lo mismo', () => {
  let { estado, perfil } = base()
  estado = alternar(estado, perfil.id, 'fav', 150)
  estado = anotar(estado, perfil.id, 'vistos', 150)
  assert.deepEqual(leerEstado(guardarEstado(estado)), estado)
})

test('datos rotos o ajenos no rompen: arranca vacio', () => {
  for (const malo of [null, '', 'no es json', '[]', '{"version":99}', '{"perfiles":"x"}', '42']) {
    assert.deepEqual(leerEstado(malo), estadoVacio(), String(malo))
  }
})

test('al leer se limpian perfiles y listas con basura, y se respeta el tope', () => {
  const sucio = {
    version: 1,
    activo: 'fantasma',
    perfiles: [
      { id: 'a', nombre: ' Leo ', avatar: 25, color: 'rojo', tengo: [1, 1, 'x', 5000, 25], fav: 'nada', vistos: [3] },
      { id: 'b', nombre: '', avatar: 25, color: 'rojo' },
      { nombre: 'sin id' },
      'basura',
      { id: 'a', nombre: 'repetido' },
      { id: 'c', nombre: 'C', avatar: 1, color: 'azul' },
      { id: 'd', nombre: 'D', avatar: 1, color: 'azul' },
      { id: 'e', nombre: 'E', avatar: 1, color: 'azul' },
      { id: 'f', nombre: 'F', avatar: 1, color: 'azul' },
    ],
  }
  const e = leerEstado(JSON.stringify(sucio))
  assert.deepEqual(e.perfiles.map((p) => p.id), ['a', 'c', 'd', 'e'])
  assert.equal(e.activo, null)
  assert.deepEqual(e.perfiles[0].tengo, [1, 25])
  assert.deepEqual(e.perfiles[0].fav, [])
  assert.equal(e.perfiles[0].nombre, 'Leo')
})

test('los capturados de la version vieja pasan al primer perfil que se crea, una sola vez', () => {
  let estado = heredarViejo(estadoVacio(), '[25, 6, "x", 9999]')
  assert.deepEqual(estado.heredado, [25, 6])
  const r = crearPerfil(estado, { nombre: 'Leo', avatar: 25, color: 'rojo' }, nuevoId)
  assert.deepEqual(r.perfil.tengo, [25, 6])
  assert.deepEqual(r.estado.heredado, [])
  const r2 = crearPerfil(r.estado, { nombre: 'Otro', avatar: 1, color: 'azul' }, nuevoId)
  assert.deepEqual(r2.perfil.tengo, [])
})

test('heredar no pisa si ya hay perfiles, y tolera basura', () => {
  const { estado } = base()
  assert.equal(heredarViejo(estado, '[1,2]'), estado)
  assert.deepEqual(heredarViejo(estadoVacio(), 'no json').heredado, [])
  assert.deepEqual(heredarViejo(estadoVacio(), null).heredado, [])
})

test('los bordes de la Pokedex: 1 y 1025 valen, 0 y 1026 no', () => {
  let { estado, perfil } = base()
  estado = alternar(estado, perfil.id, 'tengo', 1)
  estado = alternar(estado, perfil.id, 'tengo', 1025)
  estado = anotar(estado, perfil.id, 'vistos', 1)
  estado = anotar(estado, perfil.id, 'vistos', 1025)
  estado = anotar(estado, perfil.id, 'vistos', 1026)
  assert.deepEqual(perfilActivo(estado).tengo, [1, 1025])
  assert.deepEqual(perfilActivo(estado).vistos, [1, 1025])
  assert.equal(perfilActivo(editarPerfil(estado, perfil.id, { avatar: 1025 })).avatar, 1025)
  assert.equal(perfilActivo(editarPerfil(estado, perfil.id, { avatar: 1026 })).avatar, 25)
})

test('anotar ignora lo que no es vistos o gritos, ids raros y perfiles que no existen', () => {
  const { estado, perfil } = base()
  assert.equal(anotar(estado, perfil.id, 'tengo', 25), estado)
  assert.equal(anotar(estado, perfil.id, 'vistos', 0), estado)
  assert.equal(anotar(estado, 'no-existe', 'vistos', 25), estado)
  const visto = anotar(estado, perfil.id, 'gritos', 25)
  assert.equal(anotar(visto, perfil.id, 'gritos', 25), visto, 'repetir devuelve el mismo estado, sin guardar de nuevo')
})

test('sumar un acierto a un perfil que no existe no cambia nada', () => {
  const { estado } = base()
  assert.equal(acertar(estado, 'no-existe', 25), estado)
})

test('ganarMedallas: suma sin repetir, nunca saca, y sin medallas nuevas devuelve el mismo estado', () => {
  let { estado, perfil } = base()
  estado = ganarMedallas(estado, perfil.id, ['vistos-10'])
  estado = ganarMedallas(estado, perfil.id, ['vistos-10', 'fav-1'])
  assert.deepEqual(perfilActivo(estado).medallas, ['vistos-10', 'fav-1'])
  // main.js usa la identidad del estado para no guardar ni avisar cuando no hay nada nuevo.
  assert.equal(ganarMedallas(estado, perfil.id, []), estado)
  assert.equal(ganarMedallas(estado, 'no-existe', ['tengo-1']), estado)
  // El perfil del hermano no se toca.
  const r2 = crearPerfil(estado, { nombre: 'Sol', avatar: 4, color: 'azul' }, nuevoId)
  const otro = ganarMedallas(r2.estado, r2.perfil.id, ['tengo-1'])
  assert.deepEqual(otro.perfiles.find((p) => p.id === perfil.id).medallas, ['vistos-10', 'fav-1'])
})

test('el nombre cortado no termina en espacio', () => {
  const nombre = limpiarNombre('a'.repeat(19) + ' bcd')
  assert.equal(nombre, 'a'.repeat(19))
  assert.equal(limpiarNombre('\u2028Leo\u202E\uFEFF\u2060'), 'Leo')
})

test('borrar a otro perfil deja elegido al que juega', () => {
  let { estado, perfil } = base()
  const r2 = crearPerfil(estado, { nombre: 'Sol', avatar: 4, color: 'azul' }, nuevoId)
  estado = elegirPerfil(r2.estado, perfil.id)
  estado = borrarPerfil(estado, r2.perfil.id)
  assert.equal(estado.activo, perfil.id)
  assert.equal(estado.perfiles.length, 1)
  assert.equal(estado.perfiles[0].id, perfil.id, 'queda el que no se borro')
})

test('crear guarda la fecha del dia y el marco de entrada', () => {
  const { perfil } = base()
  assert.match(perfil.creado, /^\d{4}-\d{2}-\d{2}$/)
  assert.equal(perfil.marco, 'ninguno')
})

test('al leer: ids largos, aciertos raros, marcos, fechas y medallas con basura', () => {
  const id40 = 'x'.repeat(40)
  const crudo = {
    version: 1,
    activo: id40,
    heredado: [4, 4, 'x'],
    perfiles: [
      {
        id: id40, nombre: 'Leo', avatar: 0, color: 'dorado', marco: 'oro', creado: '2026-12-01T10:00:00Z',
        aciertos: 7, medallas: ['vistos-10', 'vistos-10', 5, 'm'.repeat(41), 'm'.repeat(40)],
        tengo: [], fav: [], vistos: [], gritos: [],
      },
      { id: 'y'.repeat(41), nombre: 'Largo' },
      { id: 'n', nombre: 'Neg', aciertos: -3, marco: 'diamante', creado: 20261201 },
      { id: 'd', nombre: 'Dec', aciertos: 2.5 },
      { id: '', nombre: 'Vacio' },
      null,
      42,
    ],
  }
  const e = leerEstado(JSON.stringify(crudo))
  assert.deepEqual(e.perfiles.map((p) => p.id), [id40, 'n', 'd'])
  assert.equal(e.activo, id40)
  assert.deepEqual(e.heredado, [4])
  const [oli, neg, dec] = e.perfiles
  assert.equal(oli.avatar, 25)
  assert.equal(oli.color, 'rojo')
  assert.equal(oli.marco, 'oro')
  assert.equal(oli.creado, '2026-12-01')
  assert.equal(oli.aciertos, 7)
  assert.deepEqual(oli.medallas, ['vistos-10'])
  assert.equal(neg.aciertos, 0)
  assert.equal(neg.marco, 'ninguno')
  assert.equal(neg.creado, '')
  assert.deepEqual(neg.medallas, [])
  assert.equal(dec.aciertos, 0)
})

test('regresion: un tab o un salto de linea en el nombre separa palabras, no las pega', () => {
  assert.equal(limpiarNombre('Leo\tde\nla casa'), 'Leo de la casa')
})

test('una version que no se conoce arranca vacia aunque traiga perfiles', () => {
  const otra = { version: 2, activo: 'a', perfiles: [{ id: 'a', nombre: 'Leo' }], heredado: [] }
  assert.deepEqual(leerEstado(JSON.stringify(otra)), estadoVacio())
})

test('regresion: una copia armada a mano no mete medallas inventadas ni aciertos gigantes', () => {
  const armada = {
    version: 1, activo: 'a', heredado: [],
    perfiles: [{ id: 'a', nombre: 'Leo', aciertos: 1e300, medallas: ['vistos-10', ...Array.from({ length: 500 }, (_, i) => `falsa-${i}`)] }],
  }
  const oli = leerEstado(JSON.stringify(armada)).perfiles[0]
  assert.deepEqual(oli.medallas, ['vistos-10'])
  assert.equal(oli.aciertos, MAX_ACIERTOS)
  const muchos = { ...armada, perfiles: [{ id: 'a', nombre: 'Leo', aciertos: 5_000_000 }] }
  assert.equal(leerEstado(JSON.stringify(muchos)).perfiles[0].aciertos, MAX_ACIERTOS)
  const justo = { ...armada, perfiles: [{ id: 'a', nombre: 'Leo', aciertos: MAX_ACIERTOS }] }
  assert.equal(leerEstado(JSON.stringify(justo)).perfiles[0].aciertos, MAX_ACIERTOS)
})
