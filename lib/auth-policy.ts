export const ALLOWED_SIGNUP_EMAIL = 'deepashreen04@gmail.com'

export function isAllowedSignupEmail(email: unknown) {
  return typeof email === 'string' && email.trim().toLowerCase() === ALLOWED_SIGNUP_EMAIL
}
