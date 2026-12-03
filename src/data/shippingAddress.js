const STORAGE_KEY = 'rudra-tattva-shipping'

export function readShippingAddress() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    const parsed = raw ? JSON.parse(raw) : null
    if (!parsed || typeof parsed !== 'object') return null
    return {
      fullName: String(parsed.fullName || ''),
      mobile: String(parsed.mobile || '').replace(/\D/g, '').slice(0, 10),
      pincode: String(parsed.pincode || '').replace(/\D/g, '').slice(0, 6),
      city: String(parsed.city || ''),
      state: String(parsed.state || ''),
      address: String(parsed.address || ''),
    }
  } catch {
    return null
  }
}

export function saveShippingAddress(data) {
  const next = {
    fullName: String(data?.fullName || '').trim(),
    mobile: String(data?.mobile || '').replace(/\D/g, '').slice(0, 10),
    pincode: String(data?.pincode || '').replace(/\D/g, '').slice(0, 6),
    city: String(data?.city || '').trim(),
    state: String(data?.state || '').trim(),
    address: String(data?.address || '').trim(),
  }
  localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
  try {
    window.dispatchEvent(new CustomEvent('rudra:shipping-updated', { detail: next }))
  } catch {
    /* ignore */
  }
  return next
}

export function formatShippingSummary(ship) {
  if (!ship) return ''
  return [
    ship.fullName,
    ship.address,
    [ship.city, ship.state, ship.pincode].filter(Boolean).join(', '),
    ship.mobile ? `+91 ${ship.mobile}` : '',
  ].filter(Boolean).join('\n')
}
