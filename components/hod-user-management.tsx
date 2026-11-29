'use client'

import { BadgeCheck, BriefcaseBusiness, UserRoundCog } from 'lucide-react'
import styles from './hod-user-management.module.css'

const facultyAccounts = [
  { name: 'Dr. Mira Shah', email: 'mira.shah@example.edu', department: 'Computer Science', status: 'Active', role: 'Class Teacher' },
  { name: 'Prof. Daniel Kim', email: 'daniel.kim@example.edu', department: 'Information Systems', status: 'Active', role: 'Faculty' },
  { name: 'Aisha Rahman', email: 'aisha.rahman@example.edu', department: 'Computer Science', status: 'Pending', role: 'Faculty' },
  { name: 'Luis Ortega', email: 'luis.ortega@example.edu', department: 'Information Systems', status: 'Active', role: 'Class Teacher' },
]

const classTeacherRoles = [
  { teacher: 'Dr. Mira Shah', className: 'Computer Science · Year 1', students: 86, assigned: 'Aug 12, 2026' },
  { teacher: 'Luis Ortega', className: 'Information Systems · Year 1', students: 68, assigned: 'Aug 12, 2026' },
  { teacher: 'Prof. Nia Patel', className: 'Computer Science · Year 2', students: 74, assigned: 'Aug 14, 2026' },
]

export default function HodUserManagement() {
  return (
    <section className={`pulse-overview dashboard-feature-view ${styles.users}`} aria-labelledby="hod-user-management-title">
      <header className="pulse-overview-heading">
        <div>
          <p className="pulse-kicker"><span className="pulse-kicker-dot" /> DEPARTMENT LEADERSHIP</p>
          <h1 id="hod-user-management-title">User Management</h1>
          <p className="pulse-intro">Review department faculty accounts and class teacher role assignments.</p>
        </div>
        <span className="attendance-date">Academic year 2025–26</span>
      </header>

      <div className="pulse-demo-note" role="note"><span className="pulse-demo-badge">Sample data</span> Illustrative account and role information. Verify access and assignments with your institution.</div>

      <div className={styles.summary} aria-label="User management summary">
        <article><span>Faculty accounts</span><strong>24</strong><small>Department members</small></article>
        <article><span>Active accounts</span><strong>22</strong><small>Ready to access the workspace</small></article>
        <article><span>Class teacher roles</span><strong>8</strong><small>Across active classes</small></article>
      </div>

      <section className={`pulse-panel ${styles.panel}`} aria-labelledby="faculty-accounts-title">
        <div className="pulse-section-heading">
          <div><p className="pulse-kicker">ACCESS DIRECTORY</p><h2 id="faculty-accounts-title">Faculty accounts</h2><p>Department account status and assigned access roles.</p></div>
          <span className={styles.count}>4 shown</span>
        </div>
        <div className="class-roster-table-wrap">
          <table className="class-roster-table">
            <caption className="sr-only">Illustrative faculty accounts, status, and roles</caption>
            <thead><tr><th scope="col">Faculty member</th><th scope="col">Department</th><th scope="col">Role</th><th scope="col">Account status</th></tr></thead>
            <tbody>{facultyAccounts.map((account) => <tr key={account.email}>
              <td><div className={styles.person}><span className={styles.avatar}>{account.name.split(' ').map((part) => part[0]).slice(0, 2).join('')}</span><span><strong>{account.name}</strong><small>{account.email}</small></span></div></td>
              <td>{account.department}</td><td><span className={styles.role}><UserRoundCog aria-hidden="true" />{account.role}</span></td>
              <td><span className={`${styles.status} ${account.status === 'Pending' ? styles.pending : ''}`}><i aria-hidden="true" />{account.status}</span></td>
            </tr>)}</tbody>
          </table>
        </div>
      </section>

      <section className={`pulse-panel ${styles.panel}`} aria-labelledby="class-teacher-roles-title">
        <div className="pulse-section-heading">
          <div><p className="pulse-kicker">CLASS RESPONSIBILITY</p><h2 id="class-teacher-roles-title">Class teacher roles</h2><p>See the class teacher assigned to each class and its current enrollment.</p></div>
          <span className={styles.count}>3 assignments</span>
        </div>
        <div className={styles.roleList}>
          {classTeacherRoles.map((assignment) => <article className={styles.assignment} key={assignment.className}>
            <span className={styles.assignmentIcon}><BriefcaseBusiness aria-hidden="true" /></span>
            <div className={styles.assignmentDetails}><div className={styles.assignmentTitle}><h3>{assignment.className}</h3><span><BadgeCheck aria-hidden="true" /> Class teacher</span></div>
              <div className={styles.assignmentMeta}><span><small>Assigned faculty</small><strong>{assignment.teacher}</strong></span><span><small>Students</small><strong>{assignment.students}</strong></span><span><small>Role assigned</small><strong>{assignment.assigned}</strong></span></div>
            </div>
          </article>)}
        </div>
      </section>
    </section>
  )
}
