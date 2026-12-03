'use client'

import { useState, type FormEvent } from 'react'
import { ScanFace, ShieldCheck, Upload, UserRound } from 'lucide-react'
import { matchStudentFace } from '@/app/actions/erp'
import styles from './faculty-manual-attendance.module.css'

type FaceMatchResult = Awaited<ReturnType<typeof matchStudentFace>>

export default function FacultyFaceMatch() {
  const [result, setResult] = useState<FaceMatchResult | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setResult(null)
    setBusy(true)
    try {
      const response = await matchStudentFace(new FormData(event.currentTarget))
      setResult(response)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Face matching could not be completed.')
    } finally {
      setBusy(false)
    }
  }

  return <section className={styles.faceMatchCard} aria-labelledby="face-match-title">
    <div className={styles.faceMatchHeading}>
      <span className={styles.faceMatchIcon}><ScanFace aria-hidden="true" /></span>
      <div><p className={styles.kicker}>ASSISTED IDENTIFICATION</p><h2 id="face-match-title">Match a student photo</h2><p>Compare one portrait with consented, active student profile photos in your department.</p></div>
    </div>
    <form className={styles.faceMatchForm} onSubmit={(event) => void submit(event)}>
      <label className={styles.faceMatchUpload}><Upload aria-hidden="true" /><span>Choose a clear portrait</span><input name="probe" type="file" accept="image/jpeg,image/png,image/webp" capture="user" required /></label>
      <button className={styles.cameraButton} type="submit" disabled={busy}>{busy ? 'Comparing photos…' : 'Find possible matches'}</button>
    </form>
    <p className={styles.faceMatchNotice}><ShieldCheck aria-hidden="true" /> The uploaded portrait is processed by your configured face service and is not saved by this app. Treat results as suggestions only; verify identity and record attendance manually.</p>
    {error && <p className={styles.cameraError} role="alert">{error}</p>}
    {result && <div className={styles.faceMatchResults} aria-live="polite">
      <p className={styles.faceMatchSummary}>{result.matches.length ? `${result.matches.length} possible match${result.matches.length === 1 ? '' : 'es'} found` : 'No likely match found'}</p>
      {result.matches.length > 0 && <ol>{result.matches.map((match) => <li key={match.studentId}>
        <span className={styles.faceMatchAvatar}><UserRound aria-hidden="true" /></span>
        <span className={styles.faceMatchIdentity}><strong>{match.name}</strong><small>{match.studentNumber || 'Student number not set'}</small></span>
        <span className={styles.faceMatchConfidence}>{Math.round(match.confidence * 100)}%<small>service confidence</small></span>
      </li>)}</ol>}
      <p className={styles.faceMatchCaveat}>A confidence score is not proof of identity. Confirm with the student and the class roster before taking action.</p>
    </div>}
  </section>
}
