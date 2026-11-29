'use client'

import { useMemo, useState } from 'react'
import { CalendarDays, Check, GraduationCap, Search, Users } from 'lucide-react'

const initialStudents = [
  { id: 'STU-2401', name: 'Aarav Sharma', program: 'Computer Science', year: 'Year 2', className: 'CS-204 · Section A', status: 'Enrolled' },
  { id: 'STU-2402', name: 'Maya Patel', program: 'Computer Science', year: 'Year 2', className: 'CS-204 · Section A', status: 'Enrolled' },
  { id: 'STU-2388', name: 'Noah Williams', program: 'Information Systems', year: 'Year 3', className: 'IS-310 · Section B', status: 'Enrolled' },
  { id: 'STU-2417', name: 'Amara Okafor', program: 'Computer Science', year: 'Year 1', className: 'CS-101 · Section A', status: 'Review due' },
  { id: 'STU-2364', name: 'Leo Chen', program: 'Data Science', year: 'Year 3', className: 'DS-315 · Section A', status: 'Enrolled' },
  { id: 'STU-2391', name: 'Sofia Garcia', program: 'Information Systems', year: 'Year 2', className: 'IS-220 · Section B', status: 'Enrolled' },
]

const classOptions = ['CS-204 · Section A', 'CS-204 · Section B', 'CS-101 · Section A', 'IS-310 · Section B', 'IS-220 · Section B', 'DS-315 · Section A']
const views = ['Student records', 'Class allocation', 'Semester details'] as const

export default function HodStudentManagement() {
  const [activeView, setActiveView] = useState<(typeof views)[number]>('Student records')
  const [query, setQuery] = useState('')
  const [students, setStudents] = useState(initialStudents)
  const filteredStudents = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase()
    if (!normalizedQuery) return students
    return students.filter((student) => `${student.name} ${student.id} ${student.program} ${student.className}`.toLowerCase().includes(normalizedQuery))
  }, [query, students])

  const updateClass = (studentId: string, className: string) => {
    setStudents((current) => current.map((student) => student.id === studentId ? { ...student, className } : student))
  }

  return <section className="pulse-overview dashboard-feature-view hod-students" aria-labelledby="hod-students-title">
    <header className="pulse-overview-heading">
      <div><p className="pulse-kicker"><span className="pulse-kicker-dot" />HEAD OF DEPARTMENT</p><h1 id="hod-students-title">Student Management</h1><p className="pulse-intro">Keep student records, class placements, and semester information together in one department workspace.</p></div>
      <span className="pulse-ai-chip"><Users aria-hidden="true" />Department workspace</span>
    </header>

    <div className="hod-students-note"><span className="hod-students-note-dot" /> Sample workspace data <span>Figures and student details are illustrative, not live institutional records.</span></div>

    <div className="hod-students-metrics" aria-label="Student management summary">
      <article className="hod-students-metric"><span><Users aria-hidden="true" />Active students</span><strong>640</strong><small>Across 3 programs</small></article>
      <article className="hod-students-metric"><span><GraduationCap aria-hidden="true" />Classes allocated</span><strong>32</strong><small>18 sections this semester</small></article>
      <article className="hod-students-metric"><span><CalendarDays aria-hidden="true" />Current semester</span><strong>Fall 2026</strong><small>Aug 24 – Dec 18, 2026</small></article>
    </div>

    <nav className="hod-student-views" aria-label="Student management views">
      {views.map((view) => <button key={view} type="button" aria-current={activeView === view ? 'page' : undefined} className={activeView === view ? 'active' : ''} onClick={() => setActiveView(view)}>{view}</button>)}
    </nav>

    {activeView === 'Student records' && <section className="student-panel hod-student-panel" aria-labelledby="hod-records-title">
      <div className="hod-student-panel-heading"><div><p className="hod-students-eyebrow">DEPARTMENT ROSTER</p><h2 id="hod-records-title">Student records</h2><p>Search enrollment details and current class placements.</p></div><label className="hod-student-search"><Search aria-hidden="true" /><span className="sr-only">Search student records</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search name, ID, program…" /></label></div>
      <div className="hod-student-table-wrap"><table className="hod-student-table"><thead><tr><th scope="col">Student</th><th scope="col">Program</th><th scope="col">Year</th><th scope="col">Class</th><th scope="col">Status</th></tr></thead><tbody>{filteredStudents.map((student) => <tr key={student.id}><td><strong>{student.name}</strong><small>{student.id}</small></td><td>{student.program}</td><td>{student.year}</td><td>{student.className}</td><td><span className={`hod-student-status ${student.status === 'Enrolled' ? 'enrolled' : 'review'}`}>{student.status}</span></td></tr>)}</tbody></table>{filteredStudents.length === 0 && <p className="hod-student-empty">No students match “{query}”. Try another name, ID, or program.</p>}</div>
      <p className="hod-student-table-foot">Showing {filteredStudents.length} of {students.length} sample records</p>
    </section>}

    {activeView === 'Class allocation' && <section className="student-panel hod-student-panel" aria-labelledby="hod-allocation-title">
      <div className="hod-student-panel-heading"><div><p className="hod-students-eyebrow">PLACEMENT OVERVIEW</p><h2 id="hod-allocation-title">Class allocation</h2><p>Review each student’s section placement. Changes update this sample view only.</p></div><span className="hod-allocation-count"><Check aria-hidden="true" /> 6 sample placements</span></div>
      <div className="hod-student-table-wrap"><table className="hod-student-table hod-allocation-table"><thead><tr><th scope="col">Student</th><th scope="col">Program / year</th><th scope="col">Assigned class</th></tr></thead><tbody>{students.map((student) => <tr key={student.id}><td><strong>{student.name}</strong><small>{student.id}</small></td><td>{student.program}<small>{student.year}</small></td><td><label className="sr-only" htmlFor={`class-${student.id}`}>Class allocation for {student.name}</label><select id={`class-${student.id}`} value={student.className} onChange={(event) => updateClass(student.id, event.target.value)}>{classOptions.map((className) => <option key={className} value={className}>{className}</option>)}</select></td></tr>)}</tbody></table></div>
    </section>}

    {activeView === 'Semester details' && <div className="hod-semester-layout">
      <section className="student-panel hod-semester-card" aria-labelledby="hod-current-semester-title"><p className="hod-students-eyebrow">CURRENT ACADEMIC PERIOD</p><h2 id="hod-current-semester-title">Fall semester 2026</h2><p className="hod-semester-dates">August 24 – December 18, 2026</p><div className="hod-semester-progress"><div><span>Semester progress</span><strong>Week 9 of 17</strong></div><div className="hod-semester-track" role="progressbar" aria-label="Semester progress" aria-valuemin={0} aria-valuemax={17} aria-valuenow={9}><span style={{ width: `${(9 / 17) * 100}%` }} /></div><small>Midterm review period · October 19–23</small></div></section>
      <section className="student-panel hod-semester-card" aria-labelledby="hod-key-dates-title"><p className="hod-students-eyebrow">ACADEMIC CALENDAR</p><h2 id="hod-key-dates-title">Key semester dates</h2><ul className="hod-semester-dates-list"><li><time dateTime="2026-08-24">Aug 24</time><span><strong>Classes begin</strong><small>Fall term opens</small></span><span className="hod-date-pill complete">Complete</span></li><li><time dateTime="2026-10-19">Oct 19</time><span><strong>Midterm review</strong><small>Assessment window opens</small></span><span className="hod-date-pill current">In progress</span></li><li><time dateTime="2026-11-16">Nov 16</time><span><strong>Registration opens</strong><small>Spring 2027 course selection</small></span><span className="hod-date-pill upcoming">Upcoming</span></li><li><time dateTime="2026-12-07">Dec 07</time><span><strong>Final assessments</strong><small>Exam period begins</small></span><span className="hod-date-pill upcoming">Upcoming</span></li></ul></section>
    </div>}
  </section>
}
