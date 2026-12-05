export const ALLOWED_SIGNUP_EMAILS = [
  'deepashreen04@gmail.com',
  'deepashree@gmail.com',
] as const

export const DEFAULT_SIGNUP_EMAIL = 'deepashree@gmail.com'

export function isAllowedSignupEmail(email: unknown) {
  return typeof email === 'string' && ALLOWED_SIGNUP_EMAILS.includes(email.trim().toLowerCase() as (typeof ALLOWED_SIGNUP_EMAILS)[number])
}
