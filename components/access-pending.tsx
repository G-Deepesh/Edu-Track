'use client'

import { useState } from 'react'
import { authClient } from '@/lib/auth-client'

export default function AccessPending() {
  const [busy, setBusy] = useState(false)
  async function signOut() {
    setBusy(true)
    await authClient.signOut()
    window.location.assign('/sign-in')
  }

  return (
    <main className="erp-auth-shell">
      <section className="erp-auth-card" aria-labelledby="access-pending-title">
        <a className="erp-auth-brand" href="/">EduTrack</a>
        <p className="erp-auth-eyebrow">ACCOUNT ACCESS</p>
        <h1 id="access-pending-title">Your workspace is not active</h1>
        <p className="erp-auth-description">Ask your department administrator to review your account assignment. Once it is active, sign in again to continue.</p>
        <button className="erp-auth-submit" type="button" onClick={signOut} disabled={busy}>{busy ? 'Signing out…' : 'Sign out'}</button>
      </section>
    </main>
  )
}
