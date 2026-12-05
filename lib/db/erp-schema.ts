import { pgTable, text, timestamp, uuid, integer, smallint, time, date, unique, boolean, real } from 'drizzle-orm/pg-core'

export const authUsers = pgTable('user', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull().unique(),
  emailVerified: boolean('emailVerified').notNull().default(false),
  image: text('image'),
  createdAt: timestamp('createdAt', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updatedAt', { withTimezone: true }).notNull().defaultNow(),
})

export const authSessions = pgTable('session', {
  id: text('id').primaryKey(),
  expiresAt: timestamp('expiresAt', { withTimezone: true }).notNull(),
  token: text('token').notNull().unique(),
  createdAt: timestamp('createdAt', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updatedAt', { withTimezone: true }).notNull().defaultNow(),
  ipAddress: text('ipAddress'),
  userAgent: text('userAgent'),
  userId: text('userId').notNull().references(() => authUsers.id, { onDelete: 'cascade' }),
})

export const authAccounts = pgTable('account', {
  id: text('id').primaryKey(),
  accountId: text('accountId').notNull(),
  providerId: text('providerId').notNull(),
  userId: text('userId').notNull().references(() => authUsers.id, { onDelete: 'cascade' }),
  accessToken: text('accessToken'),
  refreshToken: text('refreshToken'),
  idToken: text('idToken'),
  accessTokenExpiresAt: timestamp('accessTokenExpiresAt', { withTimezone: true }),
  refreshTokenExpiresAt: timestamp('refreshTokenExpiresAt', { withTimezone: true }),
  scope: text('scope'),
  password: text('password'),
  createdAt: timestamp('createdAt', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updatedAt', { withTimezone: true }).notNull().defaultNow(),
})

export const authVerifications = pgTable('verification', {
  id: text('id').primaryKey(),
  identifier: text('identifier').notNull(),
  value: text('value').notNull(),
  expiresAt: timestamp('expiresAt', { withTimezone: true }).notNull(),
  createdAt: timestamp('createdAt', { withTimezone: true }).defaultNow(),
  updatedAt: timestamp('updatedAt', { withTimezone: true }).defaultNow(),
})

export const erpDepartments = pgTable('erp_departments', {
  id: uuid('id').defaultRandom().primaryKey(),
  name: text('name').notNull(),
  code: text('code').notNull(),
  attendanceThreshold: integer('attendance_threshold').notNull().default(75),
  academicYear: text('academic_year').notNull().default('2026-27'),
  semester: text('semester').notNull().default('Semester 1'),
  semesterStart: date('semester_start'),
  semesterEnd: date('semester_end'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
})

export const erpMemberships = pgTable('erp_memberships', {
  userId: text('user_id').primaryKey().references(() => authUsers.id, { onDelete: 'cascade' }),
  role: text('role').notNull().default('student'),
  departmentId: uuid('department_id').references(() => erpDepartments.id, { onDelete: 'set null' }),
  studentNumber: text('student_number').unique(),
  facultyNumber: text('faculty_number').unique(),
  status: text('status').notNull().default('active'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
})

export const erpClasses = pgTable('erp_classes', {
  id: uuid('id').defaultRandom().primaryKey(),
  departmentId: uuid('department_id').notNull().references(() => erpDepartments.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  code: text('code').notNull(),
  academicYear: text('academic_year').notNull().default('2026-27'),
  semester: text('semester').notNull().default('Semester 1'),
  classTeacherId: text('class_teacher_id').references(() => authUsers.id, { onDelete: 'set null' }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
})

export const erpSubjects = pgTable('erp_subjects', {
  id: uuid('id').defaultRandom().primaryKey(),
  departmentId: uuid('department_id').notNull().references(() => erpDepartments.id, { onDelete: 'cascade' }),
  code: text('code').notNull(),
  name: text('name').notNull(),
  credits: integer('credits').notNull().default(3),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
})

export const erpClassSubjects = pgTable('erp_class_subjects', {
  id: uuid('id').defaultRandom().primaryKey(),
  classId: uuid('class_id').notNull().references(() => erpClasses.id, { onDelete: 'cascade' }),
  subjectId: uuid('subject_id').notNull().references(() => erpSubjects.id, { onDelete: 'cascade' }),
  facultyId: text('faculty_id').references(() => authUsers.id, { onDelete: 'set null' }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [unique('erp_class_subjects_class_subject_unique').on(table.classId, table.subjectId)])

export const erpEnrollments = pgTable('erp_enrollments', {
  id: uuid('id').defaultRandom().primaryKey(),
  classId: uuid('class_id').notNull().references(() => erpClasses.id, { onDelete: 'cascade' }),
  studentId: text('student_id').notNull().references(() => authUsers.id, { onDelete: 'cascade' }),
  status: text('status').notNull().default('active'),
  enrolledAt: timestamp('enrolled_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [unique('erp_enrollments_class_student_unique').on(table.classId, table.studentId)])

export const erpTimetableEntries = pgTable('erp_timetable_entries', {
  id: uuid('id').defaultRandom().primaryKey(),
  classSubjectId: uuid('class_subject_id').notNull().references(() => erpClassSubjects.id, { onDelete: 'cascade' }),
  dayOfWeek: smallint('day_of_week').notNull(),
  startsAt: time('starts_at').notNull(),
  endsAt: time('ends_at').notNull(),
  room: text('room').notNull().default(''),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})

export const erpAttendanceSessions = pgTable('erp_attendance_sessions', {
  id: uuid('id').defaultRandom().primaryKey(),
  classSubjectId: uuid('class_subject_id').notNull().references(() => erpClassSubjects.id, { onDelete: 'cascade' }),
  sessionDate: date('session_date').notNull(),
  takenBy: text('taken_by').notNull().references(() => authUsers.id, { onDelete: 'restrict' }),
  status: text('status').notNull().default('open'),
  locationLat: real('location_lat'),
  locationLon: real('location_lon'),
  locationAccuracyM: integer('location_accuracy_m'),
  geofenceRadiusMeters: integer('geofence_radius_m').notNull().default(150),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [unique('erp_attendance_sessions_class_date_unique').on(table.classSubjectId, table.sessionDate)])

export const erpAttendanceCaptures = pgTable('erp_attendance_captures', {
  id: uuid('id').defaultRandom().primaryKey(),
  classSubjectId: uuid('class_subject_id').notNull().references(() => erpClassSubjects.id, { onDelete: 'cascade' }),
  sessionDate: date('session_date').notNull(),
  capturedBy: text('captured_by').notNull().references(() => authUsers.id, { onDelete: 'restrict' }),
  photoPath: text('photo_path').notNull().unique(),
  capturedAt: timestamp('captured_at', { withTimezone: true }).notNull().defaultNow(),
})

export const erpAttendanceRecords = pgTable('erp_attendance_records', {
  id: uuid('id').defaultRandom().primaryKey(),
  sessionId: uuid('session_id').notNull().references(() => erpAttendanceSessions.id, { onDelete: 'cascade' }),
  studentId: text('student_id').notNull().references(() => authUsers.id, { onDelete: 'cascade' }),
  markedBy: text('marked_by').notNull().references(() => authUsers.id, { onDelete: 'restrict' }),
  status: text('status').notNull(),
  note: text('note').notNull().default(''),
  markedAt: timestamp('marked_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [unique('erp_attendance_records_session_student_unique').on(table.sessionId, table.studentId)])

export const erpAttendanceSubmissions = pgTable('erp_attendance_submissions', {
  id: uuid('id').defaultRandom().primaryKey(),
  sessionId: uuid('session_id').notNull(),
  studentId: text('student_id').notNull(),
  photoPath: text('photo_path').notNull(),
  distanceM: integer('distance_m').notNull(),
  locationAccuracyM: integer('location_accuracy_m').notNull(),
  status: text('status').notNull().default('pending'),
  reviewedBy: text('reviewed_by'),
  reviewedAt: timestamp('reviewed_at', { withTimezone: true }),
  submittedAt: timestamp('submitted_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  unique('erp_attendance_submissions_session_student_unique').on(table.sessionId, table.studentId),
])

export const erpFacultyTimeEntries = pgTable('erp_faculty_time_entries', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: text('user_id').notNull(),
  departmentId: uuid('department_id').notNull(),
  workDate: date('work_date').notNull().defaultNow(),
  checkInAt: timestamp('check_in_at', { withTimezone: true }),
  checkOutAt: timestamp('check_out_at', { withTimezone: true }),
  note: text('note').notNull().default(''),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [unique('erp_faculty_time_entries_user_date_unique').on(table.userId, table.workDate)])

export const erpAcademicNotes = pgTable('erp_academic_notes', {
  id: uuid('id').defaultRandom().primaryKey(),
  departmentId: uuid('department_id').notNull().references(() => erpDepartments.id, { onDelete: 'cascade' }),
  classSubjectId: uuid('class_subject_id').references(() => erpClassSubjects.id, { onDelete: 'set null' }),
  authorId: text('author_id').notNull().references(() => authUsers.id, { onDelete: 'restrict' }),
  title: text('title').notNull(),
  body: text('body').notNull(),
  visibility: text('visibility').notNull().default('class'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
})

export const erpAnnouncements = pgTable('erp_announcements', {
  id: uuid('id').defaultRandom().primaryKey(),
  departmentId: uuid('department_id').notNull().references(() => erpDepartments.id, { onDelete: 'cascade' }),
  authorId: text('author_id').notNull().references(() => authUsers.id, { onDelete: 'restrict' }),
  title: text('title').notNull(),
  body: text('body').notNull(),
  publishedAt: timestamp('published_at', { withTimezone: true }).notNull().defaultNow(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})
