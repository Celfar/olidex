[Leer en español](README.es.md)

# Olidex

A Pokédex made for a 9 year old who uses it on a tablet. It installs as an app (PWA), works without internet and keeps everything on the device: no accounts and no server. The interface is in Spanish. Live at https://olidex.com.ar

Olidex is a non commercial fan project. It is not affiliated with or endorsed by Nintendo, Game Freak or The Pokémon Company. The code is MIT licensed; Pokémon names, images and data are not (see [NOTICE.md](NOTICE.md)).

## Screenshots

| | |
|---|---|
| ![Album](docs/screenshots/01-album.png) | ![Search with a typo](docs/screenshots/02-search-typo.png) |
| The album: a Pokémon you won is stuck in like a sticker, the rest are empty slots. | Search that forgives spelling: "picachu" finds Pikachu. |
| ![Pokémon card](docs/screenshots/03-pokemon-card.png) | ![In a battle](docs/screenshots/04-in-a-battle.png) |
| A Pokémon's card with shiny version, cry and read aloud. | Evolutions and "in a battle": who it beats and what to watch out for. |
| ![Who is it?](docs/screenshots/05-who-is-it.png) | ![New medal](docs/screenshots/06-new-medal.png) |
| The "Who is it?" silhouette game, in three levels. | A new medal after the first correct guess. |
| ![Profile](docs/screenshots/07-profile.png) | ![Album on a tablet](docs/screenshots/08-album-tablet.png) |
| Profile with level, counters and the next medals to win. | The album on a tablet, the device it was made for. |

Taken from the live site with a test profile called "Demo".

## What it does

- All 1025 Pokémon as an album of stickers that fills up by playing: every Pokémon guessed in "Who is it?" goes to the album, and the game shows the missing ones first.
- Search that understands misspelled names ("picachu", "charmnder") and offers "Did you mean...?" when nothing matches.
- Filters by type, region and class, favorites, and a button that opens a random Pokémon.
- A card written for a child: who it beats in a battle, what to watch out for, strength bars, its cry, and a button that reads the description aloud.
- Up to 4 profiles on the same tablet, 23 medals and 12 levels. Medals unlock new profile pictures, colors and frames.
- Backup of the progress to a file, to keep everything when changing tablets.

## Run it

You need Node 22.13 or newer.

```bash
npm ci
npm run dev        # builds .deploy/ and serves it at http://127.0.0.1:8870 with the same headers as production
npm test           # tests of the core modules
npm run verificar  # quality gate: syntax, lint, types, tests, build and repo hygiene
npm run datos      # regenerates public/data/pokedex.json from PokeAPI
```

`npm run deploy` publishes to Netlify and needs your own linked Netlify site.

## How it is built

- Static PWA: HTML, CSS and plain JavaScript modules, no framework and no runtime dependencies.
- `public/assets/js/` has one module per topic. The core (`perfiles.js`, `logros.js`, `buscar.js`, `tipos.js`, `juego.js`, `copia.js`) never touches the screen and is tested with `node --test`.
- `public/sw.js` keeps the app on the device. `scripts/preparar-deploy.mjs` writes its file list and version when building `.deploy/`, so it never goes stale.
- `public/_headers` holds a closed Content Security Policy: only the app's own files plus PokeAPI's images and sounds can load.
- Data comes from the public CSV files of PokeAPI, pinned to a fixed commit in `scripts/build-data.mjs`.

Decisions we can explain:

- **Everything stays on the tablet.** It is used by a child, so there are no accounts, no cookies, no analytics and no server collecting anything. Progress lives in the browser's storage and can be exported to a file.
- **Search tuned to how a Spanish speaking child writes.** It ignores accents, compares by sound (ph and f, qu and k, z and s, v and b, silent h) and allows more typos in longer names. It searches all 1025 names on every keystroke in a few milliseconds.
- **Medals are declared as data.** Each medal states what it counts, its goal, its points and its reward. A test checks that the last level is reachable with all the points that exist.
- **Anything loaded from a backup goes through the same cleaner as saved data.** A hand edited file can cheat a medal, but it cannot run code or break the app.

## Status

Live since December 1, 2026. 108 automated tests, mutation testing between 94 % and 100 % on the core modules.

## Contact

Built by Celfar, Resistencia, Argentina. https://celfar.com.ar
