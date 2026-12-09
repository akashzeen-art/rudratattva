import { useEffect, useMemo, useRef, useState } from 'react'

function normalizeMobile(value = '') {
  return String(value).replace(/\D/g, '').slice(0, 10)
}

function isValidMobile(value = '') {
  return /^[6-9]\d{9}$/.test(value)
}

function formatAmount(amount) {
  const n = Number(amount)
  if (!Number.isFinite(n)) return `₹${amount}`
  return `₹${n.toLocaleString('en-IN')}`
}

function saveLocalOrder(order) {
  try {
    const raw = localStorage.getItem('rudra-tattva-orders')
    const list = raw ? JSON.parse(raw) : []
    const next = Array.isArray(list) ? list : []
    next.unshift(order)
    localStorage.setItem('rudra-tattva-orders', JSON.stringify(next.slice(0, 50)))
  } catch {
    /* ignore */
  }
}

/**
 * Local order only — save product total + thank-you. No payment gateway / Easebuzz.
 */
export default function BuyNowModal({
  open,
  productName = '',
  productAmount = 0,
  initialMobile = '',
  shipping = null,
  onClose,
  onComplete,
}) {
  const [step, setStep] = useState('mobile') // mobile | confirm | done
  const [mobile, setMobile] = useState('')
  const [savedMobile, setSavedMobile] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const orderSavedRef = useRef(false)

  const amount = useMemo(() => {
    const n = Number(productAmount)
    return Number.isFinite(n) && n > 0 ? n : 0
  }, [productAmount])

  useEffect(() => {
    if (!open) {
      orderSavedRef.current = false
      return undefined
    }
    // Keep thank-you visible even if parent clears cart / amount.
    if (orderSavedRef.current || step === 'done') return undefined

    const seedMobile = normalizeMobile(initialMobile || shipping?.mobile || '')
    setMobile(seedMobile)
    setSavedMobile('')
    setError('')
    setLoading(false)
    setStep(isValidMobile(seedMobile) ? 'confirm' : 'mobile')
    return undefined
    // eslint-disable-next-line react-hooks/exhaustive-deps -- don't reset while thank-you is showing
  }, [open, productAmount, initialMobile, shipping])

  useEffect(() => {
    if (!open) return undefined
    const onKey = (e) => {
      if (e.key === 'Escape' && !loading && step !== 'done') onClose?.()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, loading, step, onClose])

  if (!open) return null

  const canConfirm = isValidMobile(mobile) && amount >= 1

  const submitMobile = (e) => {
    e.preventDefault()
    const msisdn = normalizeMobile(mobile)
    if (!isValidMobile(msisdn)) {
      setError('Enter a valid 10-digit mobile number')
      return
    }
    setMobile(msisdn)
    setError('')
    setStep('confirm')
  }

  const confirmOrder = (e) => {
    e.preventDefault()
    if (!canConfirm) {
      setError('Enter a valid mobile and amount')
      return
    }
    setLoading(true)
    setError('')
    const msisdn = normalizeMobile(mobile)
    const order = {
      id: `ORD-${Date.now()}`,
      createdAt: new Date().toISOString(),
      mobile: msisdn,
      productName: productName || 'Order',
      amount,
      currency: 'INR',
      shipping: shipping || null,
      status: 'saved',
    }
    saveLocalOrder(order)
    orderSavedRef.current = true
    setSavedMobile(msisdn)
    setLoading(false)
    setStep('done')
    // Parent must keep this modal mounted for thank-you (clear cart on Done/close).
    onComplete?.(order)
  }

  return (
    <div
      className="bn-modal-overlay"
      role="presentation"
      onClick={() => !loading && step !== 'done' && onClose?.()}
    >
      <div
        className="bn-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="bn-modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          className="bn-modal-close"
          aria-label="Close"
          disabled={loading}
          onClick={onClose}
        >
          <i className="fa-solid fa-xmark" />
        </button>

        <h2 id="bn-modal-title" className="bn-modal-title">
          {step === 'mobile' && 'Enter mobile number'}
          {step === 'confirm' && 'Confirm order'}
          {step === 'done' && 'Thank you for purchasing'}
        </h2>
        {productName && step !== 'done' ? <p className="bn-modal-sub">{productName}</p> : null}

        {step === 'mobile' && (
          <form className="bn-modal-form" onSubmit={submitMobile}>
            <label className="bn-field" htmlFor="bn-mobile">
              Mobile number
              <div className="bn-mobile-row">
                <span className="bn-prefix">+91</span>
                <input
                  id="bn-mobile"
                  type="tel"
                  inputMode="numeric"
                  autoComplete="tel"
                  placeholder="10-digit number"
                  value={mobile}
                  onChange={(e) => {
                    setMobile(normalizeMobile(e.target.value))
                    if (error) setError('')
                  }}
                  disabled={loading}
                  autoFocus
                />
              </div>
            </label>
            {error ? <p className="bn-error">{error}</p> : null}
            <button type="submit" className="pd-btn pd-btn-solid bn-submit" disabled={loading}>
              Continue
            </button>
          </form>
        )}

        {step === 'confirm' && (
          <form className="bn-plans" onSubmit={confirmOrder}>
            <div className="bn-meta">
              <p><span>Mobile</span> +91 {mobile}</p>
              <p><span>Amount</span> {formatAmount(amount)}</p>
              {shipping?.fullName ? <p><span>Ship to</span> {shipping.fullName}</p> : null}
              {shipping?.address ? (
                <p>
                  <span>Address</span>{' '}
                  {shipping.address}
                  {shipping.city ? `, ${shipping.city}` : ''}
                  {shipping.state ? `, ${shipping.state}` : ''}
                  {shipping.pincode ? ` — ${shipping.pincode}` : ''}
                </p>
              ) : null}
            </div>

            {error ? <p className="bn-error">{error}</p> : null}

            <button
              type="submit"
              className="pd-btn pd-btn-solid bn-submit"
              disabled={loading || !canConfirm}
            >
              {loading ? 'Saving…' : `Confirm ${formatAmount(amount)}`}
            </button>
            <button
              type="button"
              className="pd-btn pd-btn-outline bn-submit"
              disabled={loading}
              onClick={() => setStep('mobile')}
            >
              Change number
            </button>
          </form>
        )}

        {step === 'done' && (
          <div className="bn-done">
            <p className="bn-done-msg">
              Thank you for purchasing. Your order is saved with us — we will contact you on{' '}
              <strong>+91 {savedMobile || mobile}</strong> shortly.
            </p>
            {amount > 0 ? (
              <p className="bn-modal-sub">Order total: {formatAmount(amount)}</p>
            ) : null}
            <button type="button" className="pd-btn pd-btn-solid bn-submit" onClick={onClose}>
              Done
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
