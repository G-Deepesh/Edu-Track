import { toNextJsHandler } from 'better-auth/next-js'
import { auth } from '@/lib/auth'
import { isAllowedSignupEmail } from '@/lib/auth-policy'

const authHandlers = toNextJsHandler(auth)

export const GET = authHandlers.GET

export async function POST(request: Request) {
  const pathname = new URL(request.url).pathname

  if (pathname.endsWith('/sign-up/email')) {
    let email: unknown

    try {
      const body: unknown = await request.clone().json()
      email = body && typeof body === 'object' && 'email' in body ? body.email : undefined
    } catch {
      return Response.json({ message: 'Invalid sign-up request.' }, { status: 400 })
    }

    if (!isAllowedSignupEmail(email)) {
      return Response.json({ message: 'Registration is currently restricted.' }, { status: 403 })
    }
  }

  return authHandlers.POST(request)
}
