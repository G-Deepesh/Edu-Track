'use client'

import { useState } from 'react'
import { Bell, BookOpen, Check, Plus, Trash2, UserRound } from 'lucide-react'

type NoteItem = {
  id: string
  subject: string
  title: string
  content: string
  updatedAt: string
}

const initialNotes: NoteItem[] = [
  {
    id: 'note-1',
    subject: 'Mathematics · 10-B',
    title: 'Quadratic Equations — Practice Sheet',
    content: 'Remind students to complete exercise 4.2 before Friday lab.',
    updatedAt: 'Today, 10:15 AM',
  },
  {
    id: 'note-2',
    subject: 'Physics · 10-A',
    title: 'Optics Lab Preparation',
    content: 'Check optical bench alignment and distribute prism worksheets.',
    updatedAt: 'Yesterday, 3:40 PM',
  },
  {
    id: 'note-3',
    subject: 'Biology · 9-C',
    title: 'Cell Division Quiz Follow-up',
    content: 'Review mitosis vs meiosis diagrams with students who scored below 60%.',
    updatedAt: '2 days ago',
  },
]

export function FacultyAcademicNotes() {
  const [notes, setNotes] = useState<NoteItem[]>(initialNotes)
  const [subject, setSubject] = useState('Mathematics · 10-B')
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [filterSubject, setFilterSubject] = useState('All')

  const subjects = ['All', 'Mathematics · 10-B', 'Physics · 10-A', 'Biology · 9-C']
  const filteredNotes = filterSubject === 'All' ? notes : notes.filter((n) => n.subject === filterSubject)

  function addNote(e: React.FormEvent) {
    e.preventDefault()
    if (!title.trim() || !content.trim()) return
    setNotes((prev) => [
      {
        id: `note-${Date.now()}`,
        subject,
        title: title.trim(),
        content: content.trim(),
        updatedAt: 'Just now',
      },
      ...prev,
    ])
    setTitle('')
    setContent('')
  }

  return (
    <section className="pulse-overview dashboard-feature-view" aria-labelledby="faculty-notes-title">
      <header className="pulse-overview-heading">
        <div>
          <p className="pulse-kicker"><span className="pulse-kicker-dot" />FACULTY WORKSPACE</p>
          <h1 id="faculty-notes-title">Academic Notes</h1>
          <p className="pulse-intro">Create and review lesson notes, reminders, and class remarks for your assigned subjects.</p>
        </div>
        <span className="pulse-ai-chip"><BookOpen aria-hidden="true" />{notes.length} notes</span>
      </header>

      <div style={{ display: 'grid', gap: '1rem', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))' }}>
        <form onSubmit={addNote} className="pulse-panel" style={{ display: 'grid', gap: '0.75rem', alignContent: 'start' }}>
          <h2 style={{ margin: 0, fontSize: '1.05rem' }}>Add a new note</h2>
          <label style={{ display: 'grid', gap: '0.3rem', fontSize: '0.88rem' }}>
            <span>Class &amp; Subject</span>
            <select value={subject} onChange={(e) => setSubject(e.target.value)} style={{ padding: '0.55rem', borderRadius: '0.5rem', border: '1px solid #cbd5e1' }}>
              <option value="Mathematics · 10-B">Mathematics · 10-B</option>
              <option value="Physics · 10-A">Physics · 10-A</option>
              <option value="Biology · 9-C">Biology · 9-C</option>
            </select>
          </label>
          <label style={{ display: 'grid', gap: '0.3rem', fontSize: '0.88rem' }}>
            <span>Title</span>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Chapter 5 revision checklist"
              required
              style={{ padding: '0.55rem', borderRadius: '0.5rem', border: '1px solid #cbd5e1' }}
            />
          </label>
          <label style={{ display: 'grid', gap: '0.3rem', fontSize: '0.88rem' }}>
            <span>Note / Class remark</span>
            <textarea
              rows={3}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Write lesson notes or follow-up remarks…"
              required
              style={{ padding: '0.55rem', borderRadius: '0.5rem', border: '1px solid #cbd5e1', resize: 'vertical' }}
            />
          </label>
          <button type="submit" className="pulse-primary-link" style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '0.4rem', border: 'none', cursor: 'pointer' }}>
            <Plus size={16} aria-hidden="true" /> Save Note
          </button>
        </form>

        <div className="pulse-panel" style={{ display: 'grid', gap: '0.75rem', alignContent: 'start' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
            <h2 style={{ margin: 0, fontSize: '1.05rem' }}>Saved notes</h2>
            <select aria-label="Filter notes by subject" value={filterSubject} onChange={(e) => setFilterSubject(e.target.value)} style={{ padding: '0.4rem 0.6rem', borderRadius: '0.5rem', border: '1px solid #cbd5e1', fontSize: '0.85rem' }}>
              {subjects.map((item) => <option key={item} value={item}>{item}</option>)}
            </select>
          </div>
          {filteredNotes.length === 0 ? (
            <p style={{ margin: 0, color: '#64748b' }}>No notes for this filter yet.</p>
          ) : (
            <div style={{ display: 'grid', gap: '0.65rem' }}>
              {filteredNotes.map((note) => (
                <article key={note.id} style={{ padding: '0.75rem', borderRadius: '0.65rem', border: '1px solid #e2e8f0', background: '#f8fafc', display: 'grid', gap: '0.35rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
                    <span style={{ fontSize: '0.78rem', fontWeight: 600, color: '#0f766e' }}>{note.subject}</span>
                    <button type="button" onClick={() => setNotes((prev) => prev.filter((n) => n.id !== note.id))} aria-label={`Delete ${note.title}`} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}>
                      <Trash2 size={15} aria-hidden="true" />
                    </button>
                  </div>
                  <strong>{note.title}</strong>
                  <p style={{ margin: 0, fontSize: '0.88rem', color: '#334155' }}>{note.content}</p>
                  <small style={{ color: '#64748b' }}>{note.updatedAt}</small>
                </article>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  )
}

type NotificationItem = {
  id: string
  category: string
  title: string
  detail: string
  time: string
  read: boolean
}

const initialNotifications: NotificationItem[] = [
  {
    id: 'notif-1',
    category: 'Schedule update',
    title: 'Physics 10-A moved to Lab 110',
    detail: 'Today’s 1:00 PM Physics session will be held in Lab 110 instead of Room 204.',
    time: '15 mins ago',
    read: false,
  },
  {
    id: 'notif-2',
    category: 'Attendance',
    title: 'Mathematics 10-B QR check-in ready',
    detail: '2-minute QR attendance and live photo verification are enabled for your next session.',
    time: '1 hour ago',
    read: false,
  },
  {
    id: 'notif-3',
    category: 'Reminder',
    title: 'Monthly attendance report due Friday',
    detail: 'Please review and finalize all pending attendance sessions before 5:00 PM.',
    time: 'Yesterday',
    read: true,
  },
]

export function FacultyNotifications() {
  const [items, setItems] = useState<NotificationItem[]>(initialNotifications)
  const [filter, setFilter] = useState<'all' | 'unread'>('all')

  const unreadCount = items.filter((item) => !item.read).length
  const visibleItems = filter === 'unread' ? items.filter((item) => !item.read) : items

  return (
    <section className="pulse-overview dashboard-feature-view" aria-labelledby="faculty-notifications-title">
      <header className="pulse-overview-heading">
        <div>
          <p className="pulse-kicker"><span className="pulse-kicker-dot" />FACULTY WORKSPACE</p>
          <h1 id="faculty-notifications-title">Notifications</h1>
          <p className="pulse-intro">Stay informed about class updates, attendance sessions, and academic reminders.</p>
        </div>
        <span className="pulse-ai-chip"><Bell aria-hidden="true" />{unreadCount} unread</span>
      </header>

      <div className="pulse-panel" style={{ display: 'grid', gap: '0.85rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button type="button" onClick={() => setFilter('all')} style={{ padding: '0.4rem 0.8rem', borderRadius: '0.5rem', border: '1px solid #cbd5e1', background: filter === 'all' ? '#0f172a' : '#fff', color: filter === 'all' ? '#fff' : '#0f172a', cursor: 'pointer' }}>
              All ({items.length})
            </button>
            <button type="button" onClick={() => setFilter('unread')} style={{ padding: '0.4rem 0.8rem', borderRadius: '0.5rem', border: '1px solid #cbd5e1', background: filter === 'unread' ? '#0f172a' : '#fff', color: filter === 'unread' ? '#fff' : '#0f172a', cursor: 'pointer' }}>
              Unread ({unreadCount})
            </button>
          </div>
          {unreadCount > 0 && (
            <button type="button" onClick={() => setItems((prev) => prev.map((item) => ({ ...item, read: true })))} style={{ background: 'none', border: 'none', color: '#0f766e', fontWeight: 600, cursor: 'pointer' }}>
              Mark all as read
            </button>
          )}
        </div>

        {visibleItems.length === 0 ? (
          <p style={{ margin: 0, color: '#64748b' }}>You are all caught up.</p>
        ) : (
          <div style={{ display: 'grid', gap: '0.65rem' }}>
            {visibleItems.map((item) => (
              <article key={item.id} style={{ padding: '0.85rem', borderRadius: '0.65rem', border: '1px solid #e2e8f0', background: item.read ? '#fff' : '#f0fdfa', display: 'flex', justifyContent: 'space-between', gap: '0.75rem', alignItems: 'flex-start' }}>
                <div style={{ display: 'grid', gap: '0.25rem' }}>
                  <span style={{ fontSize: '0.78rem', fontWeight: 600, color: '#0f766e' }}>{item.category} · {item.time}</span>
                  <strong>{item.title}</strong>
                  <p style={{ margin: 0, fontSize: '0.88rem', color: '#334155' }}>{item.detail}</p>
                </div>
                {!item.read && (
                  <button type="button" onClick={() => setItems((prev) => prev.map((n) => n.id === item.id ? { ...n, read: true } : n))} aria-label={`Mark ${item.title} as read`} style={{ padding: '0.35rem 0.65rem', borderRadius: '0.5rem', border: '1px solid #cbd5e1', background: '#fff', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.8rem' }}>
                    <Check size={14} aria-hidden="true" /> Read
                  </button>
                )}
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  )
}

export function FacultyProfile({ profileName }: { profileName: string }) {
  const [name, setName] = useState(profileName || 'Avery Patel')
  const [email, setEmail] = useState('avery.patel@edutrack.edu')
  const [department, setDepartment] = useState('Science & Mathematics')
  const [office, setOffice] = useState('Faculty Block B · Room 208')
  const [phone, setPhone] = useState('+91 98765 43210')
  const [saved, setSaved] = useState(false)

  function handleSave(e: React.FormEvent) {
    e.preventDefault()
    setSaved(true)
    window.setTimeout(() => setSaved(false), 3000)
  }

  return (
    <section className="pulse-overview dashboard-feature-view" aria-labelledby="faculty-profile-title">
      <header className="pulse-overview-heading">
        <div>
          <p className="pulse-kicker"><span className="pulse-kicker-dot" />FACULTY WORKSPACE</p>
          <h1 id="faculty-profile-title">My Profile</h1>
          <p className="pulse-intro">Manage your faculty profile, contact information, and assigned subjects.</p>
        </div>
        <span className="pulse-ai-chip"><UserRound aria-hidden="true" />Active</span>
      </header>

      <div style={{ display: 'grid', gap: '1rem', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))' }}>
        <form onSubmit={handleSave} className="pulse-panel" style={{ display: 'grid', gap: '0.75rem' }}>
          <h2 style={{ margin: 0, fontSize: '1.05rem' }}>Faculty details</h2>
          <label style={{ display: 'grid', gap: '0.3rem', fontSize: '0.88rem' }}>
            <span>Full name</span>
            <input type="text" value={name} onChange={(e) => setName(e.target.value)} required style={{ padding: '0.55rem', borderRadius: '0.5rem', border: '1px solid #cbd5e1' }} />
          </label>
          <label style={{ display: 'grid', gap: '0.3rem', fontSize: '0.88rem' }}>
            <span>Email address</span>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required style={{ padding: '0.55rem', borderRadius: '0.5rem', border: '1px solid #cbd5e1' }} />
          </label>
          <label style={{ display: 'grid', gap: '0.3rem', fontSize: '0.88rem' }}>
            <span>Department</span>
            <input type="text" value={department} onChange={(e) => setDepartment(e.target.value)} required style={{ padding: '0.55rem', borderRadius: '0.5rem', border: '1px solid #cbd5e1' }} />
          </label>
          <label style={{ display: 'grid', gap: '0.3rem', fontSize: '0.88rem' }}>
            <span>Office / Room</span>
            <input type="text" value={office} onChange={(e) => setOffice(e.target.value)} style={{ padding: '0.55rem', borderRadius: '0.5rem', border: '1px solid #cbd5e1' }} />
          </label>
          <label style={{ display: 'grid', gap: '0.3rem', fontSize: '0.88rem' }}>
            <span>Phone</span>
            <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} style={{ padding: '0.55rem', borderRadius: '0.5rem', border: '1px solid #cbd5e1' }} />
          </label>
          <button type="submit" className="pulse-primary-link" style={{ border: 'none', cursor: 'pointer' }}>Save profile</button>
          {saved && <p role="status" style={{ margin: 0, color: '#0f766e', fontWeight: 600 }}>Profile details updated.</p>}
        </form>

        <div className="pulse-panel" style={{ display: 'grid', gap: '0.75rem', alignContent: 'start' }}>
          <h2 style={{ margin: 0, fontSize: '1.05rem' }}>Assigned subjects</h2>
          <div style={{ display: 'grid', gap: '0.6rem' }}>
            {[
              { subject: 'Mathematics', section: '10-B', room: 'Room 204', time: '10:30 AM' },
              { subject: 'Physics', section: '10-A', room: 'Lab 110', time: '1:00 PM' },
              { subject: 'Biology', section: '9-C', room: 'Room 302', time: '2:15 PM' },
            ].map((item) => (
              <div key={`${item.subject}-${item.section}`} style={{ padding: '0.7rem', borderRadius: '0.65rem', border: '1px solid #e2e8f0', background: '#f8fafc', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <strong>{item.subject}</strong>
                  <div style={{ fontSize: '0.85rem', color: '#64748b' }}>Section {item.section} · {item.room}</div>
                </div>
                <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>{item.time}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}

export function FacultyMyClasses() {
  const [selectedSection, setSelectedSection] = useState('All')
  const classes = [
    { id: 'mat-204', subject: 'Mathematics', section: '10-B', room: 'Room 204', time: '10:30 AM', students: 38, attendanceRate: '94%' },
    { id: 'phy-110', subject: 'Physics', section: '10-A', room: 'Lab 110', time: '1:00 PM', students: 34, attendanceRate: '91%' },
    { id: 'bio-302', subject: 'Biology', section: '9-C', room: 'Room 302', time: '2:15 PM', students: 36, attendanceRate: '89%' },
  ]
  const sections = ['All', '10-B', '10-A', '9-C']
  const visible = selectedSection === 'All' ? classes : classes.filter((c) => c.section === selectedSection)

  return (
    <section className="pulse-overview dashboard-feature-view" aria-labelledby="faculty-classes-title">
      <header className="pulse-overview-heading">
        <div>
          <p className="pulse-kicker"><span className="pulse-kicker-dot" />FACULTY WORKSPACE</p>
          <h1 id="faculty-classes-title">My Classes</h1>
          <p className="pulse-intro">View your assigned classes, enrolled student counts, and attendance rates.</p>
        </div>
        <select aria-label="Filter by section" value={selectedSection} onChange={(e) => setSelectedSection(e.target.value)} style={{ padding: '0.45rem 0.75rem', borderRadius: '0.5rem', border: '1px solid #cbd5e1' }}>
          {sections.map((s) => <option key={s} value={s}>{s === 'All' ? 'All sections' : `Section ${s}`}</option>)}
        </select>
      </header>
      <div style={{ display: 'grid', gap: '1rem', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))' }}>
        {visible.map((cls) => (
          <article key={cls.id} className="pulse-panel" style={{ display: 'grid', gap: '0.5rem' }}>
            <span style={{ fontSize: '0.78rem', fontWeight: 700, color: '#0f766e' }}>SECTION {cls.section} · {cls.room}</span>
            <h2 style={{ margin: 0, fontSize: '1.15rem' }}>{cls.subject}</h2>
            <p style={{ margin: 0, fontSize: '0.88rem', color: '#475569' }}>Schedule: {cls.time}</p>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '0.4rem', fontSize: '0.88rem' }}>
              <span>Students: <strong>{cls.students}</strong></span>
              <span>Attendance: <strong>{cls.attendanceRate}</strong></span>
            </div>
          </article>
        ))}
      </div>
    </section>
  )
}

export function FacultyTimetable() {
  const [dayFilter, setDayFilter] = useState('All')
  const schedule = [
    { day: 'Monday', slots: '10:30 AM · Mathematics (10-B, Room 204) | 1:00 PM · Physics (10-A, Lab 110)' },
    { day: 'Tuesday', slots: '9:15 AM · Biology (9-C, Room 302) | 11:45 AM · Mathematics (10-B, Room 204)' },
    { day: 'Wednesday', slots: '10:30 AM · Mathematics (10-B, Room 204) | 2:15 PM · Biology (9-C, Room 302)' },
    { day: 'Thursday', slots: '1:00 PM · Physics (10-A, Lab 110) | 3:00 PM · Department Sync' },
    { day: 'Friday', slots: '10:30 AM · Mathematics (10-B, Room 204) | 1:00 PM · Physics Lab (10-A, Lab 110)' },
  ]
  const visible = dayFilter === 'All' ? schedule : schedule.filter((s) => s.day === dayFilter)

  return (
    <section className="pulse-overview dashboard-feature-view" aria-labelledby="faculty-timetable-title">
      <header className="pulse-overview-heading">
        <div>
          <p className="pulse-kicker"><span className="pulse-kicker-dot" />FACULTY WORKSPACE</p>
          <h1 id="faculty-timetable-title">Timetable</h1>
          <p className="pulse-intro">Weekly teaching schedule across your assigned classes and labs.</p>
        </div>
        <select aria-label="Filter by day" value={dayFilter} onChange={(e) => setDayFilter(e.target.value)} style={{ padding: '0.45rem 0.75rem', borderRadius: '0.5rem', border: '1px solid #cbd5e1' }}>
          <option value="All">All days</option>
          {schedule.map((s) => <option key={s.day} value={s.day}>{s.day}</option>)}
        </select>
      </header>
      <div className="pulse-panel" style={{ display: 'grid', gap: '0.75rem' }}>
        {visible.map((row) => (
          <div key={row.day} style={{ padding: '0.75rem', borderRadius: '0.65rem', border: '1px solid #e2e8f0', background: '#f8fafc', display: 'grid', gap: '0.25rem' }}>
            <strong>{row.day}</strong>
            <span style={{ fontSize: '0.9rem', color: '#334155' }}>{row.slots}</span>
          </div>
        ))}
      </div>
    </section>
  )
}
