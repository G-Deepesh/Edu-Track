'use client'

import { useMemo, useState } from 'react'
import { BookOpen, CalendarDays, Users } from 'lucide-react'

const sessions = [
  { id: 'S-01', day: 'Monday', time: '8:30 – 9:20 AM', subject: 'Data Structures', code: 'CS-204', section: 'Section A', faculty: 'Dr. Elena Morris', room: 'Engineering 204' },
  { id: 'S-02', day: 'Monday', time: '10:00 – 10:50 AM', subject: 'Database Systems', code: 'CS-310', section: 'Section B', faculty: 'Prof. Daniel Kim', room: 'Tech Hall 118' },
  { id: 'S-03', day: 'Monday', time: '1:00 – 1:50 PM', subject: 'Information Security', code: 'IS-315', section: 'Section A', faculty: 'Dr. Priya Nair', room: 'Innovation 302' },
  { id: 'S-04', day: 'Tuesday', time: '9:00 – 9:50 AM', subject: 'Applied Machine Learning', code: 'DS-402', section: 'Section A', faculty: 'Dr. Sofia Alvarez', room: 'Engineering 204' },
  { id: 'S-05', day: 'Tuesday', time: '11:00 – 11:50 AM', subject: 'Data Structures', code: 'CS-204', section: 'Section B', faculty: 'Dr. Elena Morris', room: 'Engineering 206' },
  { id: 'S-06', day: 'Wednesday', time: '8:30 – 9:20 AM', subject: 'Database Systems', code: 'CS-310', section: 'Section B', faculty: 'Prof. Daniel Kim', room: 'Tech Hall 118' },
  { id: 'S-07', day: 'Wednesday', time: '1:00 – 1:50 PM', subject: 'Information Security', code: 'IS-315', section: 'Section A', faculty: 'Dr. Priya Nair', room: 'Innovation 302' },
  { id: 'S-08', day: 'Thursday', time: '9:00 – 9:50 AM', subject: 'Applied Machine Learning', code: 'DS-402', section: 'Section A', faculty: 'Dr. Sofia Alvarez', room: 'Engineering 204' },
  { id: 'S-09', day: 'Thursday', time: '11:00 – 11:50 AM', subject: 'Data Structures', code: 'CS-204', section: 'Section A', faculty: 'Dr. Elena Morris', room: 'Engineering 204' },
  { id: 'S-10', day: 'Friday', time: '10:00 – 10:50 AM', subject: 'Database Systems', code: 'CS-310', section: 'Section B', faculty: 'Prof. Daniel Kim', room: 'Tech Hall 118' },
]

const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday']
const facultyMembers = [...new Set(sessions.map((session) => session.faculty))]
const subjects = [...new Set(sessions.map((session) => session.subject))]
const views = ['Department timetable', 'Faculty schedule', 'Subject schedule'] as const
type View = (typeof views)[number]

export default function HodTimetableManagement() {
  const [activeView, setActiveView] = useState<View>('Department timetable')
  const [selectedFaculty, setSelectedFaculty] = useState(facultyMembers[0])
  const [selectedSubject, setSelectedSubject] = useState(subjects[0])
  const facultySessions = useMemo(() => sessions.filter((session) => session.faculty === selectedFaculty), [selectedFaculty])
  const subjectSessions = useMemo(() => sessions.filter((session) => session.subject === selectedSubject), [selectedSubject])
  const subjectsCount = subjects.length

  return <section className="pulse-overview dashboard-feature-view attendance-dashboard-view" aria-labelledby="hod-timetable-title">
    <header className="pulse-overview-heading"><div><p className="pulse-kicker"><span className="pulse-kicker-dot" />HEAD OF DEPARTMENT</p><h1 id="hod-timetable-title">Timetable</h1><p className="pulse-intro">Coordinate department teaching periods and review schedules by faculty member or subject.</p></div><span className="pulse-ai-chip"><CalendarDays aria-hidden="true" />Department workspace</span></header>
    <div className="pulse-demo-note" role="note"><span className="pulse-demo-badge">Sample schedule</span> Illustrative department timetable for Fall 2026. Confirm room and period changes with your institution.</div>
    <div className="pulse-metric-grid attendance-metrics" aria-label="Department timetable summary"><article className="pulse-metric-card"><div className="pulse-metric-top"><span>Teaching days</span></div><strong className="pulse-metric-value">{days.length}</strong><div className="pulse-metric-foot"><span>Monday to Friday</span></div></article><article className="pulse-metric-card"><div className="pulse-metric-top"><span>Subjects</span></div><strong className="pulse-metric-value">{subjectsCount}</strong><div className="pulse-metric-foot"><span>Across the department</span></div></article><article className="pulse-metric-card"><div className="pulse-metric-top"><span>Scheduled sessions</span></div><strong className="pulse-metric-value">{sessions.length}</strong><div className="pulse-metric-foot"><span>Current sample week</span></div></article></div>

    <section className="pulse-panel class-timetable-panel" aria-label="Department timetable views">
      <div className="class-timetable-tabs" role="tablist" aria-label="Timetable views">
        {views.map((view, index) => <button key={view} type="button" role="tab" id={`hod-timetable-tab-${index}`} aria-selected={activeView === view} aria-controls={`hod-timetable-panel-${index}`} className={activeView === view ? 'active' : ''} onClick={() => setActiveView(view)}>{view}</button>)}
      </div>

      {activeView === 'Department timetable' && <div id="hod-timetable-panel-0" role="tabpanel" aria-labelledby="hod-timetable-tab-0"><div className="pulse-section-heading"><div><p className="pulse-kicker">WEEK AT A GLANCE</p><h2>Department timetable</h2><p>All teaching sessions organized by day, time, class, and room.</p></div></div><div className="class-week-schedule">{days.map((day) => <article className="class-week-day" key={day}><h3>{day}</h3><div className="class-day-lessons">{sessions.filter((session) => session.day === day).map((session) => <div className="class-schedule-lesson" key={session.id}><time>{session.time}</time><div><strong>{session.subject}</strong><span>{session.code} · {session.section} · {session.room}</span><span>{session.faculty}</span></div></div>)}</div></article>)}</div></div>}

      {activeView === 'Faculty schedule' && <div id="hod-timetable-panel-1" role="tabpanel" aria-labelledby="hod-timetable-tab-1"><div className="pulse-section-heading"><div><p className="pulse-kicker">FACULTY LOAD</p><h2>Faculty schedule</h2><p>Review a faculty member&apos;s classes across the current sample week.</p></div><label className="class-profile-picker" htmlFor="hod-faculty-schedule">Select faculty<select id="hod-faculty-schedule" value={selectedFaculty} onChange={(event) => setSelectedFaculty(event.target.value)}>{facultyMembers.map((member) => <option key={member} value={member}>{member}</option>)}</select></label></div><div className="class-week-schedule">{days.map((day) => { const daySessions = facultySessions.filter((session) => session.day === day); return daySessions.length > 0 ? <article className="class-week-day" key={day}><h3>{day}</h3><div className="class-day-lessons">{daySessions.map((session) => <div className="class-schedule-lesson" key={session.id}><time>{session.time}</time><div><strong>{session.subject}</strong><span>{session.code} · {session.section} · {session.room}</span></div></div>)}</div></article> : null })}{facultySessions.length === 0 && <p>No sessions are scheduled for this faculty member.</p>}</div><p className="hod-student-table-foot"><Users aria-hidden="true" /> {facultySessions.length} scheduled sessions for {selectedFaculty}</p></div>}

      {activeView === 'Subject schedule' && <div id="hod-timetable-panel-2" role="tabpanel" aria-labelledby="hod-timetable-tab-2"><div className="pulse-section-heading"><div><p className="pulse-kicker">SUBJECT BREAKDOWN</p><h2>Subject schedule</h2><p>See where and when a subject meets, including its class teacher and section.</p></div><label className="class-profile-picker" htmlFor="hod-subject-schedule">Select subject<select id="hod-subject-schedule" value={selectedSubject} onChange={(event) => setSelectedSubject(event.target.value)}>{subjects.map((subject) => <option key={subject} value={subject}>{subject}</option>)}</select></label></div><div className="class-subject-schedule">{subjects.map((subject) => { const subjectItems = subjectSessions.filter((session) => session.subject === subject); if (subjectItems.length === 0) return null; return <article className="class-subject-card" key={subject}><div className="class-subject-heading"><h3>{subject}</h3><span>{subjectItems.length} sessions this week</span></div><p>{subjectItems[0].code}</p><ul>{subjectItems.map((session) => <li key={session.id}><strong>{session.day}</strong><span>{session.time}</span><span>{session.section} · {session.room} · {session.faculty}</span></li>)}</ul></article> })}</div></div>}
    </section>
  </section>
}
