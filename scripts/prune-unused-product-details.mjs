/**
 * Delete product-details JSON that are not reachable in the live filtered catalogue.
 * Then rebuild public/data/product-details.tar.gz
 *
 *   node scripts/prune-unused-product-details.mjs
 *   node scripts/prune-unused-product-details.mjs --dry-run
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { execFileSync } from 'node:child_process'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(__dirname, '..')
const pagesDir = path.join(root, 'public/data/pages')
const detailsDir = path.join(root, 'public/data/product-details')
const archivePath = path.join(root, 'public/data/product-details.tar.gz')
const dryRun = process.argv.includes('--dry-run')

const { filterCatalogProducts, filterCatalogChildren } = await import(
  pathToFileURL(path.join(root, 'src/data/catalogFilters.js')).href
)
const { CURATED_PUJAS, isLegacyPujaCategorySlug } = await import(
  pathToFileURL(path.join(root, 'src/data/curatedPujas.js')).href
)

function norm(s) {
  return String(s || '').replace(/^\//, '').replace(/\/$/, '')
}
function addBuy(set, raw) {
  const s = norm(raw)
  if (s.startsWith('buy/')) set.add(s)
}

const keep = new Set()
for (const p of CURATED_PUJAS) addBuy(keep, p.slug)

const catText = fs.readFileSync(path.join(root, 'src/data/categories.js'), 'utf8')
for (const m of catText.matchAll(/to:\s*['`](\/buy\/[^'`]+)['`]/g)) addBuy(keep, m[1])

for (const f of fs.readdirSync(pagesDir)) {
  if (!f.endsWith('.json')) continue
  const slug = f.replace(/\.json$/, '').replace(/__/g, '/')
  if (isLegacyPujaCategorySlug(slug)) continue
  const j = JSON.parse(fs.readFileSync(path.join(pagesDir, f), 'utf8'))
  const mainprodtype = Number(j.page?.mainprodtype || j.category?.mainprodtype || 5)
  for (const p of filterCatalogProducts(j.page?.products || [], slug, mainprodtype)) {
    addBuy(keep, p.slug || p.slug_value || p.to)
  }
  for (const c of filterCatalogChildren(
    [...(j.page?.children || []), ...(j.category?.children || [])],
    slug,
    mainprodtype,
  )) {
    addBuy(keep, c.slug || c.slug_value || c.to)
  }
}

const files = fs.readdirSync(detailsDir).filter((f) => f.endsWith('.json'))
const toDelete = []
let keepCount = 0
let deleteBytes = 0
let keepBytes = 0

for (const f of files) {
  const slug = f.replace(/\.json$/, '').replace(/__/g, '/')
  const full = path.join(detailsDir, f)
  const size = fs.statSync(full).size
  if (keep.has(slug)) {
    keepCount++
    keepBytes += size
  } else {
    toDelete.push(full)
    deleteBytes += size
  }
}

console.log(JSON.stringify({
  dryRun,
  keep: keepCount,
  delete: toDelete.length,
  keepMb: Number((keepBytes / 1048576).toFixed(1)),
  deleteMb: Number((deleteBytes / 1048576).toFixed(1)),
}, null, 2))

if (dryRun) process.exit(0)

for (const full of toDelete) fs.unlinkSync(full)

if (fs.existsSync(archivePath)) fs.unlinkSync(archivePath)
execFileSync('tar', ['-czf', archivePath, '-C', path.join(root, 'public/data'), 'product-details'], {
  stdio: 'inherit',
})

const after = fs.readdirSync(detailsDir).filter((f) => f.endsWith('.json')).length
const archMb = (fs.statSync(archivePath).size / 1048576).toFixed(1)
console.log(`Done. Kept ${after} files. Archive ${archMb} MB → ${archivePath}`)
