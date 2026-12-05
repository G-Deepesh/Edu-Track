'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState, type FormEvent } from 'react'
import { authClient } from '@/lib/auth-client'
import { ALLOWED_SIGNUP_EMAIL } from '@/lib/auth-policy'

type AuthFormProps = {
  redirectTo?: string
  mode?: 'sign-in' | 'sign-up'
}

export default function AuthForm({ redirectTo = '/', mode = 'sign-in' }: AuthFormProps) {
  const router = useRouter()
  const [name, setName] = useState('')
  const [email, setEmail] = useState(mode === 'sign-up' ? ALLOWED_SIGNUP_EMAIL : '')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const isSignUp = mode === 'sign-up'

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    const formData = new FormData(event.currentTarget)
    const submittedName = formData.get('name')
    const submittedEmail = formData.get('email')
    const submittedPassword = formData.get('password')
    const nameValue = typeof submittedName === 'string' ? submittedName.trim() : ''
    const emailValue = typeof submittedEmail === 'string' ? submittedEmail.trim() : ''
    const passwordValue = typeof submittedPassword === 'string' ? submittedPassword : ''

    event.preventDefault()
    setError('')
    setSubmitting(true)

    try {
      const result = isSignUp
        ? await authClient.signUp.email({ name: nameValue, email: ALLOWED_SIGNUP_EMAIL, password: passwordValue })
        : await authClient.signIn.email({ email: emailValue, password: passwordValue })

      if (result.error) {
        setError(isSignUp
          ? 'Registration could not be completed. Check your details or sign in if this account already exists.'
          : 'Email or password is incorrect. Try again.')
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
        <h1 id="auth-title">{isSignUp ? 'Create your account' : 'Welcome back'}</h1>
        <p className="erp-auth-description">
          {isSignUp
            ? 'Registration is reserved for the invited account. Use a password with at least 8 characters.'
            : 'Sign in to access your academic workspace.'}
        </p>
        <form className="erp-auth-form" onSubmit={handleSubmit}>
          {isSignUp && (
            <label htmlFor="auth-name">Full name<input id="auth-name" name="name" type="text" autoComplete="name" required maxLength={120} value={name} onChange={(event) => setName(event.target.value)} /></label>
          )}
          <label htmlFor="auth-email">Email address<input id="auth-email" name="email" type="email" autoComplete="email" required maxLength={254} readOnly={isSignUp} value={email} onChange={(event) => setEmail(event.target.value)} /></label>
          <label htmlFor="auth-password">Password<input id="auth-password" name="password" type="password" autoComplete={isSignUp ? 'new-password' : 'current-password'} minLength={8} maxLength={128} required value={password} onChange={(event) => setPassword(event.target.value)} /></label>
          {error && <p className="erp-auth-error" role="alert">{error}</p>}
          <button className="erp-auth-submit" type="submit" disabled={submitting}>{submitting ? 'Please wait…' : isSignUp ? 'Create account' : 'Sign in'}</button>
        </form>
        <p className="erp-auth-switch">
          {isSignUp ? 'Already registered? ' : 'Need access? '}
          <Link href={isSignUp ? '/sign-in' : '/sign-up'}>{isSignUp ? 'Sign in' : 'Create the invited account'}</Link>
        </p>
      </section>
    </main>
  )
}
