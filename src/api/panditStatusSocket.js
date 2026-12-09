/**
 * Pandit presence socket disabled on the static demo host.
 * Prod nginx returns 404 for /api/*; do not open SockJS/STOMP to /api/ws.
 */
export function startPanditStatusSocket() {
  return () => {}
}
