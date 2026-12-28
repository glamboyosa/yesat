import { expect, it } from 'vitest'
import { subscriptionInput } from '@/lib/validation'

const accepts = (endpoint: string) =>
  subscriptionInput.safeParse({ endpoint, keys: { p256dh: 'a', auth: 'b' } })
    .success

it.each([
  'https://fcm.googleapis.com/fcm/send/abc',
  'https://web.push.apple.com/abc',
  'https://updates.push.services.mozilla.com/wpush/v2/abc',
  'https://wns2-by3p.notify.windows.com/w/?token=abc',
])('accepts the push service %s', (endpoint) => {
  expect(accepts(endpoint)).toBe(true)
})

// The server posts to these addresses, so anything else could reach inside.
it.each([
  'http://fcm.googleapis.com/abc',
  'https://localhost/abc',
  'https://169.254.169.254/latest',
  'https://fcm.googleapis.com.example.com/abc',
  'https://example.com/fcm.googleapis.com',
  'https://notpush.apple.com/abc',
])('refuses %s', (endpoint) => {
  expect(accepts(endpoint)).toBe(false)
})
