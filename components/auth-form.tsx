'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState, type FormEvent } from 'react'
import { authClient } from '@/lib/auth-client'

export default function AuthForm({
  redirectTo = '/',
  initialMode = 'sign-in',
}: {
  redirectTo?: string
  initialMode?: 'sign-in' | 'sign-up'
}) {
  const router = useRouter()
  const [mode, setMode] = useState<'sign-in' | 'sign-up'>(initialMode)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const isSignUp = mode === 'sign-up'

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setSubmitting(true)

    try {
      if (isSignUp) {
        const result = await authClient.signUp.email({
          name: name.trim(),
          email: email.trim(),
          password,
        })
        if (result.error) {
          setError(result.error.message || 'Could not create account. Please try again.')
          return
        }
      } else {
        const result = await authClient.signIn.email({ email: email.trim(), password })
        if (result.error) {
          setError('Email or password is incorrect. Try again.')
          return
        }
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
        <h1 id="auth-title">{isSignUp ? 'Create your account' : 'Welcome back'}</h1>
        <p className="erp-auth-description">
          {isSignUp
            ? 'Sign up with your email and password to access EduTrack.'
            : 'Sign in to access your academic workspace.'}
        </p>
        <form className="erp-auth-form" onSubmit={handleSubmit}>
          {isSignUp && (
            <label htmlFor="auth-name">
              Full name
              <input
                id="auth-name"
                name="name"
                type="text"
                autoComplete="name"
                required
                maxLength={120}
                value={name}
                onChange={(event) => setName(event.target.value)}
              />
            </label>
          )}
          <label htmlFor="auth-email">
            Email address
            <input
              id="auth-email"
              name="email"
              type="email"
              autoComplete="email"
              required
              maxLength={254}
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
          </label>
          <label htmlFor="auth-password">
            Password
            <input
              id="auth-password"
              name="password"
              type="password"
              autoComplete={isSignUp ? 'new-password' : 'current-password'}
              minLength={8}
              maxLength={128}
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          </label>
          {error && <p className="erp-auth-error" role="alert">{error}</p>}
          <button className="erp-auth-submit" type="submit" disabled={submitting}>
            {submitting ? 'Please wait…' : isSignUp ? 'Sign up' : 'Sign in'}
          </button>
        </form>
        <p style={{ marginTop: '1rem', fontSize: '0.9rem', textAlign: 'center' }}>
          {isSignUp ? 'Already have an account? ' : "Don't have an account? "}
          <button
            type="button"
            onClick={() => {
              setMode(isSignUp ? 'sign-in' : 'sign-up')
              setError('')
            }}
            style={{ background: 'none', border: 'none', padding: 0, color: 'inherit', fontWeight: 700, textDecoration: 'underline', cursor: 'pointer' }}
          >
            {isSignUp ? 'Sign in' : 'Sign up'}
          </button>
        </p>
      </section>
    </main>
  )
}
