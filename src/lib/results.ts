export type Band = 'everyone' | 'most' | 'half-or-fewer' | 'not-everyone'

export type PriceResult = { amount: number; band: Band }

/** Stored when someone answers that no price works for them. */
export const NONE = 0

export const MIN_GROUP = 3

/** From this many answers, naming a majority no longer points at one person. */
const MAJORITY_FROM = 5

/**
 * Turns private limits into what the group may see. Exact counts never leave
 * this function: "7 of 8" would start a hunt for the eighth person.
 */
export const summarise = (
  prices: readonly number[],
  limits: readonly number[],
): PriceResult[] =>
  prices
    .toSorted((a, b) => b - a)
    .map((amount) => {
      const yes = limits.filter((limit) => limit >= amount).length

      if (yes === limits.length) return { amount, band: 'everyone' }

      if (limits.length < MAJORITY_FROM) return { amount, band: 'not-everyone' }

      return {
        amount,
        band: yes > limits.length / 2 ? 'most' : 'half-or-fewer',
      }
    })

/** The highest price everyone said yes to. Expects `summarise` order. */
export const bestPrice = (results: readonly PriceResult[]): number | null =>
  results.find((result) => result.band === 'everyone')?.amount ?? null

/** Results opened early speak only for the people who answered. */
export const yesHeadline = (answered: number, groupSize: number): string =>
  answered < groupSize
    ? 'Everyone who answered is a yes at'
    : 'Everyone’s a yes at'
