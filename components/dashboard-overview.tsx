'use client'

import {
  Activity, AlertTriangle, ArrowRight, Bell, BookOpen, CalendarDays,
  CheckCircle2, Clock3, GraduationCap, Heart, Hospital, MapPin, UsersRound,
} from 'lucide-react'

type Profile = 'donor' | 'hospital' | 'bloodBank' | 'hod'

export default function DashboardOverview({ profile, name, onNavigate }: { profile: Profile; name: string; onNavigate: (section: string) => void }) {
  if (profile === 'donor') return <DonorOverview name={name} onNavigate={onNavigate} />
  if (profile === 'hospital') return <HospitalOverview name={name} onNavigate={onNavigate} />
  if (profile === 'bloodBank') return <BloodBankOverview name={name} onNavigate={onNavigate} />
  return <HodOverview name={name} onNavigate={onNavigate} />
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

function DonorOverview({ name, onNavigate }: { name: string; onNavigate: (section: string) => void }) {
  return <section className="dash-overview donor-overview" aria-label="Student dashboard overview">
    <OverviewHeader eyebrow="YOUR STUDENT DASHBOARD" title={`Welcome, ${name.split(' ')[0]}`} detail="A clear view of your classes, attendance, and academic progress." icon={BookOpen} />
    <div className="dash-sample-note">Illustrative student data <span>•</span> Confirm attendance and academic records with your institution.</div>
    <div className="student-overview-grid">
      <StudentAttendanceOverview onNavigate={onNavigate} />
      <StudentTodayTimetable onNavigate={onNavigate} />
      <StudentRecentActivity onNavigate={onNavigate} />
    </div>
    <section className="dash-overview-card dash-alerts-card"><div className="dash-section-title"><div><p className="dash-card-eyebrow">QUICK ACCESS</p><h2>Your learning workspace</h2><p>Jump straight to the tools you use most.</p></div><GraduationCap aria-hidden="true" /></div><div className="student-quick-links">
      <button className="dash-text-action" type="button" onClick={() => onNavigate('My Profile')}>Update my profile <ArrowRight /></button>
      <button className="dash-text-action" type="button" onClick={() => onNavigate('Attendance Reports')}>Attendance reports <ArrowRight /></button>
      <button className="dash-text-action" type="button" onClick={() => onNavigate('Academic Notes')}>Academic notes <ArrowRight /></button>
      <button className="dash-text-action" type="button" onClick={() => onNavigate('My Attendance')}>My attendance <ArrowRight /></button>
    </div></section>
  </section>
}

function HospitalOverview({ name, onNavigate }: { name: string; onNavigate: (section: string) => void }) {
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
    <OverviewHeader eyebrow="FACULTY OVERVIEW" title="Your teaching day, in focus" detail={`Welcome, ${name.split(' ')[0]}. Your classes, schedule, and attendance at a glance.`} icon={Hospital} />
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
      <section className="dash-overview-card faculty-quick-links" aria-label="Faculty quick links">
        <p className="dash-card-eyebrow">QUICK ACCESS</p>
        <button type="button" className="dash-text-action" onClick={() => onNavigate('Academic Notes')}>Academic notes <ArrowRight aria-hidden="true" /></button>
        <button type="button" className="dash-text-action" onClick={() => onNavigate('Notifications')}>Faculty updates <ArrowRight aria-hidden="true" /></button>
      </section>
    </div>
  </section>
}

function BloodBankOverview({ name, onNavigate }: { name: string; onNavigate: (section: string) => void }) {
  return <section className="dash-overview bloodbank-overview" aria-label="Class teacher dashboard overview">
    <OverviewHeader eyebrow="CLASS TEACHER OVERVIEW" title={`Welcome, ${name.split(' ')[0]}`} detail={`${name} · Your class, attendance, and academic activities in one place.`} icon={BookOpen}/>
    <div className="dash-sample-note">Classroom overview <span>•</span> Figures shown here are illustrative sample data.</div>
    <div className="dash-metric-grid"><Metric label="My class" value="32 students" detail="Your assigned class roster" icon={BookOpen}/><Metric label="Attendance today" value="88%" detail="28 of 32 students present" icon={CalendarDays} tone="green"/><Metric label="Attendance shortage" value="5 students" detail="May need follow-up" icon={Clock3} tone="red"/></div>
    <div className="dash-feature-grid">
      <section className="dash-overview-card"><div className="dash-section-title"><div><p className="dash-card-eyebrow">CLASSROOM</p><h2>My Class</h2><p>Keep track of your students and classroom activity.</p></div><BookOpen /></div><p>32 students · Class teacher: {name}</p><button type="button" className="dash-text-action" onClick={() => onNavigate('My Class')}>View my class <ArrowRight /></button></section>
      <section className="dash-overview-card"><div className="dash-section-title"><div><p className="dash-card-eyebrow">ATTENDANCE</p><h2>Attendance Monitoring</h2><p>Review today’s attendance and students needing support.</p></div><CalendarDays /></div><p>28 present · 4 absent<br/>5 students below the attendance threshold</p><button type="button" className="dash-text-action" onClick={() => onNavigate('Attendance Monitoring')}>Monitor attendance <ArrowRight /></button></section>
    </div>
    <section className="dash-overview-card dash-alerts-card"><div className="dash-section-title"><div><p className="dash-card-eyebrow">ACADEMIC WORKSPACE</p><h2>Plan and stay informed</h2><p>Open your reports, notes, timetable, and class notifications.</p></div><Clock3 /></div><div className="dash-feature-grid"><button type="button" className="dash-text-action" onClick={() => onNavigate('Attendance Shortage')}>Review attendance shortage <ArrowRight /></button><button type="button" className="dash-text-action" onClick={() => onNavigate('Reports')}>View reports <ArrowRight /></button><button type="button" className="dash-text-action" onClick={() => onNavigate('Academic Notes')}>Open academic notes <ArrowRight /></button><button type="button" className="dash-text-action" onClick={() => onNavigate('Notifications')}>View notifications <ArrowRight /></button><button type="button" className="dash-text-action" onClick={() => onNavigate('Timetable')}>Open timetable <ArrowRight /></button></div></section>
  </section>
}

function HodOverview({ name, onNavigate }: { name: string; onNavigate: (section: string) => void }) {
  return <section className="dash-overview hod-overview" aria-label="HOD dashboard overview">
    <OverviewHeader eyebrow="HEAD OF DEPARTMENT" title={`Welcome, ${name.split(' ')[0]}`} detail="A department-wide view of academic delivery, faculty coordination, and student progress." icon={UsersRound} />
    <div className="dash-sample-note">Illustrative department snapshot <span>•</span> Replace sample figures with your institution&apos;s verified academic data.</div>
    <div className="dash-metric-grid"><Metric label="Active courses" value="18" detail="Across department programs" icon={Activity} /><Metric label="Faculty members" value="24" detail="Teaching and support staff" icon={UsersRound} tone="green" /><Metric label="Student attendance" value="92%" detail="Illustrative term average" icon={CalendarDays} /></div>
    <div className="dash-feature-grid">
      <section className="dash-overview-card"><div className="dash-section-title"><div><p className="dash-card-eyebrow">ACADEMIC OVERSIGHT</p><h2>Department performance</h2></div><Activity /></div><p>Review course progress, student attendance, and areas that may need timely support.</p><button type="button" className="dash-text-action" onClick={() => onNavigate('Student Management')}>Open student management <ArrowRight /></button></section>
      <section className="dash-overview-card"><div className="dash-section-title"><div><p className="dash-card-eyebrow">FACULTY COORDINATION</p><h2>Keep teams aligned</h2></div><UsersRound /></div><p>Coordinate teaching teams, faculty reviews, and upcoming department activities.</p><button type="button" className="dash-text-action" onClick={() => onNavigate('Faculty Management')}>Manage faculty <ArrowRight /></button></section>
    </div>
    <section className="dash-overview-card dash-alerts-card"><div className="dash-section-title"><div><p className="dash-card-eyebrow">REPORTING</p><h2>Department reports</h2><p>Find academic summaries and items awaiting your review.</p></div><span className="dash-alert-count">4 to review</span></div><button type="button" className="dash-action-button" onClick={() => onNavigate('Reports')}>Review reports <ArrowRight /></button></section>
  </section>
}
