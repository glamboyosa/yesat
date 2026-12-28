/** Emails the founder. Does nothing until both settings are filled in. */
export const alertFounder = async (
  subject: string,
  lines: string[],
): Promise<void> => {
  const key = process.env.RESEND_API_KEY
  const to = process.env.ALERT_EMAIL

  if (!key || !to) return

  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${key}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      // Resend's own address, which can only write to the account's owner.
      from: 'Yes At <onboarding@resend.dev>',
      to,
      subject,
      text: lines.join('\n'),
    }),
    signal: AbortSignal.timeout(5000),
  })

  if (!response.ok) console.error('Alert not sent:', response.status)
}
