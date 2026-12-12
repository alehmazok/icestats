// Downloads NHL rosters from the public NHL API (api-web.nhle.com)
// and writes them to public/data/nhl.json, so the static site needs no CORS proxy.
import { writeFile, mkdir } from 'node:fs/promises';
import { buildDataset } from './nhl-data.mjs';

const OUT = new URL('../public/data/nhl.json', import.meta.url);

async function getJson(url, attempts = 4) {
  for (let i = 1; ; i++) {
    try {
      const res = await fetch(url, { headers: { 'User-Agent': 'icestats-data-fetch' } });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    } catch (err) {
      if (i >= attempts) throw new Error(`${url}: ${err.message}`);
      await new Promise((r) => setTimeout(r, 1000 * 2 ** i));
    }
  }
}

const data = await buildDataset(getJson);
if (!data) process.exit(1);
await mkdir(new URL('.', OUT), { recursive: true });
await writeFile(OUT, JSON.stringify(data));
console.log(`Wrote ${data.teams.length} teams to ${OUT.pathname}`);
