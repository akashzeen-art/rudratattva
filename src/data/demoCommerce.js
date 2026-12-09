/**
 * demo.gems-jewels.com commerce rules:
 * - every product is ₹251
 * - cart holds at most one product, quantity 1
 */

export const DEMO_UNIT_PRICE = 251
export const DEMO_PRICE_LABEL = DEMO_UNIT_PRICE.toLocaleString('en-IN')

export function applyDemoProductPrice(item) {
  if (!item || typeof item !== 'object') return item
  return {
    ...item,
    price: DEMO_UNIT_PRICE,
    priceLabel: DEMO_PRICE_LABEL,
    priceMin: DEMO_UNIT_PRICE,
    priceMax: DEMO_UNIT_PRICE,
    hasPriceRange: false,
    unitPrice: DEMO_UNIT_PRICE,
    baseUnitPrice: DEMO_UNIT_PRICE,
    display_price: String(DEMO_UNIT_PRICE),
    selling_price: String(DEMO_UNIT_PRICE),
  }
}

export function applyDemoPriceToList(list = []) {
  return (Array.isArray(list) ? list : []).map(applyDemoProductPrice)
}
