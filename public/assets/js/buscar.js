// Busqueda para un chico de 9: sin tildes ni mayusculas, por numero, y perdonando errores de escritura
// ("picachu", "charisard", "squirtel"). Funciones puras, se prueban con node --test.
//
// Orden de los resultados (puntaje mas bajo primero, y a igual puntaje por numero):
//   0 el nombre es exactamente lo escrito
//   1 el nombre empieza con lo escrito
//   2 el nombre tiene lo escrito en el medio
//   3 + errores: se parece, con 1 error (4 o 5 letras) o hasta 2 (6 letras o mas). Con 3 letras o menos no se adivina.

/** @typedef {{id:number, n:string, en?:string}} ConNombre */

/** Minusculas, sin tildes y solo letras y numeros: "Mr. Mime" queda "mrmime". @param {string} texto */
/** Mas letras que esto no ayudan a encontrar nada y vuelven lenta la busqueda si alguien pega un texto largo. */
export const MAX_BUSQUEDA = 40

export function normalizar(texto) {
  return texto.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '')
}

/**
 * Como suena en castellano: c y qu como k, z como s, v como b, y como i, ph como f, h muda (salvo en "ch").
 * Asi "picachu", "charisard" y "bulvasaur" quedan iguales al nombre real.
 * @param {string} t texto ya normalizado
 */
function sonido(t) {
  return t
    .replace(/ph/g, 'f')
    .replace(/qu/g, 'k')
    .replace(/c(?![ehi])/g, 'k')
    .replace(/z/g, 's')
    .replace(/v/g, 'b')
    .replace(/y/g, 'i')
    .replace(/(^|[^c])h/g, '$1')
}

/**
 * Cuantas letras hay que cambiar, agregar, sacar o dar vuelta (dos seguidas) para pasar de a a b.
 * Con `tope`, deja de contar apenas sabe que se pasa y devuelve tope + 1 (la busqueda corre en cada tecla).
 * @param {string} a @param {string} b @param {number} [tope]
 */
export function distancia(a, b, tope = Infinity) {
  const n = b.length
  let antes = new Array(n + 1).fill(0)
  let fila = Array.from({ length: n + 1 }, (_, j) => j)
  for (let i = 1; i <= a.length; i++) {
    const nueva = new Array(n + 1)
    nueva[0] = i
    let menor = i
    for (let j = 1; j <= n; j++) {
      const cambio = a[i - 1] === b[j - 1] ? 0 : 1
      let v = Math.min(fila[j] + 1, nueva[j - 1] + 1, fila[j - 1] + cambio)
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, antes[j - 2] + 1) // mutar:ignorar (con i 1 a[-1] no existe y la condicion es falsa igual)
      nueva[j] = v
      if (v < menor) menor = v // mutar:ignorar (con v igual a menor queda el mismo minimo)
    }
    if (menor > tope) return tope + 1
    antes = fila
    fila = nueva
  }
  return fila[n]
}

/** @type {WeakMap<object, Array<{tal:string, suena:string}>>} */
const formas = new WeakMap()

/** Los nombres del Pokemon (castellano e ingles) ya normalizados, guardados para no recalcular. @param {ConNombre} s */
function nombres(s) {
  let f = formas.get(s)
  if (!f) {
    f = [s.n, s.en].filter((x) => typeof x === 'string' && x).map((x) => {
      const tal = normalizar(/** @type {string} */ (x))
      return { tal, suena: sonido(tal) }
    })
    formas.set(s, f)
  }
  return f
}

const tolerancia = (/** @type {number} */ largo) => (largo >= 6 ? 2 : largo >= 4 ? 1 : 0)

/**
 * Puntaje de un Pokemon para lo escrito (q ya normalizado). Infinity si no tiene nada que ver.
 * @param {ConNombre} s @param {string} q @param {string} qSuena
 */
function puntaje(s, q, qSuena) {
  let mejor = Infinity
  const tol = tolerancia(q.length)
  for (const { tal, suena } of nombres(s)) {
    if (tal === q) return 0
    if (tal.startsWith(q)) mejor = Math.min(mejor, 1)
    else if (tal.includes(q)) mejor = Math.min(mejor, 2)
    else if (tol) {
      // La distancia nunca es menor que la diferencia de largo: si ya se pasa, no se calcula.
      const cerca = (/** @type {string} */ a, /** @type {string} */ b) => (Math.abs(a.length - b.length) > tol ? Infinity : distancia(a, b, tol))
      const errores = Math.min(
        cerca(q, tal), cerca(q, tal.slice(0, q.length)),
        cerca(qSuena, suena), cerca(qSuena, suena.slice(0, qSuena.length)),
      )
      if (errores <= tol) mejor = Math.min(mejor, 3 + errores)
    }
  }
  return mejor
}

/** Lo escrito como numero ("25", "#25", "0025"), o null si no es un numero. @param {string} q */
function comoNumero(q) {
  const m = /^#?\s*(\d+)$/.exec(q.trim())
  return m ? Number(m[1]) : null
}

/**
 * Los Pokemon de la lista que coinciden con lo escrito, del mas parecido al menos.
 * @template {ConNombre} T
 * @param {T[]} lista @param {string} texto
 * @returns {T[]}
 */
export function buscar(lista, texto) {
  const num = comoNumero(texto)
  if (num !== null) {
    const prefijo = String(num)
    // Por numero: el exacto sale primero solo, porque es el mas chico de los que empiezan asi (25, 250, 251...).
    return lista.filter((s) => String(s.id).startsWith(prefijo)).sort((a, b) => a.id - b.id)
  }
  const q = normalizar(texto).slice(0, MAX_BUSQUEDA)
  if (!q) return lista
  const qSuena = sonido(q)
  return lista
    .map((s) => ({ s, p: puntaje(s, q, qSuena) }))
    .filter((x) => x.p !== Infinity)
    .sort((a, b) => a.p - b.p || a.s.id - b.s.id)
    .map((x) => x.s)
}

/**
 * Para "¿Quisiste decir...?": el nombre mas parecido cuando buscar no encontro nada. null si nada se parece.
 * @template {ConNombre} T
 * @param {T[]} lista @param {string} texto
 * @returns {T|null}
 */
export function sugerir(lista, texto) {
  if (comoNumero(texto) !== null) return null
  const q = normalizar(texto).slice(0, MAX_BUSQUEDA)
  if (q.length < 4) return null
  const qSuena = sonido(q)
  const tope = Math.max(2, Math.floor(q.length / 3))
  /** @type {T|null} */
  let mejor = null
  let menos = Infinity
  for (const s of lista) {
    for (const { tal, suena } of nombres(s)) {
      const errores = Math.min(distancia(q, tal, tope), distancia(qSuena, suena, tope))
      if (errores < menos) { menos = errores; mejor = s }
    }
  }
  return menos <= tope ? mejor : null
}
