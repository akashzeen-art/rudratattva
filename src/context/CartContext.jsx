import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { getProductThumb } from '../data/productThumb'
import { blessedAddOnPrice } from '../api/product'
import { DEMO_UNIT_PRICE } from '../data/demoCommerce'

const CartContext = createContext(null)
const STORAGE_KEY = 'rudra-tattva-cart'

function toMoney(value) {
  const n = Number(value)
  return Number.isFinite(n) && n >= 0 ? n : 0
}

export function energyAddOnForChoice(baseUnitPrice, choice) {
  if (choice === 'blessed') return blessedAddOnPrice(baseUnitPrice)
  return 0
}

export function energyOptionLabelForChoice(baseUnitPrice, choice) {
  if (choice === 'blessed') {
    const add = blessedAddOnPrice(baseUnitPrice)
    return `Blessed (+₹${add.toLocaleString('en-IN')})`
  }
  if (choice === 'energized') return 'Energized (Free)'
  if (choice === 'none') return 'No energisation'
  return ''
}

function stripEnergyOptions(options = []) {
  return (Array.isArray(options) ? options : []).filter((o) => !/^Energisation:/i.test(String(o)))
}

function normalizeItem(item) {
  if (!item || typeof item !== 'object') return null
  const slug = item.slug || ''
  const options = Array.isArray(item.options) ? item.options.filter(Boolean) : []
  return {
    lineKey: String(item.lineKey || `${slug || 'item'}|${item.productId || 'p'}`),
    productId: item.productId ?? null,
    slug,
    name: item.name || 'Product',
    code: item.code || '',
    image: getProductThumb(slug, item.image),
    unitPrice: DEMO_UNIT_PRICE,
    baseUnitPrice: DEMO_UNIT_PRICE,
    quantity: 1,
    options: stripEnergyOptions(options),
    openBoxEligible: typeof item.openBoxEligible === 'boolean' ? item.openBoxEligible : null,
    mainprodtype: item.mainprodtype ?? null,
    allowsEnergization: false,
    energyChoice: null,
  }
}

function readCart() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    const parsed = raw ? JSON.parse(raw) : []
    if (!Array.isArray(parsed)) return []
    return parsed.map(normalizeItem).filter(Boolean)
  } catch {
    return []
  }
}

export function CartProvider({ children }) {
  const [items, setItems] = useState(() => {
    const list = readCart().filter((item) => item.unitPrice > 0 && item.slug)
    if (!list.length) return []
    const first = list[0]
    return [{ ...first, quantity: 1, unitPrice: DEMO_UNIT_PRICE, baseUnitPrice: DEMO_UNIT_PRICE }]
  })

  useEffect(() => {
    setItems((prev) => {
      let changed = false
      const next = prev.map((item) => {
        const image = getProductThumb(item.slug, item.image)
        if (image === item.image) return item
        changed = true
        return { ...item, image }
      })
      return changed ? next : prev
    })
  }, [])

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items))
  }, [items])

  const addItem = (raw) => {
    const item = normalizeItem(raw)
    if (!item) return false
    if (!item.slug || !item.name) return false
    setItems([{ ...item, quantity: 1, unitPrice: DEMO_UNIT_PRICE, baseUnitPrice: DEMO_UNIT_PRICE }])
    return true
  }

  const updateQuantity = (lineKey) => {
    setItems((prev) =>
      prev.map((p) => (p.lineKey === lineKey ? { ...p, quantity: 1 } : p))
    )
  }

  const removeItem = (lineKey) => {
    setItems((prev) => prev.filter((p) => p.lineKey !== lineKey))
  }

  const clearCart = () => setItems([])

  const replaceItems = (nextItems) => {
    const list = Array.isArray(nextItems) ? nextItems : []
    const normalized = list.map(normalizeItem).filter(Boolean).filter((item) => item.unitPrice > 0)
    setItems(normalized.slice(0, 1).map((item) => ({
      ...item,
      quantity: 1,
      unitPrice: DEMO_UNIT_PRICE,
      baseUnitPrice: DEMO_UNIT_PRICE,
    })))
  }

  const updateEnergization = () => {
    // Demo: no paid energisation — price stays ₹251.
  }

  const count = useMemo(
    () => items.reduce((sum, item) => sum + (item.quantity || 0), 0),
    [items]
  )

  const subtotal = useMemo(
    () => items.reduce((sum, item) => sum + toMoney(item.unitPrice) * (item.quantity || 0), 0),
    [items]
  )

  const value = useMemo(
    () => ({
      items,
      addItem,
      updateQuantity,
      updateEnergization,
      removeItem,
      clearCart,
      replaceItems,
      count,
      subtotal,
    }),
    [items, count, subtotal]
  )

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

export function useCart() {
  const ctx = useContext(CartContext)
  if (!ctx) throw new Error('useCart must be used within CartProvider')
  return ctx
}
