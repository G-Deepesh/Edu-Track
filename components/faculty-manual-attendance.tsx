'use client'

import { useEffect, useState } from 'react'
import useSWR from 'swr'
import QRCode from 'qrcode'
import { CalendarDays, Check, ClipboardCheck, Clock3, QrCode, Search, Users } from 'lucide-react'
import { clockStaff, createAttendanceCheckinQr, getAttendanceConsoleData, markAttendance, reviewAttendanceSubmission } from '@/app/actions/erp'
import FacultyAttendanceCamera from './faculty-attendance-camera'
import FacultyFaceMatch from './faculty-face-match'
import styles from './faculty-manual-attendance.module.css'

type AttendanceStatus = 'present' | 'absent' | 'late' | 'excused'
type ReviewFilter = 'all' | 'needs-review' | AttendanceStatus
type LocationReading = { latitude: number; longitude: number; accuracy: number }

function localDate() {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
}

export default function FacultyManualAttendance({ activeSection, onNavigate, showTabs = true }: { activeSection: string; onNavigate: (section: string) => void; showTabs?: boolean }) {
  const [sessionDate, setSessionDate] = useState(localDate)
  const [selectedAssignmentId, setSelectedAssignmentId] = useState('')
  const [drafts, setDrafts] = useState<Record<string, AttendanceStatus | ''>>({})
  const [reviewSearch, setReviewSearch] = useState('')
  const [reviewFilter, setReviewFilter] = useState<ReviewFilter>('all')
  const [busyId, setBusyId] = useState('')
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const [qrUrl, setQrUrl] = useState('')
  const [qrImage, setQrImage] = useState('')
  const [qrExpiresAt, setQrExpiresAt] = useState<number | null>(null)
  const [qrNow, setQrNow] = useState(Date.now())
  const [facultyLocation, setFacultyLocation] = useState<LocationReading | null>(null)
  const [qrBusy, setQrBusy] = useState(false)
  const [qrError, setQrError] = useState('')
  const { data, error: loadError, isLoading, mutate } = useSWR(['erp-attendance-console', sessionDate], ([, date]) => getAttendanceConsoleData(date))
  const assignment = data?.assignments.find((item) => item.id === selectedAssignmentId) ?? data?.assignments[0]
  const qrRemainingSeconds = qrExpiresAt ? Math.max(0, Math.ceil((qrExpiresAt - qrNow) / 1000)) : 0
  const qrTimerLabel = `${String(Math.floor(qrRemainingSeconds / 60)).padStart(2, '0')}:${String(qrRemainingSeconds % 60).padStart(2, '0')}`
  const students = assignment?.students ?? []
  const recordedCount = students.filter((student) => Boolean(student.status)).length
  const needsReviewCount = students.length - recordedCount
  const filteredStudents = students.filter((student) => {
    const query = reviewSearch.trim().toLowerCase()
    const matchesSearch = !query || student.name.toLowerCase().includes(query) || (student.studentNumber ?? '').toLowerCase().includes(query)
    const matchesFilter = reviewFilter === 'all'
      || (reviewFilter === 'needs-review' && !student.status)
      || student.status === reviewFilter
    return matchesSearch && matchesFilter
  })

  useEffect(() => {
    setDrafts({})
  }, [assignment?.id, sessionDate])

  useEffect(() => {
    setQrUrl('')
    setQrExpiresAt(null)
    setFacultyLocation(null)
    setQrError('')
  }, [assignment?.id, sessionDate])

  useEffect(() => {
    if (!qrExpiresAt) return
    const timer = window.setInterval(() => setQrNow(Date.now()), 1000)
    return () => window.clearInterval(timer)
  }, [qrExpiresAt])

  useEffect(() => {
    let cancelled = false
    if (!qrUrl) {
      setQrImage('')
      return
    }
    void QRCode.toDataURL(qrUrl, { width: 240, margin: 2, errorCorrectionLevel: 'M' })
      .then((image) => { if (!cancelled) setQrImage(image) })
      .catch(() => { if (!cancelled) setQrError('The QR code could not be generated. Please try again.') })
    return () => { cancelled = true }
  }, [qrUrl])

  function requestFacultyLocation() {
    return new Promise<LocationReading>((resolve, reject) => {
      if (!navigator.geolocation) {
        reject(new Error('Location is unavailable in this browser. Use a device with location services enabled.'))
        return
      }
      navigator.geolocation.getCurrentPosition(
        (position) => resolve({ latitude: position.coords.latitude, longitude: position.coords.longitude, accuracy: position.coords.accuracy }),
        (reason) => reject(new Error(reason.code === reason.PERMISSION_DENIED
          ? 'Allow location access for this site to start a classroom check-in.'
          : reason.code === reason.TIMEOUT
            ? 'Location took too long. Move near a window or enable precise location, then try again.'
            : 'Your device location could not be read. Check location services and try again.')),
        { enableHighAccuracy: true, timeout: 15_000, maximumAge: 0 },
      )
    })
  }

  async function generateQr() {
    if (!assignment) return
    setQrBusy(true)
    setQrError('')
    try {
      const location = facultyLocation ?? await requestFacultyLocation()
      if (location.accuracy > 150) throw new Error('Your location reading is too imprecise. Enable precise location and try again from the classroom.')
      setFacultyLocation(location)
      const result = await createAttendanceCheckinQr({ classSubjectId: assignment.id, sessionDate, ...location })
      const url = new URL('/attendance/check-in', window.location.origin)
      url.searchParams.set('token', result.token)
      setQrUrl(url.toString())
      setQrExpiresAt(result.expiresAt)
      setQrNow(Date.now())
    } catch (reason) {
      setQrError(reason instanceof Error ? reason.message : 'The check-in QR could not be created.')
    } finally {
      setQrBusy(false)
    }
  }


  async function saveStatus(studentId: string, existingStatus: string | null) {
    if (!assignment) return
    const status = drafts[studentId] || (existingStatus as AttendanceStatus | null)
    if (!status) return
    setBusyId(studentId)
    setNotice('')
    setError('')
    try {
      await markAttendance({ classSubjectId: assignment.id, studentId, sessionDate, status })
      setDrafts((current) => {
        const next = { ...current }
        delete next[studentId]
        return next
      })
      await mutate()
      setNotice('Attendance saved to the department record.')
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Attendance could not be saved.')
    } finally {
      setBusyId('')
    }
  }

  async function reviewSubmission(submissionId: string, decision: 'approve' | 'reject') {
    setBusyId(`submission-${submissionId}`)
    setNotice('')
    setError('')
    try {
      await reviewAttendanceSubmission({ submissionId, decision })
      await mutate()
      setNotice(decision === 'approve' ? 'Selfie verified; the student is marked present.' : 'Selfie rejected. No attendance was recorded from this submission.')
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'The selfie review could not be saved.')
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
    <header className="pulse-overview-heading"><div><p className="pulse-kicker"><span className="pulse-kicker-dot" />FACULTY WORKSPACE</p><h1 id="faculty-manual-attendance-title">{title}</h1><p className="pulse-intro">Review the class roster, record status decisions, and keep attendance changes under staff control.</p></div><span className="attendance-date"><CalendarDays aria-hidden="true" /> {sessionDate}</span></header>

    <section className={styles.clockCard} aria-labelledby="staff-clock-title"><div className={styles.clockHeading}><span className={styles.clockIcon}><Clock3 aria-hidden="true" /></span><div><p className={styles.kicker}>STAFF TIME</p><h2 id="staff-clock-title">Today&apos;s check-in</h2><p>{checkedIn ? `Checked in ${new Date(data!.clock!.checkInAt!).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}` : 'No check-in recorded for today.'}{checkedOut ? ` · Checked out ${new Date(data!.clock!.checkOutAt!).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}` : ''}</p></div></div><div className={styles.clockActions}><button type="button" onClick={() => void changeClock('in')} disabled={busyId === 'clock' || checkedIn}><Check aria-hidden="true" />Check in</button><button type="button" className={styles.secondary} onClick={() => void changeClock('out')} disabled={busyId === 'clock' || !checkedIn || checkedOut}><Clock3 aria-hidden="true" />Check out</button></div></section>

    {showTabs && <nav className={styles.tabs} aria-label="Attendance workspace views">{['Attendance', 'Attendance Records', 'Reports'].map((section) => <button key={section} type="button" className={activeSection === section ? styles.activeTab : ''} aria-current={activeSection === section ? 'page' : undefined} onClick={() => onNavigate(section)}>{section}</button>)}</nav>}

    {activeSection === 'Attendance' && <FacultyFaceMatch />}

    <section className={styles.rosterCard} aria-labelledby="attendance-roster-title"><div className={styles.rosterHeading}><div><p className={styles.kicker}>STAFF REVIEW</p><h2 id="attendance-roster-title">Review class attendance</h2><p>Check each student&apos;s status and save decisions individually. Unmarked students stay unrecorded; nobody is automatically marked absent.</p></div><div className={styles.controls}><label>Class subject<select aria-label="Class subject" value={assignment?.id ?? ''} onChange={(event) => setSelectedAssignmentId(event.target.value)} disabled={!data?.assignments.length}><option value="">Choose a class</option>{data?.assignments.map((item) => <option key={item.id} value={item.id}>{item.className} · {item.subjectName}</option>)}</select></label><label>Session date<input aria-label="Session date" type="date" value={sessionDate} onChange={(event) => setSessionDate(event.target.value)} /></label></div></div>
      {assignment && <div className={styles.reviewPanel} aria-label="Attendance review summary">
        <div className={styles.reviewStats}><span><strong>{students.length}</strong> enrolled</span><span><strong>{recordedCount}</strong> recorded</span><span className={needsReviewCount ? styles.reviewPending : ''}><strong>{needsReviewCount}</strong> need review</span></div>
        <div className={styles.reviewToolbar}>
          <label className={styles.reviewSearch}><Search aria-hidden="true" /><span className="sr-only">Search roster</span><input type="search" value={reviewSearch} onChange={(event) => setReviewSearch(event.target.value)} placeholder="Search name or student ID" /></label>
          <div className={styles.reviewFilters} role="group" aria-label="Filter attendance review">
            {(['needs-review', 'all', 'present', 'absent', 'late', 'excused'] as ReviewFilter[]).map((filter) => <button key={filter} type="button" className={reviewFilter === filter ? styles.activeReviewFilter : ''} aria-pressed={reviewFilter === filter} onClick={() => setReviewFilter(filter)}>{filter === 'needs-review' ? `Needs review (${needsReviewCount})` : filter === 'all' ? `All (${students.length})` : `${filter[0].toUpperCase()}${filter.slice(1)} (${students.filter((student) => student.status === filter).length})`}</button>)}
          </div>
        </div>
      </div>}
      {assignment && <section className={styles.qrCard} aria-labelledby="attendance-qr-title">
        <div className={styles.qrHeading}><span className={styles.qrIcon}><QrCode aria-hidden="true" /></span><div><p className={styles.kicker}>STUDENT SELF CHECK-IN</p><h3 id="attendance-qr-title">Start attendance and show QR</h3><p>Allow location while you are in the classroom. Students scan the randomized code, share their location, and submit a selfie for your manual review. Each code expires after two minutes.</p></div></div>
        <button className={styles.qrButton} type="button" onClick={() => void generateQr()} disabled={qrBusy}>{qrBusy ? 'Starting attendance…' : qrExpiresAt && qrExpiresAt > qrNow ? 'Refresh 2-minute QR code' : qrUrl ? 'Start a new 2-minute QR code' : 'Start attendance'}</button>
        {qrError && <p className={styles.cameraError} role="alert">{qrError}</p>}
        {qrImage && qrExpiresAt && qrExpiresAt > qrNow && <div className={styles.qrResult}>
          <img src={qrImage} alt="Randomized QR code for this class attendance check-in" />
          <div className={styles.qrDetails}><p>Valid until {new Date(qrExpiresAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', second: '2-digit' })}. Location is checked against the instructor&apos;s starting point (150 m classroom radius).</p><a href={qrUrl} target="_blank" rel="noreferrer">Open check-in page</a></div>
          <div className={styles.qrCountdown} role="timer" aria-label={`QR code expires in ${Math.floor(qrRemainingSeconds / 60)} minutes and ${qrRemainingSeconds % 60} seconds`}>
            <span>Time remaining</span><strong>{qrTimerLabel}</strong><progress max={120} value={Math.min(120, qrRemainingSeconds)} aria-label="QR code validity remaining" />
          </div>
        </div>}
        {qrUrl && qrExpiresAt && qrExpiresAt <= qrNow && <p className={styles.cameraMessage} role="status">This QR expired. Start attendance again to display a fresh code.</p>}
      </section>}
      {assignment && qrExpiresAt !== null && <FacultyAttendanceCamera key={qrExpiresAt} classSubjectId={assignment.id} sessionDate={sessionDate} captures={assignment.captures} onSaved={() => void mutate()} />}
      {loadError && <p className={styles.error} role="alert">Attendance data could not be loaded. Refresh the page and try again.</p>}
      {error && <p className={styles.error} role="alert">{error}</p>}
      {notice && <p className={styles.success} role="status">{notice}</p>}
      {isLoading ? <p className={styles.empty} role="status">Loading assigned classes…</p> : !data?.assignments.length ? <div className={styles.empty}><Users aria-hidden="true" /><p>No assigned class subjects are available yet. Ask your HOD to add your profile and class allocation.</p></div> : !assignment?.students.length ? <div className={styles.empty}><Users aria-hidden="true" /><p>No active students are enrolled in this class yet.</p></div> : filteredStudents.length ? <div className={styles.tableWrap}><table><caption className="sr-only">Staff review of attendance for the selected class</caption><thead><tr><th scope="col">Student</th><th scope="col">Current status</th><th scope="col">Selfie &amp; location</th><th scope="col">Review decision</th><th scope="col">Action</th></tr></thead><tbody>{filteredStudents.map((student) => {
        const status = drafts[student.id] ?? student.status ?? ''
        const changed = Boolean(status) && status !== (student.status ?? '')
        const submissionBusy = Boolean(student.submissionId && busyId === `submission-${student.submissionId}`)
        return <tr key={student.id}><td><strong>{student.name}</strong><small>{student.studentNumber || 'Student ID not set'}</small></td><td>{student.status ? <span className={`${styles.status} ${styles[student.status] ?? ''}`}>{student.status}</span> : <span className={styles.unmarkedStatus}>{student.submissionStatus === 'pending' ? 'Awaiting selfie review' : 'Needs review'}</span>}</td><td>{student.submissionId ? <div className={styles.studentSubmission}><img src={`/api/erp/attendance-submission-photo?id=${encodeURIComponent(student.submissionId)}`} alt={`Selfie submitted by ${student.name} for attendance review`} /><span><strong>{student.submissionStatus === 'pending' ? 'Pending review' : student.submissionStatus}</strong><small>{student.distanceM} m from class · GPS ±{student.locationAccuracyM} m</small>{student.submittedAt && <small>Submitted {new Date(student.submittedAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}</small>}</span></div> : <span className={styles.captureMatchEmpty}>No selfie submitted</span>}</td><td><label className="sr-only" htmlFor={`attendance-${student.id}`}>Attendance status for {student.name}</label><select id={`attendance-${student.id}`} value={status} onChange={(event) => setDrafts((current) => ({ ...current, [student.id]: event.target.value as AttendanceStatus }))}><option value="">Select a status</option><option value="present">Present</option><option value="absent">Absent</option><option value="late">Late</option><option value="excused">Excused</option></select></td><td><div className={styles.reviewActions}>{student.submissionId && student.submissionStatus === 'pending' && <><button className={styles.saveButton} type="button" disabled={submissionBusy || busyId === student.id} onClick={() => void reviewSubmission(student.submissionId!, 'approve')}>{submissionBusy ? 'Saving…' : 'Approve & mark present'}</button><button className={styles.rejectButton} type="button" disabled={submissionBusy || busyId === student.id} onClick={() => void reviewSubmission(student.submissionId!, 'reject')}>Reject selfie</button></>}<button className={styles.saveButton} type="button" disabled={!changed || busyId === student.id || submissionBusy} onClick={() => void saveStatus(student.id, student.status)}>{busyId === student.id ? 'Saving…' : changed ? 'Save status' : student.status ? 'Saved' : 'Choose status'}</button></div></td></tr>
      })}</tbody></table></div> : <div className={styles.empty}><ClipboardCheck aria-hidden="true" /><p>No students match this review filter. Try another status or search term.</p></div>}
    </section>
  </section>
}
