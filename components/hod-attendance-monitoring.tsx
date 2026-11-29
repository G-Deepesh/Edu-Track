'use client'

import styles from './hod-attendance-monitoring.module.css'

const classAttendance = [
  { className: 'Class 10 · Section A', students: 32, present: 30, absent: 2, rate: 94 },
  { className: 'Class 10 · Section B', students: 40, present: 37, absent: 3, rate: 93 },
  { className: 'Class 9 · Section A', students: 35, present: 32, absent: 3, rate: 91 },
  { className: 'Class 9 · Section B', students: 30, present: 27, absent: 3, rate: 90 },
  { className: 'Class 8 · Section A', students: 34, present: 32, absent: 2, rate: 94 },
]

const subjectAttendance = [
  { subject: 'Mathematics', classes: 5, sessions: 24, rate: 93 },
  { subject: 'Science', classes: 5, sessions: 22, rate: 91 },
  { subject: 'English', classes: 4, sessions: 20, rate: 95 },
  { subject: 'Social Studies', classes: 4, sessions: 18, rate: 89 },
  { subject: 'Computer Science', classes: 3, sessions: 16, rate: 92 },
]

const studentTrends = [
  { name: 'Maya Chen', className: 'Class 10 · Section A', rates: [88, 90, 92, 94] },
  { name: 'Noah Williams', className: 'Class 10 · Section B', rates: [84, 87, 89, 91] },
  { name: 'Ava Patel', className: 'Class 9 · Section A', rates: [96, 93, 90, 88] },
  { name: 'Ethan Brooks', className: 'Class 9 · Section B', rates: [78, 81, 85, 89] },
]
const trendMonths = ['Aug', 'Sep', 'Oct', 'Nov']

const totalStudents = classAttendance.reduce((total, row) => total + row.students, 0)
const totalPresent = classAttendance.reduce((total, row) => total + row.present, 0)
const departmentRate = Math.round((totalPresent / totalStudents) * 100)
const classesToReview = classAttendance.filter((row) => row.rate < 92).length

export default function HodAttendanceMonitoring() {
  return (
    <section className="pulse-overview dashboard-feature-view attendance-dashboard-view hod-attendance-view" aria-labelledby="hod-attendance-title">
      <header className="pulse-overview-heading">
        <div>
          <p className="pulse-kicker"><span className="pulse-kicker-dot" /> DEPARTMENT LEADERSHIP</p>
          <h1 id="hod-attendance-title">Attendance Monitoring</h1>
          <p className="pulse-intro">Review attendance patterns across department classes and subjects.</p>
        </div>
        <span className="attendance-date">Current term · Department overview</span>
      </header>

      <div className="pulse-demo-note" role="note">
        <span className="pulse-demo-badge">Sample data</span> Illustrative department attendance records for the current term.
      </div>

      <section className={`pulse-metric-grid attendance-metrics ${styles.summaryGrid}`} aria-label="Department attendance summary">
        <article className="pulse-metric-card"><div className="pulse-metric-top"><span>Department average</span></div><strong className="pulse-metric-value">{departmentRate}%</strong><div className="pulse-metric-foot"><span>Weighted across listed classes</span></div></article>
        <article className="pulse-metric-card"><div className="pulse-metric-top"><span>Classes reporting</span></div><strong className="pulse-metric-value">{classAttendance.length}</strong><div className="pulse-metric-foot"><span>Across 3 grade levels</span></div></article>
        <article className="pulse-metric-card"><div className="pulse-metric-top"><span>Students present</span></div><strong className="pulse-metric-value">{totalPresent} <small>of {totalStudents}</small></strong><div className="pulse-metric-foot"><span>Across listed classes</span></div></article>
        <article className="pulse-metric-card"><div className="pulse-metric-top"><span>Classes to review</span></div><strong className="pulse-metric-value">{classesToReview}</strong><div className="pulse-metric-foot"><span>Below 92% attendance</span></div></article>
      </section>

      <section className={`pulse-panel ${styles.panel}`} aria-labelledby="class-attendance-title">
        <div className="pulse-section-heading">
          <div><p className="pulse-kicker">BY CLASS &amp; SECTION</p><h2 id="class-attendance-title">Class-wise attendance</h2><p>Compare today&apos;s attendance and enrollment across department classes.</p></div>
          <span className="attendance-date">Today</span>
        </div>
        <div className="class-roster-table-wrap">
          <table className="class-roster-table">
            <caption className="sr-only">Illustrative attendance by class and section</caption>
            <thead><tr><th scope="col">Class &amp; section</th><th scope="col">Enrolled</th><th scope="col">Present</th><th scope="col">Absent</th><th scope="col">Attendance</th><th scope="col">Status</th></tr></thead>
            <tbody>{classAttendance.map((row) => (
              <tr key={row.className}>
                <td><strong>{row.className}</strong></td><td>{row.students}</td><td>{row.present}</td><td>{row.absent}</td>
                <td><div className={styles.rateCell}><div className="subject-attendance-track" role="progressbar" aria-label={`${row.className} attendance`} aria-valuenow={row.rate} aria-valuemin={0} aria-valuemax={100}><span style={{ width: `${row.rate}%` }} /></div><strong>{row.rate}%</strong></div></td>
                <td><span className={`class-roster-status ${row.rate < 92 ? 'needs-follow-up' : ''}`}>{row.rate < 92 ? 'Review' : 'On track'}</span></td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      </section>

      <section className={`pulse-panel ${styles.panel}`} aria-labelledby="subject-attendance-title">
        <div className="pulse-section-heading">
          <div><p className="pulse-kicker">BY SUBJECT</p><h2 id="subject-attendance-title">Subject-wise attendance</h2><p>Term-to-date attendance rates across subjects.</p></div>
          <span className="attendance-date">Current term</span>
        </div>
        <div className={styles.subjectGrid}>
          {subjectAttendance.map((item) => (
            <article className={styles.subjectRow} key={item.subject}>
              <div className={styles.subjectHeading}><div><strong>{item.subject}</strong><small>{item.classes} classes · {item.sessions} sessions held</small></div><strong>{item.rate}%</strong></div>
              <div className="subject-attendance-track" role="progressbar" aria-label={`${item.subject} attendance`} aria-valuenow={item.rate} aria-valuemin={0} aria-valuemax={100}><span style={{ width: `${item.rate}%` }} /></div>
            </article>
          ))}
        </div>
      </section>

      <section className={`pulse-panel ${styles.panel}`} aria-labelledby="student-attendance-trends-title">
        <div className="pulse-section-heading">
          <div><p className="pulse-kicker">STUDENT PROGRESSION</p><h2 id="student-attendance-trends-title">Student attendance trends</h2><p>Compare month-to-month attendance for students across department classes.</p></div>
          <span className="attendance-date">Aug – Nov</span>
        </div>
        <div className="class-roster-table-wrap">
          <table className="class-roster-table">
            <caption className="sr-only">Illustrative monthly attendance trends for selected students</caption>
            <thead><tr><th scope="col">Student</th><th scope="col">Class &amp; section</th>{trendMonths.map((month) => <th scope="col" key={month}>{month}</th>)}<th scope="col">Trend</th></tr></thead>
            <tbody>{studentTrends.map((student) => {
              const change = student.rates[student.rates.length - 1] - student.rates[0]
              return <tr key={student.name}><td><strong>{student.name}</strong></td><td>{student.className}</td>{student.rates.map((rate, index) => <td key={trendMonths[index]}>{rate}%</td>)}<td><span className={`class-roster-status ${change < 0 ? 'needs-follow-up' : ''}`}>{change > 0 ? `↑ ${change} pts` : `↓ ${Math.abs(change)} pts`}</span></td></tr>
            })}</tbody>
          </table>
        </div>
      </section>
    </section>
  )
}
