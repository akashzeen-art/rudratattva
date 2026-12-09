import { Link } from 'react-router-dom'
import '../App.css'

/**
 * Consultation / click-to-call is disabled on this shop demo.
 */
export default function Consultation() {
  return (
    <section className="pd-cart-page" style={{ maxWidth: 560, margin: '2rem auto' }}>
      <h1>Consultation</h1>
      <p className="pd-cart-summary-note">
        Pandit consultation calling is not available on this shop. Browse the catalogue
        or use Buy Now to place an order.
      </p>
      <div className="pd-cart-empty-actions">
        <Link to="/rudraksha" className="pd-btn pd-btn-solid">Shop Rudraksha</Link>
        <Link to="/" className="pd-btn pd-btn-outline">Home</Link>
      </div>
    </section>
  )
}
