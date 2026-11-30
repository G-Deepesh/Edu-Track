'use client'

import { useEffect, useRef, useState } from 'react'
import { Camera, Check, CircleStop, ScanFace } from 'lucide-react'
import { markAttendance } from '@/app/actions/erp'
import { compareAttendanceFace, type FaceCandidate } from '@/lib/face-match-opencv'
import styles from './faculty-manual-attendance.module.css'

type RosterStudent = { id: string; name: string; faceEnrolled: boolean; status: string | null }

export default function FacultyFaceAttendance({
  classSubjectId,
  sessionDate,
  students,
  onMarked,
}: {
  classSubjectId: string
  sessionDate: string
  students: RosterStudent[]
  onMarked: () => void
}) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const [active, setActive] = useState(false)
  const [scanning, setScanning] = useState(false)
  const [savingId, setSavingId] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [candidates, setCandidates] = useState<FaceCandidate[]>([])

  useEffect(() => {
    if (videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current
      void videoRef.current.play().catch(() => setError('Camera preview could not start. Stop the camera and try again.'))
    }
  }, [active])

  useEffect(() => () => streamRef.current?.getTracks().forEach((track) => track.stop()), [])

  async function startCamera() {
    setError('')
    setMessage('Requesting camera access…')
    if (!navigator.mediaDevices?.getUserMedia) {
      setError('Camera access needs HTTPS and a supported browser.')
      setMessage('')
      return
    }
    try {
      streamRef.current = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'user' }, width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false })
      setActive(true)
      setCandidates([])
      setMessage('Camera ready. Scan one student at a time; frames stay in this browser and are not saved.')
    } catch (reason) {
      const name = reason instanceof DOMException ? reason.name : ''
      setError(name === 'NotAllowedError' ? 'Camera permission was denied. Allow camera access for this site, then try again.' : name === 'NotFoundError' ? 'No camera was found on this device.' : 'The camera could not be opened. Check that another app is not using it.')
      setMessage('')
    }
  }

  function stopCamera() {
    streamRef.current?.getTracks().forEach((track) => track.stop())
    streamRef.current = null
    setActive(false)
    setCandidates([])
    setMessage('Camera stopped.')
  }

  async function scanFrame() {
    const video = videoRef.current
    if (!video || video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) {
      setError('Wait for the camera preview before scanning.')
      return
    }
    const enrolledStudents = students.filter((student) => student.faceEnrolled)
    if (!enrolledStudents.length) {
      setError('No students in this class have opted in to face enrollment. Use manual attendance instead.')
      return
    }
    setScanning(true)
    setCandidates([])
    setError('')
    setMessage('Checking the frame and comparing it with enrolled class references…')
    const canvas = document.createElement('canvas')
    canvas.width = 640
    canvas.height = Math.round(640 * (video.videoHeight / Math.max(video.videoWidth, 1)))
    const context = canvas.getContext('2d', { willReadFrequently: true })
    if (!context) {
      setError('Could not prepare a camera frame.')
      setScanning(false)
      return
    }
    context.drawImage(video, 0, 0, canvas.width, canvas.height)
    try {
      const results = await compareAttendanceFace(canvas, enrolledStudents, classSubjectId)
      setCandidates(results)
      setMessage(results.length ? 'Review possible matches below. A similarity score is not identity verification.' : 'No close feature matches found. Use the manual roster to record attendance; do not infer absence from this scan.')
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'The frame could not be compared. Use manual attendance instead.')
      setMessage('')
    } finally {
      setScanning(false)
      canvas.width = 0
      canvas.height = 0
    }
  }

  async function confirmCandidate(candidate: FaceCandidate) {
    setSavingId(candidate.studentId)
    setError('')
    setMessage('')
    try {
      await markAttendance({ classSubjectId, studentId: candidate.studentId, sessionDate, status: 'present', note: 'Faculty-confirmed OpenCV feature-match suggestion' })
      setMessage(`Attendance saved for ${candidate.name}.`)
      setCandidates((current) => current.filter((item) => item.studentId !== candidate.studentId))
      onMarked()
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Attendance could not be saved. Use the manual roster to retry.')
    } finally {
      setSavingId('')
    }
  }

  return <section className={styles.cameraCard} aria-labelledby="face-attendance-title">
    <div className={styles.cameraHeading}>
      <span className={styles.cameraIcon}><ScanFace aria-hidden="true" /></span>
      <div><h3 id="face-attendance-title">OpenCV attendance suggestions</h3><p>OpenCV detects one face and compares ORB image features with opted-in class references. This is not a trained identity model or proof of identity, so a faculty member must verify each suggestion before attendance is saved. No scan frame is retained.</p></div>
    </div>
    <div className={styles.cameraControls}>
      {!active
        ? <button className={styles.cameraButton} type="button" onClick={() => void startCamera()} disabled={!classSubjectId}><Camera aria-hidden="true" />Start camera</button>
        : <button className={styles.cameraButton} type="button" onClick={stopCamera}><CircleStop aria-hidden="true" />Stop camera</button>}
      {active && <button className={styles.cameraButton} type="button" onClick={() => void scanFrame()} disabled={scanning || savingId !== ''}>{scanning ? 'Comparing…' : 'Scan one student'}</button>}
      <span>{students.filter((student) => student.faceEnrolled).length} opted-in references · {students.length} enrolled students</span>
    </div>
    {active && <video ref={videoRef} className={styles.cameraPreview} autoPlay muted playsInline aria-label="Live front-facing camera preview" />}
    {error && <p className={styles.cameraError} role="alert">{error}</p>}
    {message && <p className={styles.cameraMessage} role="status" aria-live="polite">{message}</p>}
    {candidates.length > 0 && <div className={styles.faceCandidateList} aria-label="Possible student matches">
      {candidates.map((candidate) => <article className={styles.faceCandidate} key={candidate.studentId}>
        <img src={candidate.photoUrl} alt={`Enrolled reference photo for ${candidate.name}`} />
        <div><strong>{candidate.name}</strong><span>Feature similarity: {(candidate.similarity * 100).toFixed(0)}% (not a probability)</span></div>
        <button className={styles.saveButton} type="button" disabled={savingId !== ''} onClick={() => void confirmCandidate(candidate)}>{savingId === candidate.studentId ? 'Saving…' : <><Check aria-hidden="true" /> Confirm identity and mark present</>}</button>
      </article>)}
    </div>}
  </section>
}
