import { headers } from 'next/headers'
import { eq } from 'drizzle-orm'
import ERPApp from '@/components/erp-app'
import { getAcademicWorkspace } from '@/app/actions/erp'
import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { erpMemberships } from '@/lib/db/erp-schema'

export default async function HomePage() {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user) {
    return <ERPApp initialRole="hod" userName="Department Admin" workspace={{ role: 'hod', classes: [], timetable: [], announcements: [], notes: [] }} previewMode />
  }

  try {
    let [membership] = await db.select().from(erpMemberships).where(eq(erpMemberships.userId, session.user.id)).limit(1)
    if (!membership) {
      await db.insert(erpMemberships).values({ userId: session.user.id, role: 'student' }).onConflictDoNothing()
      ;[membership] = await db.select().from(erpMemberships).where(eq(erpMemberships.userId, session.user.id)).limit(1)
    }

    if (!membership || membership.status !== 'active') {
      return <ERPApp initialRole="hod" userName={session.user.name} workspace={{ role: 'hod', classes: [], timetable: [], announcements: [], notes: [] }} previewMode />
    }

    const workspace = await getAcademicWorkspace()
    return <ERPApp initialRole={membership.role} userName={session.user.name} workspace={workspace} previewMode={false} />
  } catch {
    return <ERPApp initialRole="hod" userName={session.user.name} workspace={{ role: 'hod', classes: [], timetable: [], announcements: [], notes: [] }} previewMode />
  }
}
