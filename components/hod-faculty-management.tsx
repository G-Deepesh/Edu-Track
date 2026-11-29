'use client'

import { useMemo, useState } from 'react'
import { BookOpen, GraduationCap, Search, Users } from 'lucide-react'

const initialFaculty = [
  { id: 'FAC-018', name: 'Dr. Elena Morris', department: 'Computer Science', title: 'Associate Professor', email: 'elena.morris@northstar.edu', status: 'Active' },
  { id: 'FAC-024', name: 'Prof. Daniel Kim', department: 'Computer Science', title: 'Professor', email: 'daniel.kim@northstar.edu', status: 'Active' },
  { id: 'FAC-031', name: 'Dr. Priya Nair', department: 'Information Systems', title: 'Assistant Professor', email: 'priya.nair@northstar.edu', status: 'Active' },
  { id: 'FAC-037', name: 'Dr. Marcus Reed', department: 'Data Science', title: 'Associate Professor', email: 'marcus.reed@northstar.edu', status: 'On leave' },
  { id: 'FAC-042', name: 'Dr. Sofia Alvarez', department: 'Computer Science', title: 'Assistant Professor', email: 'sofia.alvarez@northstar.edu', status: 'Active' },
]

const initialSubjects = [
  { id: 'SUB-201', name: 'Data Structures', code: 'CS-204', facultyId: 'FAC-018', term: 'Fall 2026' },
  { id: 'SUB-218', name: 'Database Systems', code: 'CS-310', facultyId: 'FAC-024', term: 'Fall 2026' },
  { id: 'SUB-225', name: 'Information Security', code: 'IS-315', facultyId: 'FAC-031', term: 'Fall 2026' },
  { id: 'SUB-232', name: 'Applied Machine Learning', code: 'DS-402', facultyId: 'FAC-037', term: 'Fall 2026' },
]

const initialClasses = [
  { id: 'CLS-01', name: 'CS-204 · Section A', subject: 'Data Structures', facultyId: 'FAC-018', schedule: 'Mon / Wed · 9:00 AM', room: 'Engineering 204' },
  { id: 'CLS-02', name: 'CS-204 · Section B', subject: 'Data Structures', facultyId: 'FAC-018', schedule: 'Tue / Thu · 11:00 AM', room: 'Engineering 204' },
  { id: 'CLS-03', name: 'CS-310 · Section A', subject: 'Database Systems', facultyId: 'FAC-024', schedule: 'Mon / Wed · 1:00 PM', room: 'Tech Hall 118' },
  { id: 'CLS-04', name: 'IS-315 · Section A', subject: 'Information Security', facultyId: 'FAC-031', schedule: 'Tue / Thu · 2:00 PM', room: 'Innovation 302' },
]

const views = ['Faculty profiles', 'Subject allocation', 'Assigned classes'] as const
type View = (typeof views)[number]

export default function HodFacultyManagement() {
  const [activeView, setActiveView] = useState<View>('Faculty profiles')
  const [query, setQuery] = useState('')
  const [faculty, setFaculty] = useState(initialFaculty)
  const [subjects, setSubjects] = useState(initialSubjects)
  const [classes, setClasses] = useState(initialClasses)
  const filteredFaculty = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase()
    if (!normalizedQuery) return faculty
    return faculty.filter((member) => `${member.name} ${member.id} ${member.department} ${member.title}`.toLowerCase().includes(normalizedQuery))
  }, [faculty, query])
  const activeFaculty = faculty.filter((member) => member.status === 'Active').length
  const updateSubjectFaculty = (subjectId: string, facultyId: string) => setSubjects((current) => current.map((subject) => subject.id === subjectId ? { ...subject, facultyId } : subject))
  const updateClassFaculty = (classId: string, facultyId: string) => setClasses((current) => current.map((courseClass) => courseClass.id === classId ? { ...courseClass, facultyId } : courseClass))
  const facultyName = (facultyId: string) => faculty.find((member) => member.id === facultyId)?.name ?? 'Unassigned'

  return <section className="pulse-overview dashboard-feature-view hod-faculty" aria-labelledby="hod-faculty-title">
    <header className="pulse-overview-heading">
      <div><p className="pulse-kicker"><span className="pulse-kicker-dot" />HEAD OF DEPARTMENT</p><h1 id="hod-faculty-title">Faculty Management</h1><p className="pulse-intro">Coordinate faculty profiles, teaching assignments, and class coverage across your department.</p></div>
      <span className="pulse-ai-chip"><Users aria-hidden="true" />Department workspace</span>
    </header>

    <div className="hod-students-note" role="note"><span className="hod-students-note-dot" />Sample workspace data <span>Faculty and course information is illustrative, not live institutional data.</span></div>

    <div className="hod-students-metrics" aria-label="Faculty management summary">
      <article className="hod-students-metric"><span><Users aria-hidden="true" />Faculty members</span><strong>{faculty.length}</strong><small>{activeFaculty} currently active</small></article>
      <article className="hod-students-metric"><span><BookOpen aria-hidden="true" />Subject allocations</span><strong>{subjects.length}</strong><small>Current term assignments</small></article>
      <article className="hod-students-metric"><span><GraduationCap aria-hidden="true" />Assigned classes</span><strong>{classes.length}</strong><small>Across department sections</small></article>
    </div>

    <nav className="hod-student-views" aria-label="Faculty management views" role="tablist">
      {views.map((view) => <button key={view} type="button" role="tab" aria-selected={activeView === view} className={activeView === view ? 'active' : ''} onClick={() => setActiveView(view)}>{view}</button>)}
    </nav>

    {activeView === 'Faculty profiles' && <section className="student-panel hod-student-panel" role="tabpanel" aria-labelledby="hod-faculty-profiles-title">
      <div className="hod-student-panel-heading"><div><p className="hod-students-eyebrow">DEPARTMENT DIRECTORY</p><h2 id="hod-faculty-profiles-title">Faculty profiles</h2><p>Review faculty contact details, roles, and current availability.</p></div><label className="hod-student-search"><Search aria-hidden="true" /><span className="sr-only">Search faculty profiles</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search name, ID, department…" /></label></div>
      <div className="hod-student-table-wrap"><table className="hod-student-table"><thead><tr><th scope="col">Faculty member</th><th scope="col">Role</th><th scope="col">Department</th><th scope="col">Contact</th><th scope="col">Status</th></tr></thead><tbody>{filteredFaculty.map((member) => <tr key={member.id}><td><strong>{member.name}</strong><small>{member.id}</small></td><td>{member.title}</td><td>{member.department}</td><td>{member.email}</td><td><span className={`hod-student-status ${member.status === 'Active' ? 'enrolled' : 'review'}`}>{member.status}</span></td></tr>)}</tbody></table>{filteredFaculty.length === 0 && <p className="hod-student-empty">No faculty members match “{query}”. Try another name, ID, or department.</p>}</div>
      <p className="hod-student-table-foot">Showing {filteredFaculty.length} of {faculty.length} sample profiles</p>
    </section>}

    {activeView === 'Subject allocation' && <section className="student-panel hod-student-panel" role="tabpanel" aria-labelledby="hod-subject-allocation-title">
      <div className="hod-student-panel-heading"><div><p className="hod-students-eyebrow">TEACHING WORKLOAD</p><h2 id="hod-subject-allocation-title">Subject allocation</h2><p>Assign each subject to a faculty member for the current term.</p></div><span className="hod-allocation-count"><BookOpen aria-hidden="true" />{subjects.length} sample subjects</span></div>
      <div className="hod-student-table-wrap"><table className="hod-student-table hod-allocation-table"><thead><tr><th scope="col">Subject</th><th scope="col">Course code</th><th scope="col">Term</th><th scope="col">Assigned faculty</th></tr></thead><tbody>{subjects.map((subject) => <tr key={subject.id}><td><strong>{subject.name}</strong><small>{subject.id}</small></td><td>{subject.code}</td><td>{subject.term}</td><td><label className="sr-only" htmlFor={`subject-faculty-${subject.id}`}>Faculty for {subject.name}</label><select id={`subject-faculty-${subject.id}`} value={subject.facultyId} onChange={(event) => updateSubjectFaculty(subject.id, event.target.value)}>{faculty.filter((member) => member.status === 'Active').map((member) => <option key={member.id} value={member.id}>{member.name}</option>)}</select></td></tr>)}</tbody></table></div>
      <p className="hod-student-table-foot">Assignment edits update this sample view only.</p>
    </section>}

    {activeView === 'Assigned classes' && <section className="student-panel hod-student-panel" role="tabpanel" aria-labelledby="hod-assigned-classes-title">
      <div className="hod-student-panel-heading"><div><p className="hod-students-eyebrow">CLASS COVERAGE</p><h2 id="hod-assigned-classes-title">Assigned classes</h2><p>Review section schedules, rooms, and faculty coverage.</p></div><span className="hod-allocation-count"><GraduationCap aria-hidden="true" />{classes.length} sample sections</span></div>
      <div className="hod-student-table-wrap"><table className="hod-student-table hod-allocation-table"><thead><tr><th scope="col">Class / section</th><th scope="col">Subject</th><th scope="col">Schedule</th><th scope="col">Room</th><th scope="col">Faculty</th></tr></thead><tbody>{classes.map((courseClass) => <tr key={courseClass.id}><td><strong>{courseClass.name}</strong><small>{courseClass.id}</small></td><td>{courseClass.subject}</td><td>{courseClass.schedule}</td><td>{courseClass.room}</td><td><label className="sr-only" htmlFor={`class-faculty-${courseClass.id}`}>Faculty assigned to {courseClass.name}</label><select id={`class-faculty-${courseClass.id}`} value={courseClass.facultyId} onChange={(event) => updateClassFaculty(courseClass.id, event.target.value)}>{faculty.filter((member) => member.status === 'Active').map((member) => <option key={member.id} value={member.id}>{member.name}</option>)}</select><span className="sr-only">Currently assigned to {facultyName(courseClass.facultyId)}</span></td></tr>)}</tbody></table></div>
      <p className="hod-student-table-foot">Class assignment edits update this sample view only.</p>
    </section>}
  </section>
}
