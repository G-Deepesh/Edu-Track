'use client'

import { useEffect, useState, type ChangeEvent, type FormEvent, type ReactNode } from 'react'
import useSWR from 'swr'
import { getStudentFaceEnrollment, removeStudentFaceEnrollment, saveStudentFaceEnrollment } from '@/app/actions/erp'
import { Bell, BookOpen, CalendarDays, Check, Clock3, FileText, GraduationCap, ImagePlus, Mail, MapPin, Phone, Save, ShieldCheck, UserRound, X } from 'lucide-react'
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, Tooltip, XAxis, YAxis } from 'recharts'
import { ChartContainer, ChartTooltipContent, type ChartConfig } from '@/components/ui/chart'

const attendanceByMonth = [
  { month: 'Jun', attended: 18, missed: 2 },
  { month: 'Jul', attended: 17, missed: 3 },
  { month: 'Aug', attended: 20, missed: 1 },
  { month: 'Sep', attended: 16, missed: 2 },
  { month: 'Oct', attended: 19, missed: 1 },
  { month: 'Nov', attended: 18, missed: 2 },
]

const subjectAttendance = [
  { subject: 'Mathematics', rate: 96 },
  { subject: 'Physics', rate: 88 },
  { subject: 'Biology', rate: 92 },
  { subject: 'English', rate: 97 },
  { subject: 'History', rate: 84 },
]

const dailyAttendance = [
  { day: 'Mon', present: 5, absent: 0 },
  { day: 'Tue', present: 4, absent: 1 },
  { day: 'Wed', present: 5, absent: 0 },
  { day: 'Thu', present: 4, absent: 0 },
  { day: 'Fri', present: 5, absent: 0 },
]

const attendanceHistory = [
  { date: 'Nov 27, 2026', subject: 'Physics', status: 'Present' },
  { date: 'Nov 26, 2026', subject: 'Mathematics', status: 'Present' },
  { date: 'Nov 25, 2026', subject: 'Biology', status: 'Absent' },
  { date: 'Nov 24, 2026', subject: 'English', status: 'Present' },
  { date: 'Nov 23, 2026', subject: 'History', status: 'Present' },
]

const monthlyConfig = {
  attended: { label: 'Attended', color: 'var(--chart-1)' },
  missed: { label: 'Missed', color: 'var(--chart-2)' },
} satisfies ChartConfig

const dailyConfig = {
  present: { label: 'Present', color: 'var(--chart-1)' },
  absent: { label: 'Absent', color: 'var(--chart-2)' },
} satisfies ChartConfig
const overallConfig = {
  attended: { label: 'Attended', color: 'var(--chart-1)' },
  missed: { label: 'Missed', color: 'var(--chart-2)' },
} satisfies ChartConfig
const overallData = [
  { name: 'Attended', value: 92, fill: 'var(--color-attended)' },
  { name: 'Missed', value: 8, fill: 'var(--color-missed)' },
]

const weekSchedule = [
  { day: 'Monday', classes: 'Mathematics · Physics · English' },
  { day: 'Tuesday', classes: 'Biology · History · Mathematics' },
  { day: 'Wednesday', classes: 'Physics · English · Biology' },
  { day: 'Thursday', classes: 'Mathematics · History · Physics' },
  { day: 'Friday', classes: 'English · Biology · Mathematics' },
]

const attendanceNotices = [
  { icon: Bell, title: 'Physics attendance is nearing the threshold', detail: 'Your current attendance is 88%. Check with your faculty advisor about the next class.', tag: 'SHORTAGE ALERT', tone: 'warning' },
  { icon: BookOpen, title: 'Class announcement: Biology lab', detail: 'The practical session will begin in Lab 2 on Thursday, December 3.', tag: 'CLASS ANNOUNCEMENT', tone: 'info' },
  { icon: CalendarDays, title: 'Timetable updated for Friday', detail: 'History now starts at 11:30 AM in Room 204 on Friday, December 4.', tag: 'SCHEDULE UPDATE', tone: 'success' },
]

const facultyNotes = [
  { subject: 'Mathematics', title: 'Revision topics for the midterm', author: 'Dr. Sharma', date: 'Today', detail: 'Review integration techniques and the practice set shared in class.' },
  { subject: 'Biology', title: 'Lab report checklist', author: 'Prof. Iyer', date: 'Yesterday', detail: 'Include your observation table, labelled diagrams, and conclusion.' },
]

function SectionHeader({ eyebrow, title, detail }: { eyebrow: string; title: string; detail: string }) {
  return <header className="pulse-overview-heading student-view-heading"><div><p className="pulse-kicker"><span className="pulse-kicker-dot" />{eyebrow}</p><h1>{title}</h1><p className="pulse-intro">{detail}</p></div><span className="student-sample-tag">Sample dashboard data</span></header>
}

function MetricCard({ label, value, detail }: { label: string; value: string; detail: string }) {
  return <article className="student-summary-card"><span>{label}</span><strong>{value}</strong><small>{detail}</small></article>
}

function Panel({ title, eyebrow, children, className = '' }: { title: string; eyebrow: string; children: ReactNode; className?: string }) {
  return <section className={`student-panel ${className}`}><div className="student-section-heading"><div><p>{eyebrow}</p><h2>{title}</h2></div></div>{children}</section>
}

type StudentProfileData = {
  fullName: string
  age: string
  gender: string
  email: string
  phone: string
  department: string
  semester: string
  program: string
  campus: string
  emailUpdates: boolean
  shortageAlerts: boolean
  profileVisible: boolean
  profileImage: string
  studentId: string
}

const studentProfileStorageKey = 'pulse-share-student-profile'
const defaultStudentProfile: Omit<StudentProfileData, 'fullName' | 'studentId'> = {
  age: '20', gender: 'Prefer not to say', email: 'alex.morgan@student.edu', phone: '+1 (555) 014-0186', profileImage: '',
  department: 'Computer Science', semester: 'Semester 4', program: 'Bachelor of Science', campus: 'North Campus',
  emailUpdates: true, shortageAlerts: true, profileVisible: false,
}

function StudentProfile({ name, onNameChange, enableFaceEnrollment }: { name: string; onNameChange: (name: string) => void; enableFaceEnrollment: boolean }) {
  const [profile, setProfile] = useState<StudentProfileData>({ ...defaultStudentProfile, fullName: name, studentId: '' })
  const [notice, setNotice] = useState('')
  const { data: faceEnrollment, mutate: refreshFaceEnrollment } = useSWR(enableFaceEnrollment ? 'student-face-enrollment' : null, getStudentFaceEnrollment)
  const [faceConsent, setFaceConsent] = useState(false)
  const [faceBusy, setFaceBusy] = useState(false)
  const [faceNotice, setFaceNotice] = useState('')

  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(studentProfileStorageKey)
      const savedProfile = saved ? JSON.parse(saved) as Partial<StudentProfileData> : {}
      const storedStudentId = savedProfile.studentId ?? ''
      const studentId = /^STU-\d{4}-[A-Z0-9]{6}$/.test(storedStudentId) ? '' : storedStudentId
      const fullName = savedProfile.fullName || name
      setProfile((current) => ({ ...current, ...savedProfile, fullName, studentId }))
      if (saved && studentId !== storedStudentId) {
        sessionStorage.setItem(studentProfileStorageKey, JSON.stringify({ ...defaultStudentProfile, ...savedProfile, fullName, studentId }))
      }
      if (savedProfile.fullName) onNameChange(savedProfile.fullName)
    } catch {
      setProfile((current) => ({ ...current, studentId: '' }))
    }
  }, [name])

  const updateProfile = <K extends keyof StudentProfileData>(key: K, value: StudentProfileData[K]) => {
    setProfile((current) => ({ ...current, [key]: value }))
    setNotice('')
  }

  const handleProfileImageChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.currentTarget.files?.[0]
    event.currentTarget.value = ''
    if (!file) return
    if (!file.type.startsWith('image/')) {
      setNotice('Choose an image file to update the profile photo.')
      return
    }
    if (file.size > 1_500_000) {
      setNotice('Choose an image smaller than 1.5 MB.')
      return
    }

    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setProfile((current) => ({ ...current, profileImage: reader.result as string }))
        setNotice('Photo added. Save profile to keep it for this browser session.')
      }
    }
    reader.onerror = () => setNotice('Could not read that image. Please try another file.')
    reader.readAsDataURL(file)
  }

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    onNameChange(profile.fullName)
    try {
      sessionStorage.setItem(studentProfileStorageKey, JSON.stringify(profile))
      setNotice('Student profile saved for this browser session.')
    } catch {
      setNotice('Your profile is updated, but this browser could not save session data.')
    }
  }

  const handleFaceImageChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.currentTarget.files?.[0]
    event.currentTarget.value = ''
    if (!file) return
    if (!faceConsent) {
      setFaceNotice('Accept the face enrollment consent before uploading a photo.')
      return
    }
    setFaceBusy(true)
    setFaceNotice('')
    const formData = new FormData()
    formData.set('consent', 'yes')
    formData.set('file', file)
    try {
      await saveStudentFaceEnrollment(formData)
      await refreshFaceEnrollment()
      setFaceNotice('Your private attendance reference photo is saved.')
      setFaceConsent(false)
    } catch (reason) {
      setFaceNotice(reason instanceof Error ? reason.message : 'The photo could not be saved. Please try again.')
    } finally {
      setFaceBusy(false)
    }
  }

  const handleRemoveFaceEnrollment = async () => {
    setFaceBusy(true)
    setFaceNotice('')
    try {
      await removeStudentFaceEnrollment()
      await refreshFaceEnrollment()
      setFaceNotice('Your face enrollment photo and consent record have been removed.')
      setFaceConsent(false)
    } catch (reason) {
      setFaceNotice(reason instanceof Error ? reason.message : 'The enrollment photo could not be removed.')
    } finally {
      setFaceBusy(false)
    }
  }

  return <section className="pulse-overview student-dashboard-view" aria-label="Student profile details">
    <SectionHeader eyebrow="STUDENT PROFILE" title="My profile" detail="Keep your personal details and academic information up to date." />
    <form className="student-profile-layout" onSubmit={submit}>
      <aside className="student-panel student-profile-summary">
        <div className="student-avatar-tools">
          <span className="student-avatar">{profile.profileImage ? <img src={profile.profileImage} alt={`${profile.fullName || 'Student'} profile`} /> : <UserRound aria-hidden="true" />}</span>
          <div className="student-avatar-actions">
            <label className="student-avatar-upload"><ImagePlus aria-hidden="true" /> Add photo<input className="sr-only" type="file" accept="image/*" onChange={handleProfileImageChange} /></label>
            {profile.profileImage && <button className="student-avatar-remove" type="button" onClick={() => updateProfile('profileImage', '')}><X aria-hidden="true" /> Remove</button>}
          </div>
        </div>
        <h2>{profile.fullName || 'Student name'}</h2><p>Student · {profile.department}</p><span className="student-status"><Check aria-hidden="true" /> Active student</span>
        <div className="student-summary-detail"><GraduationCap /><span><strong>Student ID</strong><small>{profile.studentId || 'Not provided'}</small></span></div>
      </aside>
      <div className="student-profile-fields">
        <Panel title="Face enrollment for attendance" eyebrow="OPTIONAL BIOMETRIC ENROLLMENT">
          <div className="student-face-enrollment">
            <div className="student-face-enrollment-copy">
              <p>Enroll a clear reference photo for the attendance matching feature. Your photo is stored privately and only you can view or replace it here.</p>
              <p>Enrollment is optional. You can remove your photo and withdraw consent at any time.</p>
            </div>
            {enableFaceEnrollment ? <>
              {faceEnrollment?.enrolled && <div className="student-face-enrollment-saved">
                <img src={`/api/erp/student/face-photo?pathname=${encodeURIComponent(faceEnrollment.imagePath ?? '')}`} alt="Your private attendance enrollment photo" />
                <span><strong>Photo enrolled</strong><small>Consent recorded{faceEnrollment.consentAt ? ` on ${new Date(faceEnrollment.consentAt).toLocaleDateString()}` : ''}</small></span>
              </div>}
              <label className="student-face-consent">
                <input type="checkbox" checked={faceConsent} onChange={(event) => setFaceConsent(event.target.checked)} disabled={faceBusy} />
                <span>I agree to store this photo as my face reference for attendance matching. I understand I can remove it later.</span>
              </label>
              <div className="student-face-actions">
                <label className={`student-avatar-upload${!faceConsent || faceBusy ? ' disabled' : ''}`}>
                  <ImagePlus aria-hidden="true" /> {faceEnrollment?.enrolled ? 'Replace photo' : 'Choose photo'}
                  <input className="sr-only" type="file" accept="image/jpeg,image/png,image/webp" onChange={handleFaceImageChange} disabled={!faceConsent || faceBusy} />
                </label>
                {faceEnrollment?.enrolled && <button className="student-avatar-remove" type="button" onClick={() => void handleRemoveFaceEnrollment()} disabled={faceBusy}><X aria-hidden="true" /> Remove photo</button>}
                {faceBusy && <span aria-live="polite">Saving…</span>}
              </div>
              <p className="student-face-notice" role="status" aria-live="polite">{faceNotice}</p>
              <small className="student-face-limit">JPEG, PNG, or WebP · up to 2 MB · private to your account</small>
            </> : <p className="student-face-notice" role="note">Sign in with a student account to manage your enrollment photo.</p>}
          </div>
        </Panel>
        <Panel title="Personal details" eyebrow="YOUR INFORMATION"><div className="student-form-grid">
          <label>Full name<input autoComplete="name" required value={profile.fullName} onChange={(event) => updateProfile('fullName', event.target.value)} /></label>
          <label>Age<input type="number" min="1" max="120" value={profile.age} onChange={(event) => updateProfile('age', event.target.value)} /></label>
          <label>Gender<select value={profile.gender} onChange={(event) => updateProfile('gender', event.target.value)}><option>Male</option><option>Female</option><option>Non-binary</option><option>Prefer not to say</option></select></label>
          <label>Email address<span className="student-input-with-icon"><Mail aria-hidden="true" /><input type="email" autoComplete="email" value={profile.email} onChange={(event) => updateProfile('email', event.target.value)} /></span></label>
          <label>Phone number<span className="student-input-with-icon"><Phone aria-hidden="true" /><input type="tel" autoComplete="tel" value={profile.phone} onChange={(event) => updateProfile('phone', event.target.value)} /></span></label>
          <label>Student ID<input autoComplete="off" maxLength={32} placeholder="Enter your student ID" value={profile.studentId} onChange={(event) => updateProfile('studentId', event.target.value)} /></label>
        </div></Panel>
        <Panel title="Academic details" eyebrow="YOUR STUDIES"><div className="student-form-grid">
          <label>Department<select value={profile.department} onChange={(event) => updateProfile('department', event.target.value)}><option>Computer Science</option><option>Biology</option><option>Business</option><option>Engineering</option><option>Arts and Humanities</option></select></label>
          <label>Semester<select value={profile.semester} onChange={(event) => updateProfile('semester', event.target.value)}>{Array.from({ length: 8 }, (_, index) => <option key={index}>Semester {index + 1}</option>)}</select></label>
          <label>Program<input value={profile.program} onChange={(event) => updateProfile('program', event.target.value)} /></label>
          <label>Campus<input value={profile.campus} onChange={(event) => updateProfile('campus', event.target.value)} /></label>
        </div></Panel>
        <Panel title="Profile settings" eyebrow="PREFERENCES"><div className="student-settings-list">
          <label><span><strong>Email updates</strong><small>Receive important academic notices by email.</small></span><input type="checkbox" checked={profile.emailUpdates} onChange={(event) => updateProfile('emailUpdates', event.target.checked)} /></label>
          <label><span><strong>Shortage alerts</strong><small>Get notified when attendance needs attention.</small></span><input type="checkbox" checked={profile.shortageAlerts} onChange={(event) => updateProfile('shortageAlerts', event.target.checked)} /></label>
          <label><span><strong>Show profile to classmates</strong><small>Allow classmates to see your name and program.</small></span><input type="checkbox" checked={profile.profileVisible} onChange={(event) => updateProfile('profileVisible', event.target.checked)} /></label>
        </div></Panel>
        <div className="student-save-row"><p role="status">{notice}</p><button className="student-save-button" type="submit"><Save aria-hidden="true" /> Save profile</button></div>
      </div>
    </form>
  </section>
}

function TimetableView() {
  return <section className="pulse-overview student-dashboard-view"><SectionHeader eyebrow="YOUR CLASS SCHEDULE" title="Timetable" detail="See today’s classes, the weekly timetable, and sessions coming up next." />
    <div className="student-summary-grid"><MetricCard label="Today’s classes" value="4" detail="Next class starts at 10:30 AM" /><MetricCard label="Next class" value="Mathematics" detail="10:30 AM · Room 204" /><MetricCard label="Upcoming class" value="Physics lab" detail="Tomorrow · 1:00 PM" /></div>
    <div className="student-content-grid"><Panel title="Today’s classes" eyebrow="MONDAY · NOVEMBER 30"><div className="student-class-list">
      {[['09:00 AM', 'English', 'Room 102', 'Completed'], ['10:30 AM', 'Mathematics', 'Room 204', 'Next up'], ['01:00 PM', 'Physics', 'Science Lab 2', 'Upcoming'], ['03:00 PM', 'Biology', 'Room 118', 'Upcoming']].map(([time, subject, location, status]) => <article className="student-class-row" key={subject}><span className="student-time">{time}</span><span className="student-class-icon"><BookOpen aria-hidden="true" /></span><span className="student-class-copy"><strong>{subject}</strong><small><MapPin aria-hidden="true" />{location}</small></span><span className={`student-class-status ${status === 'Next up' ? 'current' : ''}`}>{status}</span></article>)}
    </div></Panel>
      <Panel title="Upcoming classes" eyebrow="NEXT ON YOUR SCHEDULE"><div className="student-upcoming-list"><article><span className="student-date-tile"><small>TUE</small><strong>1</strong></span><span><strong>Biology lecture</strong><small>9:00 AM · Room 118</small></span><Clock3 /></article><article><span className="student-date-tile"><small>TUE</small><strong>1</strong></span><span><strong>Physics lab</strong><small>1:00 PM · Science Lab 2</small></span><Clock3 /></article><article><span className="student-date-tile"><small>WED</small><strong>2</strong></span><span><strong>English seminar</strong><small>11:00 AM · Room 102</small></span><Clock3 /></article></div></Panel>
    </div>
    <Panel title="Weekly timetable" eyebrow="NOVEMBER 30–DECEMBER 4"><div className="student-week-table"><div className="student-week-head"><span>Day</span><span>Scheduled classes</span></div>{weekSchedule.map((item) => <div className="student-week-row" key={item.day}><strong>{item.day}</strong><span>{item.classes}</span></div>)}</div></Panel>
  </section>
}

function AttendanceReports() {
  return <section className="pulse-overview student-dashboard-view"><SectionHeader eyebrow="ACADEMIC PERFORMANCE" title="Attendance reports" detail="Review monthly progress, semester performance, and your attendance summary." />
    <div className="student-summary-grid"><MetricCard label="Attendance summary" value="92%" detail="Overall this semester" /><MetricCard label="Monthly report" value="94%" detail="November · 18 of 19 classes" /><MetricCard label="Semester report" value="92%" detail="46 of 50 classes attended" /></div>
    <div className="student-content-grid"><Panel title="Monthly report" eyebrow="ATTENDANCE BY MONTH"><ChartContainer config={monthlyConfig} className="student-chart-frame"><BarChart data={attendanceByMonth} accessibilityLayer margin={{ top: 8, right: 8, left: -16, bottom: 0 }}><CartesianGrid vertical={false} strokeDasharray="3 5" /><XAxis dataKey="month" axisLine={false} tickLine={false} /><YAxis allowDecimals={false} axisLine={false} tickLine={false} /><Tooltip content={<ChartTooltipContent />} /><Bar dataKey="attended" fill="var(--color-attended)" radius={[5, 5, 0, 0]} /><Bar dataKey="missed" fill="var(--color-missed)" radius={[5, 5, 0, 0]} /></BarChart></ChartContainer></Panel>
      <Panel title="Semester report" eyebrow="TERM SUMMARY"><div className="student-semester-score"><div><strong>92%</strong><small>attendance rate</small></div><div className="student-semester-track"><span style={{ width: '92%' }} /></div><p>46 of 50 scheduled classes attended</p></div><ul className="student-report-list"><li><span>Classes attended</span><strong>46</strong></li><li><span>Classes missed</span><strong>4</strong></li><li><span>Attendance threshold</span><strong>75%</strong></li></ul></Panel>
    </div>
    <Panel title="Attendance summary" eyebrow="COURSE SNAPSHOT"><div className="student-subject-list">{subjectAttendance.map((subject) => <div key={subject.subject}><span>{subject.subject}</span><div className="student-subject-track"><span style={{ width: `${subject.rate}%` }} /></div><strong>{subject.rate}%</strong></div>)}</div></Panel>
  </section>
}

function AlertsView() {
  return <section className="pulse-overview student-dashboard-view"><SectionHeader eyebrow="CAMPUS UPDATES" title="Shortage alerts & notifications" detail="Stay on top of attendance thresholds, class announcements, and timetable changes." />
    <div className="student-summary-grid"><MetricCard label="Shortage alerts" value="1" detail="Needs your attention" /><MetricCard label="Class announcements" value="2" detail="Recent faculty updates" /><MetricCard label="Schedule updates" value="1" detail="Timetable recently changed" /></div>
    <Panel title="Recent notifications" eyebrow="YOUR UPDATES"><div className="student-notification-list">{attendanceNotices.map(({ icon: Icon, title, detail, tag, tone }) => <article className="student-notice" key={title}><span className={`student-notice-icon ${tone}`}><Icon aria-hidden="true" /></span><div><span className={`student-notice-tag ${tone}`}>{tag}</span><h3>{title}</h3><p>{detail}</p></div><button type="button" aria-label={`Mark ${title} as read`}><Check aria-hidden="true" /></button></article>)}</div></Panel>
  </section>
}

function AcademicNotes() {
  const [remarks, setRemarks] = useState('Review Physics chapter 6 before the next lab session.')
  const [notice, setNotice] = useState('')
  return <section className="pulse-overview student-dashboard-view"><SectionHeader eyebrow="LEARNING WORKSPACE" title="Academic notes" detail="Read notes shared by faculty and keep private academic reminders in one place." />
    <div className="student-summary-grid"><MetricCard label="Notes shared by faculty" value="8" detail="Across your enrolled subjects" /><MetricCard label="Personal academic remarks" value="3" detail="Your private reminders" /><MetricCard label="Latest faculty note" value="Today" detail="Mathematics · Revision topics" /></div>
    <Panel title="Notes shared by faculty" eyebrow="COURSE NOTES"><div className="student-faculty-note-list">{facultyNotes.map((note) => <article key={note.title}><span className="student-note-icon"><FileText aria-hidden="true" /></span><div className="student-note-copy"><div><span>{note.subject}</span><small>{note.date}</small></div><h3>{note.title}</h3><p>{note.detail}</p><small>Shared by {note.author}</small></div></article>)}</div></Panel>
    <Panel title="Personal academic remarks" eyebrow="PRIVATE TO YOU"><label className="student-remarks-field" htmlFor="student-academic-remarks">Your notes<textarea id="student-academic-remarks" rows={4} value={remarks} onChange={(event) => { setRemarks(event.target.value); setNotice('') }} placeholder="Add a private reminder for your studies" /></label><div className="student-save-row"><p role="status">{notice}</p><button className="student-save-button" type="button" onClick={() => setNotice('Your remark is saved for this session.')}><Save aria-hidden="true" /> Save remark</button></div></Panel>
  </section>
}

function MyAttendance() {
  return <section className="pulse-overview student-dashboard-view" aria-label="Read-only student attendance">
    <SectionHeader eyebrow="ATTENDANCE OVERVIEW" title="My attendance" detail="Review overall and subject-wise percentages, plus recent class records." />
    <div className="student-attendance-readonly" role="note"><ShieldCheck aria-hidden="true" /><p><strong>Student records are view-only</strong><span>Attendance is recorded by faculty. Contact an instructor if a record needs correction.</span></p></div>
    <div className="student-summary-grid"><MetricCard label="Overall percentage" value="92%" detail="46 of 50 classes attended" /><MetricCard label="Subjects on track" value="4 of 5" detail="One subject needs attention" /><MetricCard label="Daily attendance" value="23 of 25" detail="This week across all subjects" /></div>
    <div className="student-attendance-charts">
      <Panel title="Overall attendance" eyebrow="SEMESTER TO DATE"><div className="student-donut-wrap"><ChartContainer config={overallConfig} className="student-donut-chart"><PieChart accessibilityLayer><Pie data={overallData} dataKey="value" nameKey="name" innerRadius="67%" outerRadius="91%" paddingAngle={3} stroke="none">{overallData.map((entry) => <Cell key={entry.name} fill={entry.fill} />)}</Pie><Tooltip content={<ChartTooltipContent nameKey="name" />} /></PieChart></ChartContainer><div className="student-donut-label"><strong>92%</strong><small>attended</small></div></div><div className="student-chart-legend"><span><i className="present" />46 attended</span><span><i className="missed" />4 missed</span></div></Panel>
      <Panel title="Subject-wise attendance" eyebrow="BY COURSE"><div className="student-subject-list">{subjectAttendance.map((subject) => <div key={subject.subject}><span>{subject.subject}</span><div className="student-subject-track"><span style={{ width: `${subject.rate}%` }} /></div><strong>{subject.rate}%</strong></div>)}</div></Panel>
      <Panel title="Daily attendance trend" eyebrow="THIS WEEK" className="student-daily-chart-panel"><ChartContainer config={dailyConfig} className="student-chart-frame"><AreaChart data={dailyAttendance} accessibilityLayer margin={{ top: 8, right: 10, left: -16, bottom: 0 }}><defs><linearGradient id="studentAttendanceFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="var(--color-present)" stopOpacity={0.25} /><stop offset="95%" stopColor="var(--color-present)" stopOpacity={0.02} /></linearGradient></defs><CartesianGrid vertical={false} strokeDasharray="3 5" /><XAxis dataKey="day" axisLine={false} tickLine={false} /><YAxis allowDecimals={false} axisLine={false} tickLine={false} /><Tooltip content={<ChartTooltipContent />} /><Area type="monotone" dataKey="present" stroke="var(--color-present)" fill="url(#studentAttendanceFill)" strokeWidth={2.5} /><Area type="monotone" dataKey="absent" stroke="var(--color-absent)" fill="none" strokeWidth={2} /></AreaChart></ChartContainer></Panel>
    </div>
    <Panel title="Attendance history" eyebrow="RECENT CLASS RECORDS"><div className="student-attendance-table-wrap"><table className="student-attendance-table"><caption className="sr-only">Recent attendance by date, subject, and status. These are illustrative sample records.</caption><thead><tr><th scope="col">Date</th><th scope="col">Subject</th><th scope="col">Status</th></tr></thead><tbody>{attendanceHistory.map((record) => <tr key={`${record.date}-${record.subject}`}><td>{record.date}</td><td>{record.subject}</td><td><span className={`student-attendance-status ${record.status.toLowerCase()}`}>{record.status}</span></td></tr>)}</tbody></table></div><p className="student-attendance-sample-note">Illustrative sample records. Confirm official attendance with your institution.</p></Panel>
  </section>
}

export default function StudentDashboardView({ section, name, onNameChange, enableFaceEnrollment }: { section: string; name: string; onNameChange: (name: string) => void; enableFaceEnrollment: boolean }) {
  if (section === 'My Profile') return <StudentProfile name={name} onNameChange={onNameChange} enableFaceEnrollment={enableFaceEnrollment} />
  if (section === 'Timetable') return <TimetableView />
  if (section === 'Attendance Reports') return <AttendanceReports />
  if (section === 'Shortage Alerts & Notifications') return <AlertsView />
  if (section === 'Academic Notes') return <AcademicNotes />
  return <MyAttendance />
}
