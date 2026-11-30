'use client'

import { useState } from 'react'
import useSWR from 'swr'
import { CalendarDays, Check, Clock3, Users } from 'lucide-react'
import { clockStaff, getAttendanceConsoleData, markAttendance } from '@/app/actions/erp'
import FacultyAttendanceCamera from './faculty-attendance-camera'
import styles from './faculty-manual-attendance.module.css'

type AttendanceStatus = 'present' | 'absent' | 'late' | 'excused'

function localDate() {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
}

export default function FacultyManualAttendance({ activeSection, onNavigate, showTabs = true }: { activeSection: string; onNavigate: (section: string) => void; showTabs?: boolean }) {
  const [sessionDate, setSessionDate] = useState(localDate)
  const [selectedAssignmentId, setSelectedAssignmentId] = useState('')
  const [drafts, setDrafts] = useState<Record<string, AttendanceStatus | ''>>({})
  const [busyId, setBusyId] = useState('')
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const { data, error: loadError, isLoading, mutate } = useSWR(['erp-attendance-console', sessionDate], ([, date]) => getAttendanceConsoleData(date))
  const assignment = data?.assignments.find((item) => item.id === selectedAssignmentId) ?? data?.assignments[0]

  async function saveStatus(studentId: string, existingStatus: string | null) {
    if (!assignment) return
    const status = drafts[studentId] || (existingStatus as AttendanceStatus | null)
    if (!status) return
    setBusyId(studentId)
    setNotice('')
    setError('')
    try {
      await markAttendance({ classSubjectId: assignment.id, studentId, sessionDate, status })
      setDrafts((current) => ({ ...current, [studentId]: '' }))
      await mutate()
      setNotice('Attendance saved to the department record.')
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Attendance could not be saved.')
    } finally {
      setBusyId('')
    }
  }

  async function changeClock(action: 'in' | 'out') {
    setBusyId('clock')
    setNotice('')
    setError('')
    try {
      await clockStaff(action)
      await mutate()
      setNotice(action === 'in' ? 'Your check-in time has been saved.' : 'Your check-out time has been saved.')
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Your time record could not be saved.')
    } finally {
      setBusyId('')
    }
  }

  const title = activeSection === 'Attendance Records' ? 'Attendance records' : activeSection === 'Reports' ? 'Attendance reports' : 'Manual attendance'
  const checkedIn = Boolean(data?.clock?.checkInAt)
  const checkedOut = Boolean(data?.clock?.checkOutAt)

  return <section className={`pulse-overview dashboard-feature-view ${styles.workspace}`} aria-labelledby="faculty-manual-attendance-title">
    <header className="pulse-overview-heading"><div><p className="pulse-kicker"><span className="pulse-kicker-dot" />FACULTY WORKSPACE</p><h1 id="faculty-manual-attendance-title">{title}</h1><p className="pulse-intro">Mark each student manually and save attendance directly to the shared department record.</p></div><span className="attendance-date"><CalendarDays aria-hidden="true" /> {sessionDate}</span></header>

    <section className={styles.clockCard} aria-labelledby="staff-clock-title"><div className={styles.clockHeading}><span className={styles.clockIcon}><Clock3 aria-hidden="true" /></span><div><p className={styles.kicker}>STAFF TIME</p><h2 id="staff-clock-title">Today&apos;s check-in</h2><p>{checkedIn ? `Checked in ${new Date(data!.clock!.checkInAt!).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}` : 'No check-in recorded for today.'}{checkedOut ? ` · Checked out ${new Date(data!.clock!.checkOutAt!).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}` : ''}</p></div></div><div className={styles.clockActions}><button type="button" onClick={() => void changeClock('in')} disabled={busyId === 'clock' || checkedIn}><Check aria-hidden="true" />Check in</button><button type="button" className={styles.secondary} onClick={() => void changeClock('out')} disabled={busyId === 'clock' || !checkedIn || checkedOut}><Clock3 aria-hidden="true" />Check out</button></div></section>

    {showTabs && <nav className={styles.tabs} aria-label="Attendance workspace views">{['Attendance', 'Attendance Records', 'Reports'].map((section) => <button key={section} type="button" className={activeSection === section ? styles.activeTab : ''} aria-current={activeSection === section ? 'page' : undefined} onClick={() => onNavigate(section)}>{section}</button>)}</nav>}

    <section className={styles.rosterCard} aria-labelledby="attendance-roster-title"><div className={styles.rosterHeading}><div><p className={styles.kicker}>MANUAL ENTRY</p><h2 id="attendance-roster-title">Class roster</h2><p>Choose a class subject and date, then save each student&apos;s status.</p></div><div className={styles.controls}><label>Class subject<select aria-label="Class subject" value={assignment?.id ?? ''} onChange={(event) => setSelectedAssignmentId(event.target.value)} disabled={!data?.assignments.length}><option value="">Choose a class</option>{data?.assignments.map((item) => <option key={item.id} value={item.id}>{item.className} · {item.subjectName}</option>)}</select></label><label>Session date<input aria-label="Session date" type="date" value={sessionDate} onChange={(event) => setSessionDate(event.target.value)} /></label></div></div>
      {assignment && <FacultyAttendanceCamera classSubjectId={assignment.id} sessionDate={sessionDate} captures={assignment.captures} onSaved={() => void mutate()} />}
      {loadError && <p className={styles.error} role="alert">Attendance data could not be loaded. Refresh the page and try again.</p>}
      {error && <p className={styles.error} role="alert">{error}</p>}
      {notice && <p className={styles.success} role="status">{notice}</p>}
      {isLoading ? <p className={styles.empty} role="status">Loading assigned classes…</p> : !data?.assignments.length ? <div className={styles.empty}><Users aria-hidden="true" /><p>No assigned class subjects are available yet. Ask your HOD to add your profile and class allocation.</p></div> : !assignment?.students.length ? <div className={styles.empty}><Users aria-hidden="true" /><p>No active students are enrolled in this class yet.</p></div> : <div className={styles.tableWrap}><table><caption className="sr-only">Manual student attendance entry for the selected class</caption><thead><tr><th scope="col">Student</th><th scope="col">Current status</th><th scope="col">Enter status</th><th scope="col">Save</th></tr></thead><tbody>{assignment.students.map((student) => {
        const status = drafts[student.id] ?? student.status ?? ''
        return <tr key={student.id}><td><strong>{student.name}</strong><small>{student.studentNumber || 'Student ID not set'}</small></td><td>{student.status ? <span className={`${styles.status} ${styles[student.status]}`}>{student.status}</span> : 'Not marked'}</td><td><label className="sr-only" htmlFor={`attendance-${student.id}`}>Attendance status for {student.name}</label><select id={`attendance-${student.id}`} value={status} onChange={(event) => setDrafts((current) => ({ ...current, [student.id]: event.target.value as AttendanceStatus }))}><option value="">Select status</option><option value="present">Present</option><option value="absent">Absent</option><option value="late">Late</option><option value="excused">Excused</option></select></td><td><button className={styles.saveButton} type="button" disabled={!status || busyId === student.id} onClick={() => void saveStatus(student.id, student.status)}>{busyId === student.id ? 'Saving…' : 'Save'}</button></td></tr>
      })}</tbody></table></div>}
    </section>
  </section>
}
