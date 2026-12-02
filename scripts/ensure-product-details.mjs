/**
 * Ensure public/data/product-details exists for production builds.
 *
 * Priority:
 *  1. Existing folder with JSON shards (local dev)
 *  2. Local archive public/data/product-details.tar.gz (committed for Vercel)
 *  3. Optional PRODUCT_DETAILS_URL download
 *
 *   node scripts/ensure-product-details.mjs
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { execFileSync } from 'node:child_process'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(__dirname, '..')
const dataDir = path.join(root, 'public', 'data')
const detailsDir = path.join(dataDir, 'product-details')
const localArchive = path.join(dataDir, 'product-details.tar.gz')
const tmpDir = path.join(root, 'tmp')

function countJson(dir) {
  if (!fs.existsSync(dir)) return 0
  return fs.readdirSync(dir).filter((f) => f.endsWith('.json')).length
}

function extractArchive(archivePath) {
  fs.mkdirSync(detailsDir, { recursive: true })
  execFileSync('tar', ['-xzf', archivePath, '-C', dataDir], { stdio: 'inherit' })
}

const existing = countJson(detailsDir)
if (existing > 100) {
  console.log(`product-details ready (${existing} files)`)
  process.exit(0)
}

if (fs.existsSync(localArchive)) {
  console.log('Extracting local product-details.tar.gz…')
  extractArchive(localArchive)
} else if (process.env.PRODUCT_DETAILS_URL) {
  fs.mkdirSync(tmpDir, { recursive: true })
  const archivePath = path.join(tmpDir, 'product-details.tar.gz')
  console.log('Downloading product-details archive…')
  console.log(process.env.PRODUCT_DETAILS_URL)
  const res = await fetch(process.env.PRODUCT_DETAILS_URL, { redirect: 'follow' })
  if (!res.ok) {
    console.error(`Download failed: HTTP ${res.status}`)
    process.exit(1)
  }
  fs.writeFileSync(archivePath, Buffer.from(await res.arrayBuffer()))
  extractArchive(archivePath)
} else {
  console.error('No product-details folder or public/data/product-details.tar.gz found.')
  process.exit(1)
}

const after = countJson(detailsDir)
console.log(`product-details ready (${after} files)`)
if (after < 100) {
  console.error('Extract produced too few files')
  process.exit(1)
}
