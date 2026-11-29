'use client'

import styles from './hod-shortage-management.module.css'

const shortageList = [
  { name: 'Ava Patel', studentId: 'ST-0924', className: 'Class 9 · Section A', attendance: 68, missed: 14, contact: 'Guardian contacted' },
  { name: 'Liam Johnson', studentId: 'ST-1041', className: 'Class 10 · Section B', attendance: 72, missed: 11, contact: 'Follow-up due' },
  { name: 'Sofia Garcia', studentId: 'ST-0817', className: 'Class 8 · Section A', attendance: 74, missed: 9, contact: 'Class teacher notified' },
  { name: 'Noah Williams', studentId: 'ST-1038', className: 'Class 10 · Section A', attendance: 77, missed: 8, contact: 'Follow-up due' },
  { name: 'Ethan Brooks', studentId: 'ST-0912', className: 'Class 9 · Section B', attendance: 79, missed: 7, contact: 'Guardian contacted' },
]

export default function HodShortageManagement() {
  const followUpsDue = shortageList.filter((student) => student.contact === 'Follow-up due').length

  return (
    <section className="pulse-overview dashboard-feature-view attendance-dashboard-view" aria-labelledby="hod-shortage-title">
      <header className="pulse-overview-heading">
        <div>
          <p className="pulse-kicker"><span className="pulse-kicker-dot" /> DEPARTMENT LEADERSHIP</p>
          <h1 id="hod-shortage-title">Shortage Management</h1>
          <p className="pulse-intro">Review students below the attendance threshold and coordinate follow-up from one department list.</p>
        </div>
        <span className="attendance-date">Current term · Department overview</span>
      </header>

      <div className="pulse-demo-note" role="note"><span className="pulse-demo-badge">Sample data</span> Illustrative attendance records. Confirm official figures with your institution.</div>

      <section className="pulse-metric-grid" aria-label="Attendance shortage summary">
        <article className="pulse-metric-card"><div className="pulse-metric-top"><span>Students below threshold</span></div><strong className="pulse-metric-value">{shortageList.length}</strong><div className="pulse-metric-foot"><span>Below 80% attendance</span></div></article>
        <article className="pulse-metric-card"><div className="pulse-metric-top"><span>Classes affected</span></div><strong className="pulse-metric-value">{new Set(shortageList.map((student) => student.className)).size}</strong><div className="pulse-metric-foot"><span>Across listed sections</span></div></article>
        <article className="pulse-metric-card"><div className="pulse-metric-top"><span>Follow-ups due</span></div><strong className="pulse-metric-value">{followUpsDue}</strong><div className="pulse-metric-foot"><span>Coordinate with class teachers</span></div></article>
      </section>

      <section className={`pulse-panel ${styles.panel}`} aria-labelledby="hod-shortage-list-title">
        <div className="pulse-section-heading">
          <div><p className="pulse-kicker">PRIORITY FOLLOW-UP</p><h2 id="hod-shortage-list-title">Shortage list</h2><p>Students with attendance below the department&apos;s 80% review threshold.</p></div>
          <span className="attendance-date">{shortageList.length} students</span>
        </div>
        <div className="class-roster-table-wrap">
          <table className="class-roster-table">
            <caption className="sr-only">Illustrative student attendance shortage list</caption>
            <thead><tr><th scope="col">Student</th><th scope="col">Class &amp; section</th><th scope="col">Attendance</th><th scope="col">Sessions missed</th><th scope="col">Follow-up status</th></tr></thead>
            <tbody>{shortageList.map((student) => (
              <tr key={student.studentId}>
                <td><strong>{student.name}</strong><small>{student.studentId}</small></td>
                <td>{student.className}</td>
                <td><span className={styles.attendanceRate}>{student.attendance}%</span></td>
                <td>{student.missed}</td>
                <td><span className={`class-roster-status ${student.contact === 'Follow-up due' ? 'needs-follow-up' : ''}`}>{student.contact}</span></td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      </section>
    </section>
  )
}
