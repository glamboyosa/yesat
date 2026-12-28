const KEY = 'yesat_source'

/** The link tag this tab arrived with, kept until the tab closes. */
export const readSource = (): string | null => {
  try {
    return sessionStorage.getItem(KEY)
  } catch {
    // Browsers that block site data throw here. The visit goes uncounted.
    return null
  }
}

/** Returns the tag the first time a tab sees it, and null after that. */
export const takeNewSource = (): string | null => {
  const source = new URLSearchParams(window.location.search).get('utm_source')

  if (!source || readSource() === source) return null

  try {
    sessionStorage.setItem(KEY, source)
  } catch {
    return null
  }

  return source
}
