import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  energyAddOnForChoice,
  energyOptionLabelForChoice,
  useCart,
} from '../context/CartContext'
import { getProductThumb } from '../data/productThumb'
import { OPEN_BOX_DELIVERY_TEXT, showsOpenBoxDelivery } from '../data/openBoxDelivery'
import { CURATED_PUJA_BY_SLUG } from '../data/curatedPujas'
import ShippingDetailsModal from '../components/ShippingDetailsModal'
import BuyNowModal from '../components/BuyNowModal'
import ShareProduct from '../components/ShareProduct'

function canOfferEnergization(item) {
  if (CURATED_PUJA_BY_SLUG[item.slug]) return false
  if (item.allowsEnergization === false) return false
  if (item.allowsEnergization === true) return true
  return !CURATED_PUJA_BY_SLUG[item.slug]
}

function hasEnergyChoice(item) {
  return item.energyChoice === 'energized'
    || item.energyChoice === 'blessed'
    || item.energyChoice === 'none'
}

function displayOptions(item) {
  return (item.options || []).filter((opt) => !/^Energisation:/i.test(String(opt)))
}

export default function CartPage() {
  const {
    items,
    updateQuantity,
    updateEnergization,
    removeItem,
    clearCart,
    count,
    subtotal,
  } = useCart()
  const [shippingOpen, setShippingOpen] = useState(false)
  const [payOpen, setPayOpen] = useState(false)
  const [shipping, setShipping] = useState(null)
  const [savedOrderAmount, setSavedOrderAmount] = useState(0)
  const [savedOrderLabel, setSavedOrderLabel] = useState('')
  const [clearAfterClose, setClearAfterClose] = useState(false)

  const orderLabel = items.length === 1
    ? items[0].name
    : items.length > 1
      ? `Cart order (${items.length} items)`
      : (savedOrderLabel || 'Your order')

  const payAmount = payOpen && clearAfterClose
    ? (savedOrderAmount || subtotal)
    : subtotal

  const closePayModal = () => {
    setPayOpen(false)
    if (clearAfterClose) {
      clearCart()
      setClearAfterClose(false)
      setSavedOrderAmount(0)
      setSavedOrderLabel('')
      setShipping(null)
    }
  }

  if (!items.length && !payOpen) {
    return (
      <section className="pd-cart-page">
        <h1>Your Cart</h1>
        <p className="pd-cart-empty">Your cart is empty.</p>
        <div className="pd-cart-empty-actions">
          <Link to="/rudraksha" className="pd-btn pd-btn-solid">Shop Rudraksha</Link>
          <Link to="/p/natural-jyotish-gemstones" className="pd-btn pd-btn-outline">Shop Gemstones</Link>
        </div>
      </section>
    )
  }

  return (
    <section className="pd-cart-page">
      <div className="pd-cart-head">
        <h1>Your Cart ({count})</h1>
        <button type="button" className="pd-link-btn" onClick={clearCart}>Clear cart</button>
      </div>

      <div className="pd-cart-list">
        {items.map((item, index) => {
          const lineTotal = Number(item.unitPrice) * Number(item.quantity || 1)
          const showOpenBox = showsOpenBoxDelivery(item.unitPrice, {
            slug: item.slug,
            mainprodtype: item.mainprodtype,
            openBoxEligible: item.openBoxEligible,
          })
          const isLast = index === items.length - 1
          const base = item.baseUnitPrice > 0 ? item.baseUnitPrice : item.unitPrice
          const blessedAdd = energyAddOnForChoice(base, 'blessed')
          const offerEnergy = canOfferEnergization(item)
          const energySet = hasEnergyChoice(item)
          const opts = displayOptions(item)

          return (
            <article className={`pd-cart-row${isLast ? ' pd-cart-row--checkout' : ''}`} key={item.lineKey}>
              <div className="pd-cart-row-main">
                <Link to={`/${item.slug}`} className="pd-cart-thumb">
                  <img
                    src={getProductThumb(item.slug, item.image)}
                    alt={item.name}
                    onError={e => { e.target.src = '/images/gems-and-jewels-logo.png' }}
                  />
                </Link>
                <div className="pd-cart-info">
                  <Link to={`/${item.slug}`} className="pd-cart-name">{item.name}</Link>

                  {opts.length > 0 ? (
                    <ul className="pd-cart-options">
                      {opts.map((opt) => <li key={opt}>{opt}</li>)}
                    </ul>
                  ) : null}

                  {offerEnergy && energySet ? (
                    <div className="pd-cart-attr">
                      <label className="pd-cart-attr-label" htmlFor={`energy-${item.lineKey}`}>
                        Energisation
                      </label>
                      <select
                        id={`energy-${item.lineKey}`}
                        className="pd-cart-attr-select"
                        value={item.energyChoice || 'energized'}
                        onChange={(e) => updateEnergization(item.lineKey, e.target.value)}
                      >
                        <option value="energized">
                          {energyOptionLabelForChoice(base, 'energized')}
                        </option>
                        <option value="blessed">
                          Blessed (+₹{blessedAdd.toLocaleString('en-IN')})
                        </option>
                      </select>
                    </div>
                  ) : null}

                  {Number(item.unitPrice) > 0 && Number(item.quantity) > 1 ? (
                    <p className="pd-cart-unit">
                      ₹{Number(item.unitPrice).toLocaleString('en-IN')} each
                    </p>
                  ) : null}

                  {showOpenBox ? (
                    <p className="pd-open-box-note pd-open-box-note--cart">{OPEN_BOX_DELIVERY_TEXT}</p>
                  ) : null}

                  <div className="pd-cart-qty">
                    <button
                      type="button"
                      onClick={() => updateQuantity(item.lineKey, item.quantity - 1)}
                      aria-label="Decrease"
                    >
                      −
                    </button>
                    <span>{item.quantity}</span>
                    <button
                      type="button"
                      onClick={() => updateQuantity(item.lineKey, item.quantity + 1)}
                      aria-label="Increase"
                    >
                      +
                    </button>
                  </div>
                </div>
                <div className="pd-cart-side">
                  {lineTotal > 0 ? (
                    <p className="pd-cart-price">₹{lineTotal.toLocaleString('en-IN')}</p>
                  ) : null}
                  <div className="pd-cart-side-actions">
                    <ShareProduct slug={item.slug} title={item.name} />
                    <button
                      type="button"
                      className="pd-link-btn"
                      onClick={() => removeItem(item.lineKey)}
                    >
                      Remove
                    </button>
                  </div>
                </div>
              </div>

              {offerEnergy && !energySet ? (
                <aside className="pd-cart-suggest" aria-label="Suggested add-on">
                  <p className="pd-cart-suggest-eyebrow">Suggested for you</p>
                  <p className="pd-cart-suggest-title">Add energisation to this item</p>
                  <p className="pd-cart-suggest-copy">
                    Recommended before shipping — pick free Energized, or Blessed for deeper Vedic charging.
                  </p>
                  <div className="pd-cart-suggest-actions">
                    <button
                      type="button"
                      className="pd-cart-suggest-btn"
                      onClick={() => updateEnergization(item.lineKey, 'energized')}
                    >
                      Add Energized <span>Free</span>
                    </button>
                    <button
                      type="button"
                      className="pd-cart-suggest-btn pd-cart-suggest-btn--accent"
                      onClick={() => updateEnergization(item.lineKey, 'blessed')}
                    >
                      Add Blessed <span>+₹{blessedAdd.toLocaleString('en-IN')}</span>
                    </button>
                  </div>
                </aside>
              ) : null}

              {isLast ? (
                <div className="pd-cart-summary">
                  {subtotal > 0 ? (
                    <p className="pd-cart-subtotal">
                      Subtotal: ₹{subtotal.toLocaleString('en-IN')}
                    </p>
                  ) : null}
                  <p className="pd-cart-summary-note">Enter shipping details to place your order</p>
                  <button
                    type="button"
                    className={`pd-btn pd-btn-solid${!(subtotal > 0) ? ' is-disabled' : ''}`}
                    disabled={!(subtotal > 0)}
                    onClick={() => setShippingOpen(true)}
                  >
                    Proceed to Checkout
                  </button>
                  <Link to="/" className="pd-link-btn">Continue Shopping</Link>
                </div>
              ) : null}
            </article>
          )
        })}
      </div>

      <ShippingDetailsModal
        open={shippingOpen}
        title="Shipping details"
        subtitle="Pincode fills city & state automatically"
        onClose={() => setShippingOpen(false)}
        onContinue={(ship) => {
          setShipping(ship)
          setShippingOpen(false)
          setPayOpen(true)
        }}
      />

      <BuyNowModal
        open={payOpen}
        productName={orderLabel}
        productAmount={payAmount}
        initialMobile={shipping?.mobile || ''}
        shipping={shipping}
        onClose={closePayModal}
        onComplete={(order) => {
          // SabPaisa redirects to PG — cart can clear immediately.
          if (order?.via === 'sabpaisa') {
            clearCart()
            return
          }
          // Product total: keep modal mounted for thank-you, clear cart on Done.
          setSavedOrderAmount(Number(order?.amount) || subtotal)
          setSavedOrderLabel(orderLabel)
          setClearAfterClose(true)
        }}
      />
    </section>
  )
}
