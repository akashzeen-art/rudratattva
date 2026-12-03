import { useEffect, useRef, useState } from 'react'
import { lookupPincode } from '../api/pincodeLookup'
import { readShippingAddress, saveShippingAddress } from '../data/shippingAddress'

function normalizeMobile(value = '') {
  return String(value).replace(/\D/g, '').slice(0, 10)
}

function normalizePincode(value = '') {
  return String(value).replace(/\D/g, '').slice(0, 6)
}

function isValidMobile(value = '') {
  return /^[6-9]\d{9}$/.test(value)
}

const EMPTY = {
  fullName: '',
  mobile: '',
  pincode: '',
  city: '',
  state: '',
  address: '',
}

export default function ShippingDetailsModal({
  open,
  title = 'Shipping details',
  subtitle = '',
  onClose,
  onContinue,
}) {
  const [form, setForm] = useState(EMPTY)
  const [error, setError] = useState('')
  const [pinStatus, setPinStatus] = useState('') // '', looking, ok, fail
  const [submitting, setSubmitting] = useState(false)
  const pinReqId = useRef(0)

  useEffect(() => {
    if (!open) return
    const saved = readShippingAddress()
    setForm(saved ? { ...EMPTY, ...saved } : EMPTY)
    setError('')
    setPinStatus(saved?.city && saved?.state ? 'ok' : '')
    setSubmitting(false)
  }, [open])

  useEffect(() => {
    if (!open) return undefined
    const onKey = (e) => {
      if (e.key === 'Escape' && !submitting) onClose?.()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, submitting, onClose])

  useEffect(() => {
    if (!open) return undefined
    const pin = form.pincode
    if (!/^\d{6}$/.test(pin)) {
      if (pin.length < 6) {
        setPinStatus('')
      }
      return undefined
    }

    const reqId = ++pinReqId.current
    setPinStatus('looking')
    const timer = window.setTimeout(async () => {
      try {
        const place = await lookupPincode(pin)
        if (pinReqId.current !== reqId) return
        setForm((prev) => ({
          ...prev,
          city: place.city,
          state: place.state,
        }))
        setPinStatus('ok')
        setError('')
      } catch (err) {
        if (pinReqId.current !== reqId) return
        setForm((prev) => ({ ...prev, city: '', state: '' }))
        setPinStatus('fail')
        setError(err.message || 'Invalid pincode')
      }
    }, 350)

    return () => window.clearTimeout(timer)
  }, [form.pincode, open])

  if (!open) return null

  const setField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }))
    if (error) setError('')
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    const fullName = form.fullName.trim()
    const mobile = normalizeMobile(form.mobile)
    const pincode = normalizePincode(form.pincode)
    const city = form.city.trim()
    const state = form.state.trim()
    const address = form.address.trim()

    if (fullName.length < 2) {
      setError('Enter your full name')
      return
    }
    if (!isValidMobile(mobile)) {
      setError('Enter a valid 10-digit mobile number')
      return
    }
    if (!/^\d{6}$/.test(pincode)) {
      setError('Enter a valid 6-digit pincode')
      return
    }
    if (!city || !state) {
      setError(pinStatus === 'looking' ? 'Looking up city and state…' : 'Enter a valid pincode for city and state')
      return
    }
    if (address.length < 8) {
      setError('Enter a complete shipping address')
      return
    }

    const shipping = saveShippingAddress({
      fullName,
      mobile,
      pincode,
      city,
      state,
      address,
    })
    setSubmitting(true)
    onContinue?.(shipping)
  }

  return (
    <div className="bn-modal-overlay" role="presentation" onClick={() => !submitting && onClose?.()}>
      <div
        className="bn-modal bn-modal--shipping"
        role="dialog"
        aria-modal="true"
        aria-labelledby="ship-modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          className="bn-modal-close"
          aria-label="Close"
          disabled={submitting}
          onClick={onClose}
        >
          <i className="fa-solid fa-xmark" />
        </button>

        <h2 id="ship-modal-title" className="bn-modal-title">{title}</h2>
        {subtitle ? <p className="bn-modal-sub">{subtitle}</p> : (
          <p className="bn-modal-sub">Required before payment</p>
        )}

        <form className="bn-modal-form" onSubmit={handleSubmit}>
          <label className="bn-field" htmlFor="ship-name">
            Full name
            <input
              id="ship-name"
              className="bn-input"
              type="text"
              autoComplete="name"
              placeholder="Name on package"
              value={form.fullName}
              onChange={(e) => setField('fullName', e.target.value)}
              disabled={submitting}
              autoFocus
            />
          </label>

          <label className="bn-field" htmlFor="ship-mobile">
            Mobile number
            <div className="bn-mobile-row">
              <span className="bn-prefix">+91</span>
              <input
                id="ship-mobile"
                type="tel"
                inputMode="numeric"
                autoComplete="tel"
                placeholder="10-digit number"
                value={form.mobile}
                onChange={(e) => setField('mobile', normalizeMobile(e.target.value))}
                disabled={submitting}
              />
            </div>
          </label>

          <label className="bn-field" htmlFor="ship-pincode">
            Pincode
            <input
              id="ship-pincode"
              className="bn-input"
              type="tel"
              inputMode="numeric"
              autoComplete="postal-code"
              placeholder="6-digit pincode"
              value={form.pincode}
              onChange={(e) => setField('pincode', normalizePincode(e.target.value))}
              disabled={submitting}
            />
            {pinStatus === 'looking' ? (
              <span className="bn-hint">Finding city &amp; state…</span>
            ) : null}
            {pinStatus === 'ok' && form.city ? (
              <span className="bn-hint bn-hint--ok">{form.city}, {form.state}</span>
            ) : null}
          </label>

          <div className="bn-field-row">
            <label className="bn-field" htmlFor="ship-city">
              City
              <input
                id="ship-city"
                className="bn-input"
                type="text"
                autoComplete="address-level2"
                value={form.city}
                readOnly
                placeholder="Auto from pincode"
              />
            </label>
            <label className="bn-field" htmlFor="ship-state">
              State
              <input
                id="ship-state"
                className="bn-input"
                type="text"
                autoComplete="address-level1"
                value={form.state}
                readOnly
                placeholder="Auto from pincode"
              />
            </label>
          </div>

          <label className="bn-field" htmlFor="ship-address">
            Shipping address
            <textarea
              id="ship-address"
              className="bn-textarea"
              rows={3}
              autoComplete="street-address"
              placeholder="House / flat, street, landmark"
              value={form.address}
              onChange={(e) => setField('address', e.target.value)}
              disabled={submitting}
            />
          </label>

          {error ? <p className="bn-error">{error}</p> : null}

          <button type="submit" className="pd-btn pd-btn-solid bn-submit" disabled={submitting}>
            Continue to payment
          </button>
        </form>
      </div>
    </div>
  )
}
