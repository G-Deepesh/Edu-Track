import { get } from '@vercel/blob'
import { and, eq } from 'drizzle-orm'
import { headers } from 'next/headers'
import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { erpAttendanceCaptures, erpClassSubjects, erpClasses, erpMemberships } from '@/lib/db/erp-schema'

export async function GET(request: NextRequest) {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user) return NextResponse.json({ error: 'Authentication required.' }, { status: 401 })

  const classSubjectId = request.nextUrl.searchParams.get('classSubjectId') ?? ''
  const sessionDate = request.nextUrl.searchParams.get('sessionDate') ?? ''
  const pathname = request.nextUrl.searchParams.get('pathname') ?? ''
  if (!/^[0-9a-f-]{36}$/i.test(classSubjectId) || !/^\d{4}-\d{2}-\d{2}$/.test(sessionDate)) {
    return NextResponse.json({ error: 'Not found.' }, { status: 404 })
  }

  const [membership] = await db.select().from(erpMemberships)
    .where(eq(erpMemberships.userId, session.user.id)).limit(1)
  if (!membership || membership.status !== 'active' || !membership.departmentId || !['faculty', 'class_teacher', 'hod'].includes(membership.role)) {
    return NextResponse.json({ error: 'Not found.' }, { status: 404 })
  }

  const [assignment] = await db.select({ id: erpClassSubjects.id, departmentId: erpClasses.departmentId, facultyId: erpClassSubjects.facultyId, classTeacherId: erpClasses.classTeacherId })
    .from(erpClassSubjects).innerJoin(erpClasses, eq(erpClassSubjects.classId, erpClasses.id))
    .where(and(eq(erpClassSubjects.id, classSubjectId), eq(erpClasses.departmentId, membership.departmentId))).limit(1)
  const allowed = assignment && (
    membership.role === 'hod'
    || (membership.role === 'faculty' && assignment.facultyId === session.user.id)
    || (membership.role === 'class_teacher' && assignment.classTeacherId === session.user.id)
  )
  const prefix = `attendance/${classSubjectId}/${sessionDate}/`
  if (!allowed || !pathname.startsWith(prefix) || pathname.length > 500 || pathname.includes('..')) {
    return NextResponse.json({ error: 'Not found.' }, { status: 404 })
  }
  const [capture] = await db.select({ pathname: erpAttendanceCaptures.photoPath }).from(erpAttendanceCaptures)
    .where(and(
      eq(erpAttendanceCaptures.classSubjectId, classSubjectId),
      eq(erpAttendanceCaptures.sessionDate, sessionDate),
      eq(erpAttendanceCaptures.photoPath, pathname),
    )).limit(1)
  if (!capture) return NextResponse.json({ error: 'Not found.' }, { status: 404 })

  try {
    const result = await get(pathname, {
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
    return NextResponse.json({ error: 'Unable to retrieve attendance image.' }, { status: 500 })
  }
}
