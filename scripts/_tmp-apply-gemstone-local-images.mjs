/**
 * Ensure all Natural Loose Gemstone category + product listing images
 * use files from public/image/gemstone/.
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const root = path.join(__dirname, '..')
const pagesDir = path.join(root, 'public', 'data', 'pages')
const catalogPath = path.join(root, 'public', 'data', 'local-catalog.json')
const imgDir = path.join(root, 'public', 'image', 'gemstone')

function safeSlug(slug = '') {
  return String(slug || '').replace(/^\//, '').replace(/[\\/]+/g, '__')
}

function itemSlug(item = {}) {
  return String(item.slug || item.to || '').replace(/^\//, '').trim()
}

const parent = JSON.parse(
  fs.readFileSync(path.join(pagesDir, 'p__natural-jyotish-gemstones.json'), 'utf8'),
)
const children = parent.page?.children || []

const files = new Set(fs.readdirSync(imgDir).filter(f => /\.jpe?g$/i.test(f)))
let updatedPages = 0
let updatedProducts = 0
let missing = []

const catalog = JSON.parse(fs.readFileSync(catalogPath, 'utf8'))

for (const child of children) {
  const slug = itemSlug(child)
  const localRel = String(child.img || child.image || '')
  const file = path.basename(localRel)
  if (!file || !files.has(file)) {
    missing.push({ slug, label: child.label, file })
    continue
  }
  const localPath = `/image/gemstone/${file}`

  // parent child card
  child.img = localPath
  child.image = localPath

  // category page shard
  const pageFile = path.join(pagesDir, `${safeSlug(slug)}.json`)
  if (fs.existsSync(pageFile)) {
    const bundle = JSON.parse(fs.readFileSync(pageFile, 'utf8'))
    if (bundle.page?.intro) {
      bundle.page.intro.bannerImage = localPath
    }
    for (const p of bundle.page?.products || []) {
      if (p.img !== localPath || p.image !== localPath) {
        p.img = localPath
        if ('image' in p) p.image = localPath
        updatedProducts++
      }
    }
    fs.writeFileSync(pageFile, JSON.stringify(bundle))
    updatedPages++
  }

  // local-catalog page + listing products
  if (catalog.pages?.[slug]) {
    const pg = catalog.pages[slug]
    if (pg.intro) pg.intro.bannerImage = localPath
    if (Array.isArray(pg.children)) {
      // n/a for leaf
    }
    for (const p of pg.products || []) {
      p.img = localPath
      if ('image' in p) p.image = localPath
    }
  }
  if (catalog.listingProducts?.[slug]) {
    for (const p of catalog.listingProducts[slug]) {
      p.img = localPath
      if ('image' in p) p.image = localPath
    }
  }
  // category index entry
  if (catalog.categories?.[slug]) {
    catalog.categories[slug].image = localPath
  }
}

// parent page banner + children
parent.page.intro.bannerImage = '/image/gemstone/01-yellow-sapphire-stone.jpg'
parent.page.children = children
fs.writeFileSync(path.join(pagesDir, 'p__natural-jyotish-gemstones.json'), JSON.stringify(parent))

if (catalog.pages?.['p/natural-jyotish-gemstones']) {
  const pg = catalog.pages['p/natural-jyotish-gemstones']
  if (pg.intro) pg.intro.bannerImage = '/image/gemstone/01-yellow-sapphire-stone.jpg'
  if (Array.isArray(pg.children)) {
    for (const c of pg.children) {
      const match = children.find(x => itemSlug(x) === itemSlug(c))
      if (match) {
        c.img = match.img
        c.image = match.image
      }
    }
  }
}
if (catalog.categories?.['p/natural-jyotish-gemstones']) {
  catalog.categories['p/natural-jyotish-gemstones'].image = '/image/gemstone/01-yellow-sapphire-stone.jpg'
  for (const c of catalog.categories['p/natural-jyotish-gemstones'].children || []) {
    const match = children.find(x => itemSlug(x) === itemSlug(c))
    if (match) {
      c.img = match.img
      c.image = match.image
    }
  }
}

fs.writeFileSync(catalogPath, JSON.stringify(catalog))

console.log(`Updated ${updatedPages} stone page shards`)
console.log(`Updated ${updatedProducts} product listing image fields`)
console.log(`Folder files: ${files.size}; children: ${children.length}`)
if (missing.length) console.log('Missing local file for:', missing)
else console.log('All 33 stone categories mapped to public/image/gemstone/')
