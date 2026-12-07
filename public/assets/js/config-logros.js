// Medallas, puntos y niveles. Se pueden tocar sin entrar a la logica (logros.js).
//
// cuenta: que se mide.
//   vistos    fichas distintas que abrio
//   gritos    gritos distintos que escucho
//   tengo     Pokemon ganados (adivinados en "¿Quién es?"; antes se marcaban a mano)
//   fav       favoritos
//   aciertos  respuestas bien en "Quien es"
//   tipos     tipos distintos entre los que vio (hay 18)
//   regiones  regiones distintas entre los que vio (hay 9)
//   leyendas  legendarios o singulares distintos que vio
// meta: a cuanto hay que llegar. puntos: lo que suma al nivel. premio: lo que se desbloquea para el perfil.

/**
 * @typedef {'vistos'|'gritos'|'tengo'|'fav'|'aciertos'|'tipos'|'regiones'|'leyendas'} Cuenta
 * @typedef {{tipo:'avatar'|'color'|'marco', valor:number|string}} Premio
 * @typedef {{id:string, nombre:string, pista:string, icono:Parameters<typeof import('./dom.js').icono>[0], cuenta:Cuenta, meta:number, puntos:number, premio?:Premio}} Medalla
 */

/** @type {Medalla[]} */
export const MEDALLAS = [
  { id: 'vistos-10', nombre: 'Explorador', pista: 'Mirá 10 Pokémon distintos', icono: 'lupa', cuenta: 'vistos', meta: 10, puntos: 10, premio: { tipo: 'avatar', valor: 133 } },
  { id: 'vistos-50', nombre: 'Investigador', pista: 'Mirá 50 Pokémon distintos', icono: 'lupa', cuenta: 'vistos', meta: 50, puntos: 20, premio: { tipo: 'color', valor: 'violeta' } },
  { id: 'vistos-150', nombre: 'Pokédex en mano', pista: 'Mirá 150 Pokémon distintos', icono: 'lupa', cuenta: 'vistos', meta: 150, puntos: 40, premio: { tipo: 'avatar', valor: 143 } },
  { id: 'vistos-400', nombre: 'Enciclopedia', pista: 'Mirá 400 Pokémon distintos', icono: 'lupa', cuenta: 'vistos', meta: 400, puntos: 80, premio: { tipo: 'marco', valor: 'oro' } },
  { id: 'vistos-1025', nombre: 'Los vi a todos', pista: 'Mirá los 1025 Pokémon', icono: 'lupa', cuenta: 'vistos', meta: 1025, puntos: 200, premio: { tipo: 'avatar', valor: 151 } },

  { id: 'gritos-5', nombre: 'Buen oído', pista: 'Escuchá 5 gritos distintos', icono: 'sonido', cuenta: 'gritos', meta: 5, puntos: 10, premio: { tipo: 'color', valor: 'turquesa' } },
  { id: 'gritos-25', nombre: 'Oído Pokémon', pista: 'Escuchá 25 gritos distintos', icono: 'sonido', cuenta: 'gritos', meta: 25, puntos: 25, premio: { tipo: 'avatar', valor: 39 } },
  { id: 'gritos-100', nombre: 'Coro completo', pista: 'Escuchá 100 gritos distintos', icono: 'sonido', cuenta: 'gritos', meta: 100, puntos: 60, premio: { tipo: 'marco', valor: 'estrellas' } },

  { id: 'tengo-1', nombre: 'Mi primero', pista: 'Ganá tu primer Pokémon adivinándolo en "¿Quién es?"', icono: 'check', cuenta: 'tengo', meta: 1, puntos: 5 },
  { id: 'tengo-10', nombre: 'Colección en marcha', pista: 'Ganá 10 Pokémon para tu álbum', icono: 'check', cuenta: 'tengo', meta: 10, puntos: 15, premio: { tipo: 'avatar', valor: 94 } },
  { id: 'tengo-50', nombre: 'Coleccionista', pista: 'Ganá 50 Pokémon para tu álbum', icono: 'check', cuenta: 'tengo', meta: 50, puntos: 30, premio: { tipo: 'marco', valor: 'plata' } },
  { id: 'tengo-150', nombre: 'Gran coleccionista', pista: 'Ganá 150 Pokémon para tu álbum', icono: 'check', cuenta: 'tengo', meta: 150, puntos: 60, premio: { tipo: 'avatar', valor: 6 } },
  { id: 'tengo-500', nombre: 'Medio álbum', pista: 'Ganá 500 Pokémon para tu álbum', icono: 'check', cuenta: 'tengo', meta: 500, puntos: 120, premio: { tipo: 'color', valor: 'negro' } },
  { id: 'tengo-1025', nombre: 'Álbum completo', pista: 'Ganá los 1025 Pokémon para tu álbum', icono: 'check', cuenta: 'tengo', meta: 1025, puntos: 250, premio: { tipo: 'avatar', valor: 384 } },

  { id: 'fav-1', nombre: 'Mi favorito', pista: 'Tocá el corazón de un Pokémon', icono: 'corazon', cuenta: 'fav', meta: 1, puntos: 5, premio: { tipo: 'color', valor: 'rosa' } },
  { id: 'fav-10', nombre: 'Fanático', pista: 'Tené 10 favoritos', icono: 'corazon', cuenta: 'fav', meta: 10, puntos: 15, premio: { tipo: 'avatar', valor: 448 } },

  { id: 'aciertos-1', nombre: 'Primera adivinanza', pista: 'Adiviná un Pokémon en "¿Quién es?"', icono: 'juego', cuenta: 'aciertos', meta: 1, puntos: 5 },
  { id: 'aciertos-10', nombre: 'Ojo de halcón', pista: 'Adiviná 10 en "¿Quién es?"', icono: 'juego', cuenta: 'aciertos', meta: 10, puntos: 20, premio: { tipo: 'avatar', valor: 658 } },
  { id: 'aciertos-50', nombre: 'Detective', pista: 'Adiviná 50 en "¿Quién es?"', icono: 'juego', cuenta: 'aciertos', meta: 50, puntos: 50, premio: { tipo: 'marco', valor: 'rayo' } },
  { id: 'aciertos-150', nombre: 'Maestro de las sombras', pista: 'Adiviná 150 en "¿Quién es?"', icono: 'juego', cuenta: 'aciertos', meta: 150, puntos: 100, premio: { tipo: 'avatar', valor: 249 } },

  { id: 'tipos-18', nombre: 'Maestro de tipos', pista: 'Mirá un Pokémon de cada uno de los 18 tipos', icono: 'brillo', cuenta: 'tipos', meta: 18, puntos: 50, premio: { tipo: 'avatar', valor: 493 } },
  { id: 'regiones-9', nombre: 'Viajero', pista: 'Mirá un Pokémon de cada una de las 9 regiones', icono: 'brillo', cuenta: 'regiones', meta: 9, puntos: 40, premio: { tipo: 'avatar', valor: 149 } },
  { id: 'leyendas-10', nombre: 'Cazador de leyendas', pista: 'Mirá 10 Pokémon legendarios o singulares', icono: 'medalla', cuenta: 'leyendas', meta: 10, puntos: 50, premio: { tipo: 'avatar', valor: 150 } },
]

/** Puntos para llegar a cada nivel: NIVELES[0] es el nivel 1. El ultimo pide todas las medallas. */
export const NIVELES = [0, 10, 30, 60, 100, 160, 240, 350, 500, 700, 950, 1260]
