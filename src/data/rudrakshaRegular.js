import map from './rudrakshaRegularMap.js'

export const RUDRAKSHA_REGULAR_BY_CATEGORY = map.byCategory || {}
export const RUDRAKSHA_REGULAR_BY_PRODUCT = map.byProduct || {}

export const RUDRAKSHA_REGULAR_PARENT_SLUGS = new Set([
  'p/rudraksha-1-mukhi---21-mukhi',
  'p/rudraksha-1-mukhi-21-mukhi-java-indonesia',
  'p/rudraksha-bracelets',
  'p/rudraksha-kantha-rudraksha-mala',
])

/** Top-level Rudraksha section cards (Nepal / Java / Bracelets / Malas). */
export const RUDRAKSHA_SECTION_IMAGES = {
  'c/rudraksha': '/image/rudraksh/01-nepal-rudraksha.jpg',
  'p/rudraksha-1-mukhi---21-mukhi': '/image/rudraksh/01-nepal-rudraksha.jpg',
  'p/rudraksha-1-mukhi-21-mukhi-java-indonesia': '/image/rudraksh/02-java-indonesian-rudraksha.jpg',
  'p/rudraksha-bracelets': '/image/rudraksh/03-rudraksha-bracelets.jpg',
  'p/rudraksha-kantha-rudraksha-mala': '/image/Malasndkanthas.png',
}

/** Catalogue-owned image: bundled /image/* or our Bunny CDN (gems.b-cdn.net). */
export function isCatalogImageSrc(src = '') {
  const s = String(src || '')
  return s.startsWith('/image/') || /^https:\/\/gems\.b-cdn\.net\//i.test(s)
}

export function isRudrakshaRegularParent(slug = '') {
  return RUDRAKSHA_REGULAR_PARENT_SLUGS.has(String(slug || '').replace(/^\//, ''))
}

/** @deprecated use isRudrakshaRegularParent */
export function isNepalOrJavaParent(slug = '') {
  return isRudrakshaRegularParent(slug)
}

export function getRegularRedirect(slug = '') {
  const s = String(slug || '').replace(/^\//, '')
  return RUDRAKSHA_REGULAR_BY_CATEGORY[s] || null
}

export function getRegularParentForProduct(slug = '') {
  const s = String(slug || '').replace(/^\//, '')
  return RUDRAKSHA_REGULAR_BY_PRODUCT[s] || null
}

/** Force Nepal/Java/Bracelets/Malas cards onto heading images. */
export function mapRudrakshaSectionImages(children = [], pageSlug = '') {
  const parent = String(pageSlug || '').replace(/^\//, '')
  if (parent !== 'c/rudraksha' && parent !== 'rudraksha') return children || []
  return (children || []).map((child) => {
    const slug = String(child.slug || child.to || '')
      .replace(/^\//, '')
      .trim()
    const img = RUDRAKSHA_SECTION_IMAGES[slug]
    if (!img) return child
    return { ...child, img, image: img }
  })
}

/** Remap mukhi/bracelet/mala category cards to Regular product links. */
export function mapRudrakshaChildrenToRegular(children = [], pageSlug = '') {
  if (!isRudrakshaRegularParent(pageSlug)) return children || []
  return (children || []).map(child => {
    const slug = String(child.slug || child.to || '')
      .replace(/^\//, '')
      .trim()
    const hit = RUDRAKSHA_REGULAR_BY_CATEGORY[slug] || RUDRAKSHA_REGULAR_BY_PRODUCT[slug]
    if (!hit) return child
    const localImg = isCatalogImageSrc(hit.img) ? hit.img : null
    return {
      ...child,
      label: hit.productLabel || child.label,
      to: `/${hit.productSlug || slug}`,
      slug: hit.productSlug || slug,
      img: localImg || child.img || hit.img || child.image,
    }
  })
}
