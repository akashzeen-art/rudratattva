import { Link } from 'react-router-dom'
import '../App.css'

/**
 * Consultation / click-to-call is disabled on demo.gems-jewels.com.
 * That flow used myastrosutra.live /api/payment/* and /api/ws — neither exists
 * under this site's nginx (^~ /api/ → 404). Shop checkout is Easebuzz only.
 */
export default function Consultation() {
  return (
    <section className="pd-cart-page" style={{ maxWidth: 560, margin: '2rem auto' }}>
      <h1>Consultation</h1>
      <p className="pd-cart-summary-note">
        Pandit consultation calling is not available on this shop. Use Buy Now for the
        fixed ₹251 one-time catalogue offer.
      </p>
      <div className="pd-cart-empty-actions">
        <Link to="/rudraksha" className="pd-btn pd-btn-solid">Shop Rudraksha</Link>
        <Link to="/" className="pd-btn pd-btn-outline">Home</Link>
      </div>
    </section>
  )
}
