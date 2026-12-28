/** Its message is written for the person using the app and is safe to show. */
export class UserError extends Error {}

/**
 * A name for the logs. A failed query's message carries its parameters, which
 * can include a person's name and private limit, so messages are never logged.
 */
export const errorLabel = (error: Error): string => {
  const { cause } = error

  const code =
    cause instanceof Error && 'code' in cause ? ` ${String(cause.code)}` : ''

  return `${error.name}${code}`
}
