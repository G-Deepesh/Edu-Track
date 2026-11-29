'use client'

import { CalendarDays, CircleAlert, Megaphone, MessageSquareText } from 'lucide-react'
import styles from './hod-academic-notes.module.css'

const departmentNotices = [
  { title: 'Semester assessment schedule published', category: 'Academic calendar', date: 'Nov 28, 2026', priority: 'Important', body: 'Faculty should review the updated assessment calendar and share any timetable conflicts with the department office by December 4.' },
  { title: 'Department curriculum review meeting', category: 'Faculty meeting', date: 'Nov 26, 2026', priority: 'Upcoming', body: 'Program coordinators are invited to the curriculum review on December 8 at 2:00 PM in the department conference room.' },
  { title: 'Final grades submission reminder', category: 'Faculty action', date: 'Nov 24, 2026', priority: 'Action required', body: 'Please verify course grades and submit final marks through the academic portal before the semester close.' },
]

const academicRemarks = [
  { subject: 'Student engagement', className: 'Computer Science · Year 2', remark: 'Strong participation in project reviews; continue peer mentoring through the final assessment.', author: 'Program coordinator', date: 'Nov 27, 2026', tone: 'positive' },
  { subject: 'Course progress', className: 'Information Systems · Year 1', remark: 'Additional support sessions are recommended ahead of the database fundamentals assessment.', author: 'Academic advisor', date: 'Nov 25, 2026', tone: 'follow-up' },
  { subject: 'Curriculum delivery', className: 'Computer Science · Year 1', remark: 'Core module milestones are on schedule. Practical lab completion is tracking to the term plan.', author: 'Department review', date: 'Nov 22, 2026', tone: 'positive' },
]

export default function HodAcademicNotes() {
  return (
    <section className={`pulse-overview dashboard-feature-view ${styles.notes}`} aria-labelledby="hod-academic-notes-title">
      <header className="pulse-overview-heading">
        <div>
          <p className="pulse-kicker"><span className="pulse-kicker-dot" /> DEPARTMENT LEADERSHIP</p>
          <h1 id="hod-academic-notes-title">Academic Notes</h1>
          <p className="pulse-intro">Department notices and academic remarks for timely coordination and student support.</p>
        </div>
        <span className="attendance-date">Updated Nov 28, 2026</span>
      </header>

      <div className="pulse-demo-note" role="note"><span className="pulse-demo-badge">Sample data</span> Illustrative notices and remarks. Confirm dates and academic records with your institution.</div>

      <section className={`pulse-panel ${styles.panel}`} aria-labelledby="department-notices-title">
        <div className="pulse-section-heading">
          <div><p className="pulse-kicker">DEPARTMENT UPDATES</p><h2 id="department-notices-title">Department notices</h2><p>Announcements and important academic dates for department teams.</p></div>
          <span className={styles.count}>3 notices</span>
        </div>
        <div className={styles.noticeList}>
          {departmentNotices.map((notice) => <article className={styles.notice} key={notice.title}>
            <span className={styles.noticeIcon}><Megaphone aria-hidden="true" /></span>
            <div className={styles.noticeContent}>
              <div className={styles.noticeMeta}><span>{notice.category}</span><time>{notice.date}</time></div>
              <h3>{notice.title}</h3>
              <p>{notice.body}</p>
            </div>
            <span className={`${styles.priority} ${notice.priority === 'Action required' ? styles.urgent : ''}`}>{notice.priority}</span>
          </article>)}
        </div>
      </section>

      <section className={`pulse-panel ${styles.panel}`} aria-labelledby="academic-remarks-title">
        <div className="pulse-section-heading">
          <div><p className="pulse-kicker">ACADEMIC OBSERVATIONS</p><h2 id="academic-remarks-title">Academic remarks</h2><p>Recent class and program observations for department follow-up.</p></div>
          <span className={styles.count}>3 remarks</span>
        </div>
        <div className={styles.remarkList}>
          {academicRemarks.map((remark) => <article className={styles.remark} key={`${remark.subject}-${remark.className}`}>
            <span className={`${styles.remarkIcon} ${remark.tone === 'follow-up' ? styles.remarkIconFollowUp : ''}`}>
              {remark.tone === 'follow-up' ? <CircleAlert aria-hidden="true" /> : <MessageSquareText aria-hidden="true" />}
            </span>
            <div className={styles.remarkContent}>
              <div className={styles.remarkHeading}><div><h3>{remark.subject}</h3><span>{remark.className}</span></div><time><CalendarDays aria-hidden="true" />{remark.date}</time></div>
              <p>{remark.remark}</p>
              <small>{remark.author}</small>
            </div>
          </article>)}
        </div>
      </section>
    </section>
  )
}
