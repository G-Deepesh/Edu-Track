'use client'

import { useEffect, useRef, useState } from 'react'
import { Camera, CircleStop, ScanFace } from 'lucide-react'
import { saveAttendanceCapture } from '@/app/actions/erp'
import styles from './faculty-manual-attendance.module.css'

type Capture = { pathname: string; capturedAt: string }

declare global {
  interface Window { cv?: any }
}

let openCvPromise: Promise<any> | undefined
function loadOpenCv() {
  openCvPromise ??= new Promise((resolve, reject) => {
    if (window.cv?.Mat) {
      resolve(window.cv)
      return
    }
    const script = document.createElement('script')
    script.src = 'https://docs.opencv.org/4.x/opencv.js'
    script.async = true
    script.onload = () => {
      const cv = window.cv
      if (!cv) {
        reject(new Error('OpenCV could not initialize. Check your network connection and try again.'))
      } else if (cv.Mat) {
        resolve(cv)
      } else {
        cv.onRuntimeInitialized = () => resolve(cv)
      }
    }
    script.onerror = () => reject(new Error('OpenCV could not load. Check your network connection and try again.'))
    document.head.appendChild(script)
  })
  return openCvPromise
}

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
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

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
        video: { facingMode: { ideal: 'user' }, width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      })
      streamRef.current = stream
      setActive(true)
      setMessage('Camera is live. OpenCV checks the frame; a review image is saved every 3 seconds.')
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
    setMessage('Camera stopped.')
  }

  async function captureFrame() {
    const video = videoRef.current
    if (!video || video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA || busyRef.current || captures.length >= 40) return
    busyRef.current = true
    let source: any
    let gray: any
    try {
      const cv = await loadOpenCv()
      const canvas = document.createElement('canvas')
      canvas.width = 320
      canvas.height = 240
      const context = canvas.getContext('2d', { willReadFrequently: true })
      if (!context) throw new Error('Unable to prepare a camera frame.')
      context.drawImage(video, 0, 0, canvas.width, canvas.height)
      source = cv.imread(canvas)
      gray = new cv.Mat()
      cv.cvtColor(source, gray, cv.COLOR_RGBA2GRAY)
      const brightness = cv.mean(gray)[0]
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
      setMessage(`Saved review image ${new Date(saved.capturedAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}.`)
      onSaved()
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'The image could not be saved. Please try again.')
    } finally {
      source?.delete()
      gray?.delete()
      busyRef.current = false
    }
  }

  return <section className={styles.cameraCard} aria-labelledby="attendance-camera-title">
    <div className={styles.cameraHeading}>
      <span className={styles.cameraIcon}><ScanFace aria-hidden="true" /></span>
      <div><h3 id="attendance-camera-title">Live camera review</h3><p>OpenCV checks frame lighting; images are saved privately for faculty review. No face recognition or automatic attendance marking.</p></div>
    </div>
    <div className={styles.cameraControls}>
      {!active
        ? <button className={styles.cameraButton} type="button" onClick={() => void startCamera()} disabled={!classSubjectId}><Camera aria-hidden="true" />Allow front camera &amp; start capture</button>
        : <button className={styles.cameraButton} type="button" onClick={stopCamera}><CircleStop aria-hidden="true" />Stop camera</button>}
      <span>{captures.length} / 40 saved for this class and date</span>
    </div>
    {active && <video ref={videoRef} className={styles.cameraPreview} autoPlay muted playsInline aria-label="Live front-facing camera preview" />}
    {error && <p className={styles.cameraError} role="alert">{error}</p>}
    {message && <p className={styles.cameraMessage} role="status" aria-live="polite">{message}</p>}
    {captures.length > 0 && <div className={styles.captureGallery} aria-label="Saved attendance review images">
      {captures.map((capture) => <figure key={capture.pathname}>
        <img src={`/api/erp/attendance/captures?classSubjectId=${encodeURIComponent(classSubjectId)}&sessionDate=${encodeURIComponent(sessionDate)}&pathname=${encodeURIComponent(capture.pathname)}`} alt={`Saved classroom image from ${new Date(capture.capturedAt).toLocaleString()}`} />
        <figcaption>{new Date(capture.capturedAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}</figcaption>
      </figure>)}
    </div>}
  </section>
}
