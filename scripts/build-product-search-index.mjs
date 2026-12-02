/**
 * Builds public/data/product-search-index.json from local-catalog.json
 * Run: node scripts/build-product-search-index.mjs
 */
import fs from 'fs'
import path from 'path'

const root = process.cwd()
const catalogPath = path.join(root, 'public/data/local-catalog.json')
const outPath = path.join(root, 'public/data/product-search-index.json')

const catalog = JSON.parse(fs.readFileSync(catalogPath, 'utf8'))
const out = []
const seen = new Set()

for (const [slug, item] of Object.entries(catalog.products || {})) {
  const s = String(slug || '').replace(/^\//, '')
  if (!s.startsWith('buy/')) continue
  const raw = item.raw || item || {}
  const name = String(raw.product_name || raw.name || raw.mainheadingtext || '').trim()
  if (!name || seen.has(s)) continue
  seen.add(s)
  out.push({ n: name, s })
}

out.sort((a, b) => a.n.localeCompare(b.n))
fs.writeFileSync(outPath, JSON.stringify(out))
console.log(`Wrote ${out.length} products → ${path.relative(root, outPath)}`)
