import { get } from '@vercel/blob'
import { and, eq } from 'drizzle-orm'
import { headers } from 'next/headers'
import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { erpClassSubjects, erpClasses, erpEnrollments, erpMemberships, erpStudentFaceEnrollments } from '@/lib/db/erp-schema'

export async function GET(request: NextRequest, { params }: { params: Promise<{ studentId: string }> }) {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user) return NextResponse.json({ error: 'Authentication required.' }, { status: 401 })

  const { studentId } = await params
  const classSubjectId = request.nextUrl.searchParams.get('classSubjectId') ?? ''
  if (!/^[0-9a-f-]{36}$/i.test(classSubjectId) || !studentId || studentId.length > 128) {
    return NextResponse.json({ error: 'Not found.' }, { status: 404 })
  }

  const [membership] = await db.select().from(erpMemberships)
    .where(eq(erpMemberships.userId, session.user.id)).limit(1)
  if (!membership || membership.status !== 'active' || !membership.departmentId || !['faculty', 'class_teacher', 'hod'].includes(membership.role)) {
    return NextResponse.json({ error: 'Not found.' }, { status: 404 })
  }

  const [assignment] = await db.select({ id: erpClassSubjects.id, classId: erpClasses.id, departmentId: erpClasses.departmentId, facultyId: erpClassSubjects.facultyId, classTeacherId: erpClasses.classTeacherId })
    .from(erpClassSubjects).innerJoin(erpClasses, eq(erpClassSubjects.classId, erpClasses.id))
    .where(and(eq(erpClassSubjects.id, classSubjectId), eq(erpClasses.departmentId, membership.departmentId))).limit(1)
  const authorized = assignment && (
    membership.role === 'hod'
    || (membership.role === 'faculty' && assignment.facultyId === session.user.id)
    || (membership.role === 'class_teacher' && assignment.classTeacherId === session.user.id)
  )
  if (!authorized) return NextResponse.json({ error: 'Not found.' }, { status: 404 })

  const [enrollment] = await db.select({ imagePath: erpStudentFaceEnrollments.imagePath })
    .from(erpStudentFaceEnrollments)
    .innerJoin(erpEnrollments, and(eq(erpEnrollments.studentId, erpStudentFaceEnrollments.studentId), eq(erpEnrollments.classId, assignment.classId)))
    .innerJoin(erpMemberships, and(eq(erpMemberships.userId, erpEnrollments.studentId), eq(erpMemberships.status, 'active'), eq(erpMemberships.role, 'student'), eq(erpMemberships.departmentId, assignment.departmentId)))
    .where(and(eq(erpStudentFaceEnrollments.studentId, studentId), eq(erpEnrollments.status, 'active'))).limit(1)
  if (!enrollment) return NextResponse.json({ error: 'Not found.' }, { status: 404 })

  try {
    const result = await get(enrollment.imagePath, {
      access: 'private',
      ifNoneMatch: request.headers.get('if-none-match') ?? undefined,
    })
    if (!result) return NextResponse.json({ error: 'Not found.' }, { status: 404 })
    const headersOut = {
      'Content-Type': result.blob.contentType || 'application/octet-stream',
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'private, no-store',
      'Cross-Origin-Resource-Policy': 'same-origin',
    }
    if (result.statusCode === 304) {
      return new NextResponse(null, { status: 304, headers: { ...headersOut, ETag: result.blob.etag } })
    }
    return new NextResponse(result.stream, { headers: { ...headersOut, ETag: result.blob.etag } })
  } catch {
    return NextResponse.json({ error: 'Unable to retrieve the enrolled photo.' }, { status: 500 })
  }
}
