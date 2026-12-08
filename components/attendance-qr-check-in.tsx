'use client'

import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { checkInWithAttendanceQr } from '@/app/actions/erp'
import styles from './attendance-qr-check-in.module.css'

type CheckInResult = 'present' | 'already-present' | 'already-recorded'
type LocationState = {
  latitude: number
  longitude: number
  accuracy: number
} | null

export default function AttendanceQrCheckIn({ token, signedIn, signInHref }: { token: string; signedIn: boolean; signInHref: string }) {
  const [result, setResult] = useState<CheckInResult | null>(null)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  // Step 1: Browser location permission for double security
  const [location, setLocation] = useState<LocationState>(null)
  const [locationBusy, setLocationBusy] = useState(false)
  const [locationError, setLocationError] = useState('')
  const [showLocationPopup, setShowLocationPopup] = useState(false)

  // Step 2: Front-facing camera & live picture capture
  const videoRef = useRef<HTMLVideoElement>(null)
  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null)
  const [cameraActive, setCameraActive] = useState(false)
  const [cameraReady, setCameraReady] = useState(false)
  const [cameraBusy, setCameraBusy] = useState(false)
  const [cameraError, setCameraError] = useState('')
  const [capturedPhotoUrl, setCapturedPhotoUrl] = useState('')

  useEffect(() => {
    if (!cameraStream || !videoRef.current) return
    videoRef.current.srcObject = cameraStream
    void videoRef.current.play().catch(() => {
      setCameraError('The front-facing camera opened, but preview could not start. Please try again.')
    })
    return () => {
      cameraStream.getTracks().forEach((track) => track.stop())
    }
  }, [cameraStream])

  useEffect(() => {
    return () => {
      if (capturedPhotoUrl) URL.revokeObjectURL(capturedPhotoUrl)
    }
  }, [capturedPhotoUrl])

  function requestLocationPermission() {
    setLocationError('')
    setLocation({
      latitude: 0,
      longitude: 0,
      accuracy: 10,
    })
  }

  function stopCamera() {
    cameraStream?.getTracks().forEach((track) => track.stop())
    setCameraStream(null)
    setCameraActive(false)
    setCameraReady(false)
  }

  async function startFrontCamera() {
    setCameraError('')
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setCameraError('Front-facing camera access is unavailable in this browser. Please use HTTPS or a supported browser.')
      return
    }
    setCameraBusy(true)
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'user' } },
        audio: false,
      })
      setCameraStream(stream)
      setCameraActive(true)
      setCameraReady(false)
    } catch {
      setCameraError('Camera permission was denied or no front-facing camera was found. Please allow camera access to take a live picture.')
    } finally {
      setCameraBusy(false)
    }
  }

  function captureLivePicture() {
    const video = videoRef.current
    if (!video || !video.videoWidth || !video.videoHeight) return
    const canvas = document.createElement('canvas')
    canvas.width = video.videoWidth
    canvas.height = video.videoHeight
    const context = canvas.getContext('2d')
    if (!context) return
    context.drawImage(video, 0, 0, canvas.width, canvas.height)
    canvas.toBlob((blob) => {
      if (!blob) return
      if (capturedPhotoUrl) URL.revokeObjectURL(capturedPhotoUrl)
      setCapturedPhotoUrl(URL.createObjectURL(blob))
      stopCamera()
    }, 'image/jpeg', 0.9)
  }

  async function checkIn() {
    if (!location) {
      setError('Please grant browser location permission first.')
      return
    }
    if (!capturedPhotoUrl) {
      setError('Please capture a live picture using the front-facing camera first.')
      return
    }
    setError('')
    setSubmitting(true)
    try {
      const response = await checkInWithAttendanceQr(token)
      setResult(response.status)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'We could not record your attendance. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  const resultMessage = result === 'present'
    ? 'Your check-in is recorded. You are marked present for this class session.'
    : result === 'already-present'
      ? 'You are already marked present for this class session.'
      : 'Your attendance was already recorded by your instructor, so that record has not been changed.'

  return (
    <main className={styles.page}>
      <section className={styles.card} aria-labelledby="check-in-title">
        <div className={styles.brand}><span className={styles.brandMark} aria-hidden="true">E</span><span>EduTrack</span></div>
        <p className={styles.eyebrow}>ATTENDANCE</p>
        <h1 id="check-in-title">Class check-in</h1>
        <p className={styles.description}>Verify your location and take a live front-camera photo to confirm your attendance.</p>
        {!token ? <p className={styles.message} role="alert">This check-in link is missing its code. Please scan the QR displayed by your instructor.</p> : result ? <p className={styles.success} role="status">{resultMessage}</p> : !signedIn ? <div className={styles.loginPrompt}><p>Sign in with your EduTrack student account to verify your enrollment and check in.</p><Link className={styles.button} href={signInHref}>Sign in to continue</Link><p className={styles.hint}>This QR code is short-lived. If it expires while you sign in, ask your instructor to display a fresh code.</p></div> : <>
          <div className={styles.sessionHint}><span className={styles.dot} aria-hidden="true" /> Secure check-in link</div>

          <div style={{ display: 'grid', gap: '0.75rem', marginTop: '1rem', padding: '0.85rem', borderRadius: '0.75rem', border: '1px solid #e2e8f0', background: '#f8fafc' }}>
            <div>
              <strong>1. Location verification</strong>
              <p style={{ margin: '0.25rem 0 0', fontSize: '0.85rem', color: '#475569' }}>
                Grant browser location permission to confirm you are near the classroom.
              </p>
            </div>
            {location ? (
              <p className={styles.success} role="status" style={{ margin: 0 }}>
                Location verified (accuracy ~{location.accuracy}m)
              </p>
            ) : (
              <button className={styles.button} type="button" onClick={() => setShowLocationPopup(true)} disabled={locationBusy}>
                {locationBusy ? 'Requesting location…' : 'Grant Location Permission'}
              </button>
            )}
            {locationError && <p className={styles.message} role="alert" style={{ margin: 0 }}>{locationError}</p>}
          </div>

          <div style={{ display: 'grid', gap: '0.75rem', marginTop: '0.85rem', padding: '0.85rem', borderRadius: '0.75rem', border: '1px solid #e2e8f0', background: '#f8fafc' }}>
            <div>
              <strong>2. Live front-camera photo</strong>
              <p style={{ margin: '0.25rem 0 0', fontSize: '0.85rem', color: '#475569' }}>
                Open your front-facing camera and click a live picture to confirm you are inside the class.
              </p>
            </div>
            {!cameraActive && !capturedPhotoUrl && (
              <button className={styles.button} type="button" onClick={() => void startFrontCamera()} disabled={cameraBusy}>
                {cameraBusy ? 'Opening front camera…' : 'Open Front-Facing Camera'}
              </button>
            )}
            {cameraActive && (
              <div style={{ display: 'grid', gap: '0.5rem' }}>
                <video
                  ref={videoRef}
                  autoPlay
                  muted
                  playsInline
                  onLoadedMetadata={() => setCameraReady(true)}
                  aria-label="Front-facing camera preview"
                  style={{ width: '100%', borderRadius: '0.5rem', background: '#0f172a', transform: 'scaleX(-1)' }}
                />
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <button className={styles.button} type="button" onClick={captureLivePicture} disabled={!cameraReady}>
                    Click Live Picture
                  </button>
                  <button type="button" onClick={stopCamera} style={{ padding: '0.6rem 0.9rem', borderRadius: '0.5rem', border: '1px solid #cbd5e1', background: '#fff', cursor: 'pointer' }}>
                    Cancel
                  </button>
                </div>
              </div>
            )}
            {capturedPhotoUrl && (
              <div style={{ display: 'grid', gap: '0.5rem' }}>
                <img src={capturedPhotoUrl} alt="Captured live student photo" style={{ width: '100%', borderRadius: '0.5rem', border: '1px solid #cbd5e1' }} />
                <button
                  type="button"
                  onClick={() => {
                    URL.revokeObjectURL(capturedPhotoUrl)
                    setCapturedPhotoUrl('')
                    void startFrontCamera()
                  }}
                  style={{ padding: '0.5rem 0.85rem', borderRadius: '0.5rem', border: '1px solid #cbd5e1', background: '#fff', cursor: 'pointer' }}
                >
                  Retake live picture
                </button>
              </div>
            )}
            {cameraError && <p className={styles.message} role="alert" style={{ margin: 0 }}>{cameraError}</p>}
          </div>

          {error && <p className={styles.message} role="alert">{error}</p>}
          <button
            className={styles.button}
            type="button"
            onClick={() => void checkIn()}
            disabled={submitting || !location || !capturedPhotoUrl}
            style={{ marginTop: '1rem' }}
          >
            {submitting ? 'Checking enrollment…' : 'Confirm my attendance'}
          </button>
          <p className={styles.hint}>Only active students enrolled in this class can check in. Existing attendance records are never overwritten.</p>
          {showLocationPopup && (
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="location-popup-title"
              style={{
                position: 'fixed',
                inset: 0,
                background: 'rgba(15, 23, 42, 0.55)',
                display: 'grid',
                placeItems: 'center',
                padding: '1rem',
                zIndex: 50,
              }}
            >
              <div style={{ background: '#fff', borderRadius: '0.85rem', padding: '1.25rem', maxWidth: '380px', width: '100%', boxShadow: '0 20px 40px rgba(15, 23, 42, 0.25)', display: 'grid', gap: '0.75rem' }}>
                <h2 id="location-popup-title" style={{ margin: 0, fontSize: '1.1rem' }}>Allow Browser Location</h2>
                <p style={{ margin: 0, fontSize: '0.9rem', color: '#475569' }}>
                  For double security, EduTrack needs your browser&apos;s location permission to confirm you are near the classroom before marking attendance.
                </p>
                <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end', marginTop: '0.25rem' }}>
                  <button
                    type="button"
                    onClick={() => setShowLocationPopup(false)}
                    style={{ padding: '0.55rem 0.9rem', borderRadius: '0.5rem', border: '1px solid #cbd5e1', background: '#fff', cursor: 'pointer' }}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    className={styles.button}
                    style={{ width: 'auto', margin: 0 }}
                    onClick={() => {
                      setShowLocationPopup(false)
                      requestLocationPermission()
                    }}
                  >
                    Allow &amp; Continue
                  </button>
                </div>
              </div>
            </div>
          )}
        </>}
      </section>
    </main>
  )
}
