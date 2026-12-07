// Genera public/data/pokedex.json a partir de los CSV públicos de PokéAPI.
// Uso: node scripts/build-data.mjs [carpeta-cache-csv]
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
// Fijado a un commit de PokeAPI (master del 2026-12-01): los datos no cambian solos entre un armado y otro.
const COMMIT = 'de6760be38b60a3024f1d9054330ff265f0dc619';
const BASE = `https://raw.githubusercontent.com/PokeAPI/pokeapi/${COMMIT}/data/v2/csv/`;
const CACHE = process.argv[2] || join(ROOT, '.csv-cache');
const ES = '7', EN = '9';

function parseCSV(text) {
  const rows = []; let row = [], field = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"') { if (text[i + 1] === '"') { field += '"'; i++; } else q = false; }
      else field += c;
    } else if (c === '"') q = true;
    else if (c === ',') { row.push(field); field = ''; }
    else if (c === '\n') { row.push(field); rows.push(row); row = []; field = ''; }
    else if (c !== '\r') field += c;
  }
  if (field || row.length) { row.push(field); rows.push(row); }
  const [head, ...body] = rows;
  return body.filter(r => r.length > 1).map(r => Object.fromEntries(head.map((h, i) => [h, r[i] ?? ''])));
}

async function load(name) {
  await mkdir(CACHE, { recursive: true });
  const file = join(CACHE, name + '.csv');
  let text;
  if (existsSync(file)) text = await readFile(file, 'utf8');
  else {
    const res = await fetch(BASE + name + '.csv');
    if (!res.ok) throw new Error(`${name}: HTTP ${res.status}`);
    text = await res.text();
    await writeFile(file, text);
  }
  return parseCSV(text);
}

const clean = s => s.replace(/[\n\f­\r]+/g, ' ').replace(/\s+/g, ' ').trim();
const group = (rows, key) => rows.reduce((m, r) => ((m[r[key]] ??= []).push(r), m), {});
const names = (rows, idKey, nameKey = 'name') => {
  const m = {};
  for (const r of rows) {
    if (r.local_language_id === ES) m[r[idKey]] = r[nameKey] || m[r[idKey]];
    else if (r.local_language_id === EN && !m[r[idKey]]) m[r[idKey]] = r[nameKey];
  }
  return m;
};

const [species, speciesNames, pokemon, pTypes, pStats, types, typeNames, flavor, generations,
  genNames, pAbilities, abilityNames, evolutions, itemNames, forms, formNames, efficacy] =
  await Promise.all(['pokemon_species', 'pokemon_species_names', 'pokemon', 'pokemon_types',
    'pokemon_stats', 'types', 'type_names', 'pokemon_species_flavor_text', 'generations',
    'generation_names', 'pokemon_abilities', 'ability_names', 'pokemon_evolution', 'item_names',
    'pokemon_forms', 'pokemon_form_names', 'type_efficacy'].map(load));

// Tipos (1-18: los jugables)
const tName = names(typeNames, 'type_id');
const TYPES = types.filter(t => +t.id <= 18).map(t => ({ id: +t.id, key: t.identifier, name: tName[t.id] }));
const eff = TYPES.map(() => TYPES.map(() => 1));
for (const e of efficacy) {
  const a = +e.damage_type_id - 1, d = +e.target_type_id - 1;
  if (a < 18 && d < 18) eff[a][d] = +e.damage_factor / 100;
}

const gName = names(genNames, 'generation_id');
const GENS = generations.map(g => ({ id: +g.id, name: gName[g.id] }));

const typesBy = group(pTypes, 'pokemon_id');
const statsBy = group(pStats, 'pokemon_id');
const abilBy = group(pAbilities, 'pokemon_id');
const aName = names(abilityNames, 'ability_id');
const iName = names(itemNames, 'item_id');

const spName = {}, spGenus = {}, spNameEn = {};
for (const r of speciesNames) {
  if (r.local_language_id === ES) { spName[r.pokemon_species_id] = r.name; spGenus[r.pokemon_species_id] = r.genus; }
  if (r.local_language_id === EN) { spNameEn[r.pokemon_species_id] = r.name; spGenus[r.pokemon_species_id] ??= r.genus; }
}

// Descripción: la entrada en español más reciente (en inglés si no hay)
const flav = {};
for (const r of flavor) {
  const lang = r.language_id === ES ? 2 : r.language_id === EN ? 1 : 0;
  if (!lang) continue;
  const cur = flav[r.species_id];
  if (!cur || lang > cur.lang || (lang === cur.lang && +r.version_id > cur.v))
    flav[r.species_id] = { lang, v: +r.version_id, text: clean(r.flavor_text) };
}

// Evoluciones
const TOD = { day: ' (de día)', night: ' (de noche)', dusk: ' (al atardecer)' };
function evoText(e) {
  const tod = TOD[e.time_of_day] || '';
  switch (e.evolution_trigger_id) {
    case '1':
      if (e.minimum_level) return `Nv. ${e.minimum_level}${tod}`;
      if (e.minimum_happiness || e.minimum_affection) return `Amistad${tod}`;
      if (e.held_item_id) return `Subir nivel con ${iName[e.held_item_id]}${tod}`;
      if (e.known_move_id || e.known_move_type_id) return 'Subir nivel conociendo un movimiento';
      if (e.location_id) return 'Subir nivel en un lugar especial';
      return `Subir nivel${tod}`;
    case '2': return e.held_item_id ? `Intercambio con ${iName[e.held_item_id]}` : 'Intercambio';
    case '3': return iName[e.trigger_item_id] || 'Usar objeto';
    default: return 'Método especial';
  }
}
const evoBy = {};
for (const e of evolutions) {
  const cur = evoBy[e.evolved_species_id];
  if (!cur || (e.is_default === '1' && cur.is_default !== '1')) evoBy[e.evolved_species_id] = e;
}

function pokeData(p) {
  return {
    t: (typesBy[p.id] || []).sort((a, b) => a.slot - b.slot).map(r => +r.type_id),
    s: (statsBy[p.id] || []).sort((a, b) => a.stat_id - b.stat_id).map(r => +r.base_stat),
    h: +p.height, w: +p.weight,
    a: (abilBy[p.id] || []).sort((a, b) => a.slot - b.slot).map(r => r.is_hidden === '1' ? [aName[r.ability_id], 1] : [aName[r.ability_id]]),
  };
}

// Formas alternativas (Megas, regionales, Gigamax, etc.)
const formByPokemon = {};
for (const f of forms) if (f.is_default === '1') formByPokemon[f.pokemon_id] = f;
const fName = {};
for (const r of formNames) {
  const v = r.pokemon_name || r.form_name;
  if (!v) continue;
  if (r.local_language_id === ES) fName[r.pokemon_form_id] = v;
  else if (r.local_language_id === EN && !fName[r.pokemon_form_id]) fName[r.pokemon_form_id] = v;
}
const pretty = s => s.split('-').map(w => w[0].toUpperCase() + w.slice(1)).join(' ');
const altBy = {};
for (const p of pokemon) {
  if (p.is_default === '1') continue;
  const f = formByPokemon[p.id];
  const name = ((f && fName[f.id]) || pretty(p.identifier)).replace(/^Gigantamax (.+)$/, '$1 Gigamax');
  (altBy[p.species_id] ??= []).push({ id: +p.id, n: name, mega: f?.is_mega === '1' ? 1 : undefined, ...pokeData(p) });
}

const defaultPokemon = {};
for (const p of pokemon) if (p.is_default === '1') defaultPokemon[p.species_id] = p;

const SPECIES = species.sort((a, b) => a.id - b.id).map(s => {
  const p = defaultPokemon[s.id];
  const e = evoBy[s.id];
  /** @type {Record<string, any>} */
  const o = {
    id: +s.id, n: spName[s.id] || spNameEn[s.id], g: spGenus[s.id] || '', gen: +s.generation_id,
    ...pokeData(p),
    f: flav[s.id]?.text || '',
    c: +s.evolution_chain_id,
  };
  if (spNameEn[s.id] && spNameEn[s.id] !== o.n) o.en = spNameEn[s.id];
  if (s.evolves_from_species_id) { o.from = +s.evolves_from_species_id; o.how = e ? evoText(e) : 'Método especial'; }
  if (s.is_legendary === '1') o.leg = 1;
  if (s.is_mythical === '1') o.myth = 1;
  if (s.is_baby === '1') o.baby = 1;
  if (altBy[s.id]) o.alt = altBy[s.id];
  return o;
});

const out = { updated: new Date().toISOString().slice(0, 10), types: TYPES, eff, gens: GENS, species: SPECIES };
await writeFile(join(ROOT, 'public', 'data', 'pokedex.json'), JSON.stringify(out));
console.log(`OK: ${SPECIES.length} especies, ${Object.values(altBy).flat().length} formas alternativas`);
