#!/usr/bin/env node
/** Regenerate public/badges/*.svg from public/data.json (no npm calls).
 * Lets the publish workflow refresh every badge from the committed snapshot
 * at deploy time, so badge files never need to be committed in bulk. */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'

const ROOT = process.cwd()
const data = JSON.parse(readFileSync(join(ROOT, 'public', 'data.json'), 'utf8'))
const dir = join(ROOT, 'public', 'badges')
mkdirSync(dir, { recursive: true })
for (const p of data.packages) {
  const v = p.weekly.toLocaleString('en-US')
  const color = p.weekly >= 500 ? '#2ea043' : p.weekly >= 100 ? '#1f6feb' : p.weekly >= 10 ? '#8957e5' : '#57606a'
  const vw = Math.max(44, v.length * 9 + 12)
  const w = 92 + vw
  writeFileSync(join(dir, p.badge), `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="20" role="img" aria-label="weekly downloads: ${v}">
<linearGradient id="s" x2="0" y2="100%"><stop offset="0" stop-color="#bbb" stop-opacity=".1"/><stop offset="1" stop-opacity=".1"/></linearGradient>
<clipPath id="r"><rect width="${w}" height="20" rx="3"/></clipPath>
<g clip-path="url(#r)"><rect width="92" height="20" fill="#555"/><rect x="92" width="${vw}" height="20" fill="${color}"/><rect width="${w}" height="20" fill="url(#s)"/></g>
<g fill="#fff" text-anchor="middle" font-family="Verdana,Geneva,DejaVu Sans,sans-serif" font-size="11"><text x="46" y="14">weekly dl</text><text x="${92 + vw / 2}" y="14">${v}</text></g>
</svg>
`)
}
console.log(`wrote ${data.packages.length} badges from data.json (${data.generated})`)
