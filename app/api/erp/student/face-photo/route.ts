import { get } from '@vercel/blob'
import { eq } from 'drizzle-orm'
import { headers } from 'next/headers'
import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { erpStudentFaceEnrollments } from '@/lib/db/erp-schema'

export async function GET(request: NextRequest) {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user) return NextResponse.json({ error: 'Authentication required.' }, { status: 401 })

  const [enrollment] = await db.select({ imagePath: erpStudentFaceEnrollments.imagePath })
    .from(erpStudentFaceEnrollments)
    .where(eq(erpStudentFaceEnrollments.studentId, session.user.id))
    .limit(1)
  const pathname = request.nextUrl.searchParams.get('pathname') ?? ''
  if (!enrollment || enrollment.imagePath !== pathname) return NextResponse.json({ error: 'Not found.' }, { status: 404 })

  try {
    const result = await get(enrollment.imagePath, {
      access: 'private',
      ifNoneMatch: request.headers.get('if-none-match') ?? undefined,
    })
    if (!result) return NextResponse.json({ error: 'Not found.' }, { status: 404 })
    if (result.statusCode === 304) {
      return new NextResponse(null, {
        status: 304,
        headers: { ETag: result.blob.etag, 'Cache-Control': 'private, no-cache' },
      })
    }
    return new NextResponse(result.stream, {
      headers: {
        'Content-Type': result.blob.contentType,
        'X-Content-Type-Options': 'nosniff',
        'Cache-Control': 'private, no-cache',
        ETag: result.blob.etag,
      },
    })
  } catch {
    return NextResponse.json({ error: 'Unable to retrieve enrollment photo.' }, { status: 500 })
  }
}
