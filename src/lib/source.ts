/** Remembers the first tagged link someone arrived from. */
export const SOURCE_COOKIE = 'yesat_ref'

export const SOURCE_MAX_AGE = 60 * 60 * 24 * 30

const PART = /^[a-z0-9_.-]{1,40}$/

const SOURCE = /^[a-z0-9_.-]{1,40}(\/[a-z0-9_.-]{1,40})?$/

/**
 * What a link is tagged with, such as "instagram/launch" from
 * ?utm_source=instagram&utm_campaign=launch, or null when it isn't tagged.
 */
export const sourceFrom = (params: URLSearchParams): string | null => {
  const source = params.get('utm_source')?.toLowerCase() ?? ''

  if (!PART.test(source)) return null
  const campaign = params.get('utm_campaign')?.toLowerCase() ?? ''

  return PART.test(campaign) ? `${source}/${campaign}` : source
}

/** People can edit their cookies, so only a value we could have set counts. */
export const parseSource = (value: string | undefined): string | null =>
  value !== undefined && SOURCE.test(value) ? value : null

/** A plan's link is the only key to it, so reports must not carry one. */
export const hidePlan = (url: string): string =>
  url.replace(/\/(p|k)\/[^/?#]+/, '/$1/plan').replace(/#.*/, '')
