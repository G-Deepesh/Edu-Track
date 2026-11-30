'use client'

import Link from 'next/link'
import { useState } from 'react'
import { checkInWithAttendanceQr } from '@/app/actions/erp'
import styles from './attendance-qr-check-in.module.css'

type CheckInResult = 'present' | 'already-present' | 'already-recorded'

export default function AttendanceQrCheckIn({ token, signedIn, signInHref }: { token: string; signedIn: boolean; signInHref: string }) {
  const [result, setResult] = useState<CheckInResult | null>(null)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function checkIn() {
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
        <p className={styles.description}>Confirm your attendance for the current class session.</p>
        {!token ? <p className={styles.message} role="alert">This check-in link is missing its code. Please scan the QR displayed by your instructor.</p> : result ? <p className={styles.success} role="status">{resultMessage}</p> : !signedIn ? <div className={styles.loginPrompt}><p>Sign in with your EduTrack student account to verify your enrollment and check in.</p><Link className={styles.button} href={signInHref}>Sign in to continue</Link><p className={styles.hint}>This QR code is short-lived. If it expires while you sign in, ask your instructor to display a fresh code.</p></div> : <>
          <div className={styles.sessionHint}><span className={styles.dot} aria-hidden="true" /> Secure check-in link</div>
          {error && <p className={styles.message} role="alert">{error}</p>}
          <button className={styles.button} type="button" onClick={() => void checkIn()} disabled={submitting}>{submitting ? 'Checking enrollment…' : 'Confirm my attendance'}</button>
          <p className={styles.hint}>Only active students enrolled in this class can check in. Existing attendance records are never overwritten.</p>
        </>}
      </section>
    </main>
  )
}
