/**
 * Resolve Indian pincode → city (district) + state via India Post public API.
 */
export async function lookupPincode(pincode) {
  const pin = String(pincode || '').replace(/\D/g, '').slice(0, 6)
  if (!/^\d{6}$/.test(pin)) {
    const err = new Error('Enter a valid 6-digit pincode')
    err.code = 'INVALID'
    throw err
  }

  const res = await fetch(`https://api.postalpincode.in/pincode/${pin}`)
  if (!res.ok) {
    const err = new Error('Could not look up pincode. Please try again.')
    err.code = 'NETWORK'
    throw err
  }

  const data = await res.json()
  const row = Array.isArray(data) ? data[0] : null
  if (!row || row.Status !== 'Success' || !Array.isArray(row.PostOffice) || !row.PostOffice.length) {
    const err = new Error('Pincode not found')
    err.code = 'NOT_FOUND'
    throw err
  }

  const office = row.PostOffice.find((o) => o.DeliveryStatus === 'Delivery') || row.PostOffice[0]
  return {
    pincode: pin,
    city: String(office.District || office.Block || office.Name || '').trim(),
    state: String(office.State || '').trim(),
    country: String(office.Country || 'India').trim(),
  }
}
