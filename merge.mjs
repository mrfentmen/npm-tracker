#!/usr/bin/env node
/** Merge shard partials (shard partial data.json files from collect.mjs matrix runs)
 * into public/data.json + public/status.json, recomputing totals.
 * Refuses to emit a partial catalog: a failed shard must not deploy. */
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs'
import { join } from 'node:path'

const ROOT = process.cwd()
const partialsDir = join(ROOT, 'partials')
const files = []
for (const entry of readdirSync(partialsDir, { withFileTypes: true })) {
  const p = entry.isDirectory() ? join(partialsDir, entry.name, 'data.json') : join(partialsDir, entry.name)
  if (p.endsWith('data.json') && existsSync(p)) files.push(p)
}
if (!files.length) { console.error('no partials found in partials/'); process.exit(1) }

const byName = new Map()
let window = null
for (const f of files.sort()) {
  const d = JSON.parse(readFileSync(f, 'utf8'))
  window = window || d.window
  for (const p of d.packages) byName.set(p.name, p)
  console.log(`${f}: ${d.packages.length} packages`)
}
const packages = [...byName.values()]
const MIN = parseInt(process.env.MERGE_MIN_PACKAGES || '10000', 10)
if (packages.length < MIN) {
  console.error(`merged only ${packages.length} packages (< ${MIN}); refusing to deploy a partial catalog`)
  process.exit(1)
}
const sum = (field, arr) => arr.reduce((a, p) => a + p[field], 0)
const mcpPkgs = packages.filter((p) => p.mcp)
const totals = {
  packages: packages.length,
  weekly: sum('weekly', packages),
  monthly: sum('monthly', packages),
  allTime: sum('allTime', packages),
  mcp: {
    packages: mcpPkgs.length,
    weekly: sum('weekly', mcpPkgs),
    monthly: sum('monthly', mcpPkgs),
    allTime: sum('allTime', mcpPkgs),
  },
}
const historyMap = new Map()
for (const p of packages) {
  for (const b of p.history) historyMap.set(b.start, (historyMap.get(b.start) || 0) + b.downloads)
}
const aggregateHistory = [...historyMap.entries()].sort(([a], [b]) => a.localeCompare(b))
  .map(([start, downloads]) => ({ start, downloads }))
const generated = new Date().toISOString()
writeFileSync(join(ROOT, 'public', 'data.json'),
  JSON.stringify({ generated, window, totals, aggregateHistory, packages }))
writeFileSync(join(ROOT, 'public', 'status.json'),
  JSON.stringify({ phase: 'done', checked: packages.length, total: packages.length, elapsedSec: 0, generated, window }))
const fmt = (n) => n.toLocaleString('en-US')
console.log(`merged ${files.length} shards: ${fmt(totals.packages)} pkgs | 7d ${fmt(totals.weekly)} | 31d ${fmt(totals.monthly)} | all-time ${fmt(totals.allTime)}`)
console.log(`unindexed: ${packages.filter((p) => p.unindexed).length} | query errors: ${packages.filter((p) => p.errors > 0).length}`)
