'use client'

import { useMemo, useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { Bell, BookOpen, CalendarDays, Check, ChevronRight, FileText, Plus, UserRound } from 'lucide-react'
import { createAcademicNote, updateFacultyProfile } from '@/app/actions/erp'
import styles from './faculty-dashboard-view.module.css'

type FacultyNote = {
  id: string
  title: string
  body: string
  visibility: string
  classSubjectId?: string | null
  createdAt: Date | string
}

type FacultyWorkspace = {
  user?: { id: string; name: string; email: string; facultyNumber?: string | null }
  classes: Array<{ id: string; name: string; code: string; academicYear: string; semester: string }>
  classSubjects?: Array<{ id: string; className: string; subjectName: string }>
  announcements: Array<{ id: string; title: string; body: string; publishedAt: Date | string }>
  notes: FacultyNote[]
}

type FacultyDashboardViewProps = {
  section: string
  profileName: string
  workspace: FacultyWorkspace
  previewMode: boolean
  onNameChange: (name: string) => void
  onNavigate: (label: string) => void
}

const demoClassSubjects = [
  { id: 'demo-math', className: 'Class 10 · Section A', subjectName: 'Mathematics' },
  { id: 'demo-science', className: 'Class 10 · Section B', subjectName: 'Science' },
]

const demoAnnouncements = [
  { id: 'demo-update-1', title: 'Assessment timetable published', body: 'The semester assessment timetable is ready to review. Please share any class conflicts with the department office.', publishedAt: '2026-11-28T09:00:00.000Z' },
  { id: 'demo-update-2', title: 'Faculty meeting reminder', body: 'The curriculum review meeting is scheduled for December 8 at 2:00 PM in the department conference room.', publishedAt: '2026-11-26T09:00:00.000Z' },
]

const demoNotes: FacultyNote[] = [
  { id: 'demo-note-1', title: 'Revision plan for next week', body: 'Review the practice problems and reserve time for questions before the unit assessment.', visibility: 'class', classSubjectId: 'demo-math', createdAt: '2026-11-27T09:00:00.000Z' },
  { id: 'demo-note-2', title: 'Lab follow-up', body: 'Prepare a short recap of the experiment for students who were absent.', visibility: 'private', createdAt: '2026-11-25T09:00:00.000Z' },
]

function displayDate(value: Date | string) {
  const date = value instanceof Date ? value : new Date(value)
  return Number.isNaN(date.getTime()) ? 'Date unavailable' : new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(date)
}

function FacultySectionHeading({ eyebrow, title, description, icon: Icon }: { eyebrow: string; title: string; description: string; icon: typeof BookOpen }) {
  return <header className="pulse-overview-heading"><div><p className="pulse-kicker"><span className="pulse-kicker-dot" /> {eyebrow}</p><h1>{title}</h1><p className="pulse-intro">{description}</p></div><span className="pulse-ai-chip"><Icon aria-hidden="true" /> Faculty workspace</span></header>
}

export default function FacultyDashboardView({ section, profileName, workspace, previewMode, onNameChange, onNavigate }: FacultyDashboardViewProps) {
  const classSubjects = previewMode ? demoClassSubjects : workspace.classSubjects ?? []
  const announcements = previewMode ? demoAnnouncements : workspace.announcements
  const initialNotes = previewMode ? demoNotes : workspace.notes

  if (section === 'Academic Notes') {
    return <AcademicNotesView notes={initialNotes} classSubjects={classSubjects} previewMode={previewMode} profileName={profileName} />
  }
  if (section === 'Notifications') {
    return <FacultyNotifications announcements={announcements} notes={initialNotes} classSubjects={classSubjects} onNavigate={onNavigate} />
  }
  return <FacultyProfile profileName={profileName} user={workspace.user} classes={previewMode ? [{ id: 'demo-class-a', name: 'Class 10 · Section A', code: '10A', academicYear: '2026-27', semester: 'Semester 1' }, { id: 'demo-class-b', name: 'Class 10 · Section B', code: '10B', academicYear: '2026-27', semester: 'Semester 1' }] : workspace.classes} previewMode={previewMode} onNameChange={onNameChange} />
}

function AcademicNotesView({ notes: initialNotes, classSubjects, previewMode, profileName }: { notes: FacultyNote[]; classSubjects: Array<{ id: string; className: string; subjectName: string }>; previewMode: boolean; profileName: string }) {
  const router = useRouter()
  const [notes, setNotes] = useState(initialNotes)
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [visibility, setVisibility] = useState<'private' | 'class'>('private')
  const [classSubjectId, setClassSubjectId] = useState(classSubjects[0]?.id ?? '')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [isSaving, setIsSaving] = useState(false)
  const classSubject = classSubjects.find((item) => item.id === classSubjectId)

  const saveNote = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setMessage('')
    setError('')
    setIsSaving(true)
    try {
      const cleanTitle = title.trim()
      const cleanBody = body.trim()
      if (cleanTitle.length < 2 || cleanBody.length < 1) throw new Error('Add a title and note before saving.')
      if (visibility === 'class' && !classSubjectId) throw new Error('Choose one of your assigned subjects before sharing this note.')
      const savedNote: FacultyNote = previewMode
        ? { id: `demo-note-${Date.now()}`, title: cleanTitle, body: cleanBody, visibility, classSubjectId: visibility === 'class' ? classSubjectId : null, createdAt: new Date() }
        : await createAcademicNote({ title: cleanTitle, body: cleanBody, visibility, classSubjectId: visibility === 'class' ? classSubjectId : undefined })
      setNotes((current) => [savedNote, ...current])
      setTitle('')
      setBody('')
      setMessage(previewMode ? 'Sample note added for this preview.' : 'Your note has been saved.')
      if (!previewMode) router.refresh()
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'The note could not be saved. Please try again.')
    } finally {
      setIsSaving(false)
    }
  }

  return <section className="pulse-overview dashboard-feature-view" aria-labelledby="faculty-notes-title">
    <FacultySectionHeading eyebrow="FACULTY WORKSPACE" title="Academic Notes" description="Create private reminders or share focused notes with one of your assigned classes." icon={BookOpen} />
    {previewMode && <div className="pulse-demo-note" role="note"><span className="pulse-demo-badge">Sample data</span> Notes added here are preview-only. Sign in with an active faculty account to save them to your department workspace.</div>}
    <div className={styles.summaryGrid} aria-label="Academic notes summary"><article><span>Notes available</span><strong>{notes.length}</strong><small>Visible to your faculty workspace</small></article><article><span>Assigned subjects</span><strong>{classSubjects.length}</strong><small>Available for class sharing</small></article><article><span>Created by</span><strong>{profileName}</strong><small>Faculty member</small></article></div>
    <section className={`pulse-panel ${styles.panel}`} aria-labelledby="create-faculty-note-title">
      <div className="pulse-section-heading"><div><p className="pulse-kicker">NEW ACADEMIC NOTE</p><h2 id="create-faculty-note-title">Write a note</h2><p>Keep a private reminder or share an academic note with an assigned class.</p></div><span className={styles.panelIcon}><Plus aria-hidden="true" /></span></div>
      <form className={styles.form} onSubmit={(event) => void saveNote(event)}>
        <label className={styles.field}>Title<input value={title} onChange={(event) => setTitle(event.target.value)} maxLength={180} required minLength={2} placeholder="e.g. Review before the next lab" /></label>
        <label className={styles.field}>Note<textarea value={body} onChange={(event) => setBody(event.target.value)} rows={4} maxLength={12000} required placeholder="Write the key teaching note or follow-up…" /></label>
        <div className={styles.formRow}>
          <label className={styles.field}>Visibility<select value={visibility} onChange={(event) => setVisibility(event.target.value as 'private' | 'class')}><option value="private">Private to me</option>{classSubjects.length > 0 && <option value="class">Share with a class</option>}</select></label>
          {visibility === 'class' && <label className={styles.field}>Assigned subject<select value={classSubjectId} onChange={(event) => setClassSubjectId(event.target.value)} required>{classSubjects.map((subject) => <option value={subject.id} key={subject.id}>{subject.subjectName} · {subject.className}</option>)}</select></label>}
        </div>
        <div className={styles.formFooter}><p className={error ? styles.error : styles.message} role={error ? 'alert' : 'status'}>{error || message}</p><button className={styles.primaryButton} type="submit" disabled={isSaving}>{isSaving ? 'Saving…' : 'Save note'}<Check aria-hidden="true" /></button></div>
      </form>
    </section>
    <section className={`pulse-panel ${styles.panel}`} aria-labelledby="faculty-note-list-title">
      <div className="pulse-section-heading"><div><p className="pulse-kicker">RECENT NOTES</p><h2 id="faculty-note-list-title">Your academic notes</h2><p>Private notes and shared notes visible to your assigned classes.</p></div><span className={styles.count}>{notes.length} {notes.length === 1 ? 'note' : 'notes'}</span></div>
      {notes.length === 0 ? <div className={styles.empty}><FileText aria-hidden="true" /><div><strong>No academic notes yet</strong><p>Create a private reminder or a class note above.</p></div></div> : <div className={styles.noteList}>{notes.map((note) => {
        const subject = classSubjects.find((item) => item.id === note.classSubjectId)
        return <article className={styles.noteCard} key={note.id}><div className={styles.noteMeta}><span>{note.visibility === 'private' ? 'Private note' : subject ? `${subject.subjectName} · ${subject.className}` : 'Shared academic note'}</span><time dateTime={new Date(note.createdAt).toISOString()}>{displayDate(note.createdAt)}</time></div><h3>{note.title}</h3><p>{note.body}</p></article>
      })}</div>}
    </section>
  </section>
}

function FacultyNotifications({ announcements, notes, classSubjects, onNavigate }: { announcements: Array<{ id: string; title: string; body: string; publishedAt: Date | string }>; notes: FacultyNote[]; classSubjects: Array<{ id: string; className: string; subjectName: string }>; onNavigate: (label: string) => void }) {
  const [filter, setFilter] = useState<'all' | 'announcements' | 'notes'>('all')
  const [expandedId, setExpandedId] = useState('')
  const updates = useMemo(() => [
    ...announcements.map((item) => ({ id: `announcement-${item.id}`, title: item.title, body: item.body, date: item.publishedAt, kind: 'announcement' as const, label: 'Department announcement' })),
    ...notes.filter((note) => note.visibility !== 'private').map((item) => ({ id: `note-${item.id}`, title: item.title, body: item.body, date: item.createdAt, kind: 'notes' as const, label: classSubjects.find((subject) => subject.id === item.classSubjectId)?.subjectName ?? 'Academic note' })),
  ].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()), [announcements, notes, classSubjects])
  const filteredUpdates = updates.filter((item) => filter === 'all' || item.kind === filter)

  return <section className="pulse-overview dashboard-feature-view" aria-labelledby="faculty-notifications-title">
    <FacultySectionHeading eyebrow="FACULTY WORKSPACE" title="Notifications" description="Review department announcements and class notes shared with your teaching assignments." icon={Bell} />
    <div className={styles.summaryGrid} aria-label="Notification summary"><article><span>Department announcements</span><strong>{announcements.length}</strong><small>Latest updates from your department</small></article><article><span>Shared class notes</span><strong>{notes.filter((note) => note.visibility !== 'private').length}</strong><small>For your assigned subjects</small></article><article><span>Total updates</span><strong>{updates.length}</strong><small>Available to review</small></article></div>
    <section className={`pulse-panel ${styles.panel}`} aria-labelledby="faculty-updates-title">
      <div className="pulse-section-heading"><div><p className="pulse-kicker">LATEST ACTIVITY</p><h2 id="faculty-updates-title">Your updates</h2><p>Open an update to read the full details. Personal notes are not shown here.</p></div></div>
      <div className={styles.filterBar} role="group" aria-label="Filter faculty notifications">{([{ id: 'all', label: 'All updates' }, { id: 'announcements', label: 'Announcements' }, { id: 'notes', label: 'Class notes' }] as const).map((item) => <button type="button" key={item.id} aria-pressed={filter === item.id} className={filter === item.id ? styles.activeFilter : ''} onClick={() => setFilter(item.id)}>{item.label}</button>)}</div>
      {filteredUpdates.length === 0 ? <div className={styles.empty}><Bell aria-hidden="true" /><div><strong>{updates.length ? 'No updates in this filter' : 'You are all caught up'}</strong><p>{updates.length ? 'Choose another filter to review more faculty activity.' : 'New department announcements and shared class notes will appear here.'}</p></div></div> : <div className={styles.notificationList}>{filteredUpdates.map((item) => {
        const expanded = expandedId === item.id
        return <article className={styles.notificationItem} key={item.id}><div className={styles.notificationIcon}>{item.kind === 'announcement' ? <Bell aria-hidden="true" /> : <BookOpen aria-hidden="true" />}</div><div className={styles.notificationCopy}><div className={styles.noteMeta}><span>{item.label}</span><time dateTime={new Date(item.date).toISOString()}>{displayDate(item.date)}</time></div><h3>{item.title}</h3>{expanded && <p>{item.body}</p>}{item.kind === 'notes' && <button type="button" className={styles.textAction} onClick={() => onNavigate('Academic Notes')}>Open academic notes<ChevronRight aria-hidden="true" /></button>}</div><button type="button" className={styles.detailsButton} aria-expanded={expanded} onClick={() => setExpandedId(expanded ? '' : item.id)}>{expanded ? 'Hide details' : 'Details'}</button></article>
      })}</div>}
    </section>
  </section>
}

function FacultyProfile({ profileName, user, classes, previewMode, onNameChange }: { profileName: string; user?: FacultyWorkspace['user']; classes: FacultyWorkspace['classes']; previewMode: boolean; onNameChange: (name: string) => void }) {
  const router = useRouter()
  const [name, setName] = useState(profileName)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [isSaving, setIsSaving] = useState(false)

  const saveProfile = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setMessage('')
    setError('')
    setIsSaving(true)
    try {
      const cleanName = name.trim()
      if (cleanName.length < 2 || cleanName.length > 60) throw new Error('Enter a name between 2 and 60 characters.')
      if (!previewMode) await updateFacultyProfile({ name: cleanName })
      onNameChange(cleanName)
      setMessage(previewMode ? 'Profile name updated for this preview.' : 'Your faculty profile has been updated.')
      if (!previewMode) router.refresh()
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Your profile could not be updated. Please try again.')
    } finally {
      setIsSaving(false)
    }
  }

  return <section className="pulse-overview dashboard-feature-view" aria-labelledby="faculty-profile-title">
    <FacultySectionHeading eyebrow="FACULTY WORKSPACE" title="My Profile" description="Review your account details, assigned classes, and the subjects in your teaching roster." icon={UserRound} />
    {previewMode && <div className="pulse-demo-note" role="note"><span className="pulse-demo-badge">Preview profile</span> Changes update this preview only. Sign in with an active faculty account to save profile details.</div>}
    <div className={styles.profileLayout}>
      <section className={`pulse-panel ${styles.panel}`} aria-labelledby="faculty-account-title"><div className="pulse-section-heading"><div><p className="pulse-kicker">ACCOUNT DETAILS</p><h2 id="faculty-account-title">Faculty account</h2><p>Account email is managed by your sign-in settings.</p></div></div>
        <form className={styles.form} onSubmit={(event) => void saveProfile(event)}><label className={styles.field}>Full name<input value={name} onChange={(event) => { setName(event.target.value); setMessage(''); setError('') }} autoComplete="name" maxLength={60} minLength={2} required /></label><label className={styles.field}>Email address<input value={user?.email ?? 'Not available in preview'} readOnly aria-describedby="faculty-email-help" /></label><small id="faculty-email-help" className={styles.fieldHint}>Contact your department administrator if your sign-in email needs to change.</small><div className={styles.formFooter}><p className={error ? styles.error : styles.message} role={error ? 'alert' : 'status'}>{error || message}</p><button className={styles.primaryButton} type="submit" disabled={isSaving}>{isSaving ? 'Saving…' : 'Save profile'}<Check aria-hidden="true" /></button></div></form>
      </section>
      <section className={`pulse-panel ${styles.panel}`} aria-labelledby="faculty-assignments-title"><div className="pulse-section-heading"><div><p className="pulse-kicker">TEACHING ROSTER</p><h2 id="faculty-assignments-title">Assigned classes</h2><p>Your current teaching assignments.</p></div><span className={styles.count}>{classes.length}</span></div>
        {classes.length ? <ul className={styles.assignmentList}>{classes.map((classItem) => <li key={classItem.id}><span className={styles.assignmentIcon}><CalendarDays aria-hidden="true" /></span><span><strong>{classItem.name}</strong><small>{classItem.code} · {classItem.academicYear} · {classItem.semester}</small></span></li>)}</ul> : <div className={styles.empty}><CalendarDays aria-hidden="true" /><div><strong>No classes assigned yet</strong><p>Your classes will appear after an administrator assigns your subjects.</p></div></div>}
        {!previewMode && user?.facultyNumber && <p className={styles.facultyNumber}><span>Faculty ID</span><strong>{user.facultyNumber}</strong></p>}
      </section>
    </div>
  </section>
}
