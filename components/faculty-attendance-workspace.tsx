'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import QRCode from 'qrcode'
import {
  BarChart3,
  CalendarDays,
  Camera,
  Check,
  CheckCircle2,
  ChevronRight,
  ClipboardCheck,
  Clock3,
  FileImage,
  QrCode,
  TriangleAlert,
  Users,
  X,
} from 'lucide-react'
import styles from './faculty-attendance-workspace.module.css'

type Section = 'Attendance' | 'Attendance Records' | 'Reports'
type Mark = 'present' | 'absent' | 'excused' | null
type Phase = 'setup' | 'capture' | 'review' | 'complete'
type DemoStudent = { id: string; name: string; mark: Mark }
type CapturePreview = { id: string; name: string; url: string }
type SessionSummary = {
  classId: string
  className: string
  date: string
  present: number
  absent: number
  excused: number
  total: number
  rate: number
}

const sections: Section[] = ['Attendance', 'Attendance Records', 'Reports']
const assignedClasses = [
  { id: 'mat-204', subject: 'Mathematics', section: '10-B', room: 'Room 204', time: '10:30 AM' },
  { id: 'phy-110', subject: 'Physics', section: '10-A', room: 'Lab 110', time: '1:00 PM' },
  { id: 'bio-302', subject: 'Biology', section: '9-C', room: 'Room 302', time: '2:15 PM' },
]

function createDemoRoster(): DemoStudent[] {
  return Array.from({ length: 8 }, (_, index) => ({
    id: `DEMO-${String(index + 1).padStart(3, '0')}`,
    name: `Student ${String(index + 1).padStart(2, '0')}`,
    mark: null,
  }))
}

export default function FacultyAttendanceWorkspace({
  activeSection,
  onNavigate,
}: {
  activeSection: string
  onNavigate: (section: string) => void
}) {
  const [phase, setPhase] = useState<Phase>('setup')
  const [selectedClassId, setSelectedClassId] = useState(assignedClasses[0].id)
  const [roster, setRoster] = useState(createDemoRoster)
  const [images, setImages] = useState<CapturePreview[]>([])
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<'all' | 'unmarked' | 'present' | 'absent'>('all')
  const [confirming, setConfirming] = useState(false)
  const [sessionDate, setSessionDate] = useState('')
  const [summary, setSummary] = useState<SessionSummary | null>(null)
  const [notice, setNotice] = useState('')
  const [qrUrl, setQrUrl] = useState('')
  const [qrImage, setQrImage] = useState('')
  const [qrExpiresAt, setQrExpiresAt] = useState<number | null>(null)
  const [remainingSeconds, setRemainingSeconds] = useState(0)
  const imageUrls = useRef<string[]>([])
  const classInfo = assignedClasses.find((item) => item.id === selectedClassId) ?? assignedClasses[0]

  useEffect(() => () => imageUrls.current.forEach((url) => URL.revokeObjectURL(url)), [])

  useEffect(() => {
    if (!qrUrl) {
      setQrImage('')
      return
    }
    let cancelled = false
    void QRCode.toDataURL(qrUrl, { width: 220, margin: 2, errorCorrectionLevel: 'M' })
      .then((image) => { if (!cancelled) setQrImage(image) })
      .catch(() => { if (!cancelled) setNotice('The QR code could not be generated. Please try again.') })
    return () => { cancelled = true }
  }, [qrUrl])

  useEffect(() => {
    if (!qrExpiresAt) {
      setRemainingSeconds(0)
      return
    }
    const updateTimer = () => {
      const next = Math.max(0, Math.ceil((qrExpiresAt - Date.now()) / 1000))
      setRemainingSeconds(next)
    }
    updateTimer()
    const timer = window.setInterval(updateTimer, 1000)
    return () => window.clearInterval(timer)
  }, [qrExpiresAt])

  const presentCount = roster.filter((student) => student.mark === 'present').length
  const absentCount = roster.filter((student) => student.mark === 'absent').length
  const excusedCount = roster.filter((student) => student.mark === 'excused').length
  const markedCount = presentCount + absentCount + excusedCount
  const filteredRoster = useMemo(() => {
    const query = search.trim().toLowerCase()
    return roster.filter((student) => {
      const matchesQuery = !query || student.id.toLowerCase().includes(query) || student.name.toLowerCase().includes(query)
      const matchesFilter = filter === 'all'
        || (filter === 'unmarked' && student.mark === null)
        || student.mark === filter
      return matchesQuery && matchesFilter
    })
  }, [filter, roster, search])

  const handleCapture = (files: File[]) => {
    const imageFiles = files.filter((file) => file.type.startsWith('image/'))
    const availableSlots = Math.max(0, 5 - images.length)
    const newImages = imageFiles.slice(0, availableSlots).map((file) => {
      const url = URL.createObjectURL(file)
      imageUrls.current.push(url)
      return { id: `${file.name}-${file.lastModified}-${url}`, name: file.name, url }
    })
    setImages((current) => [...current, ...newImages])
    if (imageFiles.length > availableSlots) setNotice('The prototype keeps up to five image previews in this session.')
    else setNotice(newImages.length ? `${newImages.length} image${newImages.length === 1 ? '' : 's'} added for local preview only.` : '')
  }

  const removeImage = (image: CapturePreview) => {
    URL.revokeObjectURL(image.url)
    imageUrls.current = imageUrls.current.filter((url) => url !== image.url)
    setImages((current) => current.filter((item) => item.id !== image.id))
  }

  const updateMark = (studentId: string, mark: Mark) => {
    setRoster((current) => current.map((student) => student.id === studentId ? { ...student, mark } : student))
  }

  const generateSessionQr = () => {
    const randomToken = typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`
    const url = new URL('/attendance/check-in', window.location.origin)
    url.searchParams.set('token', randomToken)
    setQrUrl(url.toString())
    setQrExpiresAt(Date.now() + 2 * 60 * 1000)
  }

  const startSession = () => {
    setSessionDate(new Date().toISOString().slice(0, 10))
    generateSessionQr()
    setPhase('capture')
    setNotice('')
  }

  const openReview = () => {
    setPhase('review')
    setConfirming(false)
    setNotice('')
  }

  const resetSession = () => {
    imageUrls.current.forEach((url) => URL.revokeObjectURL(url))
    imageUrls.current = []
    setImages([])
    setRoster(createDemoRoster())
    setSearch('')
    setFilter('all')
    setConfirming(false)
    setSessionDate('')
    setSummary(null)
    setPhase('setup')
    setNotice('')
  }

  const finishReview = () => {
    const date = sessionDate || new Date().toISOString().slice(0, 10)
    const total = roster.length
    const rate = total ? Math.round((presentCount / total) * 100) : 0
    setSummary({
      classId: classInfo.id,
      className: `${classInfo.subject} · ${classInfo.section}`,
      date,
      present: presentCount,
      absent: absentCount,
      excused: excusedCount,
      total,
      rate,
    })
    setPhase('complete')
    setConfirming(false)
    setNotice('Review complete in this prototype. Nothing was saved to the database.')
  }

  const headline = activeSection === 'Attendance Records'
    ? 'Attendance records'
    : activeSection === 'Reports'
      ? 'Class reports'
      : 'Take attendance'

  return (
    <section className={styles.workspace} aria-labelledby="faculty-attendance-title">
      <header className={styles.header}>
        <div>
          <p className={styles.eyebrow}><span className={styles.eyebrowDot} /> FACULTY WORKSPACE</p>
          <h1 id="faculty-attendance-title">{headline}</h1>
          <p className={styles.subtitle}>Run a class session, review each attendance decision, and confirm the final preview.</p>
        </div>
        <div className={styles.headerMeta}>
          <span className={styles.prototypeChip}>UI prototype</span>
          <span className={styles.headerClass}><CalendarDays aria-hidden="true" /> {classInfo.subject} · {classInfo.section}</span>
        </div>
      </header>

      <nav className={styles.sectionTabs} aria-label="Faculty attendance sections">
        {sections.map((section) => (
          <button key={section} type="button" className={activeSection === section ? styles.activeTab : ''} aria-current={activeSection === section ? 'page' : undefined} onClick={() => onNavigate(section)}>
            {section === 'Attendance' ? <ClipboardCheck aria-hidden="true" /> : section === 'Attendance Records' ? <Users aria-hidden="true" /> : <BarChart3 aria-hidden="true" />}
            {section}
          </button>
        ))}
      </nav>

      {activeSection === 'Attendance Records' ? (
        <RecordsView summary={summary} roster={roster} onStart={() => onNavigate('Attendance')} />
      ) : activeSection === 'Reports' ? (
        <ReportsView summary={summary} onStart={() => onNavigate('Attendance')} />
      ) : (
        <>
          <ol className={styles.stepper} aria-label="Attendance workflow">
            {(['setup', 'capture', 'review', 'complete'] as Phase[]).map((step, index) => {
              const currentIndex = ['setup', 'capture', 'review', 'complete'].indexOf(phase)
              const done = index < currentIndex
              return <li key={step} className={`${styles.step} ${phase === step ? styles.currentStep : ''} ${done ? styles.doneStep : ''}`} aria-current={phase === step ? 'step' : undefined}>
                <span>{done ? <Check aria-hidden="true" /> : index + 1}</span>
                <strong>{step === 'setup' ? 'Class' : step === 'capture' ? 'Capture' : step === 'review' ? 'Review' : 'Complete'}</strong>
              </li>
            })}
          </ol>

          {phase === 'setup' && <SetupStep selectedClassId={selectedClassId} onClassChange={(id) => { setSelectedClassId(id); setRoster(createDemoRoster()); setSummary(null) }} onStart={startSession} />}
          {phase === 'capture' && <CaptureStep
            classInfo={classInfo}
            images={images}
            notice={notice}
            qrImage={qrImage}
            qrUrl={qrUrl}
            remainingSeconds={remainingSeconds}
            onRefreshQr={generateSessionQr}
            onCapture={handleCapture}
            onRemove={removeImage}
            onContinue={openReview}
            onBack={() => setPhase('setup')}
          />}
          {phase === 'review' && <ReviewStep
            classInfo={classInfo}
            images={images}
            roster={roster}
            filteredRoster={filteredRoster}
            presentCount={presentCount}
            absentCount={absentCount}
            excusedCount={excusedCount}
            markedCount={markedCount}
            filter={filter}
            search={search}
            confirming={confirming}
            onSearch={setSearch}
            onFilter={setFilter}
            onMark={updateMark}
            onBack={() => { setPhase('capture'); setConfirming(false) }}
            onConfirm={() => setConfirming(true)}
            onFinish={finishReview}
            onCancelConfirm={() => setConfirming(false)}
          />}
          {phase === 'complete' && summary && <CompleteStep summary={summary} onRestart={resetSession} onViewRecords={() => onNavigate('Attendance Records')} onViewReports={() => onNavigate('Reports')} />}
          {notice && <p className={styles.liveNotice} role="status" aria-live="polite">{notice}</p>}
        </>
      )}
    </section>
  )
}

function SetupStep({ selectedClassId, onClassChange, onStart }: { selectedClassId: string; onClassChange: (id: string) => void; onStart: () => void }) {
  return <div className={styles.twoColumn}>
    <section className={styles.card} aria-labelledby="start-session-title">
      <div className={styles.cardHeading}><div><p className={styles.sectionKicker}>NEW SESSION</p><h2 id="start-session-title">Choose a scheduled class</h2><p>Start with one of the illustrative faculty assignments.</p></div><span className={styles.iconBubble}><CalendarDays aria-hidden="true" /></span></div>
      <label className={styles.fieldLabel} htmlFor="attendance-class">Class and section</label>
      <select id="attendance-class" className={styles.select} value={selectedClassId} onChange={(event) => onClassChange(event.target.value)}>
        {assignedClasses.map((item) => <option key={item.id} value={item.id}>{item.subject} · {item.section} — {item.time}</option>)}
      </select>
      <div className={styles.sessionMeta}>
        <div><span>Room</span><strong>{assignedClasses.find((item) => item.id === selectedClassId)?.room}</strong></div>
        <div><span>Roster</span><strong>8 demo entries</strong></div>
        <div><span>Mode</span><strong>Faculty review</strong></div>
      </div>
      <button className={styles.primaryButton} type="button" onClick={onStart}>Start attendance session <ChevronRight aria-hidden="true" /></button>
      <p className={styles.cardFootnote}>Class assignments and roster are illustrative placeholders, not connected to institutional records.</p>
    </section>
    <aside className={styles.sideColumn}>
      <section className={styles.card} aria-labelledby="today-schedule-title">
        <div className={styles.cardHeading}><div><p className={styles.sectionKicker}>TODAY</p><h2 id="today-schedule-title">Teaching schedule</h2></div><Clock3 className={styles.headingIcon} aria-hidden="true" /></div>
        <div className={styles.scheduleList}>{assignedClasses.map((item) => <div className={styles.scheduleRow} key={item.id}><span className={styles.scheduleTime}>{item.time}</span><span className={styles.scheduleInfo}><strong>{item.subject} · {item.section}</strong><small>{item.room}</small></span><span className={item.id === selectedClassId ? styles.scheduleCurrent : styles.scheduleDot} aria-label={item.id === selectedClassId ? 'Selected class' : undefined} /></div>)}</div>
      </section>
      <section className={`${styles.card} ${styles.modelCard}`} aria-labelledby="model-status-title">
        <div className={styles.cardHeading}><div><p className={styles.sectionKicker}>ATTENDANCE METHOD</p><h2 id="model-status-title">Manual review</h2></div><span className={styles.iconBubble}><ClipboardCheck aria-hidden="true" /></span></div>
        <span className={styles.statusPill}><span /> Faculty controlled</span>
        <p>Photos are reference material. Faculty review and mark every attendance decision; no recognition is performed.</p>
      </section>
    </aside>
  </div>
}

function CaptureStep({
  classInfo,
  images,
  notice,
  qrImage,
  qrUrl,
  remainingSeconds,
  onRefreshQr,
  onCapture,
  onRemove,
  onContinue,
  onBack,
}: {
  classInfo: (typeof assignedClasses)[number]
  images: CapturePreview[]
  notice: string
  qrImage: string
  qrUrl: string
  remainingSeconds: number
  onRefreshQr: () => void
  onCapture: (files: File[]) => void
  onRemove: (image: CapturePreview) => void
  onContinue: () => void
  onBack: () => void
}) {
  const minutes = String(Math.floor(remainingSeconds / 60)).padStart(2, '0')
  const seconds = String(remainingSeconds % 60).padStart(2, '0')
  const qrExpired = remainingSeconds <= 0
  const videoRef = useRef<HTMLVideoElement>(null)
  const [cameraActive, setCameraActive] = useState(false)
  const [cameraReady, setCameraReady] = useState(false)
  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null)
  const [cameraError, setCameraError] = useState('')
  const [cameraBusy, setCameraBusy] = useState(false)

  useEffect(() => {
    if (!cameraStream || !videoRef.current) return
    videoRef.current.srcObject = cameraStream
    void videoRef.current.play().catch(() => {
      setCameraError('The camera opened, but its preview could not start. Close it and try again.')
    })
    return () => {
      cameraStream.getTracks().forEach((track) => track.stop())
    }
  }, [cameraStream])

  const stopCamera = () => {
    cameraStream?.getTracks().forEach((track) => track.stop())
    setCameraStream(null)
    setCameraActive(false)
    setCameraReady(false)
  }

  const startCamera = async () => {
    setCameraError('')
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError('Live camera access is unavailable in this browser. Use a secure HTTPS page or choose a photo below.')
      return
    }
    setCameraBusy(true)
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { exact: 'user' } }, audio: false })
      setCameraStream(stream)
      setCameraActive(true)
    } catch (error) {
      const name = error instanceof DOMException ? error.name : ''
      setCameraError(name === 'NotAllowedError'
        ? 'Camera access is blocked. Allow camera access for this site on your device, then try again.'
        : name === 'NotFoundError' || name === 'OverconstrainedError'
          ? 'No front-facing camera is available on this device. Choose photos instead.'
          : 'The camera could not be opened. Check that another app is not using it, then try again.')
    } finally {
      setCameraBusy(false)
    }
  }

  const takePhoto = () => {
    const video = videoRef.current
    if (!video || !cameraReady || !video.videoWidth || images.length >= 5) return
    const canvas = document.createElement('canvas')
    canvas.width = video.videoWidth
    canvas.height = video.videoHeight
    canvas.getContext('2d')?.drawImage(video, 0, 0, canvas.width, canvas.height)
    canvas.toBlob((blob) => {
      if (blob) onCapture([new File([blob], `classroom-${Date.now()}.jpg`, { type: 'image/jpeg' })])
    }, 'image/jpeg', 0.9)
  }

  return <div className={styles.twoColumn}>
    <section className={styles.card} aria-labelledby="capture-title">
      <div className={styles.cardHeading}><div><p className={styles.sectionKicker}>STEP 2 · {classInfo.subject.toUpperCase()}</p><h2 id="capture-title">Take classroom photos</h2><p>Open your front-facing camera, take one or more photos, then continue to review the roster manually.</p></div><span className={styles.iconBubble}><Camera aria-hidden="true" /></span></div>
      <div className={styles.captureDrop}>
        <span className={styles.captureIcon}><FileImage aria-hidden="true" /></span>
        <strong>{images.length ? `${images.length} image${images.length === 1 ? '' : 's'} selected` : 'No classroom images added'}</strong>
        <span>Take up to 5 photos · images stay on this device in this prototype</span>
        <div className={styles.cameraActions}>
          {!cameraActive ? <button className={styles.primaryButton} type="button" onClick={startCamera} disabled={cameraBusy || images.length >= 5}><Camera aria-hidden="true" />{cameraBusy ? 'Opening front camera…' : 'Open front-facing camera'}</button> : <><button className={styles.primaryButton} type="button" onClick={takePhoto} disabled={!cameraReady || images.length >= 5}><Camera aria-hidden="true" />Take photo</button><button className={styles.secondaryButton} type="button" onClick={stopCamera}>Close camera</button></>}
          <label className={styles.secondaryButton} htmlFor="classroom-image-capture"><FileImage aria-hidden="true" /> Choose photos</label>
        </div>
        <input id="classroom-image-capture" className={styles.visuallyHidden} type="file" accept="image/*" multiple onChange={(event) => { onCapture(Array.from(event.currentTarget.files ?? [])); event.currentTarget.value = '' }} aria-describedby="capture-help" />
        <small id="capture-help">Opens a live preview from your front-facing camera. Allow camera access on your device when prompted. Photos are processed locally and are not uploaded.</small>
        {cameraError && <p className={styles.cameraError} role="alert">{cameraError}</p>}
        {cameraActive && <video ref={videoRef} className={styles.cameraVideo} autoPlay muted playsInline onLoadedMetadata={() => setCameraReady(true)} aria-label="Live classroom camera preview" />}
      </div>
      {images.length > 0 && <div className={styles.imageGrid} aria-label="Local image previews">{images.map((image) => <figure className={styles.imagePreview} key={image.id}><img src={image.url} alt={`Local-only preview of ${image.name}`} /><figcaption><span title={image.name}>{image.name}</span><button type="button" onClick={() => onRemove(image)} aria-label={`Remove ${image.name}`}><X aria-hidden="true" /></button></figcaption></figure>)}</div>}
      {notice && <p className={styles.liveNotice} role="status" aria-live="polite">{notice}</p>}
    </section>
    <aside className={styles.sideColumn}>
      <section className={styles.card} aria-labelledby="attendance-qr-title">
        <div className={styles.cardHeading}>
          <div>
            <p className={styles.sectionKicker}>STUDENT CHECK-IN QR</p>
            <h2 id="attendance-qr-title">Scan to mark attendance</h2>
          </div>
          <span className={styles.iconBubble}><QrCode aria-hidden="true" /></span>
        </div>
        {qrImage && (
          <div style={{ display: 'grid', justifyItems: 'center', gap: '0.65rem', padding: '0.75rem 0' }}>
            {!qrExpired && (
              <img
                src={qrImage}
                alt="Random QR code for class attendance check-in"
                style={{ width: 200, height: 200, borderRadius: 12, border: '1px solid var(--border, #e2e8f0)', background: '#fff', padding: 6 }}
              />
            )}
            <div
              role="timer"
              aria-live="polite"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.4rem',
                fontWeight: 700,
                fontSize: '1.05rem',
                fontVariantNumeric: 'tabular-nums',
                color: qrExpired ? '#dc2626' : '#0f172a',
              }}
            >
              <Clock3 aria-hidden="true" style={{ width: 16, height: 16 }} />
              {qrExpired ? 'QR expired (00:00)' : `Expires in ${minutes}:${seconds}`}
            </div>
            {qrUrl && (
              <a href={qrUrl} target="_blank" rel="noreferrer" style={{ fontSize: '0.85rem', textDecoration: 'underline' }}>
                Open student check-in page
              </a>
            )}
          </div>
        )}
        <div className={styles.stepActions}>
          <button type="button" className={styles.secondaryButton} onClick={onRefreshQr}>
            <QrCode aria-hidden="true" /> {qrExpired ? 'Generate new QR' : 'Regenerate QR'}
          </button>
        </div>
      </section>
      <section className={styles.card} aria-labelledby="manual-review-next-title">
        <div className={styles.cardHeading}><div><p className={styles.sectionKicker}>NEXT STEP</p><h2 id="manual-review-next-title">Manual roster review</h2></div><ClipboardCheck className={styles.headingIcon} aria-hidden="true" /></div>
        <p className={styles.captureGuidance}>Photos are reference material only. You will mark each student present, absent, or excused yourself.</p>
        <div className={styles.stepActions}><button type="button" className={styles.textButton} onClick={onBack}>Back to class</button><button type="button" className={styles.primaryButton} onClick={onContinue} disabled={!images.length}>Continue to manual review <ChevronRight aria-hidden="true" /></button></div>
      </section>
    </aside>
  </div>
}

function ReviewStep({
  classInfo,
  images,
  roster,
  filteredRoster,
  presentCount,
  absentCount,
  excusedCount,
  markedCount,
  filter,
  search,
  confirming,
  onSearch,
  onFilter,
  onMark,
  onBack,
  onConfirm,
  onFinish,
  onCancelConfirm,
}: {
  classInfo: (typeof assignedClasses)[number]
  images: CapturePreview[]
  roster: DemoStudent[]
  filteredRoster: DemoStudent[]
  presentCount: number
  absentCount: number
  excusedCount: number
  markedCount: number
  filter: 'all' | 'unmarked' | 'present' | 'absent'
  search: string
  confirming: boolean
  onSearch: (value: string) => void
  onFilter: (value: 'all' | 'unmarked' | 'present' | 'absent') => void
  onMark: (studentId: string, mark: Mark) => void
  onBack: () => void
  onConfirm: () => void
  onFinish: () => void
  onCancelConfirm: () => void
}) {
  const unmarkedCount = roster.length - markedCount
  return <div className={styles.reviewLayout}>
    <section className={styles.card} aria-labelledby="review-title">
      <div className={styles.cardHeading}><div><p className={styles.sectionKicker}>STEP 3 · {classInfo.section}</p><h2 id="review-title">Manual attendance review</h2><p>Use the classroom photos as reference and mark each student yourself.</p></div><span className={styles.iconBubble}><ClipboardCheck aria-hidden="true" /></span></div>
      {images.length > 0 && <div className={styles.reviewPhotos} aria-label="Captured classroom photos">{images.map((image) => <figure key={image.id}><img src={image.url} alt={`Captured classroom reference: ${image.name}`} /><figcaption>{image.name}</figcaption></figure>)}</div>}
      <div className={styles.recognitionCounts} aria-label="Manual review progress"><div><span>Photos added</span><strong>{images.length}</strong></div><div><span>Students marked</span><strong>{markedCount} of {roster.length}</strong></div><div><span>Still to review</span><strong>{roster.length - markedCount}</strong></div></div>
      <div className={styles.rosterToolbar}>
        <label className={styles.searchBox}><span className={styles.visuallyHidden}>Search demo roster</span><input value={search} onChange={(event) => onSearch(event.target.value)} placeholder="Search student ID or name" /></label>
        <div className={styles.filterGroup} role="group" aria-label="Filter roster">
          {(['all', 'unmarked', 'present', 'absent'] as const).map((value) => <button type="button" key={value} className={filter === value ? styles.activeFilter : ''} aria-pressed={filter === value} onClick={() => onFilter(value)}>{value === 'all' ? 'All' : value === 'unmarked' ? 'Needs review' : value[0].toUpperCase() + value.slice(1)}</button>)}
        </div>
      </div>
      <div className={styles.rosterTableWrap}>
        <table className={styles.rosterTable}>
          <thead><tr><th scope="col">Demo roster</th><th scope="col">Faculty mark</th></tr></thead>
          <tbody>{filteredRoster.map((student) => <tr key={student.id}><th scope="row"><span className={styles.studentName}>{student.name}</span><span className={styles.studentId}>{student.id}</span></th><td><div className={styles.markGroup} role="group" aria-label={`Manual attendance for ${student.name}`}>
            {(['present', 'absent', 'excused'] as const).map((mark) => <button type="button" key={mark} className={`${student.mark === mark ? styles[`mark_${mark}`] : ''}`} aria-pressed={student.mark === mark} onClick={() => onMark(student.id, student.mark === mark ? null : mark)}>{mark[0].toUpperCase() + mark.slice(1)}</button>)}
          </div></td></tr>)}</tbody>
        </table>
        {filteredRoster.length === 0 && <div className={styles.emptyFilter}>No demo roster rows match this filter.</div>}
      </div>
      <div className={styles.rosterFooter}><span>{markedCount} marked · {unmarkedCount} need review</span><span>{classRosterSummary(classInfo, roster.length)}</span></div>
    </section>
    <aside className={styles.reviewAside}>
      <section className={styles.card} aria-labelledby="session-summary-title">
        <div className={styles.cardHeading}><div><p className={styles.sectionKicker}>SESSION SUMMARY</p><h2 id="session-summary-title">{classInfo.subject} · {classInfo.section}</h2></div></div>
        <div className={styles.summaryRows}><div><span>Present</span><strong>{presentCount}</strong></div><div><span>Absent</span><strong>{absentCount}</strong></div><div><span>Excused</span><strong>{excusedCount}</strong></div><div><span>Awaiting manual mark</span><strong>{unmarkedCount}</strong></div></div>
      </section>
      <section className={styles.card} aria-labelledby="submission-title">
        <div className={styles.cardHeading}><div><p className={styles.sectionKicker}>FINAL CHECK</p><h2 id="submission-title">Faculty confirmation</h2></div><CheckCircle2 className={styles.headingIcon} aria-hidden="true" /></div>
        <p className={styles.confirmCopy}>Review every mark before completing the prototype flow. No official record will be submitted or saved.</p>
        {confirming ? <div className={styles.confirmBox} role="alert"><strong>Confirm this preview?</strong><span>{unmarkedCount ? `${unmarkedCount} students still need a manual mark.` : 'All demo students have a manual mark.'} This only updates the page preview.</span><div><button type="button" className={styles.textButton} onClick={onCancelConfirm}>Go back</button><button type="button" className={styles.primaryButton} onClick={onFinish} disabled={unmarkedCount > 0}>Confirm preview <Check aria-hidden="true" /></button></div></div> : <button type="button" className={styles.primaryButton} onClick={onConfirm}>Review final submission <ChevronRight aria-hidden="true" /></button>}
        <button type="button" className={styles.textButton} onClick={onBack}>Back to image capture</button>
      </section>
    </aside>
  </div>
}

function CompleteStep({ summary, onRestart, onViewRecords, onViewReports }: { summary: SessionSummary; onRestart: () => void; onViewRecords: () => void; onViewReports: () => void }) {
  return <section className={`${styles.card} ${styles.completeCard}`} aria-labelledby="complete-title">
    <span className={styles.completeIcon}><CheckCircle2 aria-hidden="true" /></span>
    <p className={styles.sectionKicker}>PREVIEW FLOW COMPLETE</p>
    <h2 id="complete-title">Faculty review finished</h2>
    <p>{summary.className} · {summary.date}</p>
    <div className={styles.completeStats}><div><strong>{summary.present}</strong><span>Present</span></div><div><strong>{summary.absent}</strong><span>Absent</span></div><div><strong>{summary.excused}</strong><span>Excused</span></div><div><strong>{summary.rate}%</strong><span>Preview rate</span></div></div>
    <div className={styles.completionNotice} role="note"><TriangleAlert aria-hidden="true" /><span>This summary exists only in the current page session. It is not an official attendance record and will be cleared when you leave or reload.</span></div>
    <div className={styles.completeActions}><button type="button" className={styles.primaryButton} onClick={onViewRecords}>View records <ChevronRight aria-hidden="true" /></button><button type="button" className={styles.secondaryButton} onClick={onViewReports}>Open report</button><button type="button" className={styles.textButton} onClick={onRestart}>Start another session</button></div>
  </section>
}

function RecordsView({ summary, roster, onStart }: { summary: SessionSummary | null; roster: DemoStudent[]; onStart: () => void }) {
  return <section className={styles.card} aria-labelledby="records-title">
    <div className={styles.cardHeading}><div><p className={styles.sectionKicker}>IN-MEMORY PREVIEW</p><h2 id="records-title">Recent session records</h2><p>Only a completed session in the current page memory can appear here.</p></div><ClipboardCheck className={styles.headingIcon} aria-hidden="true" /></div>
    {summary ? <div className={styles.recordBlock}><div className={styles.recordHeader}><span className={styles.statusPill}><span /> Preview only</span><strong>{summary.className}</strong><span>{summary.date}</span></div><div className={styles.recordMetrics}><span>{summary.present} present</span><span>{summary.absent} absent</span><span>{summary.excused} excused</span><span>{summary.rate}% preview rate</span></div><div className={styles.rosterTableWrap}><table className={styles.rosterTable}><thead><tr><th scope="col">Demo student</th><th scope="col">Manual mark</th></tr></thead><tbody>{roster.map((student) => <tr key={student.id}><th scope="row"><span className={styles.studentName}>{student.name}</span><span className={styles.studentId}>{student.id}</span></th><td><span className={`${styles.recordMark} ${student.mark ? styles[`mark_${student.mark}`] : ''}`}>{student.mark ? student.mark[0].toUpperCase() + student.mark.slice(1) : 'Not marked'}</span></td></tr>)}</tbody></table></div></div> : <div className={styles.emptyState}><span className={styles.emptyIcon}><Users aria-hidden="true" /></span><h3>No attendance records in this session</h3><p>Complete a manual review to see a temporary preview here. Real records require secure authentication and database setup.</p><button type="button" className={styles.primaryButton} onClick={onStart}>Start attendance <ChevronRight aria-hidden="true" /></button></div>}
  </section>
}

function ReportsView({ summary, onStart }: { summary: SessionSummary | null; onStart: () => void }) {
  return <section className={styles.card} aria-labelledby="reports-title">
    <div className={styles.cardHeading}><div><p className={styles.sectionKicker}>FACULTY REPORTS</p><h2 id="reports-title">Attendance summary</h2><p>Class-wise metrics are calculated only from the current in-memory prototype session.</p></div><BarChart3 className={styles.headingIcon} aria-hidden="true" /></div>
    {summary ? <><div className={styles.reportGrid}><div className={styles.reportMetric}><span>Class</span><strong>{summary.className}</strong><small>Illustrative assignment</small></div><div className={styles.reportMetric}><span>Present rate</span><strong>{summary.rate}%</strong><small>{summary.present} of {summary.total} demo students</small></div><div className={styles.reportMetric}><span>Absences</span><strong>{summary.absent}</strong><small>{summary.excused} excused</small></div><div className={styles.reportMetric}><span>Session date</span><strong>{summary.date}</strong><small>Current page session</small></div></div><div className={styles.reportDetail}><div><strong>Manual review breakdown</strong><span>Not an official academic report</span></div><div className={styles.breakdownBar} role="img" aria-label={`${summary.present} present, ${summary.absent} absent, ${summary.excused} excused out of ${summary.total} demo students`}><span className={styles.presentBar} style={{ width: `${summary.total ? summary.present / summary.total * 100 : 0}%` }} /><span className={styles.absentBar} style={{ width: `${summary.total ? summary.absent / summary.total * 100 : 0}%` }} /><span className={styles.excusedBar} style={{ width: `${summary.total ? summary.excused / summary.total * 100 : 0}%` }} /></div><div className={styles.legend}><span><i className={styles.presentLegend} />Present {summary.present}</span><span><i className={styles.absentLegend} />Absent {summary.absent}</span><span><i className={styles.excusedLegend} />Excused {summary.excused}</span></div></div></> : <div className={styles.emptyState}><span className={styles.emptyIcon}><BarChart3 aria-hidden="true" /></span><h3>No report data available</h3><p>There are no completed session previews in this page session. No sample rates or recognition results are shown.</p><button type="button" className={styles.primaryButton} onClick={onStart}>Start an attendance preview <ChevronRight aria-hidden="true" /></button></div>}
  </section>
}

function classRosterSummary(classInfo: (typeof assignedClasses)[number], total: number) {
  return `${classInfo.subject} · ${total} demo students`
}
