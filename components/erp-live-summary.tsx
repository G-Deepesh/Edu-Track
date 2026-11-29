type AcademicWorkspace = {
  role: string
  classes: Array<{ id: string; name: string; code: string; academicYear: string; semester: string }>
  timetable: Array<{ id: string; dayOfWeek: number; startsAt: string; endsAt: string; room: string; className: string; subjectName: string }>
  announcements: Array<{ id: string; title: string; body: string; publishedAt: Date }>
  notes: Array<{ id: string; title: string; body: string; visibility: string; createdAt: Date }>
}

const roleLabels: Record<string, string> = {
  student: 'Student',
  faculty: 'Faculty',
  class_teacher: 'Class teacher',
  hod: 'Head of department',
}

export default function ERPLiveSummary({ workspace }: { workspace: AcademicWorkspace }) {
  const roleLabel = roleLabels[workspace.role] ?? 'Academic member'
  return (
    <section className="erp-live-summary glass-panel" aria-labelledby="erp-live-title">
      <div className="erp-live-heading">
        <div>
          <p className="eyebrow">CONNECTED ACADEMIC WORKSPACE</p>
          <h2 id="erp-live-title">Your {roleLabel.toLowerCase()} overview</h2>
          <p>Live class, timetable, announcement, and note records from your department.</p>
        </div>
        <span className="erp-live-badge"><span aria-hidden="true" /> Database connected</span>
      </div>
      <div className="erp-live-metrics" aria-label="Academic record counts">
        <article><span>My classes</span><strong>{workspace.classes.length}</strong></article>
        <article><span>Scheduled sessions</span><strong>{workspace.timetable.length}</strong></article>
        <article><span>Announcements</span><strong>{workspace.announcements.length}</strong></article>
        <article><span>Shared notes</span><strong>{workspace.notes.length}</strong></article>
      </div>
      <div className="erp-live-columns">
        <section aria-labelledby="erp-live-classes"><h3 id="erp-live-classes">Classes</h3>
          {workspace.classes.length ? <ul>{workspace.classes.slice(0, 4).map((item) => <li key={item.id}><strong>{item.name}</strong><span>{item.code} · {item.academicYear} · {item.semester}</span></li>)}</ul> : <p className="erp-live-empty">No classes are assigned to this account yet.</p>}
        </section>
        <section aria-labelledby="erp-live-schedule"><h3 id="erp-live-schedule">Timetable</h3>
          {workspace.timetable.length ? <ul>{workspace.timetable.slice(0, 4).map((item) => <li key={item.id}><strong>{item.subjectName}</strong><span>{item.className} · {item.startsAt.slice(0, 5)}–{item.endsAt.slice(0, 5)}{item.room ? ` · ${item.room}` : ''}</span></li>)}</ul> : <p className="erp-live-empty">No timetable entries are available yet.</p>}
        </section>
        <section aria-labelledby="erp-live-updates"><h3 id="erp-live-updates">Department updates</h3>
          {workspace.announcements.length ? <ul>{workspace.announcements.slice(0, 4).map((item) => <li key={item.id}><strong>{item.title}</strong><span>{item.body}</span></li>)}</ul> : <p className="erp-live-empty">No department announcements yet.</p>}
        </section>
      </div>
    </section>
  )
}
