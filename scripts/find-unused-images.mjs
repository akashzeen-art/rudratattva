import fs from 'fs'
import path from 'path'

const root = process.cwd()
const publicDir = path.join(root, 'public')
const scanRoots = [
  path.join(root, 'src'),
  path.join(root, 'public', 'data'),
  path.join(root, 'index.html'),
]

const IMG_EXT = new Set(['.png', '.jpg', '.jpeg', '.webp', '.gif', '.svg', '.ico'])

function walkFiles(dir, out = []) {
  if (!fs.existsSync(dir)) return out
  const st = fs.statSync(dir)
  if (st.isFile()) {
    out.push(dir)
    return out
  }
  for (const name of fs.readdirSync(dir)) {
    if (name === 'node_modules' || name === 'dist' || name === '.git') continue
    walkFiles(path.join(dir, name), out)
  }
  return out
}

const allImages = walkFiles(publicDir).filter((f) => IMG_EXT.has(path.extname(f).toLowerCase()))

const textFiles = []
for (const p of scanRoots) {
  if (!fs.existsSync(p)) continue
  const st = fs.statSync(p)
  if (st.isFile()) textFiles.push(p)
  else {
    textFiles.push(
      ...walkFiles(p).filter((f) => /\.(js|jsx|ts|tsx|json|css|html|md|mjs|cjs)$/i.test(f)),
    )
  }
}

let corpus = ''
for (const f of textFiles) {
  try {
    corpus += `\n${fs.readFileSync(f, 'utf8')}`
  } catch {
    /* ignore */
  }
}

// Extract every path-like and filename-like token once.
const usedTokens = new Set()
const addToken = (s) => {
  if (!s) return
  const t = decodeURIComponent(String(s).replace(/\\/g, '/')).replace(/^\/+/, '').toLowerCase()
  if (!t) return
  usedTokens.add(t)
  usedTokens.add(path.basename(t))
  // also without query/hash
  usedTokens.add(t.split('?')[0].split('#')[0])
}

const pathRe = /(?:\/)?(?:image|images)\/[^\s"'`)]+/gi
let m
while ((m = pathRe.exec(corpus))) addToken(m[0])

// CDN / absolute local filenames that appear as path endings
const fileRe = /[A-Za-z0-9._%+\- ]+\.(?:png|jpe?g|webp|gif|svg|ico)/gi
while ((m = fileRe.exec(corpus))) addToken(m[0])

const keepAlways = new Set([
  'favicon.svg',
  'favicon.ico',
  'gems-and-jewels-logo.png',
])

const unused = []
const used = []
for (const img of allImages) {
  const rel = path.relative(publicDir, img).replace(/\\/g, '/')
  const relLower = rel.toLowerCase()
  const base = path.basename(img).toLowerCase()
  const encRel = encodeURI(rel).toLowerCase()
  const encBase = encodeURI(path.basename(img)).toLowerCase()

  const hit =
    keepAlways.has(base) ||
    usedTokens.has(relLower) ||
    usedTokens.has(encRel) ||
    usedTokens.has(base) ||
    usedTokens.has(encBase) ||
    usedTokens.has(relLower.replace(/^image\//, 'images/')) ||
    usedTokens.has(relLower.replace(/^images\//, 'image/'))

  ;(hit ? used : unused).push(img)
}

console.log('TOTAL', allImages.length)
console.log('USED', used.length)
console.log('UNUSED', unused.length)

const groups = {}
for (const u of unused) {
  const rel = path.relative(publicDir, u).replace(/\\/g, '/')
  const top = rel.split('/').slice(0, 2).join('/')
  groups[top] = (groups[top] || 0) + 1
}
console.log('UNUSED_BY_FOLDER')
Object.entries(groups)
  .sort((a, b) => b[1] - a[1])
  .forEach(([k, v]) => console.log(`${v}\t${k}`))

const list = unused.map((u) => path.relative(publicDir, u).replace(/\\/g, '/'))
fs.writeFileSync(path.join(root, 'unused-images.json'), JSON.stringify(list, null, 2))
console.log('WROTE unused-images.json')
