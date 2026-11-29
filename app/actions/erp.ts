'use server'

import { headers } from 'next/headers'
import { and, desc, eq, inArray, or } from 'drizzle-orm'
import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import {
  erpAcademicNotes,
  erpAnnouncements,
  erpAttendanceRecords,
  erpAttendanceSessions,
  erpClassSubjects,
  erpClasses,
  erpEnrollments,
  erpMemberships,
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
    ? await db.select({ id: erpClassSubjects.id, classId: erpClassSubjects.classId, subjectId: erpClassSubjects.subjectId })
        .from(erpClassSubjects)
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
  const notes = await db.select({ id: erpAcademicNotes.id, title: erpAcademicNotes.title, body: erpAcademicNotes.body, visibility: erpAcademicNotes.visibility, createdAt: erpAcademicNotes.createdAt })
    .from(erpAcademicNotes).where(noteVisibility).orderBy(desc(erpAcademicNotes.updatedAt)).limit(20)

  return { user: { id: user.id, name: user.name, email: user.email }, role, departmentId, classes, timetable, announcements, notes }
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
  }).returning({ id: erpAcademicNotes.id })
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
