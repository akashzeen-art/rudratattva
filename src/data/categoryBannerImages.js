import { BRASS_IDOL_CATEGORY_IMAGES } from './brassIdolImages.js'

/** Header banner overrides for category pages (keyed by slug, no leading slash). */
export const CATEGORY_BANNER_OVERRIDES = {
  'p/rudraksha-kantha-rudraksha-mala': '/image/Malasndkanthas.png',
  'c/god-and-goddess-idols': 'https://gems.b-cdn.net/brassidolsnew/01_Shiva_Idol.jpg',
  'c/yantras-and-mahayantras': '/image/yantra/yantra-sheets-banner.png',
  'p/yantras': '/image/yantra/yantra-sheets-banner.png',
  'p/siddh-meru-yantras': '/image/yantra/siddh-meru-banner.png',
  'k/silver-yantra': '/image/yantra/silver-yantra-banner.png',
  'c/online-puja-services': '/image/pujas/online-puja-services-banner.jpg',
  'p/god-statues-and-idols': 'https://gems.b-cdn.net/idols/01_Brass_Idols.jpg',
  'p/bronze-idols-of-gods-and-goddesses': 'https://gems.b-cdn.net/idols/02_Bronze_Idols.jpg',
  'p/silver-idols-gods-goddesses': 'https://gems.b-cdn.net/idols/03_Silver_Idols.jpg',
  // Brass deity subcategory pages — use brassidolsnew CDN (not old local /image/idol/*)
  ...BRASS_IDOL_CATEGORY_IMAGES,
}

export function getCategoryBannerOverride(slug = '') {
  const key = String(slug || '').replace(/^\//, '').trim()
  return CATEGORY_BANNER_OVERRIDES[key] || ''
}
