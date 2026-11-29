'use client'

import { useMemo, useState } from 'react'
import { BookOpen, CalendarDays, GraduationCap, Search, Users } from 'lucide-react'

const initialClasses = [
  { id: 'CLS-01', name: 'CS-204 · Section A', program: 'Computer Science', year: 'Year 2', teacherId: 'FAC-018', schedule: 'Mon / Wed · 9:00 AM', room: 'Engineering 204', capacity: 32 },
  { id: 'CLS-02', name: 'CS-204 · Section B', program: 'Computer Science', year: 'Year 2', teacherId: 'FAC-024', schedule: 'Tue / Thu · 11:00 AM', room: 'Engineering 206', capacity: 30 },
  { id: 'CLS-03', name: 'IS-310 · Section B', program: 'Information Systems', year: 'Year 3', teacherId: 'FAC-031', schedule: 'Mon / Wed · 1:00 PM', room: 'Tech Hall 118', capacity: 28 },
  { id: 'CLS-04', name: 'DS-315 · Section A', program: 'Data Science', year: 'Year 3', teacherId: 'FAC-042', schedule: 'Tue / Thu · 2:00 PM', room: 'Innovation 302', capacity: 26 },
]

const faculty = [
  { id: 'FAC-018', name: 'Dr. Elena Morris' },
  { id: 'FAC-024', name: 'Prof. Daniel Kim' },
  { id: 'FAC-031', name: 'Dr. Priya Nair' },
  { id: 'FAC-042', name: 'Dr. Sofia Alvarez' },
]

const initialStudents = [
  { id: 'STU-2401', name: 'Aarav Sharma', program: 'Computer Science', year: 'Year 2', classId: 'CLS-01' },
  { id: 'STU-2402', name: 'Maya Patel', program: 'Computer Science', year: 'Year 2', classId: 'CLS-01' },
  { id: 'STU-2388', name: 'Noah Williams', program: 'Information Systems', year: 'Year 3', classId: 'CLS-03' },
  { id: 'STU-2417', name: 'Amara Okafor', program: 'Computer Science', year: 'Year 1', classId: 'CLS-02' },
  { id: 'STU-2364', name: 'Leo Chen', program: 'Data Science', year: 'Year 3', classId: 'CLS-04' },
  { id: 'STU-2391', name: 'Sofia Garcia', program: 'Information Systems', year: 'Year 2', classId: 'CLS-03' },
]

const views = ['Class details', 'Class teacher assignment', 'Student allocation'] as const
type View = (typeof views)[number]
const departments = [...new Set(initialClasses.map((courseClass) => courseClass.program))]

export default function HodClassManagement() {
  const [activeView, setActiveView] = useState<View>('Class details')
  const [query, setQuery] = useState('')
  const [selectedDepartment, setSelectedDepartment] = useState(departments[0])
  const [classes, setClasses] = useState(initialClasses)
  const [students, setStudents] = useState(initialStudents)
  const departmentClasses = useMemo(() => classes.filter((courseClass) => courseClass.program === selectedDepartment), [classes, selectedDepartment])
  const departmentStudents = useMemo(() => students.filter((student) => student.program === selectedDepartment), [selectedDepartment, students])
  const departmentFaculty = useMemo(() => faculty.filter((member) => departmentClasses.some((courseClass) => courseClass.teacherId === member.id)), [departmentClasses])
  const filteredClasses = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase()
    if (!normalizedQuery) return departmentClasses
    return departmentClasses.filter((courseClass) => `${courseClass.name} ${courseClass.id} ${courseClass.program} ${courseClass.year} ${courseClass.room}`.toLowerCase().includes(normalizedQuery))
  }, [departmentClasses, query])
  const updateTeacher = (classId: string, teacherId: string) => setClasses((current) => current.map((courseClass) => courseClass.id === classId ? { ...courseClass, teacherId } : courseClass))
  const updateStudentClass = (studentId: string, classId: string) => setStudents((current) => current.map((student) => student.id === studentId ? { ...student, classId } : student))
  const teacherName = (teacherId: string) => faculty.find((member) => member.id === teacherId)?.name ?? 'Unassigned'
  const className = (classId: string) => classes.find((courseClass) => courseClass.id === classId)?.name ?? 'Unassigned'

  return <section className="pulse-overview dashboard-feature-view hod-students" aria-labelledby="hod-classes-title">
    <header className="pulse-overview-heading">
      <div><p className="pulse-kicker"><span className="pulse-kicker-dot" />HEAD OF DEPARTMENT</p><h1 id="hod-classes-title">Class Management</h1><p className="pulse-intro">Review class details, assign class teachers, and place students across department sections.</p></div>
      <label className="hod-department-picker" htmlFor="hod-class-department"><span>Department</span><select id="hod-class-department" value={selectedDepartment} onChange={(event) => { setSelectedDepartment(event.target.value); setQuery('') }}>{departments.map((department) => <option key={department} value={department}>{department}</option>)}</select><small>Showing classes assigned to this department.</small></label>
    </header>

    <div className="hod-students-note" role="note"><span className="hod-students-note-dot" />Sample workspace data <span>Class, faculty, and student information is illustrative, not live institutional data.</span></div>

    <div className="hod-students-metrics" aria-label="Class management summary">
      <article className="hod-students-metric"><span><BookOpen aria-hidden="true" />Active classes</span><strong>{departmentClasses.length}</strong><small>{selectedDepartment}</small></article>
      <article className="hod-students-metric"><span><Users aria-hidden="true" />Class teachers</span><strong>{departmentFaculty.length}</strong><small>Assigned to sections</small></article>
      <article className="hod-students-metric"><span><GraduationCap aria-hidden="true" />Allocated students</span><strong>{departmentStudents.length}</strong><small>Current sample roster</small></article>
    </div>

    <nav className="hod-student-views" aria-label="Class management views">
      {views.map((view) => <button key={view} type="button" aria-current={activeView === view ? 'page' : undefined} className={activeView === view ? 'active' : ''} onClick={() => setActiveView(view)}>{view}</button>)}
    </nav>

    {activeView === 'Class details' && <section className="student-panel hod-student-panel" aria-labelledby="hod-class-details-title">
      <div className="hod-student-panel-heading"><div><p className="hod-students-eyebrow">DEPARTMENT SECTIONS</p><h2 id="hod-class-details-title">Class details</h2><p>Review programs, year groups, schedules, rooms, and available capacity.</p></div><label className="hod-student-search"><Search aria-hidden="true" /><span className="sr-only">Search classes</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search class, program, room…" /></label></div>
      <div className="hod-student-table-wrap"><table className="hod-student-table"><thead><tr><th scope="col">Class / section</th><th scope="col">Program / year</th><th scope="col">Class teacher</th><th scope="col">Schedule</th><th scope="col">Room</th><th scope="col">Capacity</th></tr></thead><tbody>{filteredClasses.map((courseClass) => <tr key={courseClass.id}><td><strong>{courseClass.name}</strong><small>{courseClass.id}</small></td><td>{courseClass.program}<small>{courseClass.year}</small></td><td>{teacherName(courseClass.teacherId)}</td><td>{courseClass.schedule}</td><td>{courseClass.room}</td><td>{students.filter((student) => student.classId === courseClass.id).length} / {courseClass.capacity}</td></tr>)}</tbody></table>{filteredClasses.length === 0 && <p className="hod-student-empty">No classes match “{query}”. Try another class, program, or room.</p>}</div>
      <p className="hod-student-table-foot">Showing {filteredClasses.length} of {departmentClasses.length} sections in {selectedDepartment}</p>
    </section>}

    {activeView === 'Class teacher assignment' && <section className="student-panel hod-student-panel" aria-labelledby="hod-class-teachers-title">
      <div className="hod-student-panel-heading"><div><p className="hod-students-eyebrow">TEACHER COVERAGE</p><h2 id="hod-class-teachers-title">Class teacher assignment</h2><p>Assign a faculty member to coordinate each section.</p></div><span className="hod-allocation-count"><Users aria-hidden="true" />{departmentClasses.length} sections</span></div>
      <div className="hod-student-table-wrap"><table className="hod-student-table hod-allocation-table"><thead><tr><th scope="col">Class / section</th><th scope="col">Program</th><th scope="col">Schedule</th><th scope="col">Class teacher</th></tr></thead><tbody>{departmentClasses.map((courseClass) => <tr key={courseClass.id}><td><strong>{courseClass.name}</strong><small>{courseClass.id}</small></td><td>{courseClass.program}</td><td>{courseClass.schedule}</td><td><label className="sr-only" htmlFor={`teacher-${courseClass.id}`}>Class teacher for {courseClass.name}</label><select id={`teacher-${courseClass.id}`} value={courseClass.teacherId} onChange={(event) => updateTeacher(courseClass.id, event.target.value)}>{departmentFaculty.map((member) => <option key={member.id} value={member.id}>{member.name}</option>)}</select></td></tr>)}</tbody></table></div>
      <p className="hod-student-table-foot">Teacher assignment edits update this sample view only.</p>
    </section>}

    {activeView === 'Student allocation' && <section className="student-panel hod-student-panel" aria-labelledby="hod-student-allocation-title">
      <div className="hod-student-panel-heading"><div><p className="hod-students-eyebrow">SECTION PLACEMENT</p><h2 id="hod-student-allocation-title">Student allocation</h2><p>Allocate each student to a class section and review the current placement.</p></div><span className="hod-allocation-count"><CalendarDays aria-hidden="true" />{departmentStudents.length} students in {selectedDepartment}</span></div>
      <div className="hod-student-table-wrap"><table className="hod-student-table hod-allocation-table"><thead><tr><th scope="col">Student</th><th scope="col">Program / year</th><th scope="col">Allocated class</th></tr></thead><tbody>{departmentStudents.map((student) => <tr key={student.id}><td><strong>{student.name}</strong><small>{student.id}</small></td><td>{student.program}<small>{student.year}</small></td><td><label className="sr-only" htmlFor={`allocation-${student.id}`}>Class allocation for {student.name}</label><select id={`allocation-${student.id}`} value={student.classId} onChange={(event) => updateStudentClass(student.id, event.target.value)}>{departmentClasses.map((courseClass) => <option key={courseClass.id} value={courseClass.id}>{courseClass.name}</option>)}</select><span className="sr-only">Currently allocated to {className(student.classId)}</span></td></tr>)}</tbody></table></div>
      <p className="hod-student-table-foot">Student allocation edits update this sample view only.</p>
    </section>}
  </section>
}
