'use client'

import { useState, type FormEvent, type ReactNode } from 'react'
import useSWR from 'swr'
import { CalendarClock, ClipboardCheck, GraduationCap, Layers3, Plus, RefreshCw, Users } from 'lucide-react'
import {
  assignClassTeacher,
  assignSubject,
  createClass,
  createSubject,
  enrollStudent,
  getHodManualWorkspace,
  markAttendance,
  registerExistingErpAccount,
  saveManualStaffTimeEntry,
} from '@/app/actions/erp'
import styles from './hod-manual-data-entry.module.css'

function value(form: FormData, key: string) {
  return String(form.get(key) ?? '').trim()
}

function FormCard({ title, description, children }: { title: string; description: string; children: ReactNode }) {
  return <section className={styles.card}><div className={styles.cardHeading}><div><h2>{title}</h2><p>{description}</p></div></div>{children}</section>
}

export default function HodManualDataEntry() {
  const { data, error: loadError, isLoading, mutate } = useSWR('hod-manual-entry', getHodManualWorkspace)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)
  const today = new Date().toISOString().slice(0, 10)

  async function submit(event: FormEvent<HTMLFormElement>, action: () => Promise<unknown>, success: string) {
    event.preventDefault()
    const form = event.currentTarget
    setPending(true)
    setNotice('')
    setError('')
    try {
      await action()
      form.reset()
      await mutate()
      setNotice(success)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'The record could not be saved.')
    } finally {
      setPending(false)
    }
  }

  return <section className={`pulse-overview dashboard-feature-view ${styles.workspace}`} aria-labelledby="manual-entry-title">
    <header className="pulse-overview-heading">
      <div><p className="pulse-kicker"><span className="pulse-kicker-dot" />DEPARTMENT ADMINISTRATION</p><h1 id="manual-entry-title">Manual data entry</h1><p className="pulse-intro">Enter and update real department records. Changes save to the shared ERP database and flow into the relevant profiles.</p></div>
      <span className="pulse-ai-chip"><RefreshCw aria-hidden="true" />Live database</span>
    </header>

    <div className={styles.metrics} aria-label="Department records summary">
      <article><Users aria-hidden="true" /><span>Students</span><strong>{data?.students.length ?? '—'}</strong></article>
      <article><GraduationCap aria-hidden="true" /><span>Faculty &amp; teachers</span><strong>{data?.faculty.length ?? '—'}</strong></article>
      <article><Layers3 aria-hidden="true" /><span>Classes &amp; subjects</span><strong>{data ? `${data.classes.length} / ${data.subjects.length}` : '—'}</strong></article>
      <article><CalendarClock aria-hidden="true" /><span>Staff time entries</span><strong>{data?.timeEntries.length ?? '—'}</strong></article>
    </div>

    <div className={styles.noticeArea} aria-live="polite">
      {loadError && <p className={styles.error}>Department records could not be loaded. Refresh the page and try again.</p>}
      {error && <p className={styles.error}>{error}</p>}
      {notice && <p className={styles.success}>{notice}</p>}
      {isLoading && <p className={styles.helper}>Loading live department records…</p>}
    </div>

    <div className={styles.formGrid}>
      <FormCard title="Add student or staff profile" description="Link a registered EduTrack account to this department and grant its ERP role.">
        <form className={styles.form} onSubmit={(event) => {
          const form = new FormData(event.currentTarget)
          void submit(event, () => registerExistingErpAccount({ email: value(form, 'email'), role: value(form, 'role') as 'student' | 'faculty' | 'class_teacher', recordNumber: value(form, 'recordNumber') }), 'Profile linked to the department.')
        }}>
          <label>Email on the existing account<input name="email" type="email" autoComplete="email" required placeholder="person@school.edu" /></label>
          <div className={styles.fieldRow}><label>ERP role<select name="role" defaultValue="student"><option value="student">Student</option><option value="faculty">Faculty</option><option value="class_teacher">Class teacher</option></select></label><label>Student / staff ID<input name="recordNumber" maxLength={40} placeholder="Optional" /></label></div>
          <p className={styles.helper}>The person must create their own account first. This form never sets or resets passwords.</p>
          <button className={styles.submit} type="submit" disabled={pending}><Plus aria-hidden="true" />Link profile</button>
        </form>
      </FormCard>

      <FormCard title="Add a class or section" description="Create a department class for the active academic year.">
        <form className={styles.form} onSubmit={(event) => {
          const form = new FormData(event.currentTarget)
          void submit(event, () => createClass({ name: value(form, 'name'), code: value(form, 'code'), academicYear: value(form, 'academicYear'), semester: value(form, 'semester') }), 'Class created.')
        }}>
          <label>Class / section name<input name="name" required minLength={2} maxLength={120} placeholder="Year 2 · Section A" /></label>
          <div className={styles.fieldRow}><label>Class code<input name="code" required minLength={2} maxLength={20} placeholder="CS-204-A" /></label><label>Academic year<input name="academicYear" maxLength={20} defaultValue="2026-27" required /></label></div>
          <label>Semester<input name="semester" maxLength={40} defaultValue="Semester 1" required /></label>
          <button className={styles.submit} type="submit" disabled={pending}><Plus aria-hidden="true" />Add class</button>
        </form>
      </FormCard>

      <FormCard title="Add a subject" description="Create a subject record once, then allocate it to classes and faculty.">
        <form className={styles.form} onSubmit={(event) => {
          const form = new FormData(event.currentTarget)
          void submit(event, () => createSubject({ name: value(form, 'name'), code: value(form, 'code'), credits: Number(value(form, 'credits')) }), 'Subject created.')
        }}>
          <label>Subject name<input name="name" required minLength={2} maxLength={120} placeholder="Data Structures" /></label>
          <div className={styles.fieldRow}><label>Subject code<input name="code" required minLength={2} maxLength={20} placeholder="CS-204" /></label><label>Credits<input name="credits" type="number" min={1} max={12} defaultValue={3} required /></label></div>
          <button className={styles.submit} type="submit" disabled={pending}><Plus aria-hidden="true" />Add subject</button>
        </form>
      </FormCard>

      <FormCard title="Allocate subject to faculty" description="Assign a subject and class section to an active faculty account.">
        <form className={styles.form} onSubmit={(event) => {
          const form = new FormData(event.currentTarget)
          void submit(event, () => assignSubject({ classId: value(form, 'classId'), subjectId: value(form, 'subjectId'), facultyId: value(form, 'facultyId') }), 'Faculty subject allocation saved.')
        }}>
          <label>Class<select name="classId" required disabled={!data?.classes.length}><option value="">Choose a class</option>{data?.classes.map((row) => <option key={row.id} value={row.id}>{row.name} · {row.code}</option>)}</select></label>
          <label>Subject<select name="subjectId" required disabled={!data?.subjects.length}><option value="">Choose a subject</option>{data?.subjects.map((row) => <option key={row.id} value={row.id}>{row.name} · {row.code}</option>)}</select></label>
          <label>Faculty<select name="facultyId" required><option value="">Choose faculty</option>{data?.faculty.filter((person) => person.role === 'faculty').map((person) => <option key={person.userId} value={person.userId}>{person.name} · {person.email}</option>)}</select></label>
          <button className={styles.submit} type="submit" disabled={pending || !data?.classes.length || !data?.subjects.length}><Plus aria-hidden="true" />Save allocation</button>
        </form>
      </FormCard>

      <FormCard title="Assign a class teacher" description="Choose a class teacher for a section. Their profile gains class roster access.">
        <form className={styles.form} onSubmit={(event) => {
          const form = new FormData(event.currentTarget)
          void submit(event, () => assignClassTeacher({ classId: value(form, 'classId'), teacherId: value(form, 'teacherId') }), 'Class teacher assigned.')
        }}>
          <label>Class<select name="classId" required><option value="">Choose a class</option>{data?.classes.map((row) => <option key={row.id} value={row.id}>{row.name} · {row.code}</option>)}</select></label>
          <label>Class teacher<select name="teacherId" required><option value="">Choose a teacher</option>{data?.faculty.filter((person) => person.role === 'class_teacher').map((person) => <option key={person.userId} value={person.userId}>{person.name} · {person.email}</option>)}</select></label>
          <button className={styles.submit} type="submit" disabled={pending || !data?.classes.length}><Plus aria-hidden="true" />Assign teacher</button>
        </form>
      </FormCard>

      <FormCard title="Enroll a student" description="Place an existing student profile into an active class section.">
        <form className={styles.form} onSubmit={(event) => {
          const form = new FormData(event.currentTarget)
          void submit(event, () => enrollStudent({ classId: value(form, 'classId'), studentId: value(form, 'studentId') }), 'Student enrollment saved.')
        }}>
          <label>Class<select name="classId" required><option value="">Choose a class</option>{data?.classes.map((row) => <option key={row.id} value={row.id}>{row.name} · {row.code}</option>)}</select></label>
          <label>Student<select name="studentId" required><option value="">Choose a student</option>{data?.students.map((person) => <option key={person.userId} value={person.userId}>{person.name}{person.studentNumber ? ` · ${person.studentNumber}` : ''}</option>)}</select></label>
          <button className={styles.submit} type="submit" disabled={pending || !data?.classes.length || !data?.students.length}><Plus aria-hidden="true" />Enroll student</button>
        </form>
      </FormCard>

      <FormCard title="Record student attendance" description="Manually enter or correct an attendance status for a class session.">
        <form className={styles.form} onSubmit={(event) => {
          const form = new FormData(event.currentTarget)
          void submit(event, () => markAttendance({ classSubjectId: value(form, 'classSubjectId'), studentId: value(form, 'studentId'), sessionDate: value(form, 'sessionDate'), status: value(form, 'status') as 'present' | 'absent' | 'late' | 'excused', note: value(form, 'note') }), 'Student attendance saved.')
        }}>
          <label>Class subject<select name="classSubjectId" required><option value="">Choose a class subject</option>{data?.assignments.map((row) => <option key={row.id} value={row.id}>{row.className} · {row.subjectName}</option>)}</select></label>
          <div className={styles.fieldRow}><label>Student<select name="studentId" required><option value="">Choose a student</option>{data?.students.map((person) => <option key={person.userId} value={person.userId}>{person.name}</option>)}</select></label><label>Date<input name="sessionDate" type="date" defaultValue={today} required /></label></div>
          <div className={styles.fieldRow}><label>Status<select name="status" defaultValue="present"><option value="present">Present</option><option value="absent">Absent</option><option value="late">Late</option><option value="excused">Excused</option></select></label><label>Note<input name="note" maxLength={500} placeholder="Optional reason" /></label></div>
          <button className={styles.submit} type="submit" disabled={pending || !data?.assignments.length}><ClipboardCheck aria-hidden="true" />Save attendance</button>
        </form>
      </FormCard>

      <FormCard title="Manual staff check-in / check-out" description="Enter or correct a faculty or class-teacher time record.">
        <form className={styles.form} onSubmit={(event) => {
          const form = new FormData(event.currentTarget)
          void submit(event, () => saveManualStaffTimeEntry({ userId: value(form, 'userId'), workDate: value(form, 'workDate'), checkIn: value(form, 'checkIn'), checkOut: value(form, 'checkOut'), note: value(form, 'note') }), 'Staff time record saved.')
        }}>
          <label>Faculty or class teacher<select name="userId" required><option value="">Choose staff</option>{data?.faculty.map((person) => <option key={person.userId} value={person.userId}>{person.name} · {person.role.replace('_', ' ')}</option>)}</select></label>
          <div className={styles.fieldRow}><label>Work date<input name="workDate" type="date" defaultValue={today} required /></label><label>Check-in<input name="checkIn" type="time" required /></label></div>
          <div className={styles.fieldRow}><label>Check-out<input name="checkOut" type="time" /></label><label>Note<input name="note" maxLength={500} placeholder="Optional note" /></label></div>
          <button className={styles.submit} type="submit" disabled={pending || !data?.faculty.length}><CalendarClock aria-hidden="true" />Save time record</button>
        </form>
      </FormCard>
    </div>

    <div className={styles.tableGrid}>
      <section className={styles.card}><div className={styles.cardHeading}><div><h2>Department roster</h2><p>Active student and staff profiles linked to this department.</p></div></div>
        {data?.students.length || data?.faculty.length ? <div className={styles.tableWrap}><table><thead><tr><th>Name</th><th>Role / ID</th><th>Class / contact</th></tr></thead><tbody>
          {data?.students.map((person, index) => <tr key={`${person.userId}-${person.classId ?? index}`}><td><strong>{person.name}</strong></td><td>Student{person.studentNumber ? ` · ${person.studentNumber}` : ''}</td><td>{person.className ?? person.email}</td></tr>)}
          {data?.faculty.map((person) => <tr key={person.userId}><td><strong>{person.name}</strong></td><td>{person.role.replace('_', ' ')}{person.facultyNumber ? ` · ${person.facultyNumber}` : ''}</td><td>{person.email}</td></tr>)}
        </tbody></table></div> : <p className={styles.empty}>No profiles linked yet. Add a registered account above.</p>}
      </section>
      <section className={styles.card}><div className={styles.cardHeading}><div><h2>Classes &amp; allocations</h2><p>Class teacher, subject, and faculty assignments.</p></div></div>
        {data?.classes.length ? <div className={styles.tableWrap}><table><thead><tr><th>Class</th><th>Subjects</th><th>Roster</th></tr></thead><tbody>{data.classes.map((row) => <tr key={row.id}><td><strong>{row.name}</strong><small>{row.code} · {row.academicYear} · {row.semester}</small></td><td>{data.assignments.filter((item) => item.classId === row.id).map((item) => item.subjectName).join(', ') || 'None assigned'}</td><td>{data.students.filter((student) => student.classId === row.id).length} students</td></tr>)}</tbody></table></div> : <p className={styles.empty}>No classes yet. Add one above to start.</p>}
      </section>
      <section className={styles.card}><div className={styles.cardHeading}><div><h2>Recent staff time entries</h2><p>Stored check-in and check-out records, newest first.</p></div></div>
        {data?.timeEntries.length ? <div className={styles.tableWrap}><table><thead><tr><th>Staff member</th><th>Date</th><th>Check-in</th><th>Check-out</th></tr></thead><tbody>{data.timeEntries.slice(0, 10).map((entry) => <tr key={entry.id}><td><strong>{entry.name}</strong><small>{entry.role.replace('_', ' ')}</small></td><td>{entry.workDate}</td><td>{entry.checkInAt ? new Date(entry.checkInAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) : '—'}</td><td>{entry.checkOutAt ? new Date(entry.checkOutAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) : 'Not checked out'}</td></tr>)}</tbody></table></div> : <p className={styles.empty}>No staff time records yet.</p>}
      </section>
    </div>
  </section>
}
