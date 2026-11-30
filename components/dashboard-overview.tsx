'use client'

import {
  Activity, AlertTriangle, ArrowRight, Bell, BookOpen, CalendarDays,
  CheckCircle2, Clock3, GraduationCap, Heart, Hospital, MapPin, UsersRound,
  BarChart3, ClipboardCheck, TrendingUp,
} from 'lucide-react'
import {
  Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer,
  Tooltip, XAxis, YAxis, ReferenceLine,
} from 'recharts'

type Profile = 'donor' | 'hospital' | 'bloodBank' | 'hod'
type CopyTone = 'friendly' | 'modern' | 'professional'
type OverviewCopy = { eyebrow: string; title: string; detail: string }

const overviewCopy: Record<Profile, Record<CopyTone, OverviewCopy>> = {
  donor: {
    friendly: { eyebrow: 'YOUR STUDENT DASHBOARD', title: 'Welcome, {name}', detail: 'A clear view of your classes, attendance, and academic progress.' },
    modern: { eyebrow: 'STUDENT OVERVIEW', title: 'Your learning, at a glance', detail: 'Classes, attendance, and progress in one place.' },
    professional: { eyebrow: 'STUDENT ACADEMIC SUMMARY', title: 'Academic overview', detail: 'Review your course schedule, attendance, and academic progress.' },
  },
  hospital: {
    friendly: { eyebrow: 'FACULTY OVERVIEW', title: 'Your teaching day, in focus', detail: 'Welcome, {name}. Your classes, schedule, and attendance at a glance.' },
    modern: { eyebrow: 'FACULTY OVERVIEW', title: 'Teaching, at a glance', detail: 'Classes, schedule, and attendance in one place.' },
    professional: { eyebrow: 'FACULTY SUMMARY', title: 'Teaching overview', detail: 'Review your assigned classes, schedule, and attendance.' },
  },
  bloodBank: {
    friendly: { eyebrow: 'CLASS TEACHER OVERVIEW', title: 'Welcome, {name}', detail: 'Your classroom at a glance—attendance, student support, and the next steps for your class.' },
    modern: { eyebrow: 'CLASS TEACHER OVERVIEW', title: 'Your class, in focus', detail: 'Attendance, student progress, and follow-ups.' },
    professional: { eyebrow: 'CLASS TEACHER SUMMARY', title: 'Class performance overview', detail: 'Review class attendance, student support, and follow-up priorities.' },
  },
  hod: {
    friendly: { eyebrow: 'HEAD OF DEPARTMENT', title: 'Department overview', detail: 'Good morning, {name}. Here’s a clear view of department strength, attendance, and the students who need attention.' },
    modern: { eyebrow: 'DEPARTMENT OVERVIEW', title: 'Department, at a glance', detail: 'Attendance, program strength, and priorities across your department.' },
    professional: { eyebrow: 'DEPARTMENT SUMMARY', title: 'Department performance', detail: 'Review department enrollment, attendance, and priority follow-up indicators.' },
  },
}

function getOverviewCopy(profile: Profile, name: string, tone: CopyTone) {
  const copy = overviewCopy[profile][tone]
  return { ...copy, title: copy.title.replaceAll('{name}', name.split(' ')[0]), detail: copy.detail.replaceAll('{name}', name.split(' ')[0]) }
}

export default function DashboardOverview({ profile, name, onNavigate, copyTone }: { profile: Profile; name: string; onNavigate: (section: string) => void; copyTone: CopyTone }) {
  if (profile === 'donor') return <DonorOverview name={name} onNavigate={onNavigate} copyTone={copyTone} />
  if (profile === 'hospital') return <HospitalOverview name={name} onNavigate={onNavigate} copyTone={copyTone} />
  if (profile === 'bloodBank') return <BloodBankOverview name={name} onNavigate={onNavigate} copyTone={copyTone} />
  return <HodOverview name={name} onNavigate={onNavigate} copyTone={copyTone} />
}

function OverviewHeader({ eyebrow, title, detail, icon: Icon }: { eyebrow: string; title: string; detail: string; icon: typeof Heart }) {
  return <header className="dash-overview-header"><div><p className="dash-eyebrow"><span />{eyebrow}</p><h1>{title}</h1><p>{detail}</p></div><span className="dash-header-icon"><Icon aria-hidden="true" /></span></header>
}

function Metric({ label, value, detail, icon: Icon, tone = '' }: { label: string; value: string; detail: string; icon: typeof Heart; tone?: string }) {
  return <article className="dash-overview-metric"><span className={`dash-metric-icon ${tone}`}><Icon aria-hidden="true" /></span><div><span>{label}</span><strong>{value}</strong><small>{detail}</small></div></article>
}

const studentSubjects = [
  { name: 'Mathematics', attendance: 96 },
  { name: 'Physics', attendance: 88 },
  { name: 'Biology', attendance: 94 },
  { name: 'English', attendance: 100 },
]

const studentTodaySchedule = [
  { time: '9:00 AM', subject: 'English', location: 'Room 102', status: 'Completed', tone: 'complete' },
  { time: '10:30 AM', subject: 'Mathematics', location: 'Room 204', status: 'Up next', tone: 'next' },
  { time: '1:00 PM', subject: 'Physics', location: 'Science Lab 2', status: 'Upcoming', tone: '' },
  { time: '3:00 PM', subject: 'Biology', location: 'Room 118', status: 'Upcoming', tone: '' },
]

const studentActivity = [
  { title: 'Physics attendance is nearing the threshold', detail: 'Your current attendance is 88%. Check with your faculty advisor about the next class.', time: 'Today', icon: AlertTriangle, tone: '' },
  { title: 'Class announcement: Biology lab', detail: 'The practical session will begin in Lab 2 on Thursday, December 3.', time: 'Yesterday', icon: BookOpen, tone: 'is-class' },
  { title: 'Timetable updated for Friday', detail: 'History now starts at 11:30 AM in Room 204 on Friday, December 4.', time: 'Nov 27', icon: CalendarDays, tone: 'is-timetable' },
]

const studentAttendanceSplit = [
  { name: 'Attended', value: 46, fill: '#528b75' },
  { name: 'Missed', value: 4, fill: '#d98672' },
]

const facultyAttendanceByClass = [
  { subject: 'Math', attendance: 95 },
  { subject: 'Physics', attendance: 88 },
  { subject: 'Biology', attendance: 93 },
  { subject: 'English', attendance: 96 },
]

const facultyAttendanceSplit = [
  { name: 'Present', value: 46, fill: '#528b75' },
  { name: 'Absent', value: 4, fill: '#d98672' },
]

function StudentAttendanceOverview({ onNavigate }: { onNavigate: (section: string) => void }) {
  return <section className="dash-overview-card student-attendance-card" aria-labelledby="student-attendance-title">
    <div className="dash-section-title"><div><p className="dash-card-eyebrow">ATTENDANCE OVERVIEW</p><h2 id="student-attendance-title">You’re showing up consistently</h2><p>Semester attendance across your enrolled courses.</p></div><CalendarDays aria-hidden="true" /></div>
    <div className="student-attendance-summary"><strong>92%</strong><span>overall attendance</span></div>
    <p className="student-attendance-context">46 of 50 classes attended · 4 courses tracked</p>
    <div className="student-subject-list" aria-label="Attendance by course">
      {studentSubjects.map(({ name: subject, attendance }) => <div className="student-subject-row" key={subject}>
        <span>{subject}</span><strong className={attendance < 90 ? 'needs-attention' : ''}>{attendance}%</strong>
        <progress className={attendance < 90 ? 'needs-attention' : ''} max={100} value={attendance} aria-label={`${subject} attendance: ${attendance}%`} />
      </div>)}
    </div>
    <div className="student-attendance-alert"><AlertTriangle aria-hidden="true" /><span>Physics is at 88%. A few attended classes can bring it back above your 90% target.</span></div>
    <button className="dash-text-action" type="button" onClick={() => onNavigate('Attendance Reports')}>View attendance report <ArrowRight /></button>
  </section>
}

function StudentTodayTimetable({ onNavigate }: { onNavigate: (section: string) => void }) {
  return <section className="dash-overview-card" aria-labelledby="student-timetable-title">
    <div className="dash-section-title"><div><p className="dash-card-eyebrow">TODAY&apos;S TIMETABLE</p><h2 id="student-timetable-title">Your classes today</h2><p>Stay one step ahead of your next class.</p></div><span className="student-schedule-count">4 sessions</span></div>
    <div className="student-schedule-list">
      {studentTodaySchedule.map(({ time, subject, location, status, tone }) => <div className="student-schedule-row" key={`${time}-${subject}`}>
        <time className="student-schedule-time">{time}</time>
        <div className="student-schedule-class"><strong>{subject}</strong><small><MapPin aria-hidden="true" />{location}</small></div>
        <span className={`student-schedule-status ${tone === 'next' ? 'is-next' : ''}`}>{tone === 'complete' && <CheckCircle2 aria-hidden="true" />}{status}</span>
      </div>)}
    </div>
    <button className="dash-text-action" type="button" onClick={() => onNavigate('Timetable')}>Open full timetable <ArrowRight /></button>
  </section>
}

function StudentRecentActivity({ onNavigate }: { onNavigate: (section: string) => void }) {
  return <section className="dash-overview-card student-activity-card" aria-labelledby="student-activity-title">
    <div className="dash-section-title"><div><p className="dash-card-eyebrow">RECENT ACTIVITY</p><h2 id="student-activity-title">A few things to know</h2><p>Recent class, attendance, and timetable updates.</p></div><Bell aria-hidden="true" /></div>
    <div className="student-activity-list">
      {studentActivity.map(({ title, detail, time, icon: Icon, tone }) => <article className="student-activity-item" key={title}>
        <span className={`student-activity-icon ${tone}`}><Icon aria-hidden="true" /></span>
        <div className="student-activity-copy"><strong>{title}</strong><span>{detail}</span><time>{time}</time></div>
      </article>)}
    </div>
    <button className="dash-text-action" type="button" onClick={() => onNavigate('Shortage Alerts & Notifications')}>View all updates <ArrowRight /></button>
  </section>
}

function ProfileAttendanceCharts({ profile }: { profile: 'donor' | 'hospital' }) {
  if (profile === 'donor') {
    return <div className="profile-visualization-grid" aria-label="Student attendance visualizations">
      <section className="dash-overview-card profile-chart-card" aria-labelledby="student-subject-chart-title">
        <div className="dash-section-title"><div><p className="dash-card-eyebrow">COURSE COMPARISON</p><h2 id="student-subject-chart-title">Attendance by subject</h2><p>Semester attendance across your enrolled courses.</p></div><BarChart3 aria-hidden="true" /></div>
        <div className="profile-chart-plot" role="img" aria-label="Attendance by subject: Mathematics 96 percent, Physics 88 percent, Biology 94 percent, and English 100 percent.">
          <ResponsiveContainer width="100%" height="100%"><BarChart data={studentSubjects} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
            <CartesianGrid vertical={false} stroke="rgba(96,76,43,.1)" strokeDasharray="4 4" />
            <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#887653', fontSize: 10 }} />
            <YAxis domain={[0, 100]} ticks={[0, 25, 50, 75, 100]} axisLine={false} tickLine={false} tick={{ fill: '#887653', fontSize: 9 }} tickFormatter={(value) => `${value}%`} />
            <Tooltip formatter={(value) => [`${value}%`, 'Attendance']} />
            <Bar dataKey="attendance" name="Attendance" fill="#73967c" radius={[6, 6, 0, 0]} maxBarSize={34} />
          </BarChart></ResponsiveContainer>
        </div>
      </section>
      <section className="dash-overview-card profile-chart-card" aria-labelledby="student-semester-chart-title">
        <div className="dash-section-title"><div><p className="dash-card-eyebrow">SEMESTER SNAPSHOT</p><h2 id="student-semester-chart-title">Classes attended</h2><p>46 of 50 scheduled classes this semester.</p></div><CalendarDays aria-hidden="true" /></div>
        <div className="profile-chart-donut" role="img" aria-label="46 of 50 classes attended, 92 percent overall.">
          <ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={studentAttendanceSplit} dataKey="value" nameKey="name" innerRadius="68%" outerRadius="88%" paddingAngle={3} stroke="none">{studentAttendanceSplit.map((item) => <Cell key={item.name} fill={item.fill} />)}</Pie><Tooltip /></PieChart></ResponsiveContainer>
          <div className="profile-chart-center"><strong>92%</strong><span>attended</span></div>
        </div>
        <div className="profile-chart-legend"><span><i className="is-present" />Attended <strong>46</strong></span><span><i className="is-absent" />Missed <strong>4</strong></span></div>
      </section>
    </div>
  }

  return <div className="profile-visualization-grid" aria-label="Faculty attendance visualizations">
    <section className="dash-overview-card profile-chart-card" aria-labelledby="faculty-class-chart-title">
      <div className="dash-section-title"><div><p className="dash-card-eyebrow">CLASS COMPARISON · SAMPLE</p><h2 id="faculty-class-chart-title">Attendance by class</h2><p>Current attendance rate across assigned classes.</p></div><BarChart3 aria-hidden="true" /></div>
      <div className="profile-chart-plot" role="img" aria-label="Attendance by class: Mathematics 95 percent, Physics 88 percent, Biology 93 percent, and English 96 percent.">
        <ResponsiveContainer width="100%" height="100%"><BarChart data={facultyAttendanceByClass} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke="rgba(96,76,43,.1)" strokeDasharray="4 4" />
          <XAxis dataKey="subject" axisLine={false} tickLine={false} tick={{ fill: '#887653', fontSize: 10 }} />
          <YAxis domain={[0, 100]} ticks={[0, 25, 50, 75, 100]} axisLine={false} tickLine={false} tick={{ fill: '#887653', fontSize: 9 }} tickFormatter={(value) => `${value}%`} />
          <Tooltip formatter={(value) => [`${value}%`, 'Attendance']} />
          <Bar dataKey="attendance" name="Attendance" fill="#73967c" radius={[6, 6, 0, 0]} maxBarSize={34} />
        </BarChart></ResponsiveContainer>
      </div>
    </section>
    <section className="dash-overview-card profile-chart-card" aria-labelledby="faculty-today-chart-title">
      <div className="dash-section-title"><div><p className="dash-card-eyebrow">TODAY&apos;S SNAPSHOT · SAMPLE</p><h2 id="faculty-today-chart-title">Attendance split</h2><p>Roll call across today&apos;s assigned classes.</p></div><CheckCircle2 aria-hidden="true" /></div>
      <div className="profile-chart-donut" role="img" aria-label="46 students present and 4 absent, 92 percent attendance today.">
        <ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={facultyAttendanceSplit} dataKey="value" nameKey="name" innerRadius="68%" outerRadius="88%" paddingAngle={3} stroke="none">{facultyAttendanceSplit.map((item) => <Cell key={item.name} fill={item.fill} />)}</Pie><Tooltip /></PieChart></ResponsiveContainer>
        <div className="profile-chart-center"><strong>92%</strong><span>present today</span></div>
      </div>
      <div className="profile-chart-legend"><span><i className="is-present" />Present <strong>46</strong></span><span><i className="is-absent" />Absent <strong>4</strong></span></div>
    </section>
  </div>
}

function DonorOverview({ name, onNavigate, copyTone }: { name: string; onNavigate: (section: string) => void; copyTone: CopyTone }){
  return <section className="dash-overview donor-overview" aria-label="Student dashboard overview">
    <OverviewHeader {...getOverviewCopy('donor', name, copyTone)} icon={BookOpen} />
    <div className="dash-sample-note">Illustrative student data <span>•</span> Confirm attendance and academic records with your institution.</div>
    <div className="student-overview-grid">
      <StudentAttendanceOverview onNavigate={onNavigate} />
      <StudentTodayTimetable onNavigate={onNavigate} />
      <StudentRecentActivity onNavigate={onNavigate} />
    </div>
    <ProfileAttendanceCharts profile="donor" />
    <section className="dash-overview-card dash-alerts-card"><div className="dash-section-title"><div><p className="dash-card-eyebrow">QUICK ACCESS</p><h2>Your learning workspace</h2><p>Jump straight to the tools you use most.</p></div><GraduationCap aria-hidden="true" /></div><div className="student-quick-links">
      <button className="dash-text-action" type="button" onClick={() => onNavigate('My Profile')}>Update my profile <ArrowRight /></button>
      <button className="dash-text-action" type="button" onClick={() => onNavigate('Attendance Reports')}>Attendance reports <ArrowRight /></button>
      <button className="dash-text-action" type="button" onClick={() => onNavigate('Academic Notes')}>Academic notes <ArrowRight /></button>
      <button className="dash-text-action" type="button" onClick={() => onNavigate('My Attendance')}>My attendance <ArrowRight /></button>
    </div></section>
  </section>
}

function HospitalOverview({ name, onNavigate, copyTone }: { name: string; onNavigate: (section: string) => void; copyTone: CopyTone }){
  const classes = [
    { subject: 'Mathematics', group: 'Grade 10 · Section A', room: 'Room 204' },
    { subject: 'Physics', group: 'Grade 11 · Section B', room: 'Science Lab 2' },
    { subject: 'Biology', group: 'Grade 9 · Section C', room: 'Room 118' },
    { subject: 'English', group: 'Grade 8 · Section A', room: 'Room 102' },
  ]
  const schedule = [
    { time: '10:30 AM', subject: 'Mathematics', group: 'Grade 10 · Section A', room: 'Room 204', status: 'Next up', tone: 'next' },
    { time: '1:00 PM', subject: 'Physics', group: 'Grade 11 · Section B', room: 'Science Lab 2', status: 'Upcoming', tone: '' },
    { time: '3:00 PM', subject: 'Biology', group: 'Grade 9 · Section C', room: 'Room 118', status: 'Upcoming', tone: '' },
  ]

  return <section className="dash-overview hospital-overview" aria-label="Faculty dashboard overview">
    <OverviewHeader {...getOverviewCopy('hospital', name, copyTone)} icon={Hospital} />
    <div className="dash-sample-note">Today&apos;s faculty snapshot <span>•</span> Figures and class details are illustrative sample data.</div>
    <div className="dash-metric-grid faculty-metric-grid">
      <Metric label="Assigned classes" value="4" detail="Across your teaching roster" icon={BookOpen} />
      <Metric label="Sessions today" value="3" detail="Your next class is at 10:30 AM" icon={CalendarDays} />
      <Metric label="Attendance today" value="92%" detail="46 of 50 students present" icon={CheckCircle2} tone="green" />
      <Metric label="Follow-ups" value="6" detail="Students below attendance target" icon={AlertTriangle} tone="red" />
    </div>
    <div className="faculty-overview-grid">
      <section className="dash-overview-card faculty-classes-card" aria-labelledby="faculty-classes-title">
        <div className="dash-section-title"><div><p className="dash-card-eyebrow">YOUR TEACHING ROSTER</p><h2 id="faculty-classes-title">Assigned classes</h2><p>Classes and rooms you teach this term.</p></div><BookOpen aria-hidden="true" /></div>
        <div className="faculty-class-list">
          {classes.map(({ subject, group, room }) => <article className="faculty-class-row" key={subject}>
            <span className="faculty-class-icon"><BookOpen aria-hidden="true" /></span>
            <span className="faculty-class-copy"><strong>{subject}</strong><small>{group}</small></span>
            <span className="faculty-class-room">{room}</span>
          </article>)}
        </div>
        <button type="button" className="dash-text-action" onClick={() => onNavigate('My Classes')}>View all classes <ArrowRight aria-hidden="true" /></button>
      </section>
      <section className="dash-overview-card faculty-schedule-card" aria-labelledby="faculty-schedule-title">
        <div className="dash-section-title"><div><p className="dash-card-eyebrow">TODAY&apos;S SCHEDULE</p><h2 id="faculty-schedule-title">Your sessions</h2><p>Three classes planned for today.</p></div><span className="faculty-session-count">3 sessions</span></div>
        <div className="faculty-schedule-list">
          {schedule.map(({ time, subject, group, room, status, tone }) => <article className="faculty-schedule-row" key={`${time}-${subject}`}>
            <time>{time}</time>
            <span className="faculty-schedule-copy"><strong>{subject}</strong><small>{group} · {room}</small></span>
            <span className={`faculty-schedule-status ${tone === 'next' ? 'is-next' : ''}`}>{status}</span>
          </article>)}
        </div>
        <button type="button" className="dash-text-action" onClick={() => onNavigate('Timetable')}>Open full timetable <ArrowRight aria-hidden="true" /></button>
      </section>
      <section className="dash-overview-card faculty-attendance-card" aria-labelledby="faculty-attendance-title">
        <div className="dash-section-title"><div><p className="dash-card-eyebrow">ATTENDANCE SUMMARY</p><h2 id="faculty-attendance-title">A strong start today</h2><p>Daily attendance across your assigned classes.</p></div><CalendarDays aria-hidden="true" /></div>
        <div className="faculty-attendance-overview">
          <div className="faculty-attendance-score"><strong>92%</strong><span>present today</span></div>
          <div className="faculty-attendance-detail"><progress className="faculty-attendance-progress" max={100} value={92} aria-label="Today's attendance: 92 percent">92%</progress><div className="faculty-attendance-stats"><span><strong>46</strong> present</span><span><strong>4</strong> absent</span><span><strong>6</strong> need follow-up</span></div></div>
          <button type="button" className="dash-text-action" onClick={() => onNavigate('Attendance Records')}>Review attendance <ArrowRight aria-hidden="true" /></button>
        </div>
      </section>
      <ProfileAttendanceCharts profile="hospital" />
      <section className="dash-overview-card faculty-quick-links" aria-label="Faculty quick links">
        <p className="dash-card-eyebrow">QUICK ACCESS</p>
        <button type="button" className="dash-text-action" onClick={() => onNavigate('Academic Notes')}>Academic notes <ArrowRight aria-hidden="true" /></button>
        <button type="button" className="dash-text-action" onClick={() => onNavigate('Notifications')}>Faculty updates <ArrowRight aria-hidden="true" /></button>
      </section>
    </div>
  </section>
}

function BloodBankOverview({ name, onNavigate, copyTone }: { name: string; onNavigate: (section: string) => void; copyTone: CopyTone }){
  const attendanceWeek = [
    { day: 'Mon', present: 29, absent: 3 },
    { day: 'Tue', present: 30, absent: 2 },
    { day: 'Wed', present: 27, absent: 5 },
    { day: 'Thu', present: 31, absent: 1 },
    { day: 'Fri', present: 28, absent: 4 },
  ]
  const attendanceToday = [{ name: 'Present', value: 28 }, { name: 'Absent', value: 4 }]
  const attendanceColors = ['#528b75', '#d98672']
  const shortageStudents = [
    { initials: 'AM', name: 'Aarav Mehta', detail: 'Grade 10 · Section A', rate: '72%' },
    { initials: 'SK', name: 'Sara Khan', detail: 'Grade 10 · Section A', rate: '78%' },
    { initials: 'RV', name: 'Rohan Verma', detail: 'Grade 10 · Section A', rate: '81%' },
  ]

  return <section className="dash-overview bloodbank-overview" aria-label="Class teacher dashboard overview">
    <OverviewHeader {...getOverviewCopy('bloodBank', name, copyTone)} icon={BookOpen} />
    <div className="dash-sample-note">Class 10 · Section A <span>•</span> Illustrative sample figures for the current school week.</div>
    <div className="dash-metric-grid bloodbank-metric-grid">
      <Metric label="Class strength" value="32 students" detail="Assigned class roster" icon={UsersRound} />
      <Metric label="Present today" value="28 / 32" detail="4 students absent" icon={CheckCircle2} tone="green" />
      <Metric label="Attendance rate" value="88%" detail="Across today’s roll call" icon={CalendarDays} />
      <Metric label="Shortage count" value="5 students" detail="Below the 85% threshold" icon={AlertTriangle} tone="red" />
    </div>
    <div className="bloodbank-overview-grid">
      <section className="dash-overview-card class-attendance-trend" aria-labelledby="class-attendance-trend-title">
        <div className="dash-section-title"><div><p className="dash-card-eyebrow">WEEKLY ATTENDANCE</p><h2 id="class-attendance-trend-title">A steady week so far</h2><p>Students present in class each day.</p></div><CalendarDays aria-hidden="true" /></div>
        <div className="class-overview-chart" role="img" aria-label="Weekly attendance: Monday 29 present, Tuesday 30, Wednesday 27, Thursday 31, Friday 28">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={attendanceWeek} margin={{ top: 12, right: 8, left: -22, bottom: 0 }} barGap={5}>
              <CartesianGrid vertical={false} stroke="rgba(96,76,43,.12)" strokeDasharray="4 4" />
              <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fill: '#887653', fontSize: 11 }} />
              <YAxis domain={[0, 32]} ticks={[0, 8, 16, 24, 32]} axisLine={false} tickLine={false} tick={{ fill: '#887653', fontSize: 10 }} />
              <Tooltip cursor={{ fill: 'rgba(82,139,117,.08)' }} contentStyle={{ borderRadius: 12, border: '1px solid rgba(96,76,43,.12)', background: '#fffdf5', fontSize: 12 }} />
              <Bar dataKey="present" name="Present" fill="#528b75" radius={[6, 6, 0, 0]} maxBarSize={32} />
              <Bar dataKey="absent" name="Absent" fill="#d98672" radius={[6, 6, 0, 0]} maxBarSize={32} />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div className="class-chart-legend"><span><i className="is-present" />Present</span><span><i className="is-absent" />Absent</span><small>Class size: 32</small></div>
        <button type="button" className="dash-text-action" onClick={() => onNavigate('Attendance Monitoring')}>Open attendance monitoring <ArrowRight aria-hidden="true" /></button>
      </section>
      <section className="dash-overview-card class-attendance-today" aria-labelledby="class-today-title">
        <div className="dash-section-title"><div><p className="dash-card-eyebrow">TODAY&apos;S SNAPSHOT</p><h2 id="class-today-title">Attendance split</h2><p>Roll call for Class 10 · Section A.</p></div><CheckCircle2 aria-hidden="true" /></div>
        <div className="class-attendance-donut" role="img" aria-label="28 students present and 4 absent out of 32">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart><Pie data={attendanceToday} dataKey="value" nameKey="name" innerRadius="68%" outerRadius="88%" paddingAngle={3} stroke="none">{attendanceToday.map((entry, index) => <Cell key={entry.name} fill={attendanceColors[index]} />)}</Pie><Tooltip contentStyle={{ borderRadius: 12, border: '1px solid rgba(96,76,43,.12)', background: '#fffdf5', fontSize: 12 }} /></PieChart>
          </ResponsiveContainer>
          <div className="class-donut-center"><strong>88%</strong><span>present today</span></div>
        </div>
        <div className="class-attendance-key"><span><i className="is-present" />Present <strong>28</strong></span><span><i className="is-absent" />Absent <strong>4</strong></span></div>
        <button type="button" className="dash-text-action" onClick={() => onNavigate('Attendance Monitoring')}>Review attendance records <ArrowRight aria-hidden="true" /></button>
      </section>
      <section className="dash-overview-card class-shortage-card" aria-labelledby="class-shortage-title">
        <div className="dash-section-title"><div><p className="dash-card-eyebrow">NEEDS FOLLOW-UP</p><h2 id="class-shortage-title">Attendance shortage</h2><p>5 students are below the 85% attendance target.</p></div><span className="class-shortage-pill">5 to review</span></div>
        <div className="class-shortage-list">{shortageStudents.map((student) => <article className="class-shortage-student" key={student.initials}><span className="class-student-avatar">{student.initials}</span><span className="class-shortage-student-copy"><strong>{student.name}</strong><small>{student.detail}</small></span><strong className="class-shortage-rate">{student.rate}</strong></article>)}</div>
        <button type="button" className="dash-text-action" onClick={() => onNavigate('Attendance Shortage')}>View all shortage cases <ArrowRight aria-hidden="true" /></button>
      </section>
      <section className="dash-overview-card class-quick-actions" aria-labelledby="class-quick-actions-title">
        <div className="dash-section-title"><div><p className="dash-card-eyebrow">CLASSROOM TOOLS</p><h2 id="class-quick-actions-title">Keep the class moving</h2><p>Pick up where you left off.</p></div><GraduationCap aria-hidden="true" /></div>
        <div className="class-quick-action-links">
          <button type="button" className="dash-text-action" onClick={() => onNavigate('My Class')}>Open class roster <ArrowRight aria-hidden="true" /></button>
          <button type="button" className="dash-text-action" onClick={() => onNavigate('Attendance Monitoring')}>Take attendance <ArrowRight aria-hidden="true" /></button>
          <button type="button" className="dash-text-action" onClick={() => onNavigate('Attendance Shortage')}>Review shortage cases <ArrowRight aria-hidden="true" /></button>
          <button type="button" className="dash-text-action" onClick={() => onNavigate('Reports')}>Open class reports <ArrowRight aria-hidden="true" /></button>
          <button type="button" className="dash-text-action" onClick={() => onNavigate('Academic Notes')}>Add an academic note <ArrowRight aria-hidden="true" /></button>
          <button type="button" className="dash-text-action" onClick={() => onNavigate('Timetable')}>Check class timetable <ArrowRight aria-hidden="true" /></button>
          <button type="button" className="dash-text-action" onClick={() => onNavigate('Notifications')}>Review class updates <ArrowRight aria-hidden="true" /></button>
        </div>
      </section>
    </div>
  </section>
}

function HodOverview({ name, onNavigate, copyTone }: { name: string; onNavigate: (section: string) => void; copyTone: CopyTone }){
  const attendanceTrend = [
    { week: 'Sep 02', attendance: 89.2 },
    { week: 'Sep 09', attendance: 90.1 },
    { week: 'Sep 16', attendance: 88.7 },
    { week: 'Sep 23', attendance: 91.4 },
    { week: 'Sep 30', attendance: 90.8 },
    { week: 'Oct 07', attendance: 92.1 },
    { week: 'Oct 14', attendance: 91.8 },
  ]
  const programStrength = [
    { program: 'Computer science', students: 386 },
    { program: 'Information systems', students: 302 },
    { program: 'Data science', students: 274 },
    { program: 'Cybersecurity', students: 186 },
  ]
  const shortageBreakdown = [
    { name: 'Below 75%', value: 18, fill: '#c36f5d' },
    { name: '75–84%', value: 31, fill: '#d6a264' },
    { name: '85–89%', value: 37, fill: '#6f9a83' },
  ]
  const priorityCourses = [
    { course: 'Discrete Mathematics', program: 'Computer Science · Year 1', attendance: 73, students: 12 },
    { course: 'Database Systems', program: 'Information Systems · Year 2', attendance: 78, students: 9 },
    { course: 'Applied Statistics', program: 'Data Science · Year 1', attendance: 82, students: 7 },
  ]

  return <section className="dash-overview hod-overview" aria-label="Head of department overview">
    <OverviewHeader {...getOverviewCopy('hod', name, copyTone)} icon={GraduationCap} />
    <div className="hod-dashboard-context"><span><CalendarDays aria-hidden="true" /> Fall semester · Week 7</span><span className="hod-data-note">Illustrative sample data · connect institutional records for live figures</span></div>
    <div className="dash-metric-grid hod-metric-grid">
      <Metric label="Department strength" value="1,248" detail="Students across 4 programs" icon={UsersRound} />
      <Metric label="Faculty members" value="42" detail="36 teaching · 6 support" icon={GraduationCap} tone="green" />
      <Metric label="Average attendance" value="91.8%" detail="Up 1.4% from last month" icon={CalendarDays} tone="green" />
      <Metric label="Shortage cases" value="86" detail="Below 90% attendance target" icon={AlertTriangle} tone="red" />
    </div>

    <div className="hod-dashboard-grid">
      <section className="dash-overview-card hod-attendance-chart-card" aria-labelledby="hod-attendance-trend-title">
        <div className="dash-section-title"><div><p className="dash-card-eyebrow">ATTENDANCE OVERVIEW</p><h2 id="hod-attendance-trend-title">Department attendance trend</h2><p>Weekly average across all programs · current term</p></div><span className="hod-chart-chip"><TrendingUp aria-hidden="true" /> +1.4%</span></div>
        <div className="hod-trend-chart" role="img" aria-label="Weekly attendance trend from 89.2 percent to 91.8 percent over seven weeks. The target is 90 percent.">
          <ResponsiveContainer width="100%" height="100%"><BarChart data={attendanceTrend} margin={{ top: 18, right: 10, left: -22, bottom: 0 }}>
            <CartesianGrid vertical={false} stroke="rgba(58,93,75,.12)" strokeDasharray="4 4" />
            <XAxis dataKey="week" axisLine={false} tickLine={false} tick={{ fill: '#7d857e', fontSize: 10 }} />
            <YAxis domain={[80, 100]} ticks={[80, 85, 90, 95, 100]} axisLine={false} tickLine={false} tick={{ fill: '#7d857e', fontSize: 10 }} tickFormatter={(value) => `${value}%`} />
            <Tooltip formatter={(value) => [`${value}%`, 'Attendance']} contentStyle={{ borderRadius: 12, border: '1px solid rgba(58,93,75,.14)', background: '#fffefa', fontSize: 12 }} />
            <ReferenceLine y={90} stroke="#d6a264" strokeDasharray="5 5" label={{ value: '90% target', fill: '#9b7747', fontSize: 10, position: 'insideTopRight' }} />
            <Bar dataKey="attendance" name="Attendance" fill="#528b75" radius={[7, 7, 0, 0]} maxBarSize={38} />
          </BarChart></ResponsiveContainer>
        </div>
        <button type="button" className="dash-text-action" onClick={() => onNavigate('Attendance Monitoring')}>Open attendance monitoring <ArrowRight aria-hidden="true" /></button>
      </section>

      <section className="dash-overview-card hod-strength-card" aria-labelledby="hod-strength-title">
        <div className="dash-section-title"><div><p className="dash-card-eyebrow">DEPARTMENT STRENGTH</p><h2 id="hod-strength-title">Students by program</h2><p>1,248 active students across the department.</p></div><BarChart3 aria-hidden="true" /></div>
        <div className="hod-strength-chart" role="img" aria-label="Student count by program: Computer Science 386, Information Systems 302, Data Science 274, Cybersecurity 186.">
          <ResponsiveContainer width="100%" height="100%"><BarChart data={programStrength} layout="vertical" margin={{ top: 4, right: 18, left: 4, bottom: 0 }}>
            <CartesianGrid horizontal={false} stroke="rgba(58,93,75,.1)" />
            <XAxis type="number" hide />
            <YAxis type="category" dataKey="program" width={112} axisLine={false} tickLine={false} tick={{ fill: '#616c64', fontSize: 10 }} />
            <Tooltip formatter={(value) => [`${value} students`, 'Strength']} contentStyle={{ borderRadius: 12, border: '1px solid rgba(58,93,75,.14)', background: '#fffefa', fontSize: 12 }} />
            <Bar dataKey="students" fill="#739981" radius={[0, 7, 7, 0]} maxBarSize={22} />
          </BarChart></ResponsiveContainer>
        </div>
        <button type="button" className="dash-text-action" onClick={() => onNavigate('Student Management')}>View student roster <ArrowRight aria-hidden="true" /></button>
      </section>

      <section className="dash-overview-card hod-shortage-card" aria-labelledby="hod-shortage-title">
        <div className="dash-section-title"><div><p className="dash-card-eyebrow">SHORTAGE STATISTICS</p><h2 id="hod-shortage-title">Attendance needs follow-up</h2><p>86 students are below the 90% department target.</p></div><span className="hod-shortage-total">86 <small>students</small></span></div>
        <div className="hod-shortage-content">
          <div className="hod-shortage-chart" role="img" aria-label="Attendance shortage distribution: 18 students below 75 percent, 31 between 75 and 84 percent, and 37 between 85 and 89 percent.">
            <ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={shortageBreakdown} dataKey="value" nameKey="name" innerRadius="65%" outerRadius="88%" paddingAngle={3} stroke="none">{shortageBreakdown.map((item) => <Cell key={item.name} fill={item.fill} />)}</Pie><Tooltip contentStyle={{ borderRadius: 12, border: '1px solid rgba(58,93,75,.14)', background: '#fffefa', fontSize: 12 }} /></PieChart></ResponsiveContainer>
            <div className="hod-shortage-center"><strong>6.9%</strong><span>of department</span></div>
          </div>
          <div className="hod-shortage-legend">{shortageBreakdown.map((item) => <div key={item.name}><span><i style={{ backgroundColor: item.fill }} />{item.name}</span><strong>{item.value}</strong></div>)}</div>
        </div>
        <button type="button" className="dash-text-action" onClick={() => onNavigate('Shortage Management')}>Review shortage cases <ArrowRight aria-hidden="true" /></button>
      </section>

      <section className="dash-overview-card hod-priority-card" aria-labelledby="hod-priority-title">
        <div className="dash-section-title"><div><p className="dash-card-eyebrow">PRIORITY FOLLOW-UP</p><h2 id="hod-priority-title">Courses to check in on</h2><p>Lowest attendance rates this month.</p></div><span className="hod-priority-badge"><AlertTriangle aria-hidden="true" /> 3 flagged</span></div>
        <div className="hod-priority-list">{priorityCourses.map((item) => <article className="hod-priority-row" key={item.course}>
          <span className="hod-priority-indicator" aria-hidden="true" />
          <span className="hod-priority-copy"><strong>{item.course}</strong><small>{item.program}</small><span className="hod-priority-progress"><i style={{ width: `${item.attendance}%` }} /></span></span>
          <span className="hod-priority-stat"><strong>{item.attendance}%</strong><small>{item.students} students</small></span>
        </article>)}</div>
        <button type="button" className="dash-text-action" onClick={() => onNavigate('Reports')}>View department reports <ArrowRight aria-hidden="true" /></button>
      </section>
    </div>

    <section className="dash-overview-card hod-quick-access" aria-labelledby="hod-quick-access-title">
      <div><p className="dash-card-eyebrow">QUICK ACCESS</p><h2 id="hod-quick-access-title">Department tools</h2><p>Pick up common oversight tasks right from your dashboard.</p></div>
      <div className="hod-quick-links">
        <button type="button" className="hod-quick-link" onClick={() => onNavigate('Student Management')}><UsersRound aria-hidden="true" /><span><strong>Student records</strong><small>Roster & class placement</small></span><ArrowRight aria-hidden="true" /></button>
        <button type="button" className="hod-quick-link" onClick={() => onNavigate('Faculty Management')}><UsersRound aria-hidden="true" /><span><strong>Faculty management</strong><small>Staff, roles & assignments</small></span><ArrowRight aria-hidden="true" /></button>
        <button type="button" className="hod-quick-link" onClick={() => onNavigate('Class Management')}><BookOpen aria-hidden="true" /><span><strong>Class management</strong><small>Programs & class sections</small></span><ArrowRight aria-hidden="true" /></button>
        <button type="button" className="hod-quick-link" onClick={() => onNavigate('Timetable')}><CalendarDays aria-hidden="true" /><span><strong>Department timetable</strong><small>Review classes & teaching load</small></span><ArrowRight aria-hidden="true" /></button>
        <button type="button" className="hod-quick-link" onClick={() => onNavigate('Attendance Monitoring')}><ClipboardCheck aria-hidden="true" /><span><strong>Attendance monitoring</strong><small>Review attendance trends</small></span><ArrowRight aria-hidden="true" /></button>
        <button type="button" className="hod-quick-link" onClick={() => onNavigate('Shortage Management')}><AlertTriangle aria-hidden="true" /><span><strong>Shortage management</strong><small>Prioritize student follow-up</small></span><ArrowRight aria-hidden="true" /></button>
        <button type="button" className="hod-quick-link" onClick={() => onNavigate('Reports')}><BarChart3 aria-hidden="true" /><span><strong>Reports & insights</strong><small>Review department summaries</small></span><ArrowRight aria-hidden="true" /></button>
        <button type="button" className="hod-quick-link" onClick={() => onNavigate('Manual Data Entry')}><Activity aria-hidden="true" /><span><strong>Manual data entry</strong><small>Add & update department records</small></span><ArrowRight aria-hidden="true" /></button>
      </div>
    </section>
  </section>
}
