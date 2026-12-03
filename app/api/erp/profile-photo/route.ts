import { get } from '@vercel/blob'
import { and, eq } from 'drizzle-orm'
import { headers } from 'next/headers'
import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { authUsers, erpMemberships } from '@/lib/db/erp-schema'

function studentPhotoPrefix(userId: string) {
  return `student-profile/${encodeURIComponent(userId)}/`
}

export async function GET(request: NextRequest) {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user) return NextResponse.json({ error: 'Authentication required.' }, { status: 401 })

  const [profile] = await db.select({ image: authUsers.image, role: erpMemberships.role, status: erpMemberships.status })
    .from(authUsers)
    .innerJoin(erpMemberships, eq(erpMemberships.userId, authUsers.id))
    .where(and(eq(authUsers.id, session.user.id), eq(erpMemberships.role, 'student'), eq(erpMemberships.status, 'active')))
    .limit(1)
  const imagePath = profile?.image
  const hasPhoto = Boolean(imagePath?.startsWith(studentPhotoPrefix(session.user.id)))

  if (request.nextUrl.searchParams.has('metadata')) {
    return NextResponse.json({ hasPhoto }, { headers: { 'Cache-Control': 'private, no-store' } })
  }
  if (!hasPhoto || !imagePath) return new NextResponse(null, { status: 404, headers: { 'Cache-Control': 'private, no-store' } })

  try {
    const photo = await get(imagePath, { access: 'private' })
    if (!photo || photo.statusCode === 304) return new NextResponse(null, { status: 404, headers: { 'Cache-Control': 'private, no-store' } })
    const contentType = ['image/jpeg', 'image/png', 'image/webp'].includes(photo.blob.contentType) ? photo.blob.contentType : 'application/octet-stream'
    return new NextResponse(photo.stream, {
      headers: {
        'Content-Type': contentType,
        'Cache-Control': 'private, no-store',
        'X-Content-Type-Options': 'nosniff',
      },
    })
  } catch {
    return NextResponse.json({ error: 'Profile photo unavailable.' }, { status: 404, headers: { 'Cache-Control': 'private, no-store' } })
  }
}
