import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import DivineCinema from '../components/DivineCinema'
import TempleIntro from '../components/TempleIntro'
import HomeAmbientAudio from '../components/HomeAmbientAudio'
import {
  consumePendingPayment,
  isConfirmedCheckoutReturn,
  looksLikeJwt,
} from '../api/paymentReturn'
import './Home.css'

export default function Home() {
  const [introDone, setIntroDone] = useState(false)
  const [params, setParams] = useSearchParams()
  const token = params.get('token') || ''
  const error = params.get('error') || ''
  const [banner, setBanner] = useState(null)

  useEffect(() => {
    if (token) {
      const confirmed = isConfirmedCheckoutReturn(token)
      if (confirmed) {
        consumePendingPayment()
        try {
          localStorage.setItem('gj_access_token', token)
        } catch {
          /* ignore */
        }
        setBanner({
          kind: 'ok',
          text: 'Payment successful — your ₹251 purchase is confirmed.',
        })
      } else if (looksLikeJwt(token)) {
        // Real-looking token without our pending checkout marker — store quietly, no success toast.
        try {
          localStorage.setItem('gj_access_token', token)
        } catch {
          /* ignore */
        }
      }
      // Arbitrary /?token=test must not show "Payment successful".
      const next = new URLSearchParams(params)
      next.delete('token')
      setParams(next, { replace: true })
      return
    }
    if (error) {
      setBanner({
        kind: 'err',
        text: decodeURIComponent(String(error).replace(/\+/g, ' ')) || 'Payment failed or was cancelled.',
      })
      const next = new URLSearchParams(params)
      next.delete('error')
      setParams(next, { replace: true })
    }
  }, [token, error]) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <main className="home-page">
      {banner ? (
        <div
          role="status"
          style={{
            position: 'relative',
            zIndex: 20,
            margin: '0.75rem auto',
            maxWidth: 720,
            padding: '0.85rem 1rem',
            borderRadius: 8,
            background: banner.kind === 'ok' ? 'rgba(34,197,94,0.15)' : 'rgba(248,113,113,0.18)',
            color: '#fff',
            textAlign: 'center',
          }}
        >
          <p style={{ margin: 0 }}>{banner.text}</p>
          {banner.kind === 'err' ? (
            <p style={{ margin: '0.5rem 0 0' }}>
              <Link to="/cart" style={{ color: '#fde68a' }}>Return to cart</Link>
            </p>
          ) : null}
          <button
            type="button"
            onClick={() => setBanner(null)}
            style={{
              marginTop: 8,
              background: 'transparent',
              border: '1px solid rgba(255,255,255,0.4)',
              color: '#fff',
              borderRadius: 6,
              padding: '4px 10px',
              cursor: 'pointer',
            }}
          >
            Dismiss
          </button>
        </div>
      ) : null}
      <HomeAmbientAudio active={introDone} />
      {!introDone && <TempleIntro onComplete={() => setIntroDone(true)} />}
      <DivineCinema />
    </main>
  )
}
