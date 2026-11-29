import Link from 'next/link'
import { headers } from 'next/headers'
import HodSetupForm from '@/components/hod-setup-form'
import { getInitialHodSetupStatus } from '@/app/actions/erp'
import { auth } from '@/lib/auth'

export default async function HodSetupPage() {
  const [session, setup] = await Promise.all([
    auth.api.getSession({ headers: await headers() }),
    getInitialHodSetupStatus(),
  ])

  if (setup.available && session?.user) return <HodSetupForm />

  return (
    <main className="erp-auth-shell">
      <section className="erp-auth-card" aria-labelledby="hod-setup-title">
        <Link className="erp-auth-brand" href="/">EduTrack</Link>
        <p className="erp-auth-eyebrow">FIRST-TIME DEPARTMENT SETUP</p>
        <h1 id="hod-setup-title">{setup.available ? 'Sign in to continue' : 'Setup is complete'}</h1>
        <p className="erp-auth-description">{setup.available
          ? 'Create or sign in to the account that will administer your first department, then return here to complete setup.'
          : 'An active department administrator has already been created. Ask your HOD to add your account to the department.'}</p>
        {setup.available ? (
          <div className="erp-auth-form">
            <Link className="erp-auth-submit erp-auth-link-button" href="/sign-up">Create an account</Link>
            <Link className="erp-auth-submit erp-auth-link-button" href="/sign-in">Sign in</Link>
          </div>
        ) : (
          <p className="erp-auth-switch"><Link href="/sign-in">Sign in</Link> · <Link href="/">Return to EduTrack</Link></p>
        )}
      </section>
    </main>
  )
}
