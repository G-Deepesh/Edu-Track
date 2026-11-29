'use client'

import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from 'recharts'
import { FileDown } from 'lucide-react'
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from '@/components/ui/chart'
import styles from './hod-reports.module.css'

const semesterSummary = [
  { semester: 'Sem 1', attendance: 88, passRate: 84 },
  { semester: 'Sem 2', attendance: 90, passRate: 87 },
  { semester: 'Sem 3', attendance: 92, passRate: 89 },
  { semester: 'Sem 4', attendance: 94, passRate: 91 },
]

const classReports = [
  { className: 'Computer Science · Year 1', students: 86, attendance: 91, passRate: 88, status: 'On track' },
  { className: 'Computer Science · Year 2', students: 74, attendance: 94, passRate: 92, status: 'On track' },
  { className: 'Information Systems · Year 1', students: 68, attendance: 87, passRate: 82, status: 'Review' },
  { className: 'Information Systems · Year 2', students: 59, attendance: 90, passRate: 86, status: 'On track' },
]

const semesterReports = [
  { semester: 'Semester 1', academicYear: '2024–25', enrollment: 278, passRate: 84, averageGpa: '3.1' },
  { semester: 'Semester 2', academicYear: '2024–25', enrollment: 287, passRate: 87, averageGpa: '3.2' },
  { semester: 'Semester 1', academicYear: '2025–26', enrollment: 296, passRate: 89, averageGpa: '3.3' },
  { semester: 'Semester 2', academicYear: '2025–26', enrollment: 305, passRate: 91, averageGpa: '3.4' },
]

const chartConfig = {
  attendance: { label: 'Attendance', color: 'var(--chart-1)' },
  passRate: { label: 'Pass rate', color: 'var(--chart-3)' },
} satisfies ChartConfig

export default function HodReports() {
  function downloadDepartmentReport() {
    const rows: (string | number)[][] = [
      ['Department performance report'],
      ['Generated', new Date().toLocaleString()],
      [],
      ['Department summary'],
      ['Metric', 'Value', 'Notes'],
      ['Active students', 1248, 'Across 4 programs'],
      ['Average attendance', '92%', 'Up 4 points year over year'],
      ['Pass rate', '89%', 'Across completed courses'],
      ['Faculty reporting', '96%', 'Reports submitted this term'],
      [],
      ['Class comparison'],
      ['Class', 'Students', 'Attendance', 'Pass rate', 'Status'],
      ...classReports.map((row) => [row.className, row.students, `${row.attendance}%`, `${row.passRate}%`, row.status]),
      [],
      ['Semester outcomes'],
      ['Semester', 'Academic year', 'Enrollment', 'Pass rate', 'Average GPA'],
      ...semesterReports.map((row) => [row.semester, row.academicYear, row.enrollment, `${row.passRate}%`, row.averageGpa]),
    ]
    const csv = rows.map((row) => row.map((value) => `"${String(value).replaceAll('"', '""')}"`).join(',')).join(String.fromCharCode(13, 10))
    const file = new Blob([String.fromCharCode(0xfeff), csv], { type: 'text/csv;charset=utf-8' })
    const downloadUrl = URL.createObjectURL(file)
    const link = document.createElement('a')
    link.href = downloadUrl
    link.download = `department-report-${new Date().toISOString().slice(0, 10)}.csv`
    document.body.appendChild(link)
    link.click()
    link.remove()
    window.setTimeout(() => URL.revokeObjectURL(downloadUrl), 1000)
  }

  return (
    <section className={`pulse-overview dashboard-feature-view attendance-dashboard-view ${styles.reports}`} aria-labelledby="hod-reports-title">
      <header className="pulse-overview-heading">
        <div>
          <p className="pulse-kicker"><span className="pulse-kicker-dot" /> DEPARTMENT LEADERSHIP</p>
          <h1 id="hod-reports-title">Reports</h1>
          <p className="pulse-intro">Review department performance, compare classes, and track outcomes across semesters.</p>
        </div>
        <span className="attendance-date">Academic year 2025–26</span>
      </header>

      <div className="pulse-demo-note" role="note"><span className="pulse-demo-badge">Sample data</span> Illustrative academic summaries. Confirm figures with official institutional records.</div>

      <section className={`pulse-panel ${styles.panel}`} aria-labelledby="department-report-title">
        <div className="pulse-section-heading">
          <div><p className="pulse-kicker">DEPARTMENT OVERVIEW</p><h2 id="department-report-title">Department report</h2><p>Term performance summary across the department.</p></div>
          <div className={styles.reportActions}><span className="attendance-date">Current academic year</span><button type="button" className={styles.downloadButton} onClick={downloadDepartmentReport}><FileDown aria-hidden="true" />Download report</button></div>
        </div>
        <div className={styles.departmentMetrics}>
          <article><span>Active students</span><strong>1,248</strong><small>Across 4 programs</small></article>
          <article><span>Average attendance</span><strong>92%</strong><small>Up 4 points year over year</small></article>
          <article><span>Pass rate</span><strong>89%</strong><small>Across completed courses</small></article>
          <article><span>Faculty reporting</span><strong>96%</strong><small>Reports submitted this term</small></article>
        </div>
      </section>

      <section className={`pulse-panel ${styles.panel}`} aria-labelledby="class-report-title">
        <div className="pulse-section-heading">
          <div><p className="pulse-kicker">CLASS COMPARISON</p><h2 id="class-report-title">Class report</h2><p>Compare enrollment, attendance, and pass rates across classes.</p></div>
          <span className="attendance-date">4 classes</span>
        </div>
        <div className="class-roster-table-wrap">
          <table className="class-roster-table">
            <caption className="sr-only">Illustrative class report by enrollment, attendance, and pass rate</caption>
            <thead><tr><th scope="col">Class</th><th scope="col">Students</th><th scope="col">Attendance</th><th scope="col">Pass rate</th><th scope="col">Status</th></tr></thead>
            <tbody>{classReports.map((row) => <tr key={row.className}>
              <td><strong>{row.className}</strong></td><td>{row.students}</td><td>{row.attendance}%</td><td>{row.passRate}%</td>
              <td><span className={`class-roster-status ${row.status === 'Review' ? 'needs-follow-up' : ''}`}>{row.status}</span></td>
            </tr>)}</tbody>
          </table>
        </div>
      </section>

      <section className={`pulse-panel ${styles.panel}`} aria-labelledby="semester-report-title">
        <div className="pulse-section-heading">
          <div><p className="pulse-kicker">LONGITUDINAL PERFORMANCE</p><h2 id="semester-report-title">Semester report</h2><p>Track department attendance and pass-rate progression over recent semesters.</p></div>
          <span className="attendance-date">4 semesters</span>
        </div>
        <ChartContainer config={chartConfig} className={styles.chart}>
          <BarChart data={semesterSummary} accessibilityLayer margin={{ top: 10, right: 12, left: -18, bottom: 0 }}>
            <CartesianGrid vertical={false} strokeDasharray="3 5" />
            <XAxis dataKey="semester" axisLine={false} tickLine={false} />
            <YAxis domain={[0, 100]} axisLine={false} tickLine={false} tickFormatter={(value: number) => `${value}%`} />
            <ChartTooltip cursor={false} content={<ChartTooltipContent formatter={(value) => `${value}%`} />} />
            <Bar dataKey="attendance" fill="var(--color-attendance)" radius={[5, 5, 0, 0]} />
            <Bar dataKey="passRate" fill="var(--color-passRate)" radius={[5, 5, 0, 0]} />
          </BarChart>
        </ChartContainer>
        <div className="class-roster-table-wrap">
          <table className="class-roster-table">
            <caption className="sr-only">Illustrative semester outcomes by academic year</caption>
            <thead><tr><th scope="col">Semester</th><th scope="col">Academic year</th><th scope="col">Enrollment</th><th scope="col">Pass rate</th><th scope="col">Average GPA</th></tr></thead>
            <tbody>{semesterReports.map((row) => <tr key={`${row.academicYear}-${row.semester}`}>
              <td><strong>{row.semester}</strong></td><td>{row.academicYear}</td><td>{row.enrollment}</td><td>{row.passRate}%</td><td>{row.averageGpa}</td>
            </tr>)}</tbody>
          </table>
        </div>
      </section>
    </section>
  )
}
