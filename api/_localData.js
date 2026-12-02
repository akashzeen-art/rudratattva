/**
 * Fast local static JSON loader for Vercel / Node.
 * Prefers filesystem (no network), falls back to same-origin /data fetch.
 */

import { readFile } from 'node:fs/promises'
import { join } from 'node:path'

function safeSlug(slug = '') {
  return String(slug || '').replace(/^\//, '').replace(/[\\/]+/g, '__')
}

async function readFsJson(relFromPublic) {
  const path = join(process.cwd(), 'public', relFromPublic)
  const raw = await readFile(path, 'utf8')
  return JSON.parse(raw)
}

async function readHttpJson(req, relFromPublic) {
  const proto = req.headers['x-forwarded-proto'] || 'https'
  const host = req.headers.host
  const url = `${proto}://${host}/${relFromPublic.replace(/^\/+/, '')}`
  const res = await fetch(url)
  if (!res.ok) {
    const err = new Error(`HTTP ${res.status}`)
    err.status = res.status
    throw err
  }
  return res.json()
}

/** Load a public/data JSON file without remote admin calls. */
export async function loadPublicJson(req, relFromPublic) {
  try {
    return await readFsJson(relFromPublic)
  } catch {
    return readHttpJson(req, relFromPublic)
  }
}

export async function loadPageShard(req, slug) {
  const file = `data/pages/${safeSlug(slug)}.json`
  return loadPublicJson(req, file)
}

export async function loadProductDetail(req, slug) {
  const file = `data/product-details/${safeSlug(slug)}.json`
  return loadPublicJson(req, file)
}

export { safeSlug }
