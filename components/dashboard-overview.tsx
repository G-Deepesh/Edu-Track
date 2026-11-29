'use client'

import { useState } from 'react'
import DashboardOverviewCharts from '@/components/dashboard-overview-charts'
import {
  Activity, ArrowRight, BookOpen, CalendarDays, Check, Clock3, Droplets,
  Heart, Hospital, MapPin, ShieldCheck, UsersRound,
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

function DonorOverview({ name, onNavigate }: { name: string; onNavigate: (section: string) => void }) {
  const [appointment, setAppointment] = useState(false)
  const [impactOpen, setImpactOpen] = useState(false)
  return <section className="dash-overview donor-overview" aria-label="Student dashboard overview">
    <OverviewHeader eyebrow="YOUR STUDENT DASHBOARD" title={`Good morning, ${name.split(' ')[0]}`} detail="A small act can make an extraordinary difference. Here’s your donor journey at a glance." icon={Heart} />
    <div className="dash-sample-note">Illustrative dashboard data <span>•</span> Eligibility and donation timing are confirmed by your donation center.</div>
    <div className="dash-metric-grid"><Metric label="Donations made" value="4" detail="You’ve helped up to 12 people" icon={Droplets} tone="red"/><Metric label="Next eligible date" value="Dec 04" detail="Confirm with your center" icon={CalendarDays}/><Metric label="Donor status" value="Active" detail="Profile ready for your next visit" icon={ShieldCheck} tone="green"/></div>
    <DashboardOverviewCharts profile="donor" />
    <div className="dash-feature-grid donor-feature-grid">
      <section className="dash-overview-card donor-appointment"><div className="dash-card-topline"><span className="dash-card-icon"><CalendarDays /></span><span className="dash-status-pill">UP NEXT</span></div><p className="dash-card-eyebrow">YOUR NEXT VISIT</p><h2>{appointment ? 'Appointment request sent' : 'Make your next donation count'}</h2><p>{appointment ? 'Your preferred center will confirm a time. Check with staff before donating.' : 'Your next donation window is coming up. Choose a nearby center to plan a visit.'}</p><div className="dash-appointment-location"><MapPin /><span><strong>City Center Blood Drive</strong><small>2.1 miles away · Sat, Dec 05</small></span><ArrowRight /></div><button className="dash-action-button" type="button" onClick={() => setAppointment((value) => !value)}>{appointment ? <><Check /> Request sent</> : <>Plan a visit <ArrowRight /></>}</button></section>
      <section className="dash-overview-card donor-impact"><div className="dash-section-title"><div><p className="dash-card-eyebrow">YOUR IMPACT</p><h2>Every donation matters</h2></div><Heart /></div><div className="dash-impact-stat"><strong>12</strong><span>potential lives touched</span></div><div className="dash-impact-track" role="progressbar" aria-label="Progress toward five donations" aria-valuemin={0} aria-valuemax={5} aria-valuenow={4}><span /></div><div className="dash-impact-footer"><span>4 of 5 donations</span><button type="button" onClick={() => setImpactOpen((open) => !open)} aria-expanded={impactOpen}>{impactOpen ? 'Hide details' : 'View your journey'} <ArrowRight /></button></div>{impactOpen && <p className="dash-expanded-note">Your next milestone is one donation away. Donation counts and impact are illustrative; ask your center for your verified history.</p>}</section>
    </div>
    <section className="dash-overview-card dash-donor-reminder"><span className="dash-reminder-icon"><Clock3 /></span><div><strong>Quick reminder</strong><p>Eat well, stay hydrated, and follow your donation center’s preparation guidance before your visit.</p></div><button type="button" onClick={() => onNavigate('Eligibility Status')}>Check eligibility <ArrowRight /></button></section>
  </section>
}

function HospitalOverview({ name, onNavigate }: { name: string; onNavigate: (section: string) => void }) {
  return <section className="dash-overview hospital-overview" aria-label="Faculty dashboard overview">
    <OverviewHeader eyebrow="FACULTY OVERVIEW" title="Teaching starts with readiness" detail={`${name} · Your classes and academic coordination, all in one place.`} icon={Hospital}/>
    <div className="dash-sample-note">Academic overview <span>•</span> Figures shown here are illustrative sample data.</div>
    <div className="dash-metric-grid"><Metric label="Active classes" value="4" detail="Across your teaching schedule" icon={BookOpen}/><Metric label="Attendance today" value="92%" detail="Illustrative daily average" icon={CalendarDays} tone="green"/><Metric label="Items to review" value="3" detail="Academic follow-ups" icon={Activity} tone="red"/></div>
    <div className="dash-feature-grid">
      <section className="dash-overview-card"><div className="dash-section-title"><div><p className="dash-card-eyebrow">TEACHING SCHEDULE</p><h2>My Classes</h2><p>Review your assigned classes and upcoming sessions.</p></div><BookOpen /></div><p>Mathematics · Today at 10:30 AM<br/>Physics · Today at 1:00 PM</p><button type="button" className="dash-text-action" onClick={() => onNavigate('My Classes')}>View my classes <ArrowRight /></button></section>
      <section className="dash-overview-card"><div className="dash-section-title"><div><p className="dash-card-eyebrow">ATTENDANCE</p><h2>Attendance Records</h2><p>Review class attendance and identify follow-ups.</p></div><CalendarDays /></div><p>92% average attendance<br/>6 students may need follow-up</p><button type="button" className="dash-text-action" onClick={() => onNavigate('Attendance Records')}>View attendance records <ArrowRight /></button></section>
    </div>
    <section className="dash-overview-card dash-alerts-card"><div className="dash-section-title"><div><p className="dash-card-eyebrow">ACADEMIC WORKSPACE</p><h2>Keep your teaching day organized</h2><p>Open your timetable, notes, and faculty updates.</p></div><Clock3 /></div><div className="dash-feature-grid"><button type="button" className="dash-text-action" onClick={() => onNavigate('Timetable')}>Open timetable <ArrowRight /></button><button type="button" className="dash-text-action" onClick={() => onNavigate('Academic Notes')}>Open academic notes <ArrowRight /></button><button type="button" className="dash-text-action" onClick={() => onNavigate('Notifications')}>View notifications <ArrowRight /></button><button type="button" className="dash-text-action" onClick={() => onNavigate('My Profile')}>Manage my profile <ArrowRight /></button></div></section>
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
