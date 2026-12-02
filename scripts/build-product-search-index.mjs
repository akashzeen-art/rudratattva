/**
 * Builds public/data/product-search-index.json from LIVE catalogue only:
 *  - product-details shards that still exist (pruned deploy set)
 *  - Rudraksha Regular allowlist
 *  - Curated pujas only
 *
 * Run: node scripts/build-product-search-index.mjs
 */
import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

const root = process.cwd()
const detailsDir = path.join(root, 'public/data/product-details')
const outPath = path.join(root, 'public/data/product-search-index.json')

const { KEPT_RUDRAKSHA_PRODUCT_SLUGS, isKeptRudrakshaProduct } = await import(
  pathToFileURL(path.join(root, 'src/data/rudrakshaRegular.js')).href
)
const { CURATED_PUJA_BY_SLUG } = await import(
  pathToFileURL(path.join(root, 'src/data/curatedPujas.js')).href
)

function isAllowed(slug, mainprodtype) {
  const s = String(slug || '').replace(/^\//, '')
  if (!s.startsWith('buy/')) return false
  const mt = Number(mainprodtype)
  if (mt === 1 || /puja|yajna|yagna|jaap|homam/i.test(s)) {
    return Boolean(CURATED_PUJA_BY_SLUG[s])
  }
  if (mt === 3 || /rudraksha|mukhi|mala|kantha|bracelet/i.test(s)) {
    return isKeptRudrakshaProduct(s)
  }
  return true
}

const out = []
const seen = new Set()

if (!fs.existsSync(detailsDir)) {
  console.error('Missing product-details. Run ensure/prune first.')
  process.exit(1)
}

for (const file of fs.readdirSync(detailsDir)) {
  if (!file.endsWith('.json')) continue
  const slug = file.replace(/\.json$/, '').replace(/__/g, '/')
  let data
  try {
    data = JSON.parse(fs.readFileSync(path.join(detailsDir, file), 'utf8'))
  } catch {
    continue
  }
  const raw = data.raw || {}
  const mt = Number(data.info?.mainprodtype || raw.mainprodtype || 0)
  if (!isAllowed(slug, mt)) continue
  const name = String(raw.product_name || raw.name || raw.mainheadingtext || '').trim()
  if (!name || seen.has(slug)) continue
  seen.add(slug)
  out.push({ n: name, s: slug })
}

// Ensure every curated puja is searchable even if a detail shard is missing a name.
for (const [slug, p] of Object.entries(CURATED_PUJA_BY_SLUG)) {
  if (seen.has(slug)) continue
  out.push({ n: p.name, s: slug })
  seen.add(slug)
}

// Ensure every Regular rudraksha SKU is present.
for (const slug of KEPT_RUDRAKSHA_PRODUCT_SLUGS) {
  if (seen.has(slug)) continue
  const file = path.join(detailsDir, `${slug.replace(/[\\/]+/g, '__')}.json`)
  if (!fs.existsSync(file)) continue
  try {
    const data = JSON.parse(fs.readFileSync(file, 'utf8'))
    const raw = data.raw || {}
    const name = String(raw.product_name || raw.name || raw.mainheadingtext || slug).trim()
    out.push({ n: name, s: slug })
    seen.add(slug)
  } catch { /* ignore */ }
}

out.sort((a, b) => a.n.localeCompare(b.n))
fs.writeFileSync(outPath, JSON.stringify(out))
console.log(`Wrote ${out.length} live products → ${path.relative(root, outPath)}`)
console.log(`(was full dump; now pruned to live catalogue)`)
