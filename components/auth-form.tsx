'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState, type FormEvent } from 'react'
import { authClient } from '@/lib/auth-client'

type AuthFormProps = { mode: 'sign-in' | 'sign-up' }

export default function AuthForm({ mode }: AuthFormProps) {
  const router = useRouter()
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
      const result = isSignUp
        ? await authClient.signUp.email({ name: name.trim(), email: email.trim(), password })
        : await authClient.signIn.email({ email: email.trim(), password })

      if (result.error) {
        setError(isSignUp ? 'We could not create your account. Check your details and try again.' : 'Email or password is incorrect. Try again.')
        return
      }

      router.replace(isSignUp ? '/hod-setup' : '/')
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
        <p className="erp-auth-description">{isSignUp ? 'Create an account to set up the first department, or request a role from your HOD if the department is already active.' : 'Sign in to access your academic workspace.'}</p>
        <form className="erp-auth-form" onSubmit={handleSubmit}>
          {isSignUp && <label htmlFor="auth-name">Full name<input id="auth-name" name="name" autoComplete="name" required maxLength={120} value={name} onChange={(event) => setName(event.target.value)} /></label>}
          <label htmlFor="auth-email">Email address<input id="auth-email" name="email" type="email" autoComplete="email" required maxLength={254} value={email} onChange={(event) => setEmail(event.target.value)} /></label>
          <label htmlFor="auth-password">Password<input id="auth-password" name="password" type="password" autoComplete={isSignUp ? 'new-password' : 'current-password'} minLength={8} maxLength={128} required value={password} onChange={(event) => setPassword(event.target.value)} /></label>
          {error && <p className="erp-auth-error" role="alert">{error}</p>}
          <button className="erp-auth-submit" type="submit" disabled={submitting}>{submitting ? 'Please wait…' : isSignUp ? 'Create account' : 'Sign in'}</button>
        </form>
        <p className="erp-auth-switch">{isSignUp ? 'Already have an account?' : 'New to EduTrack?'}{' '}
          <Link href={isSignUp ? '/sign-in' : '/sign-up'}>{isSignUp ? 'Sign in' : 'Create an account'}</Link>
        </p>
      </section>
    </main>
  )
}
