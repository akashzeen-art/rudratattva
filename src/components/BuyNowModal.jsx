import { useEffect, useMemo, useState } from 'react'
import {
  PAYMENT_API_ORIGIN,
  PAYMENT_PORTAL_ID,
  createClickId,
  fetchPaymentPortal,
} from '../api/paymentPortal'

function normalizeMobile(value = '') {
  return String(value).replace(/\D/g, '').slice(0, 10)
}

function isValidMobile(value = '') {
  return /^[6-9]\d{9}$/.test(value)
}

function formatAmount(amount, currency = 'INR') {
  const n = Number(amount)
  if (!Number.isFinite(n)) return `${currency} ${amount}`
  return `${currency} ${n.toLocaleString('en-IN')}`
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
  const [step, setStep] = useState('mobile') // mobile | plans
  const [mobile, setMobile] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [portalId, setPortalId] = useState(PAYMENT_PORTAL_ID)
  const [clickId, setClickId] = useState('')
  const [apiPlans, setApiPlans] = useState([])
  const [currency, setCurrency] = useState('INR')
  const [pgName, setPgName] = useState('')
  const [selectedPlanKey, setSelectedPlanKey] = useState('')

  const productPlan = useMemo(() => {
    const amount = Number(productAmount)
    if (!Number.isFinite(amount) || amount <= 0) return null
    return {
      key: 'PRODUCT',
      label: 'Product total',
      amount: String(Math.round(amount)),
      source: 'product',
    }
  }, [productAmount])

  const plans = useMemo(() => {
    const list = []
    if (productPlan) list.push(productPlan)
    for (const plan of apiPlans) {
      list.push({ ...plan, source: 'sabpaisa' })
    }
    return list
  }, [productPlan, apiPlans])

  useEffect(() => {
    if (!open) return undefined

    const seedMobile = normalizeMobile(initialMobile || shipping?.mobile || '')
    setMobile(seedMobile)
    setError('')
    setPortalId(PAYMENT_PORTAL_ID)
    setClickId('')
    setApiPlans([])
    setCurrency('INR')
    setPgName('')
    setSelectedPlanKey('')

    if (!isValidMobile(seedMobile)) {
      setStep('mobile')
      setLoading(false)
      return undefined
    }

    // Shipping already collected the number — go straight to payment plans.
    let cancelled = false
    setStep('plans')
    setLoading(true)
    ;(async () => {
      const nextClickId = createClickId()
      try {
        const portal = await fetchPaymentPortal({
          portalId: PAYMENT_PORTAL_ID,
          clickId: nextClickId,
        })
        if (cancelled) return
        setPortalId(portal.portalId)
        setClickId(portal.clickId)
        setApiPlans(portal.plans)
        setCurrency(portal.currencyCode || 'INR')
        setPgName(portal.pgName || portal.portalName || '')
        const merged = []
        if (productPlan) merged.push(productPlan)
        merged.push(...portal.plans)
        setSelectedPlanKey(merged[0]?.key || '')
        if (!merged.length) {
          setError('No price points available right now. Please try again.')
        }
      } catch (err) {
        if (cancelled) return
        setError(err.message || 'Could not load plans. Please try again.')
        setStep('mobile')
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()

    return () => { cancelled = true }
  }, [open, productAmount, initialMobile, shipping, productPlan])

  useEffect(() => {
    if (!open) return undefined
    const onKey = (e) => {
      if (e.key === 'Escape' && !loading) onClose?.()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, loading, onClose])

  if (!open) return null

  const selectedPlan = plans.find(p => p.key === selectedPlanKey) || null
  const canPay = Boolean(selectedPlan && clickId && mobile && portalId)

  const submitMobile = async (e) => {
    e.preventDefault()
    const msisdn = normalizeMobile(mobile)
    if (!isValidMobile(msisdn)) {
      setError('Enter a valid 10-digit mobile number')
      return
    }
    setError('')
    setLoading(true)
    const nextClickId = createClickId()
    try {
      const portal = await fetchPaymentPortal({
        portalId: PAYMENT_PORTAL_ID,
        clickId: nextClickId,
      })
      setPortalId(portal.portalId)
      setClickId(portal.clickId)
      setApiPlans(portal.plans)
      setCurrency(portal.currencyCode || 'INR')
      setPgName(portal.pgName || portal.portalName || '')
      setMobile(msisdn)
      const merged = []
      if (productPlan) merged.push(productPlan)
      merged.push(...portal.plans)
      setSelectedPlanKey(merged[0]?.key || '')
      if (!merged.length) {
        setError('No price points available right now. Please try again.')
      }
      setStep('plans')
    } catch (err) {
      setError(err.message || 'Could not load plans. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const onPaySubmit = (e) => {
    if (!canPay) {
      e.preventDefault()
      setError('Please choose a price point')
      return
    }
    setLoading(true)
    onComplete?.({
      mobile,
      portalId,
      clickId,
      plan: selectedPlan,
      currency,
      productName,
      pgName,
      shipping,
    })
  }

  return (
    <div className="bn-modal-overlay" role="presentation" onClick={() => !loading && onClose?.()}>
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
          {step === 'mobile' ? 'Enter mobile number' : 'Choose a price point'}
        </h2>
        {productName ? <p className="bn-modal-sub">{productName}</p> : null}

        {step === 'plans' && loading && !clickId ? (
          <p className="bn-modal-sub">Loading payment options…</p>
        ) : null}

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
              {loading ? 'Loading price points…' : 'Continue'}
            </button>
          </form>
        )}

        {step === 'plans' && (
          <form
            className="bn-plans"
            method="POST"
            action={`${PAYMENT_API_ORIGIN}/api/payment/initiate`}
            acceptCharset="UTF-8"
            onSubmit={onPaySubmit}
          >
            <input type="hidden" name="portalId" value={String(portalId)} />
            <input type="hidden" name="mobile" value={mobile} />
            <input type="hidden" name="email" value="" />
            <input type="hidden" name="clickId" value={clickId} />
            <input type="hidden" name="servicePack" value={selectedPlan?.key === 'PRODUCT' ? 'DEFAULT' : (selectedPlan?.key || '')} />
            <input type="hidden" name="amount" value={selectedPlan?.amount || ''} />

            <div className="bn-meta">
              <p><span>Portal ID</span> {portalId}</p>
              {pgName ? <p><span>Gateway</span> {pgName}</p> : null}
              <p><span>Mobile</span> +91 {mobile}</p>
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
            <div className="bn-plan-list" role="radiogroup" aria-label="Price points">
              {plans.map((plan) => {
                const active = selectedPlanKey === plan.key
                const badge = plan.source === 'sabpaisa' ? 'SabPaisa' : 'Product'
                return (
                  <button
                    type="button"
                    key={plan.key}
                    className={`bn-plan-card${active ? ' is-active' : ''}`}
                    role="radio"
                    aria-checked={active}
                    onClick={() => {
                      setSelectedPlanKey(plan.key)
                      if (error) setError('')
                    }}
                  >
                    <span className="bn-plan-name">
                      {plan.label}
                      <span className="bn-plan-badge">{badge}</span>
                    </span>
                    <span className="bn-plan-price">{formatAmount(plan.amount, currency)}</span>
                  </button>
                )
              })}
            </div>
            <button
              type="submit"
              className="pd-btn pd-btn-solid bn-submit"
              disabled={loading || !canPay}
            >
              {loading ? 'Redirecting…' : 'Continue'}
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
