import { get } from '@vercel/blob'
import { and, eq } from 'drizzle-orm'
import { headers } from 'next/headers'
import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { erpAttendanceSessions, erpAttendanceSubmissions, erpClassSubjects, erpClasses, erpMemberships } from '@/lib/db/erp-schema'

export async function GET(request: NextRequest) {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user) return NextResponse.json({ error: 'Authentication required.' }, { status: 401 })

  const submissionId = request.nextUrl.searchParams.get('id') ?? ''
  if (!/^[0-9a-f-]{36}$/i.test(submissionId)) return new NextResponse(null, { status: 404 })

  const [viewer] = await db.select({ role: erpMemberships.role, departmentId: erpMemberships.departmentId, status: erpMemberships.status })
    .from(erpMemberships).where(eq(erpMemberships.userId, session.user.id)).limit(1)
  if (!viewer || viewer.status !== 'active' || !viewer.departmentId || !['faculty', 'class_teacher', 'hod'].includes(viewer.role)) {
    return new NextResponse(null, { status: 404, headers: { 'Cache-Control': 'private, no-store' } })
  }

  const [submission] = await db.select({
    id: erpAttendanceSubmissions.id,
    photoPath: erpAttendanceSubmissions.photoPath,
    studentId: erpAttendanceSubmissions.studentId,
    sessionId: erpAttendanceSessions.id,
    departmentId: erpClasses.departmentId,
    facultyId: erpClassSubjects.facultyId,
    classTeacherId: erpClasses.classTeacherId,
  }).from(erpAttendanceSubmissions)
    .innerJoin(erpAttendanceSessions, eq(erpAttendanceSubmissions.sessionId, erpAttendanceSessions.id))
    .innerJoin(erpClassSubjects, eq(erpAttendanceSessions.classSubjectId, erpClassSubjects.id))
    .innerJoin(erpClasses, eq(erpClassSubjects.classId, erpClasses.id))
    .where(and(eq(erpAttendanceSubmissions.id, submissionId), eq(erpClasses.departmentId, viewer.departmentId))).limit(1)

  const allowed = submission && (
    viewer.role === 'hod'
    || (viewer.role === 'faculty' && submission.facultyId === session.user.id)
    || (viewer.role === 'class_teacher' && submission.classTeacherId === session.user.id)
  )
  const expectedPrefix = submission ? `attendance-submissions/${submission.sessionId}/${encodeURIComponent(submission.studentId)}/` : ''
  if (!allowed || !submission.photoPath.startsWith(expectedPrefix) || submission.photoPath.includes('..')) {
    return new NextResponse(null, { status: 404, headers: { 'Cache-Control': 'private, no-store' } })
  }

  try {
    const photo = await get(submission.photoPath, { access: 'private', ifNoneMatch: request.headers.get('if-none-match') ?? undefined })
    if (!photo) return new NextResponse(null, { status: 404, headers: { 'Cache-Control': 'private, no-store' } })
    if (photo.statusCode === 304) return new NextResponse(null, { status: 304, headers: { ETag: photo.blob.etag, 'Cache-Control': 'private, no-store' } })
    const contentType = ['image/jpeg', 'image/png', 'image/webp'].includes(photo.blob.contentType) ? photo.blob.contentType : 'application/octet-stream'
    return new NextResponse(photo.stream, {
      headers: {
        'Content-Type': contentType,
        'X-Content-Type-Options': 'nosniff',
        'Cache-Control': 'private, no-store',
        ETag: photo.blob.etag,
      },
    })
  } catch {
    return NextResponse.json({ error: 'Attendance selfie unavailable.' }, { status: 404, headers: { 'Cache-Control': 'private, no-store' } })
  }
}
