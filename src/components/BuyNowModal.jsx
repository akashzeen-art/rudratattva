import { useEffect, useMemo, useState } from 'react'
import { submitEasebuzzCheckout } from '../api/easebuzzCheckout'
import { DEMO_UNIT_PRICE } from '../data/demoCommerce'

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

export default function BuyNowModal({
  open,
  productName = '',
  productAmount = 0,
  initialMobile = '',
  shipping = null,
  onClose,
  onComplete,
}) {
  const [step, setStep] = useState('mobile') // mobile | confirm
  const [mobile, setMobile] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  // Fixed ₹251 one-time — ignore cart/product catalogue totals that differ.
  const amount = useMemo(() => DEMO_UNIT_PRICE, [productAmount])

  useEffect(() => {
    if (!open) return undefined
    const seedMobile = normalizeMobile(initialMobile || shipping?.mobile || '')
    setMobile(seedMobile)
    setError('')
    setLoading(false)
    setStep(isValidMobile(seedMobile) ? 'confirm' : 'mobile')
    return undefined
  }, [open, productAmount, initialMobile, shipping])

  useEffect(() => {
    if (!open) return undefined
    const onKey = (e) => {
      if (e.key === 'Escape' && !loading) onClose?.()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, loading, onClose])

  if (!open) return null

  const canPay = isValidMobile(mobile) && amount >= 1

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

  const payWithEasebuzz = (e) => {
    e.preventDefault()
    if (!canPay) {
      setError('Enter a valid mobile and amount')
      return
    }
    setLoading(true)
    setError('')
    try {
      const msisdn = normalizeMobile(mobile)
      onComplete?.({
        mobile: msisdn,
        amount,
        productName,
        shipping,
        via: 'easebuzz',
        status: 'redirecting',
      })
      submitEasebuzzCheckout({
        mobile: msisdn,
        productName: productName || 'Order',
        shipping,
      })
    } catch (err) {
      setError(err.message || 'Could not start Easebuzz payment')
      setLoading(false)
    }
  }

  return (
    <div
      className="bn-modal-overlay"
      role="presentation"
      onClick={() => !loading && onClose?.()}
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
          {step === 'mobile' ? 'Enter mobile number' : 'Pay securely'}
        </h2>
        {productName ? <p className="bn-modal-sub">{productName}</p> : null}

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
          <form className="bn-plans" onSubmit={payWithEasebuzz}>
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
              <p><span>Gateway</span> Easebuzz (one-time · ₹251)</p>
            </div>

            {error ? <p className="bn-error">{error}</p> : null}

            <button
              type="submit"
              className="pd-btn pd-btn-solid bn-submit"
              disabled={loading || !canPay}
            >
              {loading ? 'Redirecting to Easebuzz…' : `Pay ${formatAmount(amount)}`}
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
      </div>
    </div>
  )
}
