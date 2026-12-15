// Privacy-minimal first-party event beacon. No IDs, no fingerprinting,
// no cookies: anonymous gameplay events only, fire-and-forget.
const ENDPOINT =
  "https://catchtheswing.netlify.app/.netlify/functions/beacon";

export function beacon(event, data = {}) {
  try {
    const payload = JSON.stringify({ ev: event, ...data, t: Date.now() });
    if (navigator.sendBeacon && navigator.sendBeacon(ENDPOINT, payload)) return;
    fetch(ENDPOINT, {
      method: "POST",
      body: payload,
      mode: "no-cors",
      keepalive: true,
    }).catch(() => {});
  } catch (e) {}
}
