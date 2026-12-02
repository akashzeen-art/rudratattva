import { BRASS_IDOL_CATEGORY_IMAGES } from './brassIdolImages.js'

/** Header banner overrides for category pages (keyed by slug, no leading slash). */
export const CATEGORY_BANNER_OVERRIDES = {
  'p/rudraksha-kantha-rudraksha-mala': '/image/Malasndkanthas.png',
  'c/god-and-goddess-idols': 'https://gems.b-cdn.net/brassidolsnew/01_Shiva_Idol.jpg',
  'c/yantras-and-mahayantras': '/image/yantra/yantra-sheets-banner.png',
  'p/yantras': '/image/yantra/yantra-sheets-banner.png',
  'p/siddh-meru-yantras': 'https://gems.b-cdn.net/siddh%20meru%20yantras/Siddh%20Meru%20Shiva%20Yantra.png',
  'k/silver-yantra': 'https://gems.b-cdn.net/silver%20yantras/01_Shri_Navgraha_Yantra_in_Pure_Silver.png',
  'c/online-puja-services': 'https://gems.b-cdn.net/pujas/06_Navagraha_Shanti_Puja.jpg',
  'p/god-statues-and-idols': 'https://gems.b-cdn.net/idols/01_Brass_Idols.jpg',
  'p/bronze-idols-of-gods-and-goddesses': 'https://gems.b-cdn.net/idols/02_Bronze_Idols.jpg',
  'p/silver-idols-gods-goddesses': 'https://gems.b-cdn.net/idols/03_Silver_Idols.jpg',
  // Brass deity subcategory pages — brassidolsnew CDN
  ...BRASS_IDOL_CATEGORY_IMAGES,
}

export function getCategoryBannerOverride(slug = '') {
  const key = String(slug || '').replace(/^\//, '').trim()
  return CATEGORY_BANNER_OVERRIDES[key] || ''
}
