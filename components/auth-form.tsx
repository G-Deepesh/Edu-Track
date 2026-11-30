'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState, type FormEvent } from 'react'
import { authClient } from '@/lib/auth-client'

export default function AuthForm({ redirectTo = '/' }: { redirectTo?: string }) {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setSubmitting(true)

    try {
      const result = await authClient.signIn.email({ email: email.trim(), password })

      if (result.error) {
        setError('Email or password is incorrect. Try again.')
        return
      }

      router.replace(redirectTo)
      router.refresh()
    } catch {
      setError('Authentication is temporarily unavailable. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="erp-auth-shell">
      <section className="erp-auth-card" aria-labelledby="auth-title">
        <Link className="erp-auth-brand" href="/">EduTrack</Link>
        <p className="erp-auth-eyebrow">STUDENT ERP</p>
        <h1 id="auth-title">Welcome back</h1>
        <p className="erp-auth-description">Sign in to access your academic workspace.</p>
        <form className="erp-auth-form" onSubmit={handleSubmit}>
          <label htmlFor="auth-email">Email address<input id="auth-email" name="email" type="email" autoComplete="email" required maxLength={254} value={email} onChange={(event) => setEmail(event.target.value)} /></label>
          <label htmlFor="auth-password">Password<input id="auth-password" name="password" type="password" autoComplete="current-password" minLength={8} maxLength={128} required value={password} onChange={(event) => setPassword(event.target.value)} /></label>
          {error && <p className="erp-auth-error" role="alert">{error}</p>}
          <button className="erp-auth-submit" type="submit" disabled={submitting}>{submitting ? 'Please wait…' : 'Sign in'}</button>
        </form>
      </section>
    </main>
  )
}
