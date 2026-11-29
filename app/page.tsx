import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { eq } from 'drizzle-orm'
import ERPApp from '@/components/erp-app'
import AccessPending from '@/components/access-pending'
import { getAcademicWorkspace } from '@/app/actions/erp'
import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { erpMemberships } from '@/lib/db/erp-schema'

export default async function HomePage() {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user) redirect('/sign-in')

  let [membership] = await db.select().from(erpMemberships).where(eq(erpMemberships.userId, session.user.id)).limit(1)
  if (!membership) {
    await db.insert(erpMemberships).values({ userId: session.user.id, role: 'student' }).onConflictDoNothing()
    ;[membership] = await db.select().from(erpMemberships).where(eq(erpMemberships.userId, session.user.id)).limit(1)
  }

  if (!membership || membership.status !== 'active') return <AccessPending />

  const workspace = await getAcademicWorkspace()
  return <ERPApp initialRole={membership.role} userName={session.user.name} workspace={workspace} />
}
