'use client'

import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { Camera, CheckCircle2, MapPin, RotateCcw } from 'lucide-react'
import { checkInWithAttendanceQr } from '@/app/actions/erp'
import styles from './attendance-qr-check-in.module.css'

type CheckInResult = 'pending' | 'approved' | 'rejected'
type LocationReading = { latitude: number; longitude: number; accuracy: number }

export default function AttendanceQrCheckIn({ token, signedIn, signInHref }: { token: string; signedIn: boolean; signInHref: string }) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const [location, setLocation] = useState<LocationReading | null>(null)
  const [selfie, setSelfie] = useState<File | null>(null)
  const [selfiePreview, setSelfiePreview] = useState('')
  const [cameraActive, setCameraActive] = useState(false)
  const [cameraReady, setCameraReady] = useState(false)
  const [cameraError, setCameraError] = useState('')
  const [consent, setConsent] = useState(false)
  const [result, setResult] = useState<CheckInResult | null>(null)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!selfie) {
      setSelfiePreview('')
      return
    }
    const url = URL.createObjectURL(selfie)
    setSelfiePreview(url)
    return () => URL.revokeObjectURL(url)
  }, [selfie])

  useEffect(() => {
    if (!cameraActive || !videoRef.current || !streamRef.current) return
    videoRef.current.srcObject = streamRef.current
    void videoRef.current.play().catch(() => setCameraError('The camera opened, but its preview could not start.'))
  }, [cameraActive])

  useEffect(() => () => streamRef.current?.getTracks().forEach((track) => track.stop()), [])

  function stopCamera() {
    streamRef.current?.getTracks().forEach((track) => track.stop())
    streamRef.current = null
    setCameraActive(false)
    setCameraReady(false)
  }

  function requestLocation() {
    setError('')
    setNotice('Requesting your device location…')
    if (!navigator.geolocation) {
      setNotice('')
      setError('Location is unavailable in this browser. Open this check-in page on a device with location services enabled.')
      return
    }
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocation({ latitude: position.coords.latitude, longitude: position.coords.longitude, accuracy: position.coords.accuracy })
        setNotice(`Location received with approximately ${Math.round(position.coords.accuracy)} m accuracy. Your exact coordinates are not saved.`)
      },
      (reason) => {
        setNotice('')
        setError(reason.code === reason.PERMISSION_DENIED
          ? 'Location permission was denied. Allow location access for this site, then try again.'
          : reason.code === reason.TIMEOUT
            ? 'Location took too long. Move near a window or enable precise location and try again.'
            : 'Your location could not be read. Check device location services and try again.')
      },
      { enableHighAccuracy: true, timeout: 15_000, maximumAge: 0 },
    )
  }

  async function openSelfieCamera() {
    setError('')
    setCameraError('')
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError('Camera access requires a secure HTTPS page and a supported browser.')
      return
    }
    setBusy(true)
    try {
      streamRef.current = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'user' }, width: { ideal: 960 }, height: { ideal: 720 } }, audio: false })
      setCameraActive(true)
    } catch (reason) {
      const name = reason instanceof DOMException ? reason.name : ''
      setCameraError(name === 'NotAllowedError'
        ? 'Camera permission was denied. Allow camera access for this site, then try again.'
        : name === 'NotFoundError'
          ? 'No front-facing camera was found on this device.'
          : 'The front-facing camera could not be opened. Close other camera apps and try again.')
    } finally {
      setBusy(false)
    }
  }

  async function takeSelfie() {
    const video = videoRef.current
    if (!video || !cameraReady || !video.videoWidth || !video.videoHeight) return
    const scale = Math.min(1, 720 / Math.max(video.videoWidth, video.videoHeight))
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(video.videoWidth * scale)
    canvas.height = Math.round(video.videoHeight * scale)
    const context = canvas.getContext('2d')
    if (!context) {
      setCameraError('The selfie could not be prepared. Please try again.')
      return
    }
    context.drawImage(video, 0, 0, canvas.width, canvas.height)
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.78))
    if (!blob) {
      setCameraError('The selfie could not be prepared. Please try again.')
      return
    }
    setSelfie(new File([blob], `attendance-selfie-${Date.now()}.jpg`, { type: 'image/jpeg' }))
    stopCamera()
    setCameraError('')
    setNotice('Selfie captured. Review the preview, then submit it for your teacher to verify.')
  }

  async function submitCheckIn() {
    if (!location || !selfie || !consent) return
    setError('')
    setBusy(true)
    const formData = new FormData()
    formData.set('token', token)
    formData.set('latitude', String(location.latitude))
    formData.set('longitude', String(location.longitude))
    formData.set('accuracy', String(location.accuracy))
    formData.set('consent', 'true')
    formData.set('file', selfie)
    try {
      const response = await checkInWithAttendanceQr(formData)
      setResult(response.status)
      setNotice('')
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Your check-in could not be submitted. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  const resultMessage = result === 'pending'
    ? 'Selfie submitted for your teacher to verify. You are not marked present until the teacher approves it.'
    : result === 'approved'
      ? 'Your teacher has already verified this check-in.'
      : 'This check-in was already reviewed. Please contact your teacher if you think this was a mistake.'

  return (
    <main className={styles.page}>
      <section className={styles.card} aria-labelledby="check-in-title">
        <div className={styles.brand}><span className={styles.brandMark} aria-hidden="true">E</span><span>EduTrack</span></div>
        <p className={styles.eyebrow}>ATTENDANCE</p>
        <h1 id="check-in-title">Class check-in</h1>
        <p className={styles.description}>Verify you are near the classroom and send a selfie for your teacher to review.</p>
        {!token ? <p className={styles.message} role="alert">This check-in link is missing its code. Please scan the QR displayed by your instructor.</p> : result ? <p className={styles.success} role="status"><CheckCircle2 aria-hidden="true" />{resultMessage}</p> : !signedIn ? <div className={styles.loginPrompt}><p>Sign in with your EduTrack student account to verify your enrollment and check in.</p><Link className={styles.button} href={signInHref}>Sign in to continue</Link><p className={styles.hint}>This QR expires after two minutes. If it expires while you sign in, ask your instructor to display a fresh code.</p></div> : <>
          <div className={styles.sessionHint}><span className={styles.dot} aria-hidden="true" /> Short-lived secure check-in</div>
          <label className={styles.consent}><input type="checkbox" checked={consent} onChange={(event) => setConsent(event.target.checked)} /><span>I agree to share my approximate location and a selfie with my teacher for this attendance check. My exact coordinates are used for the distance check and are not stored.</span></label>
          {error && <p className={styles.message} role="alert">{error}</p>}
          {cameraError && <p className={styles.message} role="alert">{cameraError}</p>}
          {notice && <p className={styles.hint} role="status" aria-live="polite">{notice}</p>}
          {!location ? <button className={styles.button} type="button" onClick={requestLocation} disabled={!consent || busy}><MapPin aria-hidden="true" />Share location to continue</button> : <div className={styles.locationReady}><MapPin aria-hidden="true" /><span>Location permission granted<small>Approx. {Math.round(location.accuracy)} m accuracy</small></span></div>}
          {location && !selfie && !cameraActive && <button className={styles.button} type="button" onClick={() => void openSelfieCamera()} disabled={!consent || busy}><Camera aria-hidden="true" />{busy ? 'Opening camera…' : 'Open selfie camera'}</button>}
          {cameraActive && <div className={styles.cameraStage}><video ref={videoRef} autoPlay muted playsInline onLoadedMetadata={() => setCameraReady(true)} aria-label="Live selfie camera preview" /><div className={styles.captureActions}><button className={styles.button} type="button" onClick={() => void takeSelfie()} disabled={!cameraReady}><Camera aria-hidden="true" />Take selfie</button><button className={styles.secondaryButton} type="button" onClick={stopCamera}>Close camera</button></div></div>}
          {selfie && selfiePreview && <div className={styles.selfieStage}><img src={selfiePreview} alt="Preview of your attendance selfie" /><button className={styles.secondaryButton} type="button" onClick={() => { setSelfie(null); void openSelfieCamera() }} disabled={busy}><RotateCcw aria-hidden="true" />Retake selfie</button></div>}
          {location && selfie && <button className={styles.button} type="button" onClick={() => void submitCheckIn()} disabled={!consent || busy}>{busy ? 'Submitting securely…' : 'Submit for teacher review'}</button>}
          <p className={styles.hint}>The QR expires after two minutes. Location is an approximate proximity check, not proof of identity; your teacher makes the final attendance decision.</p>
        </>}
      </section>
    </main>
  )
}
