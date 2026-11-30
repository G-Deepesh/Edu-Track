import { headers } from 'next/headers'
import { auth } from '@/lib/auth'
import AttendanceQrCheckIn from '@/components/attendance-qr-check-in'

export default async function AttendanceCheckInPage({ searchParams }: { searchParams: Promise<{ token?: string | string[] }> }) {
  const [params, requestHeaders] = await Promise.all([searchParams, headers()])
  const token = typeof params.token === 'string' ? params.token : ''
  const session = await auth.api.getSession({ headers: requestHeaders })
  const checkInPath = `/attendance/check-in?token=${encodeURIComponent(token)}`
  const signInHref = `/sign-in?next=${encodeURIComponent(checkInPath)}`

  return <AttendanceQrCheckIn token={token} signedIn={Boolean(session?.user)} signInHref={signInHref} />
}
