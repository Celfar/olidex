[Read in English](README.md)

# Olidex

Una Pokédex hecha para un chico de 9 años que la usa en su tablet. Se instala como app (PWA), anda sin internet y guarda todo en el mismo aparato: no hay cuentas ni servidor. En vivo en https://olidex.com.ar

Olidex es un proyecto de fans, sin fines de lucro. No tiene relación con Nintendo, Game Freak ni The Pokémon Company, ni cuenta con su aval. El código tiene licencia MIT; los nombres, las imágenes y los datos de Pokémon no (ver [NOTICE.md](NOTICE.md)).

## Capturas

| | |
|---|---|
| ![Álbum](docs/screenshots/01-album.png) | ![Búsqueda con un error](docs/screenshots/02-search-typo.png) |
| El álbum: el Pokémon que ganaste se ve pegado como figurita, los demás son huecos. | Una búsqueda que perdona errores: "picachu" encuentra a Pikachu. |
| ![Ficha](docs/screenshots/03-pokemon-card.png) | ![En una pelea](docs/screenshots/04-in-a-battle.png) |
| La ficha de un Pokémon con versión variocolor, grito y lectura en voz alta. | Evoluciones y "en una pelea": a quién le gana y con quién tener cuidado. |
| ![¿Quién es?](docs/screenshots/05-who-is-it.png) | ![Medalla nueva](docs/screenshots/06-new-medal.png) |
| El juego "¿Quién es?" con siluetas, en tres niveles. | Una medalla nueva después del primer acierto. |
| ![Perfil](docs/screenshots/07-profile.png) | ![Álbum en la tablet](docs/screenshots/08-album-tablet.png) |
| El perfil con nivel, contadores y las próximas medallas. | El álbum en una tablet, el aparato para el que se hizo. |

Capturas del sitio en vivo con un perfil de prueba llamado "Demo".

## Qué hace

- Los 1025 Pokémon en un álbum de figuritas que se llena jugando: cada Pokémon que adivinás en "¿Quién es?" pasa al álbum, y el juego muestra primero los que te faltan.
- Una búsqueda que entiende nombres mal escritos ("picachu", "charmnder") y ofrece "¿Quisiste decir...?" cuando no encuentra nada.
- Filtros por tipo, región y clase, favoritos y un botón que abre un Pokémon al azar.
- Una ficha escrita para un chico: a quién le gana en una pelea, con quién tener cuidado, barras de fuerza, el grito y un botón que lee la descripción en voz alta.
- Hasta 4 perfiles en la misma tablet, 23 medallas y 12 niveles. Las medallas dan fotos de perfil, colores y marcos nuevos.
- Copia de seguridad del progreso en un archivo, para no perder nada al cambiar de tablet.

## Cómo correrla

Hace falta Node 22.13 o más nuevo.

```bash
npm ci
npm run dev        # arma .deploy/ y lo sirve en http://127.0.0.1:8870 con las mismas cabeceras que en producción
npm test           # tests de los módulos del núcleo
npm run verificar  # compuerta de calidad: sintaxis, lint, tipos, tests, armado e higiene del repo
npm run datos      # vuelve a generar public/data/pokedex.json desde PokeAPI
```

`npm run deploy` publica en Netlify y necesita un sitio de Netlify propio vinculado.

## Cómo está hecha

- PWA estática: HTML, CSS y módulos de JavaScript, sin framework y sin dependencias en el navegador.
- `public/assets/js/` tiene un módulo por tema. El núcleo (`perfiles.js`, `logros.js`, `buscar.js`, `tipos.js`, `juego.js`, `copia.js`) no toca la pantalla y se prueba con `node --test`.
- `public/sw.js` guarda la app en el aparato. `scripts/preparar-deploy.mjs` le escribe la lista de archivos y la versión al armar `.deploy/`, así nunca queda vieja.
- `public/_headers` tiene una política de seguridad cerrada: solo cargan los archivos propios y las imágenes y sonidos de PokeAPI.
- Los datos salen de los CSV públicos de PokeAPI, fijados a un commit en `scripts/build-data.mjs`.

Decisiones que podemos explicar:

- **Todo queda en la tablet.** La usa un chico, así que no hay cuentas, cookies, contadores de visitas ni servidor que junte datos. El progreso vive en el almacenamiento del navegador y se puede guardar en un archivo.
- **Una búsqueda pensada para cómo escribe un chico.** Ignora las tildes, compara por sonido (ph y f, qu y k, z y s, v y b, la h muda) y acepta más errores en los nombres largos. Revisa los 1025 nombres en cada tecla en pocos milisegundos.
- **Las medallas se declaran como datos.** Cada una dice qué cuenta, su meta, sus puntos y su premio. Un test comprueba que el último nivel se alcanza con todos los puntos que existen.
- **Lo que entra por una copia pasa por el mismo limpiador que lo guardado.** Un archivo editado a mano puede regalar una medalla, pero no puede ejecutar código ni romper la app.

## Estado

En vivo desde el 1 de diciembre de 2026. 108 tests automáticos y prueba de mutación entre 94 % y 100 % en los módulos del núcleo.

## Contacto

Hecho por Celfar, Resistencia, Argentina. https://celfar.com.ar
