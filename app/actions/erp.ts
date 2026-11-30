'use server'

import { createHmac, timingSafeEqual, randomUUID } from 'node:crypto'
import { headers } from 'next/headers'
import { del, list, put } from '@vercel/blob'
import { and, desc, eq, inArray, or, sql } from 'drizzle-orm'
import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import {
  authUsers,
  erpDepartments,
  erpAcademicNotes,
  erpAnnouncements,
  erpAttendanceRecords,
  erpAttendanceSessions,
  erpClassSubjects,
  erpClasses,
  erpEnrollments,
  erpFacultyTimeEntries,
  erpMemberships,
  erpStudentFaceEnrollments,
  erpSubjects,
  erpTimetableEntries,
} from '@/lib/db/erp-schema'

const validRoles = ['student', 'faculty', 'class_teacher', 'hod'] as const
type ErpRole = (typeof validRoles)[number]

async function requireMembership() {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user) throw new Error('Authentication required.')

  let [membership] = await db
    .select()
    .from(erpMemberships)
    .where(eq(erpMemberships.userId, session.user.id))
    .limit(1)

  if (!membership) {
    await db.insert(erpMemberships).values({ userId: session.user.id, role: 'student' }).onConflictDoNothing()
    ;[membership] = await db
      .select()
      .from(erpMemberships)
      .where(eq(erpMemberships.userId, session.user.id))
      .limit(1)
  }

  if (!membership || membership.status !== 'active' || !validRoles.includes(membership.role as ErpRole)) {
    throw new Error('Your ERP account is not active.')
  }

  return { user: session.user, membership, role: membership.role as ErpRole }
}

async function requireRole(...roles: ErpRole[]) {
  const context = await requireMembership()
  if (!roles.includes(context.role)) throw new Error('You do not have permission to perform this action.')
  if (!context.membership.departmentId) throw new Error('Your account has not been assigned a department.')
  return context
}

export async function getAcademicWorkspace() {
  const context = await requireMembership()
  const { membership, role, user } = context
  const departmentId = membership.departmentId
  let classes: Array<{ id: string; name: string; code: string; academicYear: string; semester: string }> = []

  if (role === 'student' && departmentId) {
    classes = await db
      .select({ id: erpClasses.id, name: erpClasses.name, code: erpClasses.code, academicYear: erpClasses.academicYear, semester: erpClasses.semester })
      .from(erpEnrollments)
      .innerJoin(erpClasses, eq(erpEnrollments.classId, erpClasses.id))
      .where(and(eq(erpEnrollments.studentId, user.id), eq(erpEnrollments.status, 'active'), eq(erpClasses.departmentId, departmentId)))
  } else if (role === 'faculty' && departmentId) {
    classes = await db
      .selectDistinct({ id: erpClasses.id, name: erpClasses.name, code: erpClasses.code, academicYear: erpClasses.academicYear, semester: erpClasses.semester })
      .from(erpClassSubjects)
      .innerJoin(erpClasses, eq(erpClassSubjects.classId, erpClasses.id))
      .where(and(eq(erpClassSubjects.facultyId, user.id), eq(erpClasses.departmentId, departmentId)))
  } else if (role === 'class_teacher' && departmentId) {
    classes = await db
      .select({ id: erpClasses.id, name: erpClasses.name, code: erpClasses.code, academicYear: erpClasses.academicYear, semester: erpClasses.semester })
      .from(erpClasses)
      .where(and(eq(erpClasses.classTeacherId, user.id), eq(erpClasses.departmentId, departmentId)))
  } else if (departmentId) {
    classes = await db
      .select({ id: erpClasses.id, name: erpClasses.name, code: erpClasses.code, academicYear: erpClasses.academicYear, semester: erpClasses.semester })
      .from(erpClasses)
      .where(eq(erpClasses.departmentId, departmentId))
  }

  const classIds = classes.map((classItem) => classItem.id)
  const assignments = classIds.length
    ? await db.select({ id: erpClassSubjects.id, classId: erpClassSubjects.classId, subjectId: erpClassSubjects.subjectId, className: erpClasses.name, subjectName: erpSubjects.name })
        .from(erpClassSubjects)
        .innerJoin(erpClasses, eq(erpClassSubjects.classId, erpClasses.id))
        .innerJoin(erpSubjects, eq(erpClassSubjects.subjectId, erpSubjects.id))
        .where(role === 'faculty'
          ? and(eq(erpClassSubjects.facultyId, user.id), inArray(erpClassSubjects.classId, classIds))
          : inArray(erpClassSubjects.classId, classIds))
    : []

  const assignmentIds = assignments.map((assignment) => assignment.id)
  const timetable = assignmentIds.length
    ? await db
        .select({ id: erpTimetableEntries.id, classSubjectId: erpTimetableEntries.classSubjectId, dayOfWeek: erpTimetableEntries.dayOfWeek, startsAt: erpTimetableEntries.startsAt, endsAt: erpTimetableEntries.endsAt, room: erpTimetableEntries.room, className: erpClasses.name, subjectName: erpSubjects.name })
        .from(erpTimetableEntries)
        .innerJoin(erpClassSubjects, eq(erpTimetableEntries.classSubjectId, erpClassSubjects.id))
        .innerJoin(erpClasses, eq(erpClassSubjects.classId, erpClasses.id))
        .innerJoin(erpSubjects, eq(erpClassSubjects.subjectId, erpSubjects.id))
        .where(inArray(erpTimetableEntries.classSubjectId, assignmentIds))
    : []

  const announcements = departmentId
    ? await db.select({ id: erpAnnouncements.id, title: erpAnnouncements.title, body: erpAnnouncements.body, publishedAt: erpAnnouncements.publishedAt })
        .from(erpAnnouncements).where(eq(erpAnnouncements.departmentId, departmentId)).orderBy(desc(erpAnnouncements.publishedAt)).limit(20)
    : []

  const noteVisibility = departmentId
    ? assignmentIds.length
      ? and(
          eq(erpAcademicNotes.departmentId, departmentId),
          or(
            eq(erpAcademicNotes.authorId, user.id),
            eq(erpAcademicNotes.visibility, 'department'),
            and(eq(erpAcademicNotes.visibility, 'class'), inArray(erpAcademicNotes.classSubjectId, assignmentIds)),
          ),
        )
      : and(eq(erpAcademicNotes.departmentId, departmentId), or(eq(erpAcademicNotes.authorId, user.id), eq(erpAcademicNotes.visibility, 'department')))
    : eq(erpAcademicNotes.authorId, user.id)
  const notes = await db.select({ id: erpAcademicNotes.id, title: erpAcademicNotes.title, body: erpAcademicNotes.body, visibility: erpAcademicNotes.visibility, classSubjectId: erpAcademicNotes.classSubjectId, createdAt: erpAcademicNotes.createdAt })
    .from(erpAcademicNotes).where(noteVisibility).orderBy(desc(erpAcademicNotes.updatedAt)).limit(20)

  return {
    user: { id: user.id, name: user.name, email: user.email, facultyNumber: membership.facultyNumber },
    role,
    departmentId,
    classes,
    classSubjects: assignments.map(({ id, className, subjectName }) => ({ id, className, subjectName })),
    timetable,
    announcements,
    notes,
  }
}

export async function createClass(input: { name: string; code: string; academicYear?: string; semester?: string }) {
  const { membership } = await requireRole('hod')
  const name = input.name.trim()
  const code = input.code.trim().toUpperCase()
  if (name.length < 2 || name.length > 120 || !/^[A-Z0-9-]{2,20}$/.test(code)) throw new Error('Enter a valid class name and code.')
  const [created] = await db.insert(erpClasses).values({
    departmentId: membership.departmentId!,
    name,
    code,
    academicYear: input.academicYear?.trim().slice(0, 20) || '2026-27',
    semester: input.semester?.trim().slice(0, 40) || 'Semester 1',
  }).returning({ id: erpClasses.id })
  return created
}

export async function updateFacultyProfile(input: { name: string }) {
  const { user, role } = await requireMembership()
  if (role !== 'faculty') throw new Error('Only faculty members can update this profile.')
  const name = input.name.trim()
  if (name.length < 2 || name.length > 60) throw new Error('Enter a name between 2 and 60 characters.')
  const [profile] = await db.update(authUsers).set({ name }).where(eq(authUsers.id, user.id)).returning({ name: authUsers.name, email: authUsers.email })
  if (!profile) throw new Error('Your profile could not be updated. Please try again.')
  return profile
}

export async function createAcademicNote(input: { title: string; body: string; visibility: 'private' | 'class' | 'department'; classSubjectId?: string }) {
  const { user, membership, role } = await requireRole('student', 'faculty', 'class_teacher', 'hod')
  const title = input.title.trim()
  const body = input.body.trim()
  if (title.length < 2 || title.length > 180 || body.length < 1 || body.length > 12_000) throw new Error('The note is too long or is missing required content.')
  if (!['private', 'class', 'department'].includes(input.visibility)) throw new Error('Invalid note visibility.')
  if (input.visibility === 'department' && role !== 'hod') throw new Error('Only a department head can publish department-wide notes.')
  if (input.visibility === 'class' && !input.classSubjectId) throw new Error('Choose a class subject for class notes.')
  if (input.classSubjectId) {
    const [assignment] = await db
      .select({ id: erpClassSubjects.id, classId: erpClasses.id, departmentId: erpClasses.departmentId, classTeacherId: erpClasses.classTeacherId, facultyId: erpClassSubjects.facultyId })
      .from(erpClassSubjects)
      .innerJoin(erpClasses, eq(erpClassSubjects.classId, erpClasses.id))
      .where(and(eq(erpClassSubjects.id, input.classSubjectId), eq(erpClasses.departmentId, membership.departmentId!)))
      .limit(1)
    if (!assignment) throw new Error('That class subject is not in your department.')
    const assignedToClass = role === 'hod'
      || (role === 'faculty' && assignment.facultyId === user.id)
      || (role === 'class_teacher' && assignment.classTeacherId === user.id)
    if (role === 'student') {
      const [enrollment] = await db.select({ id: erpEnrollments.id }).from(erpEnrollments)
        .where(and(eq(erpEnrollments.classId, assignment.classId), eq(erpEnrollments.studentId, user.id), eq(erpEnrollments.status, 'active'))).limit(1)
      if (!enrollment) throw new Error('You are not enrolled in this class subject.')
    } else if (!assignedToClass) {
      throw new Error('You are not assigned to this class subject.')
    }
  }
  const [note] = await db.insert(erpAcademicNotes).values({
    departmentId: membership.departmentId!,
    classSubjectId: input.classSubjectId || null,
    authorId: user.id,
    title,
    body,
    visibility: input.visibility,
  }).returning({ id: erpAcademicNotes.id, title: erpAcademicNotes.title, body: erpAcademicNotes.body, visibility: erpAcademicNotes.visibility, classSubjectId: erpAcademicNotes.classSubjectId, createdAt: erpAcademicNotes.createdAt })
  return note
}

export async function createSubject(input: { code: string; name: string; credits?: number }) {
  const { membership } = await requireRole('hod')
  const code = input.code.trim().toUpperCase()
  const name = input.name.trim()
  const credits = input.credits ?? 3
  if (!/^[A-Z0-9-]{2,20}$/.test(code) || name.length < 2 || name.length > 120 || !Number.isInteger(credits) || credits < 1 || credits > 12) {
    throw new Error('Enter a valid subject code, name, and credit value.')
  }
  const [subject] = await db.insert(erpSubjects).values({ departmentId: membership.departmentId!, code, name, credits }).returning({ id: erpSubjects.id })
  return subject
}

export async function assignSubject(input: { classId: string; subjectId: string; facultyId: string }) {
  const { membership } = await requireRole('hod')
  const [classRow] = await db.select({ id: erpClasses.id }).from(erpClasses)
    .where(and(eq(erpClasses.id, input.classId), eq(erpClasses.departmentId, membership.departmentId!))).limit(1)
  const [subject] = await db.select({ id: erpSubjects.id }).from(erpSubjects)
    .where(and(eq(erpSubjects.id, input.subjectId), eq(erpSubjects.departmentId, membership.departmentId!))).limit(1)
  const [faculty] = await db.select({ userId: erpMemberships.userId }).from(erpMemberships)
    .where(and(eq(erpMemberships.userId, input.facultyId), eq(erpMemberships.role, 'faculty'), eq(erpMemberships.departmentId, membership.departmentId!), eq(erpMemberships.status, 'active'))).limit(1)
  if (!classRow || !subject || !faculty) throw new Error('Choose an active faculty member, class, and subject from your department.')
  await db.insert(erpClassSubjects).values({ classId: classRow.id, subjectId: subject.id, facultyId: faculty.userId })
    .onConflictDoUpdate({ target: [erpClassSubjects.classId, erpClassSubjects.subjectId], set: { facultyId: faculty.userId } })
  return { classId: classRow.id, subjectId: subject.id, facultyId: faculty.userId }
}

export async function assignClassTeacher(input: { classId: string; teacherId: string }) {
  const { membership } = await requireRole('hod')
  const [teacher] = await db.select({ userId: erpMemberships.userId }).from(erpMemberships)
    .where(and(eq(erpMemberships.userId, input.teacherId), eq(erpMemberships.role, 'class_teacher'), eq(erpMemberships.departmentId, membership.departmentId!), eq(erpMemberships.status, 'active'))).limit(1)
  if (!teacher) throw new Error('Choose an active class teacher from your department.')
  const [updated] = await db.update(erpClasses).set({ classTeacherId: teacher.userId, updatedAt: new Date() })
    .where(and(eq(erpClasses.id, input.classId), eq(erpClasses.departmentId, membership.departmentId!))).returning({ id: erpClasses.id })
  if (!updated) throw new Error('Class not found in your department.')
  return updated
}

export async function enrollStudent(input: { classId: string; studentId: string }) {
  const { membership } = await requireRole('hod')
  const [classRow] = await db.select({ id: erpClasses.id }).from(erpClasses)
    .where(and(eq(erpClasses.id, input.classId), eq(erpClasses.departmentId, membership.departmentId!))).limit(1)
  const [student] = await db.select({ userId: erpMemberships.userId }).from(erpMemberships)
    .where(and(eq(erpMemberships.userId, input.studentId), eq(erpMemberships.role, 'student'), eq(erpMemberships.departmentId, membership.departmentId!), eq(erpMemberships.status, 'active'))).limit(1)
  if (!classRow || !student) throw new Error('Choose an active student and class from your department.')
  await db.insert(erpEnrollments).values({ classId: classRow.id, studentId: student.userId }).onConflictDoNothing()
  return { classId: classRow.id, studentId: student.userId }
}

export async function createTimetableEntry(input: { classSubjectId: string; dayOfWeek: number; startsAt: string; endsAt: string; room?: string }) {
  const { membership } = await requireRole('hod')
  const startsAt = input.startsAt?.length === 5 ? `${input.startsAt}:00` : input.startsAt
  const endsAt = input.endsAt?.length === 5 ? `${input.endsAt}:00` : input.endsAt
  if (!Number.isInteger(input.dayOfWeek) || input.dayOfWeek < 1 || input.dayOfWeek > 7
    || !/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/.test(startsAt)
    || !/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/.test(endsAt)
    || endsAt <= startsAt) throw new Error('Enter a valid day and time range.')
  const [assignment] = await db.select({ id: erpClassSubjects.id }).from(erpClassSubjects)
    .innerJoin(erpClasses, eq(erpClassSubjects.classId, erpClasses.id))
    .where(and(eq(erpClassSubjects.id, input.classSubjectId), eq(erpClasses.departmentId, membership.departmentId!))).limit(1)
  if (!assignment) throw new Error('Choose a class subject from your department.')
  const [entry] = await db.insert(erpTimetableEntries).values({
    classSubjectId: assignment.id,
    dayOfWeek: input.dayOfWeek,
    startsAt,
    endsAt,
    room: input.room?.trim().slice(0, 80) || '',
  }).returning({ id: erpTimetableEntries.id })
  return entry
}

export async function publishAnnouncement(input: { title: string; body: string }) {
  const { user, membership } = await requireRole('hod')
  const title = input.title.trim()
  const body = input.body.trim()
  if (title.length < 2 || title.length > 180 || body.length < 1 || body.length > 12_000) throw new Error('The announcement is too long or is missing required content.')
  const [announcement] = await db.insert(erpAnnouncements).values({ departmentId: membership.departmentId!, authorId: user.id, title, body })
    .returning({ id: erpAnnouncements.id })
  return announcement
}

export async function markAttendance(input: { classSubjectId: string; studentId: string; sessionDate: string; status: 'present' | 'absent' | 'late' | 'excused'; note?: string }) {
  const { user, membership, role } = await requireRole('faculty', 'class_teacher', 'hod')
  if (!['present', 'absent', 'late', 'excused'].includes(input.status)) throw new Error('Invalid attendance status.')
  const sessionDate = new Date(`${input.sessionDate}T00:00:00.000Z`)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.sessionDate) || Number.isNaN(sessionDate.getTime()) || sessionDate.toISOString().slice(0, 10) !== input.sessionDate) {
    throw new Error('Choose a valid session date.')
  }

  const [assignment] = await db
    .select({ id: erpClassSubjects.id, classId: erpClasses.id, departmentId: erpClasses.departmentId, classTeacherId: erpClasses.classTeacherId, facultyId: erpClassSubjects.facultyId })
    .from(erpClassSubjects)
    .innerJoin(erpClasses, eq(erpClassSubjects.classId, erpClasses.id))
    .where(eq(erpClassSubjects.id, input.classSubjectId))
    .limit(1)
  if (!assignment || assignment.departmentId !== membership.departmentId) throw new Error('Class subject not found in your department.')
  const canMark = role === 'hod'
    || (role === 'faculty' && assignment.facultyId === user.id)
    || (role === 'class_teacher' && assignment.classTeacherId === user.id)
  if (!canMark) throw new Error('You are not assigned to this class subject.')

  const [enrollment] = await db.select({ id: erpEnrollments.id })
    .from(erpEnrollments)
    .where(and(eq(erpEnrollments.classId, assignment.classId), eq(erpEnrollments.studentId, input.studentId), eq(erpEnrollments.status, 'active')))
    .limit(1)
  if (!enrollment) throw new Error('This student is not actively enrolled in the class.')

  await db.insert(erpAttendanceSessions).values({ classSubjectId: assignment.id, sessionDate: input.sessionDate, takenBy: user.id })
    .onConflictDoNothing({ target: [erpAttendanceSessions.classSubjectId, erpAttendanceSessions.sessionDate] })
  const [session] = await db.select({ id: erpAttendanceSessions.id, status: erpAttendanceSessions.status })
    .from(erpAttendanceSessions)
    .where(and(eq(erpAttendanceSessions.classSubjectId, assignment.id), eq(erpAttendanceSessions.sessionDate, input.sessionDate)))
    .limit(1)
  if (!session || session.status !== 'open') throw new Error('This attendance session is no longer open for changes.')

  await db.insert(erpAttendanceRecords).values({
    sessionId: session.id,
    studentId: input.studentId,
    markedBy: user.id,
    status: input.status,
    note: input.note?.trim().slice(0, 500) || '',
  }).onConflictDoUpdate({
    target: [erpAttendanceRecords.sessionId, erpAttendanceRecords.studentId],
    set: { markedBy: user.id, status: input.status, note: input.note?.trim().slice(0, 500) || '', markedAt: new Date() },
  })
  return { sessionId: session.id }
}

const QR_ATTENDANCE_TTL_MS = 2 * 60 * 1000

type AttendanceQrPayload = { classSubjectId: string; sessionDate: string; expiresAt: number }

function attendanceQrSecret() {
  const secret = process.env.BETTER_AUTH_SECRET
  if (!secret) throw new Error('Attendance QR check-in is not configured.')
  return secret
}

function signAttendanceQr(encodedPayload: string) {
  return createHmac('sha256', attendanceQrSecret()).update(encodedPayload).digest()
}

export async function createAttendanceCheckinQr(input: { classSubjectId: string; sessionDate: string }) {
  const { user, membership, role } = await requireRole('faculty', 'class_teacher', 'hod')
  const parsedDate = new Date(`${input.sessionDate}T00:00:00.000Z`)
  if (!/^[0-9a-f-]{36}$/i.test(input.classSubjectId) || !/^\d{4}-\d{2}-\d{2}$/.test(input.sessionDate) || Number.isNaN(parsedDate.getTime()) || parsedDate.toISOString().slice(0, 10) !== input.sessionDate) {
    throw new Error('Choose a valid class and attendance date.')
  }

  const [assignment] = await db.select({ id: erpClassSubjects.id, departmentId: erpClasses.departmentId, classTeacherId: erpClasses.classTeacherId, facultyId: erpClassSubjects.facultyId })
    .from(erpClassSubjects).innerJoin(erpClasses, eq(erpClassSubjects.classId, erpClasses.id))
    .where(eq(erpClassSubjects.id, input.classSubjectId)).limit(1)
  const canManage = assignment && assignment.departmentId === membership.departmentId && (
    role === 'hod' || (role === 'faculty' && assignment.facultyId === user.id) || (role === 'class_teacher' && assignment.classTeacherId === user.id)
  )
  if (!canManage) throw new Error('You are not assigned to this class subject.')

  await db.insert(erpAttendanceSessions).values({ classSubjectId: assignment.id, sessionDate: input.sessionDate, takenBy: user.id })
    .onConflictDoNothing({ target: [erpAttendanceSessions.classSubjectId, erpAttendanceSessions.sessionDate] })
  const [session] = await db.select({ id: erpAttendanceSessions.id, status: erpAttendanceSessions.status })
    .from(erpAttendanceSessions)
    .where(and(eq(erpAttendanceSessions.classSubjectId, assignment.id), eq(erpAttendanceSessions.sessionDate, input.sessionDate)))
    .limit(1)
  if (!session || session.status !== 'open') throw new Error('This attendance session is no longer open for check-in.')

  const payload: AttendanceQrPayload = { classSubjectId: assignment.id, sessionDate: input.sessionDate, expiresAt: Date.now() + QR_ATTENDANCE_TTL_MS }
  const encodedPayload = Buffer.from(JSON.stringify(payload)).toString('base64url')
  const signature = signAttendanceQr(encodedPayload).toString('base64url')
  return { token: `${encodedPayload}.${signature}`, expiresAt: payload.expiresAt }
}

export async function checkInWithAttendanceQr(token: string) {
  const { user, membership } = await requireRole('student')
  if (!membership.departmentId) throw new Error('Your student account is not linked to a department.')
  if (typeof token !== 'string' || token.length > 1200) throw new Error('This check-in QR code is invalid.')
  const [encodedPayload, encodedSignature, extra] = token.split('.')
  if (!encodedPayload || !encodedSignature || extra !== undefined || !/^[A-Za-z0-9_-]+$/.test(encodedPayload) || !/^[A-Za-z0-9_-]+$/.test(encodedSignature)) {
    throw new Error('This check-in QR code is invalid.')
  }

  let providedSignature: Buffer
  let payload: AttendanceQrPayload
  try {
    providedSignature = Buffer.from(encodedSignature, 'base64url')
    const expectedSignature = signAttendanceQr(encodedPayload)
    if (providedSignature.length !== expectedSignature.length || !timingSafeEqual(providedSignature, expectedSignature)) {
      throw new Error('invalid signature')
    }
    payload = JSON.parse(Buffer.from(encodedPayload, 'base64url').toString('utf8')) as AttendanceQrPayload
  } catch {
    throw new Error('This check-in QR code is invalid.')
  }

  const parsedDate = new Date(`${payload.sessionDate}T00:00:00.000Z`)
  if (!/^[0-9a-f-]{36}$/i.test(payload.classSubjectId) || !/^\d{4}-\d{2}-\d{2}$/.test(payload.sessionDate) || Number.isNaN(parsedDate.getTime()) || parsedDate.toISOString().slice(0, 10) !== payload.sessionDate || !Number.isSafeInteger(payload.expiresAt) || payload.expiresAt <= Date.now()) {
    throw new Error('This check-in QR code has expired. Ask your instructor for a new one.')
  }

  const [eligibleSession] = await db.select({ id: erpAttendanceSessions.id })
    .from(erpAttendanceSessions)
    .innerJoin(erpClassSubjects, eq(erpAttendanceSessions.classSubjectId, erpClassSubjects.id))
    .innerJoin(erpClasses, eq(erpClassSubjects.classId, erpClasses.id))
    .innerJoin(erpEnrollments, and(eq(erpEnrollments.classId, erpClasses.id), eq(erpEnrollments.studentId, user.id), eq(erpEnrollments.status, 'active')))
    .where(and(
      eq(erpAttendanceSessions.classSubjectId, payload.classSubjectId),
      eq(erpAttendanceSessions.sessionDate, payload.sessionDate),
      eq(erpAttendanceSessions.status, 'open'),
      eq(erpClasses.departmentId, membership.departmentId!),
    )).limit(1)
  if (!eligibleSession) throw new Error('You are not enrolled in this active class session.')

  const [inserted] = await db.insert(erpAttendanceRecords).values({
    sessionId: eligibleSession.id,
    studentId: user.id,
    markedBy: user.id,
    status: 'present',
    note: 'Student QR self check-in',
  }).onConflictDoNothing({ target: [erpAttendanceRecords.sessionId, erpAttendanceRecords.studentId] }).returning({ id: erpAttendanceRecords.id })

  if (inserted) return { status: 'present' as const }
  const [existing] = await db.select({ status: erpAttendanceRecords.status }).from(erpAttendanceRecords)
    .where(and(eq(erpAttendanceRecords.sessionId, eligibleSession.id), eq(erpAttendanceRecords.studentId, user.id))).limit(1)
  return { status: existing?.status === 'present' ? 'already-present' as const : 'already-recorded' as const }
}

export async function getInitialHodSetupStatus() {
  const [activeHod] = await db.select({ userId: erpMemberships.userId }).from(erpMemberships)
    .where(and(eq(erpMemberships.role, 'hod'), eq(erpMemberships.status, 'active'))).limit(1)
  return { available: !activeHod }
}

export async function bootstrapInitialHod(input: { departmentName: string; departmentCode: string; academicYear: string; semester: string; setupToken: string }) {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user) throw new Error('Sign in before setting up a department.')

  const configuredToken = process.env.ERP_HOD_SETUP_TOKEN
  const providedToken = Buffer.from(input.setupToken, 'utf8')
  const expectedToken = Buffer.from(configuredToken ?? '', 'utf8')
  if (!configuredToken || providedToken.length === 0 || providedToken.length !== expectedToken.length || !timingSafeEqual(providedToken, expectedToken)) {
    throw new Error('The setup credential is invalid.')
  }

  const departmentName = input.departmentName.trim()
  const departmentCode = input.departmentCode.trim().toUpperCase()
  const academicYear = input.academicYear.trim()
  const semester = input.semester.trim()
  if (departmentName.length < 2 || departmentName.length > 120 || !/^[A-Z0-9][A-Z0-9_-]{1,19}$/.test(departmentCode) || !/^\d{4}-\d{2}$/.test(academicYear) || semester.length < 2 || semester.length > 40) {
    throw new Error('Check the department name, code, academic year, and semester fields.')
  }

  return db.transaction(async (tx) => {
    await tx.execute(sql`SELECT pg_advisory_xact_lock(73194217)`)
    const [activeHod] = await tx.select({ userId: erpMemberships.userId }).from(erpMemberships)
      .where(and(eq(erpMemberships.role, 'hod'), eq(erpMemberships.status, 'active'))).limit(1)
    if (activeHod) throw new Error('Initial department setup has already been completed.')

    const [membership] = await tx.select().from(erpMemberships).where(eq(erpMemberships.userId, session.user.id)).limit(1)
    if (membership && (membership.status !== 'active' || membership.role !== 'student' || membership.departmentId)) {
      throw new Error('This account cannot be used for initial department setup.')
    }

    const [department] = await tx.insert(erpDepartments).values({ name: departmentName, code: departmentCode, academicYear, semester }).returning({ id: erpDepartments.id })
    if (membership) {
      await tx.update(erpMemberships).set({ role: 'hod', departmentId: department.id, updatedAt: new Date() }).where(eq(erpMemberships.userId, session.user.id))
    } else {
      await tx.insert(erpMemberships).values({ userId: session.user.id, role: 'hod', departmentId: department.id, status: 'active' })
    }
    return { departmentId: department.id }
  })
}

export async function getHodManualWorkspace() {
  const { membership } = await requireRole('hod')
  const departmentId = membership.departmentId!
  const [students, faculty, classes, subjects, assignments, timeEntries] = await Promise.all([
    db.select({ userId: erpMemberships.userId, name: authUsers.name, email: authUsers.email, studentNumber: erpMemberships.studentNumber, classId: erpEnrollments.classId, className: erpClasses.name })
      .from(erpMemberships)
      .innerJoin(authUsers, eq(erpMemberships.userId, authUsers.id))
      .leftJoin(erpEnrollments, and(eq(erpEnrollments.studentId, erpMemberships.userId), eq(erpEnrollments.status, 'active')))
      .leftJoin(erpClasses, and(eq(erpEnrollments.classId, erpClasses.id), eq(erpClasses.departmentId, departmentId)))
      .where(and(eq(erpMemberships.departmentId, departmentId), eq(erpMemberships.role, 'student'), eq(erpMemberships.status, 'active'))),
    db.select({ userId: erpMemberships.userId, name: authUsers.name, email: authUsers.email, facultyNumber: erpMemberships.facultyNumber, role: erpMemberships.role })
      .from(erpMemberships).innerJoin(authUsers, eq(erpMemberships.userId, authUsers.id))
      .where(and(eq(erpMemberships.departmentId, departmentId), inArray(erpMemberships.role, ['faculty', 'class_teacher']), eq(erpMemberships.status, 'active'))),
    db.select({ id: erpClasses.id, name: erpClasses.name, code: erpClasses.code, academicYear: erpClasses.academicYear, semester: erpClasses.semester, classTeacherId: erpClasses.classTeacherId })
      .from(erpClasses).where(eq(erpClasses.departmentId, departmentId)).orderBy(erpClasses.name),
    db.select({ id: erpSubjects.id, name: erpSubjects.name, code: erpSubjects.code, credits: erpSubjects.credits })
      .from(erpSubjects).where(eq(erpSubjects.departmentId, departmentId)).orderBy(erpSubjects.name),
    db.select({ id: erpClassSubjects.id, classId: erpClassSubjects.classId, subjectId: erpClassSubjects.subjectId, facultyId: erpClassSubjects.facultyId, className: erpClasses.name, subjectName: erpSubjects.name })
      .from(erpClassSubjects).innerJoin(erpClasses, eq(erpClassSubjects.classId, erpClasses.id)).innerJoin(erpSubjects, eq(erpClassSubjects.subjectId, erpSubjects.id))
      .where(eq(erpClasses.departmentId, departmentId)),
    db.select({ id: erpFacultyTimeEntries.id, userId: erpFacultyTimeEntries.userId, name: authUsers.name, role: erpMemberships.role, workDate: erpFacultyTimeEntries.workDate, checkInAt: erpFacultyTimeEntries.checkInAt, checkOutAt: erpFacultyTimeEntries.checkOutAt, note: erpFacultyTimeEntries.note })
      .from(erpFacultyTimeEntries).innerJoin(authUsers, eq(erpFacultyTimeEntries.userId, authUsers.id)).innerJoin(erpMemberships, eq(erpFacultyTimeEntries.userId, erpMemberships.userId))
      .where(eq(erpFacultyTimeEntries.departmentId, departmentId)).orderBy(desc(erpFacultyTimeEntries.workDate), desc(erpFacultyTimeEntries.updatedAt)).limit(40),
  ])
  return { departmentId, students, faculty, classes, subjects, assignments, timeEntries }
}

export async function registerExistingErpAccount(input: { email: string; role: 'student' | 'faculty' | 'class_teacher'; recordNumber?: string }) {
  const { membership } = await requireRole('hod')
  const email = input.email.trim().toLowerCase()
  const recordNumber = input.recordNumber?.trim().slice(0, 40) || null
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !['student', 'faculty', 'class_teacher'].includes(input.role)) {
    throw new Error('Enter a valid registered email address and ERP role.')
  }
  const [account] = await db.select({ id: authUsers.id }).from(authUsers).where(eq(sql`lower(${authUsers.email})`, email)).limit(1)
  if (!account) throw new Error('No EduTrack account uses that email yet. Only existing accounts can be linked here.')
  const [existing] = await db.select({ role: erpMemberships.role, departmentId: erpMemberships.departmentId }).from(erpMemberships).where(eq(erpMemberships.userId, account.id)).limit(1)
  if (existing?.role === 'hod' || (existing?.departmentId && existing.departmentId !== membership.departmentId)) {
    throw new Error('That account is already assigned to another department or department administrator.')
  }
  await db.insert(erpMemberships).values({
    userId: account.id,
    role: input.role,
    departmentId: membership.departmentId!,
    studentNumber: input.role === 'student' ? recordNumber : null,
    facultyNumber: input.role !== 'student' ? recordNumber : null,
    status: 'active',
  }).onConflictDoUpdate({
    target: erpMemberships.userId,
    set: { role: input.role, departmentId: membership.departmentId!, studentNumber: input.role === 'student' ? recordNumber : null, facultyNumber: input.role !== 'student' ? recordNumber : null, status: 'active', updatedAt: new Date() },
  })
  return { userId: account.id }
}

export async function getAttendanceConsoleData(sessionDate: string) {
  const { user, membership, role } = await requireRole('faculty', 'class_teacher', 'hod')
  const parsedDate = new Date(`${sessionDate}T00:00:00.000Z`)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(sessionDate) || Number.isNaN(parsedDate.getTime()) || parsedDate.toISOString().slice(0, 10) !== sessionDate) {
    throw new Error('Choose a valid attendance date.')
  }
  const baseAssignments = await db.select({ id: erpClassSubjects.id, classId: erpClasses.id, className: erpClasses.name, classCode: erpClasses.code, subjectName: erpSubjects.name, subjectCode: erpSubjects.code, facultyId: erpClassSubjects.facultyId, classTeacherId: erpClasses.classTeacherId })
    .from(erpClassSubjects).innerJoin(erpClasses, eq(erpClassSubjects.classId, erpClasses.id)).innerJoin(erpSubjects, eq(erpClassSubjects.subjectId, erpSubjects.id))
    .where(and(eq(erpClasses.departmentId, membership.departmentId!), role === 'faculty' ? eq(erpClassSubjects.facultyId, user.id) : role === 'class_teacher' ? eq(erpClasses.classTeacherId, user.id) : sql`true`))
  const assignments = await Promise.all(baseAssignments.map(async (assignment) => {
    const students = await db.select({ id: erpEnrollments.studentId, name: authUsers.name, studentNumber: erpMemberships.studentNumber, status: erpAttendanceRecords.status, note: erpAttendanceRecords.note, faceEnrolled: sql<boolean>`(${erpStudentFaceEnrollments.studentId} is not null)` })
      .from(erpEnrollments).innerJoin(erpMemberships, eq(erpEnrollments.studentId, erpMemberships.userId)).innerJoin(authUsers, eq(erpEnrollments.studentId, authUsers.id))
      .leftJoin(erpStudentFaceEnrollments, eq(erpStudentFaceEnrollments.studentId, erpEnrollments.studentId))
      .leftJoin(erpAttendanceSessions, and(eq(erpAttendanceSessions.classSubjectId, assignment.id), eq(erpAttendanceSessions.sessionDate, sessionDate)))
      .leftJoin(erpAttendanceRecords, and(eq(erpAttendanceRecords.sessionId, erpAttendanceSessions.id), eq(erpAttendanceRecords.studentId, erpEnrollments.studentId)))
      .where(and(eq(erpEnrollments.classId, assignment.classId), eq(erpEnrollments.status, 'active'), eq(erpMemberships.status, 'active'), eq(erpMemberships.role, 'student'), eq(erpMemberships.departmentId, membership.departmentId!)))
      .orderBy(authUsers.name)
    const { blobs } = await list({ prefix: `attendance/${assignment.id}/${sessionDate}/` })
    const captures = blobs.map((blob) => ({ pathname: blob.pathname, capturedAt: blob.uploadedAt.toISOString() }))
    return { ...assignment, students, captures }
  }))
  const today = new Date().toISOString().slice(0, 10)
  const [clock] = await db.select({ id: erpFacultyTimeEntries.id, workDate: erpFacultyTimeEntries.workDate, checkInAt: erpFacultyTimeEntries.checkInAt, checkOutAt: erpFacultyTimeEntries.checkOutAt })
    .from(erpFacultyTimeEntries).where(and(eq(erpFacultyTimeEntries.userId, user.id), eq(erpFacultyTimeEntries.workDate, today))).limit(1)
  return { assignments, clock: clock ?? null }
}

export async function saveAttendanceCapture(formData: FormData) {
  const { user, membership, role } = await requireRole('faculty', 'class_teacher', 'hod')
  const classSubjectId = String(formData.get('classSubjectId') ?? '')
  const sessionDate = String(formData.get('sessionDate') ?? '')
  const file = formData.get('file')
  const parsedDate = new Date(`${sessionDate}T00:00:00.000Z`)
  if (!/^[0-9a-f-]{36}$/i.test(classSubjectId) || !/^\d{4}-\d{2}-\d{2}$/.test(sessionDate) || Number.isNaN(parsedDate.getTime()) || parsedDate.toISOString().slice(0, 10) !== sessionDate) {
    throw new Error('Choose a valid class and attendance date.')
  }
  if (!(file instanceof File) || !['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size < 1 || file.size > 8 * 1024 * 1024) {
    throw new Error('Capture an image under 8 MB in JPEG, PNG, or WebP format.')
  }
  const [assignment] = await db.select({ id: erpClassSubjects.id, departmentId: erpClasses.departmentId, classTeacherId: erpClasses.classTeacherId, facultyId: erpClassSubjects.facultyId })
    .from(erpClassSubjects).innerJoin(erpClasses, eq(erpClassSubjects.classId, erpClasses.id))
    .where(eq(erpClassSubjects.id, classSubjectId)).limit(1)
  const canCapture = assignment && assignment.departmentId === membership.departmentId && (
    role === 'hod' || (role === 'faculty' && assignment.facultyId === user.id) || (role === 'class_teacher' && assignment.classTeacherId === user.id)
  )
  if (!canCapture) throw new Error('You are not assigned to this class subject.')
  const prefix = `attendance/${assignment.id}/${sessionDate}/`
  const { blobs } = await list({ prefix })
  if (blobs.length >= 40) throw new Error('This session has reached its 40-photo review limit.')
  const extension = file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : 'jpg'
  const blob = await put(`${prefix}${randomUUID()}.${extension}`, file, { access: 'private', addRandomSuffix: false })
  return { pathname: blob.pathname, capturedAt: new Date().toISOString() }
}

export async function recordAttendance(input: { classSubjectId: string; studentId: string; sessionDate: string; status: 'present' | 'absent' | 'late' | 'excused'; note?: string }) {
  return markAttendance(input)
}

export async function clockStaff(action: 'in' | 'out') {
  const { user, membership } = await requireRole('faculty', 'class_teacher')
  const now = new Date()
  const workDate = now.toISOString().slice(0, 10)
  const [entry] = await db.select({ id: erpFacultyTimeEntries.id, checkInAt: erpFacultyTimeEntries.checkInAt, checkOutAt: erpFacultyTimeEntries.checkOutAt })
    .from(erpFacultyTimeEntries).where(and(eq(erpFacultyTimeEntries.userId, user.id), eq(erpFacultyTimeEntries.workDate, workDate))).limit(1)
  if (action === 'in') {
    if (entry?.checkInAt) throw new Error('You have already checked in today.')
    if (entry) await db.update(erpFacultyTimeEntries).set({ checkInAt: now, checkOutAt: null, updatedAt: now }).where(eq(erpFacultyTimeEntries.id, entry.id))
    else await db.insert(erpFacultyTimeEntries).values({ userId: user.id, departmentId: membership.departmentId!, workDate, checkInAt: now })
  } else {
    if (!entry?.checkInAt) throw new Error('Check in before recording your check-out.')
    if (entry.checkOutAt) throw new Error('You have already checked out today.')
    await db.update(erpFacultyTimeEntries).set({ checkOutAt: now, updatedAt: now }).where(eq(erpFacultyTimeEntries.id, entry.id))
  }
  return { workDate }
}

export async function saveManualStaffTimeEntry(input: { userId: string; workDate: string; checkIn: string; checkOut?: string; note?: string }) {
  const { membership } = await requireRole('hod')
  const validDate = /^\d{4}-\d{2}-\d{2}$/.test(input.workDate) && !Number.isNaN(new Date(`${input.workDate}T00:00:00.000Z`).getTime())
  const parseTime = (value: string) => /^([01]\d|2[0-3]):[0-5]\d$/.test(value) ? new Date(`${input.workDate}T${value}:00.000Z`) : null
  const checkInAt = parseTime(input.checkIn)
  const checkOutAt = input.checkOut ? parseTime(input.checkOut) : null
  if (!validDate || !checkInAt || (input.checkOut && !checkOutAt) || (checkOutAt && checkOutAt < checkInAt)) throw new Error('Enter a valid date and check-in/check-out time range.')
  const [staff] = await db.select({ userId: erpMemberships.userId }).from(erpMemberships)
    .where(and(eq(erpMemberships.userId, input.userId), eq(erpMemberships.departmentId, membership.departmentId!), inArray(erpMemberships.role, ['faculty', 'class_teacher']), eq(erpMemberships.status, 'active'))).limit(1)
  if (!staff) throw new Error('Choose an active faculty member or class teacher in your department.')
  await db.insert(erpFacultyTimeEntries).values({ userId: staff.userId, departmentId: membership.departmentId!, workDate: input.workDate, checkInAt, checkOutAt, note: input.note?.trim().slice(0, 500) || '' })
    .onConflictDoUpdate({ target: [erpFacultyTimeEntries.userId, erpFacultyTimeEntries.workDate], set: { checkInAt, checkOutAt, note: input.note?.trim().slice(0, 500) || '', updatedAt: new Date() } })
  return { userId: staff.userId, workDate: input.workDate }
}

export async function getMyAttendanceHistory() {
  const { user, membership } = await requireMembership()
  if (membership.role !== 'student' || !membership.departmentId) return []
  return db.select({ id: erpAttendanceRecords.id, date: erpAttendanceSessions.sessionDate, status: erpAttendanceRecords.status, note: erpAttendanceRecords.note, subject: erpSubjects.name, className: erpClasses.name, markedAt: erpAttendanceRecords.markedAt })
    .from(erpAttendanceRecords).innerJoin(erpAttendanceSessions, eq(erpAttendanceRecords.sessionId, erpAttendanceSessions.id))
    .innerJoin(erpClassSubjects, eq(erpAttendanceSessions.classSubjectId, erpClassSubjects.id)).innerJoin(erpClasses, eq(erpClassSubjects.classId, erpClasses.id))
    .innerJoin(erpSubjects, eq(erpClassSubjects.subjectId, erpSubjects.id))
    .where(and(eq(erpAttendanceRecords.studentId, user.id), eq(erpClasses.departmentId, membership.departmentId)))
    .orderBy(desc(erpAttendanceSessions.sessionDate), desc(erpAttendanceRecords.markedAt)).limit(120)
}

const STUDENT_FACE_CONSENT_VERSION = 'student-face-enrollment-v1'
const MAX_STUDENT_FACE_IMAGE_BYTES = 2 * 1024 * 1024

export async function getStudentFaceEnrollment() {
  const { user, role } = await requireMembership()
  if (role !== 'student') throw new Error('Only students can manage their face enrollment.')
  const [enrollment] = await db.select({ imagePath: erpStudentFaceEnrollments.imagePath, consentAt: erpStudentFaceEnrollments.consentAt, consentVersion: erpStudentFaceEnrollments.consentVersion })
    .from(erpStudentFaceEnrollments).where(eq(erpStudentFaceEnrollments.studentId, user.id)).limit(1)
  return enrollment ? { enrolled: true, ...enrollment } : { enrolled: false, imagePath: null, consentAt: null, consentVersion: null }
}

export async function saveStudentFaceEnrollment(formData: FormData) {
  const { user, role } = await requireMembership()
  if (role !== 'student') throw new Error('Only students can enroll a face photo.')
  if (formData.get('consent') !== 'yes') throw new Error('Please review and accept the face enrollment consent before uploading.')
  const file = formData.get('file')
  if (!(file instanceof File) || !['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size < 1 || file.size > MAX_STUDENT_FACE_IMAGE_BYTES) {
    throw new Error('Choose a JPEG, PNG, or WebP photo smaller than 2 MB.')
  }

  const [previousEnrollment] = await db.select({ imagePath: erpStudentFaceEnrollments.imagePath })
    .from(erpStudentFaceEnrollments).where(eq(erpStudentFaceEnrollments.studentId, user.id)).limit(1)
  const extension = file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : 'jpg'
  const blob = await put(`student-face-enrollments/${user.id}/${randomUUID()}.${extension}`, file, {
    access: 'private',
    addRandomSuffix: false,
  })
  const now = new Date()
  try {
    await db.insert(erpStudentFaceEnrollments).values({
      studentId: user.id,
      imagePath: blob.pathname,
      consentAt: now,
      consentVersion: STUDENT_FACE_CONSENT_VERSION,
      updatedAt: now,
    }).onConflictDoUpdate({
      target: erpStudentFaceEnrollments.studentId,
      set: { imagePath: blob.pathname, consentAt: now, consentVersion: STUDENT_FACE_CONSENT_VERSION, updatedAt: now },
    })
  } catch (error) {
    await del(blob.pathname).catch(() => undefined)
    throw error
  }
  if (previousEnrollment && previousEnrollment.imagePath !== blob.pathname) {
    await del(previousEnrollment.imagePath).catch(() => undefined)
  }
  return { enrolled: true, consentAt: now.toISOString(), consentVersion: STUDENT_FACE_CONSENT_VERSION }
}

export async function removeStudentFaceEnrollment() {
  const { user, role } = await requireMembership()
  if (role !== 'student') throw new Error('Only students can remove a face enrollment.')
  const [enrollment] = await db.delete(erpStudentFaceEnrollments).where(eq(erpStudentFaceEnrollments.studentId, user.id)).returning({ imagePath: erpStudentFaceEnrollments.imagePath })
  if (enrollment) await del(enrollment.imagePath).catch(() => undefined)
  return { enrolled: false }
}
