export const CURRENCIES = [
  'USD',
  'GBP',
  'EUR',
  'NGN',
  'CAD',
  'AUD',
  'GHS',
  'KES',
  'ZAR',
  'INR',
] as const

export type Currency = (typeof CURRENCIES)[number]

const BY_COUNTRY = new Map<string, Currency>([
  ['GB', 'GBP'],
  ['NG', 'NGN'],
  ['CA', 'CAD'],
  ['AU', 'AUD'],
  ['GH', 'GHS'],
  ['KE', 'KES'],
  ['ZA', 'ZAR'],
  ['IN', 'INR'],
  ['IE', 'EUR'],
  ['FR', 'EUR'],
  ['DE', 'EUR'],
  ['ES', 'EUR'],
  ['IT', 'EUR'],
  ['NL', 'EUR'],
  ['PT', 'EUR'],
  ['BE', 'EUR'],
  ['AT', 'EUR'],
  ['FI', 'EUR'],
])

export const currencyFor = (country: string | null): Currency =>
  BY_COUNTRY.get(country ?? '') ?? 'USD'

/** Plans cross borders, so only US dollars get a bare $. */
const OTHER_DOLLARS: Currency[] = ['CAD', 'AUD']

export const formatMoney = (amount: number, currency: Currency): string =>
  new Intl.NumberFormat('en', {
    style: 'currency',
    currency,
    currencyDisplay: OTHER_DOLLARS.includes(currency)
      ? 'symbol'
      : 'narrowSymbol',
    maximumFractionDigits: 0,
  }).format(amount)

export const currencySymbol = (currency: Currency): string =>
  formatMoney(0, currency).replace(/[\d\s]/g, '')

/**
 * Prices are whole. One or two digits after the last separator are cents, and
 * three are thousands, so "600.50" is 600 and both "1,200" and "1.200" are 1200.
 */
export const toWholeDigits = (text: string): string =>
  text.replace(/[.,]\d{0,2}$/, '').replace(/\D/g, '')
