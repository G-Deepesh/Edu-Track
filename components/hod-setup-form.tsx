'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState, type FormEvent } from 'react'
import { bootstrapInitialHod } from '@/app/actions/erp'

export default function HodSetupForm() {
  const router = useRouter()
  const [departmentName, setDepartmentName] = useState('')
  const [departmentCode, setDepartmentCode] = useState('')
  const [academicYear, setAcademicYear] = useState('2026-27')
  const [semester, setSemester] = useState('Semester 1')
  const [setupToken, setSetupToken] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      await bootstrapInitialHod({ departmentName, departmentCode, academicYear, semester, setupToken })
      router.replace('/')
      router.refresh()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Setup could not be completed. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="erp-auth-shell">
      <section className="erp-auth-card" aria-labelledby="hod-setup-title">
        <Link className="erp-auth-brand" href="/">EduTrack</Link>
        <p className="erp-auth-eyebrow">FIRST-TIME DEPARTMENT SETUP</p>
        <h1 id="hod-setup-title">Create your HOD workspace</h1>
        <p className="erp-auth-description">Set up the first department and assign your signed-in account as its administrator. This one-time setup requires the credential provided by your system administrator.</p>
        <form className="erp-auth-form" onSubmit={handleSubmit}>
          <label htmlFor="hod-department-name">Department name<input id="hod-department-name" autoComplete="organization" required maxLength={120} value={departmentName} onChange={(event) => setDepartmentName(event.target.value)} /></label>
          <label htmlFor="hod-department-code">Department code<input id="hod-department-code" autoComplete="off" required minLength={2} maxLength={20} pattern="[A-Za-z0-9][A-Za-z0-9_-]{1,19}" value={departmentCode} onChange={(event) => setDepartmentCode(event.target.value.toUpperCase())} /></label>
          <label htmlFor="hod-academic-year">Academic year<input id="hod-academic-year" autoComplete="off" required maxLength={9} pattern="[0-9]{4}-[0-9]{2}" value={academicYear} onChange={(event) => setAcademicYear(event.target.value)} /></label>
          <label htmlFor="hod-semester">Semester<input id="hod-semester" autoComplete="off" required maxLength={40} value={semester} onChange={(event) => setSemester(event.target.value)} /></label>
          <label htmlFor="hod-setup-token">One-time setup credential<input id="hod-setup-token" type="password" autoComplete="off" required maxLength={512} value={setupToken} onChange={(event) => setSetupToken(event.target.value)} /></label>
          {error && <p className="erp-auth-error" role="alert">{error}</p>}
          <button className="erp-auth-submit" type="submit" disabled={submitting}>{submitting ? 'Setting up department…' : 'Create department and HOD account'}</button>
        </form>
        <p className="erp-auth-switch"><Link href="/">Return to EduTrack</Link></p>
      </section>
    </main>
  )
}
