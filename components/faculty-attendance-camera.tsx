'use client'

import { useEffect, useRef, useState } from 'react'
import { Camera, CircleStop, ScanFace } from 'lucide-react'
import { matchAttendanceCapture, saveAttendanceCapture } from '@/app/actions/erp'
import styles from './faculty-manual-attendance.module.css'

type Capture = { pathname: string; capturedAt: string }
type FaceMatches = Awaited<ReturnType<typeof matchAttendanceCapture>>['matches']

export default function FacultyAttendanceCamera({
  classSubjectId,
  sessionDate,
  captures,
  onSaved,
}: {
  classSubjectId: string
  sessionDate: string
  captures: Capture[]
  onSaved: () => void
}) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const busyRef = useRef(false)
  const [active, setActive] = useState(false)
  const [cameraReady, setCameraReady] = useState(false)
  const [captureBusy, setCaptureBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [faceMatches, setFaceMatches] = useState<Record<string, FaceMatches>>({})
  const [faceMatchErrors, setFaceMatchErrors] = useState<Record<string, string>>({})
  const [pendingReview, setPendingReview] = useState<{ pathname: string; matches: FaceMatches } | null>(null)

  useEffect(() => {
    const video = videoRef.current
    if (!video || !streamRef.current) return
    video.srcObject = streamRef.current
    void video.play().catch(() => setError('The camera preview could not start. Close it and try again.'))
  }, [active])

  useEffect(() => () => {
    streamRef.current?.getTracks().forEach((track) => track.stop())
  }, [])

  useEffect(() => {
    if (!active) return
    const timer = window.setInterval(() => {
      void captureFrame()
    }, 3000)
    return () => window.clearInterval(timer)
  }, [active, classSubjectId, sessionDate, captures.length])

  async function startCamera() {
    setError('')
    setMessage('Requesting camera permission…')
    if (!navigator.mediaDevices?.getUserMedia) {
      setError('Camera access requires a secure HTTPS page and a supported browser.')
      setMessage('')
      return
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { exact: 'user' }, width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      })
      streamRef.current = stream
      setActive(true)
      setCameraReady(false)
      setMessage('Front camera is live. Review images are saved privately for this class and date every three seconds; you can also capture one now.')
    } catch (reason) {
      const name = reason instanceof DOMException ? reason.name : ''
      setError(name === 'NotAllowedError'
        ? 'Camera permission was denied. Allow camera access for this site in your browser, then try again.'
        : name === 'NotFoundError'
          ? 'No camera was found on this device.'
          : 'The camera could not be opened. Check that another app is not using it.')
      setMessage('')
    }
  }

  function stopCamera() {
    streamRef.current?.getTracks().forEach((track) => track.stop())
    streamRef.current = null
    setActive(false)
    setCameraReady(false)
    setMessage('Camera stopped.')
  }

  async function captureFrame() {
    const video = videoRef.current
    if (!video || video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA || busyRef.current || captures.length >= 40) return
    busyRef.current = true
    setCaptureBusy(true)
    setError('')
    try {
      const canvas = document.createElement('canvas')
      canvas.width = 320
      canvas.height = 240
      const context = canvas.getContext('2d', { willReadFrequently: true })
      if (!context) throw new Error('Unable to prepare a camera frame.')
      context.drawImage(video, 0, 0, canvas.width, canvas.height)
      const { data } = context.getImageData(0, 0, canvas.width, canvas.height)
      let luminanceTotal = 0
      for (let index = 0; index < data.length; index += 4) {
        luminanceTotal += 0.2126 * data[index] + 0.7152 * data[index + 1] + 0.0722 * data[index + 2]
      }
      const brightness = luminanceTotal / (data.length / 4)
      if (brightness < 18 || brightness > 245) {
        setMessage('Frame skipped because lighting is too dark or overexposed.')
        return
      }
      const image = await new Promise<Blob>((resolve, reject) => canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error('Could not encode the camera frame.')), 'image/jpeg', 0.86))
      const formData = new FormData()
      formData.set('classSubjectId', classSubjectId)
      formData.set('sessionDate', sessionDate)
      formData.set('file', new File([image], `attendance-${Date.now()}.jpg`, { type: 'image/jpeg' }))
      const saved = await saveAttendanceCapture(formData)
      const capturedTime = new Date(saved.capturedAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
      setMessage(`Saved photo at ${capturedTime}. Checking enrolled students’ consented reference photos…`)
      onSaved()
      try {
        const matchForm = new FormData()
        matchForm.set('classSubjectId', classSubjectId)
        matchForm.set('file', new File([image], `attendance-match-${Date.now()}.jpg`, { type: 'image/jpeg' }))
        const result = await matchAttendanceCapture(matchForm)
        setFaceMatches((current) => ({ ...current, [saved.pathname]: result.matches }))
        if (result.matches.length > 0) {
          stopCamera()
          setPendingReview({ pathname: saved.pathname, matches: result.matches })
          setMessage(`Matching paused at ${capturedTime}. Review the suggested student photos before starting another capture.`)
        } else {
          setMessage(`No likely match for the ${capturedTime} image. Review the roster manually; take another photo when you are ready.`)
        }
      } catch (reason) {
        const detail = reason instanceof Error ? reason.message : 'Face matching could not be completed.'
        setFaceMatchErrors((current) => ({ ...current, [saved.pathname]: detail }))
        setMessage(`Saved the ${capturedTime} review image; matching was unavailable.`)
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'The image could not be saved. Please try again.')
    } finally {
      busyRef.current = false
      setCaptureBusy(false)
    }
  }

  return <section className={styles.cameraCard} aria-labelledby="attendance-camera-title">
    <div className={styles.cameraHeading}>
      <span className={styles.cameraIcon}><ScanFace aria-hidden="true" /></span>
      <div><h3 id="attendance-camera-title">Classroom photos</h3><p>Open the camera and take each photo yourself. Images are stored privately, with the class, date, faculty member, and capture time recorded for attendance review. Optional matching only suggests identities; it never marks attendance.</p></div>
    </div>
    <div className={styles.cameraControls}>
      {!active
        ? <button className={styles.cameraButton} type="button" onClick={() => void startCamera()} disabled={!classSubjectId || Boolean(pendingReview) || captures.length >= 40}><Camera aria-hidden="true" />Open camera</button>
        : <>
          <button className={styles.cameraButton} type="button" onClick={() => void captureFrame()} disabled={!cameraReady || captureBusy || captures.length >= 40}><Camera aria-hidden="true" />{captureBusy ? 'Saving photo…' : 'Take photo'}</button>
          <button className={styles.cameraButton} type="button" onClick={stopCamera}><CircleStop aria-hidden="true" />Close camera</button>
        </>}
      <span>{captures.length} / 40 saved for this class and date</span>
    </div>
    {active && <video ref={videoRef} className={styles.cameraPreview} autoPlay muted playsInline onLoadedMetadata={() => setCameraReady(true)} aria-label="Live front-facing camera preview" />}
    {error && <p className={styles.cameraError} role="alert">{error}</p>}
    {message && <p className={styles.cameraMessage} role="status" aria-live="polite">{message}</p>}
    {pendingReview && <section className={styles.matchReviewPanel} aria-labelledby="match-review-title">
      <div><h4 id="match-review-title">Review possible student matches</h4><p>Compare each reference photo with the student in class. Recognition is only a suggestion and will not change attendance.</p></div>
      <ul className={styles.captureMatches} aria-label="Students suggested for manual review">{pendingReview.matches.map((match) => <li key={match.studentId}>
        <img className={styles.captureMatchPhoto} src={match.imageUrl} alt={`Reference photo for ${match.name}`} />
        <span className={styles.captureMatchDetails}><strong>{match.name}</strong><small>{match.studentNumber || 'Student ID not set'}</small></span>
        <span className={styles.captureMatchConfidence}>{Math.round(match.confidence * 100)}%<small>possible match</small></span>
      </li>)}</ul>
      <button className={styles.reviewMatchesButton} type="button" onClick={() => { setPendingReview(null); setMessage('Manual review acknowledged. Start the camera again when you are ready.') }}>I&apos;ve reviewed these suggestions</button>
    </section>}
    {captures.length > 0 && <div className={styles.captureGallery} aria-label="Saved attendance review images">
      {captures.map((capture) => <figure key={capture.pathname}>
        <img src={`/api/erp/attendance/captures?classSubjectId=${encodeURIComponent(classSubjectId)}&sessionDate=${encodeURIComponent(sessionDate)}&pathname=${encodeURIComponent(capture.pathname)}`} alt={`Saved classroom image from ${new Date(capture.capturedAt).toLocaleString()}`} />
        <figcaption>
          <span>{new Date(capture.capturedAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}</span>
          {faceMatchErrors[capture.pathname] && <small className={styles.captureMatchError}>Matching unavailable: {faceMatchErrors[capture.pathname]}</small>}
          {faceMatches[capture.pathname] && (faceMatches[capture.pathname].length > 0
            ? <ul className={styles.captureMatches} aria-label="Possible student matches for faculty review">{faceMatches[capture.pathname].slice(0, 3).map((match) => <li key={match.studentId}><img className={styles.captureMatchPhoto} src={match.imageUrl} alt={`Reference photo for ${match.name}`} /><span className={styles.captureMatchDetails}><strong>{match.name}</strong><small>{match.studentNumber || 'Student ID not set'}</small></span><span className={styles.captureMatchConfidence}>{Math.round(match.confidence * 100)}%<small>possible match</small></span></li>)}</ul>
            : <small className={styles.captureMatchEmpty}>No likely match; verify manually.</small>)}
        </figcaption>
      </figure>)}
    </div>}
  </section>
}
