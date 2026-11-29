'use client'

import useSWR from 'swr'
import { CalendarCheck2, ShieldCheck } from 'lucide-react'
import { getMyAttendanceHistory } from '@/app/actions/erp'

export default function StudentAttendanceRecords() {
  const { data: records = [], error, isLoading } = useSWR('my-erp-attendance', getMyAttendanceHistory)
  const present = records.filter((record) => record.status === 'present' || record.status === 'late').length
  const percentage = records.length ? Math.round((present / records.length) * 100) : 0

  return <section className="pulse-overview student-dashboard-view attendance-dashboard-view" aria-labelledby="my-live-attendance-title">
    <header className="pulse-overview-heading"><div><p className="pulse-kicker"><span className="pulse-kicker-dot" />ATTENDANCE OVERVIEW</p><h1 id="my-live-attendance-title">My attendance</h1><p className="pulse-intro">Official class attendance recorded by your faculty and class teachers.</p></div><span className="attendance-date"><ShieldCheck aria-hidden="true" /> Read only</span></header>
    <div className="student-attendance-readonly" role="note"><ShieldCheck aria-hidden="true" /><p><strong>Student records are view-only</strong><span>Contact an instructor if an attendance record needs correction.</span></p></div>
    {error && <p className="student-attendance-sample-note" role="alert">Attendance could not be loaded. Refresh the page to try again.</p>}
    {isLoading ? <p className="student-attendance-sample-note" role="status">Loading your attendance records…</p> : <>
      <div className="student-summary-grid"><article className="student-summary-card"><span>Recorded sessions</span><strong>{records.length}</strong><small>Across your enrolled classes</small></article><article className="student-summary-card"><span>Present or late</span><strong>{present}</strong><small>Of {records.length} recorded sessions</small></article><article className="student-summary-card"><span>Attendance rate</span><strong>{percentage}%</strong><small>Based on saved records</small></article></div>
      <section className="student-panel" aria-labelledby="student-live-records-title"><div className="student-section-heading"><div><p>OFFICIAL RECORDS</p><h2 id="student-live-records-title">Attendance history</h2></div><CalendarCheck2 aria-hidden="true" /></div>
        {records.length ? <div className="student-attendance-table-wrap"><table className="student-attendance-table"><caption className="sr-only">Saved attendance by class, subject, date, and status</caption><thead><tr><th scope="col">Date</th><th scope="col">Class &amp; subject</th><th scope="col">Status</th><th scope="col">Note</th></tr></thead><tbody>{records.map((record) => <tr key={record.id}><td>{new Date(`${record.date}T00:00:00`).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })}</td><td><strong>{record.subject}</strong><small>{record.className}</small></td><td><span className={`student-attendance-status ${record.status}`}>{record.status}</span></td><td>{record.note || '—'}</td></tr>)}</tbody></table></div> : <div className="student-attendance-readonly"><CalendarCheck2 aria-hidden="true" /><p><strong>No attendance records yet</strong><span>New records appear here after an instructor submits a class session.</span></p></div>}
      </section>
    </>}
  </section>
}
