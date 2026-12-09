import { Client } from '@stomp/stompjs'
import SockJS from 'sockjs-client'
import { ASTRO_API_ORIGIN, normalizeMobile } from './astroConfig'

function normalizePanditPresence(status = '') {
  const key = String(status || '').trim().toLowerCase()
  if (['available', 'online', 'free'].includes(key)) return 'AVAILABLE'
  if (key === 'busy') return 'BUSY'
  if (key === 'break') return 'BREAK'
  if (key === 'offline') return 'OFFLINE'
  return String(status || '').toUpperCase() || 'OFFLINE'
}

/**
 * STOMP over SockJS → https://myastrosutra.live/api/ws
 */
export function startPanditStatusSocket({
  onPanditStatus,
  onCallStatus,
  onShowQr,
  onError,
} = {}) {
  const brokerURL = `${ASTRO_API_ORIGIN}/api/ws`
  let active = true

  const client = new Client({
    webSocketFactory: () => new SockJS(brokerURL),
    reconnectDelay: 8000,
    heartbeatIncoming: 20000,
    heartbeatOutgoing: 20000,
    debug: () => {},
    onConnect: () => {
      if (!active) return
      client.subscribe('/topic/pandit/status', (message) => {
        let payload = null
        try {
          payload = JSON.parse(message.body || '{}')
        } catch {
          return
        }
        onPanditStatus?.({
          mobile: normalizeMobile(payload.mobile || payload.phoneNumber || ''),
          status: normalizePanditPresence(payload.status),
          raw: payload,
        })
      })
      client.subscribe('/topic/call/status', (message) => {
        let payload = null
        try {
          payload = JSON.parse(message.body || '{}')
        } catch {
          return
        }
        onCallStatus?.({
          mobile: normalizeMobile(payload.mobile || payload.customer || ''),
          agent: normalizeMobile(payload.agent || ''),
          status: String(payload.status || '').trim(),
          raw: payload,
        })
      })
      client.subscribe('/topic/show-qr', (message) => {
        let payload = null
        try {
          payload = JSON.parse(message.body || '{}')
        } catch {
          return
        }
        onShowQr?.({
          customer: normalizeMobile(payload.customer || payload.mobile || ''),
          status: String(payload.status || ''),
          raw: payload,
        })
      })
    },
    onStompError: (frame) => {
      onError?.(new Error(frame?.headers?.message || 'Realtime connection error'))
    },
    onWebSocketError: () => {
      onError?.(new Error('Realtime socket error'))
    },
  })

  client.activate()

  return () => {
    active = false
    try {
      client.deactivate()
    } catch {
      /* ignore */
    }
  }
}
